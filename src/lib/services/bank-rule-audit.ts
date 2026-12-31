import { createHash } from 'node:crypto';
import {reviewWorkflow} from './bank-rule-review-workflow';
import { readReceivableLedger } from '@/lib/services/receivable-ledger';
import { resolveCompanyCapabilities, hasCapability } from './company-capabilities';
import { economicClarificationQuestions, availableClarification, clarificationKeyForQuestion, type ClarificationAnswerKind, type ReceiptBasis, type EconomicClarificationKey } from './economic-clarification-contract';
import type { TransactionIntent } from '@/lib/constants/transaction-intent';
import { auditEconomicAccount, type EconomicAuditResult } from '@/lib/services/bank-rule-economic-audit';
import { db } from '@/lib/db';
import { loadBankEvidence, partitionBankEvidenceSelection } from '@/lib/services/assistant-conversation-memory';
import { parseRuleEvidenceScope,ruleEvidenceDefinitionHash,ruleMovementSignature } from './bank-rule-evidence';
import { deriveMovementDirection, resolveEffectiveRuleGlAccountId, validateActiveRuleAccountingIntegrity } from '@/lib/services/active-rule-integrity';
import { evaluateBankRuleDecision, validateBankRuleDefinition } from '@/lib/services/bank-rule-decision';
import { loadEntityFirstContext } from '@/lib/services/rule-matching-engine';
import { inspectRuleAccountScope } from '@/lib/services/scoped-bank-rule-write';
import { intentConflictsWithDirection } from '@/lib/services/entity-account-guidance';
import { readCompanyStructure } from '@/lib/services/company-structure-reader';

type Finding = 'invalid_conditions' | 'invalid_account_or_direction' | 'invalid_bank_scope' | 'intent_direction' | 'assigned_mismatch' | 'overlap' | 'no_matches' | 'missing_intent' | 'missing_evidence' | 'economic_conflict' | 'economic_unverified';
import type { ReceiptProof } from '@/lib/constants/bank-receipt-basis';

type HistoricalTurn = { question: string; questionDisplay?:{es:string;en:string}; answerKind?:ClarificationAnswerKind; answer: string; kind?:'identity'|'account_selection'; receiptBasis?:ReceiptBasis; receiptProof?:ReceiptProof; reusableScope?:boolean; editRef?:string; previousAnswers?:string[] };
type FollowupKey=EconomicClarificationKey;
type CorrectionSource = { ref:string; memoryId:string; index:number; historyHash:string; ids:string[]; bankAccountId:string; supersedes?:string[]; sourceMemoryId?:string; followup?:FollowupKey };
export const correctionFollowupQuestions=economicClarificationQuestions;
export type BankRuleAuditRow = {
  id: string; name: string; active: boolean; direction: string; intent: string | null;
  accounts: { direction: 'debit' | 'credit'; code: string; name: string }[];
  incoming: number; outgoing: number; assigned: number; mismatches: number; overlaps: number;
  relationships: string[]; history: HistoricalTurn[]; findings: Finding[];
  economic: EconomicAuditResult[];
  matchedMovements?:{id:string;date:string;description:string;amount:number;currency?:string}[];
  posted?:number;
  generated?:number;
  intentCandidate?:TransactionIntent;
  historicalLocked?:boolean;
  correctionSources?:CorrectionSource[];
  followups?:{ref:string;key:FollowupKey;count:number;question?:{es:string;en:string};answerKind?:ClarificationAnswerKind}[];
  status: 'risk' | 'review' | 'checks_passed';
};

const norm = (value: string) => value.normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase();

