import {buildRuleEvidenceScope,parseRuleEvidenceScope} from './bank-rule-evidence';
import {createHash} from 'node:crypto';
import type {Prisma} from '@prisma/client';
import {db} from '@/lib/db';
import {AppError} from '@/lib/api-error';
import {createAuditLogWithRetry} from '@/lib/audit';
import {checkPromptInjection,normalizeGuardrailInput} from '@/lib/guardrails';
import {bankClarificationType,parseBankClarifications} from './assistant-conversation-memory';
import {auditBankRules,correctionFollowupQuestions} from './bank-rule-audit';
import {lockPostingRules} from './bank-rule-posting-lock';
import {clarificationKeyForQuestion,isEvidenceUnavailableAnswer,type EconomicClarificationKey} from './economic-clarification-contract';
const hash=(text:string)=>createHash('sha256').update(text).digest('hex');

function validateSafeAnswer(answer:string):{text:string;normalized:string}{
 const text=answer.trim();
 const normalized=normalizeGuardrailInput(text).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 if(!text||text.length>500||!checkPromptInjection(text).passed||!normalized)
   throw new AppError(400,'Provide the explicit transaction purpose.','CLARIFICATION_INCOMPLETE');
 return {text,normalized};
}
export function validateClarificationCorrection(answer:string,key?:EconomicClarificationKey):string{
 const {text,normalized}=validateSafeAnswer(answer);
 if(!isEvidenceUnavailableAnswer(key,normalized)&&/^(?:si|no|yes|nope|ok|okay|correcto|correct|exacto|exactly|afirmativo|negativo|negative|asi es|es correcto)$/.test(normalized))
   throw new AppError(400,'Provide the explicit transaction purpose.','CLARIFICATION_INCOMPLETE');
 return text;
}

/** Correct only an answer linked unambiguously to the current operator's exact group.
 * Keep prior text in the same scoped memory; never mutate rules, accounts or entries.
 */
export async function correctBankRuleClarification(companyId:string,userId:string,ruleId:string,editRef:string,answer:string,locale:'es'|'en'='es'){
 const safe=validateSafeAnswer(answer);let evidenceUnavailable=false;
 await db.$transaction(async tx=>{
   await lockPostingRules(tx as unknown as Prisma.TransactionClient,companyId,[ruleId]);
   const [row]=await auditBankRules(companyId,userId,[ruleId],{forCorrection:true,reader:tx as unknown as typeof db});
   if(!row||row.historicalLocked)throw new AppError(409,'Rule has protected entries.','RULE_ALREADY_POSTED');
   const source=row.correctionSources?.find(s=>s.ref===editRef);
   if(!source)throw new AppError(409,'Clarification changed; review again.','STALE_CLARIFICATION');
   const used=await tx.bankTransaction.count({where:{statement:{companyId,bankAccount:{companyId}},journalEntry:{status:{not:'void'}},OR:[{id:{in:source.ids}},{matchedRuleId:ruleId}]}});
   if(used)throw new AppError(409,'Movements have protected entries.','RULE_ALREADY_POSTED');
   const where={id:source.memoryId,companyId,type:bankClarificationType};
   const memory=await tx.systemMemory.findFirst({where,select:{content:true,keywords:true}});
   if(!memory&&(!source.followup||source.index!==0))throw new AppError(409,'Clarification changed; review again.','STALE_CLARIFICATION');
   const turns=parseBankClarifications(memory?.content??'[]');
   if(hash(JSON.stringify(turns))!==source.historyHash)throw new AppError(409,'Clarification changed; review again.','STALE_CLARIFICATION');
   // Only the server-bound question determines the accepted answer type.
   const stored=turns[source.index];
   const key=source.followup??(stored&&typeof stored!=='string'?clarificationKeyForQuestion(stored.question):undefined);
   const text=validateClarificationCorrection(safe.text,key);
   evidenceUnavailable=isEvidenceUnavailableAnswer(key,safe.normalized);
   if(source.followup){
     if(source.index!==turns.length||turns.length>=12)throw new AppError(409,'Clarification changed; review again.','STALE_CLARIFICATION');
     turns.push({question:correctionFollowupQuestions[source.followup][locale],answer:text});
   }else{
     const current=turns[source.index];if(!current)throw new AppError(409,'Clarification changed; review again.','STALE_CLARIFICATION');
     const question=typeof current==='string'?'':current.question; const previous=typeof current==='string'?current:current.answer;
     if(previous===text)throw new AppError(400,'The clarification was not changed.','CLARIFICATION_UNCHANGED');
     const revisions=typeof current==='string'?[]:current.previousAnswers??[];
     if(revisions.length>=100)throw new AppError(409,'Clarification history is full.','CLARIFICATION_HISTORY_LIMIT');
     turns[source.index]={question,answer:text,previousAnswers:[...revisions,previous]};
   }
   const content=JSON.stringify(turns);
   const evidence=await buildRuleEvidenceScope(tx as unknown as Prisma.TransactionClient,companyId,userId,source.bankAccountId,source.ids,ruleId);
   if(!evidence)throw new AppError(409,'Clarification scope changed; review again.','STALE_CLARIFICATION');
      const previousScope=parseRuleEvidenceScope(memory?.keywords);
   const prior=previousScope?.ruleId===evidence.ruleId&&previousScope?.definitionHash===evidence.definitionHash?previousScope.supersedes??[]:[];
   const supersedes=[...new Set([...prior,...(source.supersedes??[])])];
   const keywords=JSON.stringify({...evidence,...(supersedes.length?{supersedes}:{})});
      const changed=memory?await tx.systemMemory.updateMany({where:{...where,content:memory.content,keywords:memory.keywords},data:{content,keywords}}):
     await tx.systemMemory.createMany({data:[{...where,title:'Aclaraciones de movimientos seleccionados',keywords,content}],skipDuplicates:true});
   if(changed.count!==1)throw new AppError(409,'Clarification changed; review again.','STALE_CLARIFICATION');
   await createAuditLogWithRetry({companyId,userId,action:source.followup?'RULE_CLARIFICATION_ADDED':'RULE_CLARIFICATION_CORRECTED',entity:'SystemMemory',entityId:source.memoryId,details:JSON.stringify({ruleId,turn:source.index,previousHash:hash(memory?.content??'[]'),newHash:hash(content),movementCount:source.ids.length})},tx as unknown as Prisma.TransactionClient);
 });
 // Reanalysis happens after commit so the reader sees the corrected answer.
 // A failed read must not claim that a successful correction was rolled back.
 try{const [row]=await auditBankRules(companyId,userId,[ruleId]);return {status:'SAVED' as const,row:row??null,...(evidenceUnavailable?{evidenceUnavailable:true}:{})};}
 catch{return {status:'SAVED' as const,row:null,...(evidenceUnavailable?{evidenceUnavailable:true}:{})};}
}