// Read-only reanalysis. Uses the existing canonical matcher and direction validator.
// Historical matching includes already assigned movements; it is NOT an apply preview.
export class BankRuleAuditScopeError extends Error {}
export async function auditBankRules(companyId: string, userId: string, ruleIds?: readonly string[], options:{forPosting?:boolean;forCorrection?:boolean;reader?:typeof db;postingMovementIds?:readonly string[]}={}): Promise<BankRuleAuditRow[]> {
  const reader=options.reader??db;
  const capabilities=await resolveCompanyCapabilities(companyId);
  if(!hasCapability(capabilities,'bank_rules.review'))throw new BankRuleAuditScopeError('Bank rule review unavailable');
  const [rules, accounts, banks, movements, structure, company] = await Promise.all([
    reader.bankRule.findMany({ where: { companyId }, orderBy: [{ priority: 'asc' }, { id: 'asc' }],
      select: { id:true, name:true, companyId:true, isActive:true, intent:true, transactionDirection:true, priority:true,postingMode:true,entityContextId:true,
        glAccountId:true, debitGlAccountId:true, creditGlAccountId:true, conditions:true, conditionType:true, conditionValue:true,
        entityContext: { select: { pattern:true, companyId:true } } } }),
    reader.glAccount.findMany({where:{companyId},select:{id:true,code:true,name:true,isActive:true,accountType:true,normalBalance:true,parentId:true}}),
    reader.bankAccount.findMany({where:{companyId},select:{id:true,isActive:true,currency:true}}),
    reader.bankTransaction.findMany({where:{statement:{companyId,bankAccount:{companyId}},OR:[{companyId},{companyId:null}]},orderBy:[{date:"asc"},{id:"asc"}],
      select:{id:true,date:true,description:true,amount:true,matchedRuleId:true,glAccountId:true,journalEntry:{select:{status:true}},statement:{select:{bankAccountId:true}}}}),
    readCompanyStructure(companyId),
    reader.company.findUnique({where:{id:companyId},select:{legalName:true}}),
  ]);
  const selection=ruleIds ? new Set(ruleIds) : null;
  if(selection && (!selection.size || selection.size!==ruleIds!.length || rules.filter(r=>selection.has(r.id)).length!==selection.size))throw new BankRuleAuditScopeError('Invalid rule selection');
  const selected=(id:string)=>!selection||selection.has(id);
  const receivableLedger = hasCapability(capabilities,'obligations.read')&&hasCapability(capabilities,'journal.read')&&rules.some(r=>selected(r.id)&&r.transactionDirection!=='debit') ? await readReceivableLedger(companyId,reader) : undefined;
  const postedCounts=new Map<string,number>();
  const generatedCounts=new Map<string,number>();
  for(const movement of movements)if(movement.matchedRuleId&&movement.journalEntry&&movement.journalEntry.status!=='void'){
    generatedCounts.set(movement.matchedRuleId,(generatedCounts.get(movement.matchedRuleId)??0)+1);
    if(movement.journalEntry.status==='posted')postedCounts.set(movement.matchedRuleId,(postedCounts.get(movement.matchedRuleId)??0)+1);
  }
  const movementMap=new Map(movements.map(tx=>[tx.id,tx]));
  const exactGroups=new Map<string,{ids:string[];history:HistoricalTurn[];memoryId:string;historyHash:string;evidenceVersion:string;editable:boolean;supersedes?:string[];sourceMemoryId?:string}[]>();
  const accountMap = new Map(accounts.map(a => [a.id,a]));
  const ruleMap = new Map(rules.map(r => [r.id,r]));
  const projections = structure.categories.flatMap(g=>g.entities);
  const rows = new Map<string,BankRuleAuditRow>();
  const matched = new Map<string,Map<string,string[]>>();
  const add = (r:BankRuleAuditRow,f:Finding)=>{if(!r.findings.includes(f))r.findings.push(f)};
  const readable = [];
  for(const rule of rules){
    const directions: ('debit'|'credit')[] = rule.transactionDirection==='debit'?['debit']:rule.transactionDirection==='credit'?['credit']:['debit','credit'];
    const head=norm(rule.name.split(' \u00b7 ')[0]);
    const entity=rule.entityContext?.companyId===companyId?norm(rule.entityContext.pattern):'';
    const row:BankRuleAuditRow={id:rule.id,name:rule.name,active:rule.isActive,direction:rule.transactionDirection,intent:rule.intent,
      accounts:directions.flatMap(direction=>{const a=accountMap.get(resolveEffectiveRuleGlAccountId(rule,direction)??'');return a?[{direction,code:a.code,name:a.name}]:[]}),
      incoming:0,outgoing:0,assigned:0,mismatches:0,overlaps:0,history:[],relationships:[...new Set(projections.filter(p=>norm(p.name)===head||(entity&&norm(p.name)===entity)).map(p=>p.relationship))],
      findings:[],economic:[],posted:postedCounts.get(rule.id)??0,generated:generatedCounts.get(rule.id)??0,historicalLocked:!options.forPosting&&Boolean(generatedCounts.get(rule.id)),status:'review'};
    rows.set(rule.id,row);
    matched.set(rule.id,new Map());
    try {
      if(!validateBankRuleDefinition(rule).length) throw Error('No conditions');
      if(!['debit','credit','any'].includes(rule.transactionDirection))throw Error('Invalid direction');
      readable.push({...rule,isActive:true});
    } catch { add(row,'invalid_conditions'); }
    const scope=inspectRuleAccountScope(rule.conditions);
    if(scope.error || (scope.bankAccountId && !banks.some(b=>b.id===scope.bankAccountId&&b.isActive)))add(row,'invalid_bank_scope');
    if(!selected(rule.id)||row.historicalLocked)continue;
    try {await validateActiveRuleAccountingIntegrity(rule,reader)} catch(error) {
      if(!(error instanceof Error)||!/^(Invalid transactionDirection|Active .*rule|GL account|No valid direction profile)/.test(error.message))throw error;
      add(row,'invalid_account_or_direction');
    }
    if(rule.transactionDirection==='debit'&&intentConflictsWithDirection(rule.intent,{creditPct:0,debitPct:1})||
      rule.transactionDirection==='credit'&&intentConflictsWithDirection(rule.intent,{creditPct:1,debitPct:0}))add(row,'intent_direction');
  }
  const entityPolicy = await loadEntityFirstContext(companyId,reader);
  const postingScope=options.forPosting&&options.postingMovementIds?new Set(options.postingMovementIds):null;
  for(const tx of movements){
    if(postingScope&&!postingScope.has(tx.id))continue;
    const amount=Number(tx.amount), direction=deriveMovementDirection(amount);
    const matchedRules=direction?evaluateBankRuleDecision({id:tx.id,date:tx.date,description:tx.description,amount,bankAccountId:tx.statement.bankAccountId,companyId},readable,entityPolicy).candidates:[];
    const ids=new Set(matchedRules.map(r=>r.ruleId));
    for(const id of ids){
      const row=rows.get(id)!;
      if(direction==='debit')row.outgoing++;else row.incoming++;
      const bank=tx.statement.bankAccountId, groups=matched.get(id)!;
      if(!groups.has(bank))groups.set(bank,[]);
      groups.get(bank)!.push(tx.id);
    }
    if(tx.matchedRuleId&&rows.has(tx.matchedRuleId)){
      const row=rows.get(tx.matchedRuleId)!;row.assigned++;
      const rule=ruleMap.get(tx.matchedRuleId)!;
      if(!ids.has(rule.id)||!direction||!tx.glAccountId||resolveEffectiveRuleGlAccountId(rule,direction)!==tx.glAccountId){row.mismatches++;add(row,'assigned_mismatch')}
    }
    // Potential conflict, not an assertion that the winner is wrong. Ignore inactive drafts.
    const active=[...ids].map(id=>ruleMap.get(id)!).filter(r=>r.isActive);
    const destinations=new Set(active.map(r=>resolveEffectiveRuleGlAccountId(r,direction)));
    if(destinations.size>1){for(const r of active){const row=rows.get(r.id)!;row.overlaps++;add(row,'overlap')}}
  }
  const groups=new Map<string,{bank:string;ids:string[];ruleIds:string[]}>();
  for(const [ruleId,banks] of matched)for(const [bank,allIds] of banks){
    for(const direction of ['debit','credit'] as const){
      const ids=allIds.filter(id=>deriveMovementDirection(Number(movementMap.get(id)!.amount))===direction);
      if(!ids.length)continue;
      const key=JSON.stringify([bank,...ids.toSorted()]);
      const existing=groups.get(key);
      if(existing)existing.ruleIds.push(ruleId);else groups.set(key,{bank,ids,ruleIds:[ruleId]});
    }
  }
  // Confirmed business evidence belongs to the company and signed rule scope,
  // not the active operator. Legacy records are only reused for the EXACT
  // present selection of an authorized company member. Never guess a subset.
  const evidenceInputs=await loadBankEvidence(companyId,reader as unknown as Parameters<typeof loadBankEvidence>[1]);
  for(const {bank,ids,ruleIds} of groups.values()){
    if(ruleIds.length!==1||!selected(ruleIds[0])||rows.get(ruleIds[0])?.historicalLocked)continue;
    const rule=ruleMap.get(ruleIds[0])!,row=rows.get(ruleIds[0])!;
    const direction=deriveMovementDirection(Number(movementMap.get(ids[0])!.amount));if(!direction)continue;
    const fingerprint=ruleEvidenceDefinitionHash(rule,direction);
    for(const {ids:partIds,selection:{key,sourceMemoryId,turns,conflict,supersedes}} of partitionBankEvidenceSelection({companyId,userId,bankAccountId:bank,ids,ruleId:rule.id,direction,definitionHash:fingerprint,movementSignatures:ids.map(id=>({id,signature:ruleMovementSignature({description:movementMap.get(id)!.description,amount:Number(movementMap.get(id)!.amount)})}))},evidenceInputs)){
    const ids=partIds;
    if(conflict)add(row,'economic_conflict');
    const history=turns.map(v=>typeof v==='string'?{question:'',answer:v}:v);
    const historyHash=createHash('sha256').update(JSON.stringify(turns)).digest('hex');
    const sourceRow=sourceMemoryId?evidenceInputs.memoryById.get(sourceMemoryId):undefined;
    const reusableScope=parseRuleEvidenceScope(sourceRow?.keywords)?.coverage==='matching_rule';
    const evidenceVersion=createHash('sha256').update(JSON.stringify([...new Set([...(supersedes??[]),...(sourceMemoryId?[sourceMemoryId]:[])])].sort().map(id=>[id,evidenceInputs.memoryById.get(id)?.keywords,evidenceInputs.memoryById.get(id)?.content]))).digest('hex');
    const editable=!options.forPosting&&ids.every(id=>{const entry=movementMap.get(id)?.journalEntry;return !entry||entry.status==='void'});
    row.history.push(...history.map((turn,index)=>{
      const original=turns[index];
      const previousAnswers=typeof original==='string'?undefined:original.previousAnswers;
      const receiptProof=typeof original==='object'&&original.receiptProof&&ids.every(id=>original.receiptProof!.movementIds.includes(id))?original.receiptProof:undefined;
      const questionKey=clarificationKeyForQuestion(turn.question);
      const question=questionKey?economicClarificationQuestions[questionKey]:undefined;
      const questionMetadata=question?{questionDisplay:{es:question.es,en:question.en},answerKind:question.answerKind}:{};
      if(!editable)return {question:turn.question,...questionMetadata,answer:turn.answer,...(reusableScope?{reusableScope:true}:{}),...(typeof original==='object'&&original.receiptBasis?{receiptBasis:original.receiptBasis}:{}),...(receiptProof?{receiptProof}:{}),...(typeof original==='object'&&original.kind?{kind:original.kind}:{}),...(previousAnswers?.length?{previousAnswers}: {})};
      const ref=createHash('sha256').update(JSON.stringify([companyId,userId,ruleIds[0],key,index,historyHash,evidenceVersion])).digest('hex');
      if(options.forCorrection)(row.correctionSources??=[]).push({ref,memoryId:key,index,historyHash,ids:[...ids],bankAccountId:bank,sourceMemoryId,supersedes});
      return {question:turn.question,...questionMetadata,answer:turn.answer,editRef:ref,...(reusableScope?{reusableScope:true}:{}),...(typeof original==='object'&&original.receiptBasis?{receiptBasis:original.receiptBasis}:{}),...(receiptProof?{receiptProof}:{}),...(typeof original==='object'&&original.kind?{kind:original.kind}:{}),...(previousAnswers?.length?{previousAnswers}:{})};
    }));
    if(!exactGroups.has(ruleIds[0]))exactGroups.set(ruleIds[0],[]);
    exactGroups.get(ruleIds[0])!.push({ids,history,memoryId:key,historyHash,evidenceVersion,editable,supersedes,sourceMemoryId});
    }
  }
  for(const row of rows.values()){
    if(!selected(row.id)||row.historicalLocked)continue;
    const rule=ruleMap.get(row.id)!;
    const directions: ('debit'|'credit')[]=rule.transactionDirection==='any'?['debit','credit']:rule.transactionDirection==='debit'?['debit']:['credit'];
    for(const direction of directions){
      const historyGroups=exactGroups.get(row.id)??[];
      const groups=Array.from(matched.get(row.id)!.values()).flatMap(ids=>{
        const samples=ids.filter(id=>deriveMovementDirection(Number(movementMap.get(id)!.amount))===direction);
        if(!samples.length)return [];
        // A mixed-direction parent group is not proof. Use only the exact signed subgroup.
        const subgroups=historyGroups.filter(g=>g.ids.every(id=>samples.includes(id)));
        const covered=new Set(subgroups.flatMap(g=>g.ids));
        const missing=samples.filter(id=>!covered.has(id));
        const parts=[...subgroups.map(g=>({ids:g.ids,history:g.history})),...(missing.length?[{ids:missing,history:[]}]:[])];
        return parts.map(({ids,history})=>({history,samples:ids.map(id=>movementMap.get(id)!.description),operations:ids.map(id=>({id,date:movementMap.get(id)!.date,description:movementMap.get(id)!.description,amount:Number(movementMap.get(id)!.amount)}))}));
      });
      const input={direction,intent:rule.intent,account:accountMap.get(resolveEffectiveRuleGlAccountId(rule,direction)??''),
        chart:accounts,groups,identity:rule.entityContext?.companyId===companyId?rule.entityContext.pattern:rule.name.split(' \u00b7 ')[0],
        companyName:company?.legalName??'',relationships:row.relationships,receivableLedgerEmpty:receivableLedger?.empty};
      row.economic.push(auditEconomicAccount(input));
      if(!options.forPosting)for(const group of groups){
        const source=historyGroups.find(h=>JSON.stringify(h.ids.toSorted())===JSON.stringify(group.operations.map(op=>op.id).toSorted()));
        if(!source?.editable||source.history.length>=12)continue;
        const result=auditEconomicAccount({...input,groups:[group]});
                if(result.status!=='review')continue;
        const missingPurpose=['missing_purpose','incomplete_history','intent_only'].includes(result.reason) && !source.history.some(t=>!t.kind);
        const reason = missingPurpose?'missing_purpose':result.reason;
        if(!Object.hasOwn(correctionFollowupQuestions,reason)||!availableClarification(capabilities,reason as FollowupKey))continue;
        const key=reason as FollowupKey,questions=correctionFollowupQuestions[key];
        // An answered follow-up is never asked again. If proof is still lacking,
        // the economic reason stays visible and the posting remains blocked.
        const equivalentQuestions=reason==='financing_breakdown'||reason==='split_required'?[questions,correctionFollowupQuestions.financing_breakdown,correctionFollowupQuestions.split_required]:[questions];
        if(source.history.some(t=>equivalentQuestions.some(q=>[q.es,q.en].includes(t.question))&&(reason!=='recognition_basis'||t.receiptBasis)))continue;
        const index=source.history.length;
        const ref=createHash('sha256').update(JSON.stringify([companyId,userId,row.id,source.memoryId,index,source.historyHash,source.evidenceVersion,reason])).digest('hex');
        (row.followups??=[]).push({ref,key,count:source.ids.length,question:{es:questions.es,en:questions.en},answerKind:questions.answerKind});
        if(options.forCorrection)(row.correctionSources??=[]).push({ref,memoryId:source.memoryId,index,historyHash:source.historyHash,ids:source.ids,bankAccountId:movementMap.get(source.ids[0])!.statement.bankAccountId,supersedes:source.supersedes,sourceMemoryId:source.sourceMemoryId,followup:key});
      }
    }
    // Only directions with actual matches participate. A broad intent cannot
    // be recovered from unrelated group/account labels or mixed purposes.
    const relevant=row.economic.filter(e=>e.direction==='debit'?row.outgoing>0:row.incoming>0);
    const candidate=relevant[0]?.intentCandidate;
    if(!row.intent&&candidate&&relevant.every(e=>e.intentCandidate===candidate))row.intentCandidate=candidate;
    if(row.economic.some(e=>e.status==='conflict'))add(row,'economic_conflict');
    if(row.economic.some(e=>e.status==='review'))add(row,'economic_unverified');
    if(!row.incoming&&!row.outgoing)add(row,'no_matches');
    if(!row.intent)add(row,'missing_intent');
    if(!row.relationships.length&&!row.history.length)add(row,'missing_evidence');
    row.status=row.findings.some(f=>['invalid_conditions','invalid_account_or_direction','invalid_bank_scope','intent_direction','economic_conflict'].includes(f))
      ?'risk':row.findings.length?'review':'checks_passed';
    if(!options.forPosting&&!options.forCorrection&&reviewWorkflow(row).stage==='manual'){
      const ids=[...new Set([...matched.get(row.id)!.values()].flat())];
      row.matchedMovements=ids.map(id=>{const tx=movementMap.get(id)!;return {id,date:tx.date.toISOString().slice(0,10),description:tx.description,amount:Number(tx.amount),currency:banks.find(b=>b.id===tx.statement.bankAccountId)?.currency}});
    }
  }
  return [...rows.values()].filter(row=>selected(row.id));
}
