import {lockPostingRules} from './bank-rule-posting-lock';
import { runRuleWriteTransaction } from './rule-write-transaction';
import type { Prisma } from '@prisma/client';
import { buildRuleEvidenceScope,parseRuleEvidenceScope,ruleEvidenceReviewId,type RuleEvidenceScope } from './bank-rule-evidence';
import { createHash } from 'node:crypto';
import { z } from 'zod';
import { validReceiptDate } from '@/lib/constants/bank-receipt-basis';
import { receiptBases } from './economic-clarification-contract';
import { db } from '@/lib/db';

const chatType = 'assistant_chat_turn';
export const bankClarificationType = 'bank_account_clarifications';
const bankType = bankClarificationType;
const chatTurn = z.object({ user: z.string().max(16000), assistant: z.string().max(16000) });
const bankAnswer = z.union([z.string().max(500), z.object({ answer: z.string().max(500), question: z.string().max(1024), kind:z.enum(['identity','account_selection']).optional(), receiptBasis:z.enum(receiptBases).optional(), receiptProof:z.object({providedOn:z.string().refine(validReceiptDate),serviceDescription:z.string().trim().min(1).max(500),notPreviouslyRecognized:z.literal(true),correctsPriorPurpose:z.literal(true),movementIds:z.array(z.string().min(1)).min(1).max(500),purposeHash:z.string().regex(/^[a-f0-9]{64}$/)}).optional(), previousAnswers: z.array(z.string().max(500)).max(100).optional() })]);
const bankAnswers = z.array(bankAnswer).max(12);
export type BankAnswer = z.infer<typeof bankAnswer>;
export function parseBankClarifications(content:string):BankAnswer[] { return bankAnswers.parse(JSON.parse(content)); }
export const bankAnswerText = (turn: BankAnswer) => typeof turn === 'string' ? turn : turn.answer;
export const conversationMemoryTypes = [chatType, bankType];

function key(...parts: string[]) {
  return createHash('sha256').update(JSON.stringify(parts)).digest('hex');
}

export async function readAssistantConversation(companyId: string, userId: string) {
  const rows = await db.systemMemory.findMany({
    where: { companyId, type: chatType, keywords: key(companyId, userId) },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: 20,
    select: { id: true, content: true, createdAt: true },
  });
  return rows.reverse().flatMap(row => {
    try {
      const parsed = chatTurn.safeParse(JSON.parse(row.content));
      if (parsed.success) return [
        { id: row.id + ':user', role: 'user' as const, content: parsed.data.user, timestamp: row.createdAt },
        { id: row.id + ':assistant', role: 'assistant' as const, content: parsed.data.assistant, timestamp: row.createdAt },
      ];
    } catch { /* an unreadable turn cannot become context */ }
    return [];
  });
}

export async function saveAssistantTurn(companyId: string, userId: string, user: string, assistant: string) {
  const content = chatTurn.parse({ user: user.slice(0, 16000), assistant: assistant.slice(0, 16000) });
  await db.systemMemory.create({ data: { companyId, type: chatType, title: 'Conversaci\u00f3n del asistente',
    keywords: key(companyId, userId), content: JSON.stringify(content) } });
}

export function exactBankClarificationId(companyId:string,userId:string,bankAccountId:string,ids:string[]){return key(companyId,userId,bankType,bankAccountId,...ids.toSorted());}

export async function bankClarificationKey(companyId: string, userId: string, bankAccountId: string, ids: string[]) {
  const rows = await db.bankTransaction.count({ where: {
    id: { in: ids }, statement: { companyId, bankAccountId, bankAccount: { companyId } },
    OR: [{ companyId }, { companyId: null }],
  } });
  return rows === ids.length ? exactBankClarificationId(companyId,userId,bankAccountId,ids) : null;
}

export async function readBankClarifications(companyId: string, id: string) {
  const row = await db.systemMemory.findFirst({ where: { id, companyId, type: bankType }, select: { content: true } });
  try { return parseBankClarifications(row?.content ?? '[]'); } catch { return []; }
}

type EvidenceReader=Pick<Prisma.TransactionClient,'systemMemory'|'companyMember'>;
export async function loadBankEvidence(companyId:string,reader:EvidenceReader=db as unknown as EvidenceReader){
 const memoryRows=await reader.systemMemory.findMany({where:{companyId,type:bankType},select:{id:true,keywords:true,content:true,updatedAt:true}});
 const operators=await reader.companyMember.findMany({where:{companyId},select:{userId:true}});
 return {memoryById:new Map(memoryRows.map(m=>[m.id,m])),tagged:memoryRows.map(row=>({row,scope:parseRuleEvidenceScope(row.keywords)})),operatorIds:operators.map(x=>x.userId)};
}
type EvidenceInputs=Awaited<ReturnType<typeof loadBankEvidence>>;
type EvidenceSelection={companyId:string;userId:string;bankAccountId:string;ids:string[];ruleId:string|null;direction:'debit'|'credit'|null;definitionHash:string|null;movementSignatures?:RuleEvidenceScope['movementSignatures']};
/** Legacy broad scopes lack concept proof: preserve exact reviewed IDs only.
 * A new movement may reuse the clarification only if its observed concept
 * matches a signature captured when that clarification was granted.
 */
export function evidenceScopeCovers(scope:RuleEvidenceScope,input:Pick<EvidenceSelection,'ids'|'movementSignatures'>):boolean{
 const source=new Map(scope.movementSignatures?.filter(m=>scope.sourceIds.includes(m.id)).map(m=>[m.id,m.signature]));
 const checked=new Set(source.values());
 const current=new Map(input.movementSignatures?.map(m=>[m.id,m.signature]));
 return input.ids.every(id=>{
   const observed=current.get(id);
   if(scope.sourceIds.includes(id))return !source.has(id)||observed===source.get(id);
   return scope.coverage==='matching_rule'&&observed!==undefined&&checked.has(observed);
 });
}
/** One resolution contract for pre-draft clarification and rule reanalysis. */
function resolveSingleCoverage(input:EvidenceSelection,evidence:EvidenceInputs){
 const {companyId,userId,bankAccountId,ids,ruleId,direction,definitionHash}=input;
 const own=exactBankClarificationId(companyId,userId,bankAccountId,ids);
 const matching=evidence.tagged.filter(({scope})=>ruleId&&scope?.ruleId===ruleId&&scope.bankAccountId===bankAccountId&&scope.direction===direction&&scope.definitionHash===definitionHash&&evidenceScopeCovers(scope,input));
 const legacyExact=[...new Set([userId,...evidence.operatorIds])].map(operator=>evidence.memoryById.get(exactBankClarificationId(companyId,operator,bankAccountId,ids))).filter((m):m is NonNullable<typeof m>=>Boolean(m)).filter(m=>{const scope=parseRuleEvidenceScope(m.keywords);return !scope||(!scope.ruleId||(scope.ruleId===ruleId&&scope.definitionHash===definitionHash&&scope.bankAccountId===bankAccountId&&scope.direction===direction))&&evidenceScopeCovers(scope,input);});
 // A resolution can supersede only the contradictory sources it explicitly
 // named and covered. All original rows remain available for audit.
 const selectionOnly=evidence.tagged.filter(({scope})=>scope?.ruleId===null&&scope.bankAccountId===bankAccountId&&scope.direction===direction&&scope.sourceIds.length===ids.length&&scope.sourceIds.every(id=>ids.includes(id))&&evidenceScopeCovers(scope,input)).map(m=>m.row);
 const exact=[...new Map([...legacyExact,...selectionOnly].map(row=>[row.id,row])).values()];
 const scoped=matching.length?matching:exact.map(row=>({row,scope:parseRuleEvidenceScope(row.keywords)}));
 const superseded=new Set(scoped.flatMap(m=>(m.scope?.supersedes??[]).filter(id=>scoped.some(previous=>previous.row.id===id&&(!previous.scope||m.scope?.coverage==='matching_rule'||ids.every(sourceId=>m.scope!.sourceIds.includes(sourceId)))))));
 const valid=scoped.filter(m=>!superseded.has(m.row.id)).flatMap(({row:m})=>{try{const turns=parseBankClarifications(m.content);return turns.length?[{m,turns}]:[];}catch{return []}});
 const conflict=new Set(valid.map(m=>JSON.stringify(m.turns.map(t=>typeof t==='string'?{question:'',answer:t}:{question:t.question,answer:t.answer,kind:t.kind,receiptBasis:t.receiptBasis,receiptProof:t.receiptProof})))).size>1;
 const chosen=conflict?undefined:valid.sort((a,b)=>b.m.updatedAt.getTime()-a.m.updatedAt.getTime()||a.m.id.localeCompare(b.m.id))[0];
 const chosenScope=chosen?parseRuleEvidenceScope(chosen.m.keywords):null;
 const inherited=Boolean(chosenScope&&(chosenScope.sourceIds.length!==ids.length||!ids.every(id=>chosenScope.sourceIds.includes(id))));
 const supersedes=conflict?valid.map(m=>m.m.id).sort():inherited&&chosen?[chosen.m.id]:undefined;
 const fresh=ruleId||conflict||evidence.memoryById.has(own)?ruleEvidenceReviewId(companyId,ruleId??'selection',bankAccountId,direction??'unknown',definitionHash??'unbound',ids,supersedes):own;
 return {key:chosen&&!inherited?chosen.m.id:fresh,sourceMemoryId:chosen?.m.id,turns:chosen?.turns??[],conflict,supersedes};
}
export function partitionBankEvidenceSelection(input:EvidenceSelection,evidence:EvidenceInputs){
 const whole=resolveSingleCoverage(input,evidence);
 if(input.ids.length<2)return [{ids:input.ids,selection:whole}];
 const bySource=new Map<string,string[]>();
 for(const id of input.ids){
   const resolved=resolveSingleCoverage({...input,ids:[id]},evidence);
   const signature=JSON.stringify([resolved.sourceMemoryId??null,resolved.conflict,resolved.conflict?resolved.supersedes:undefined]);
   const group=bySource.get(signature)??[];group.push(id);bySource.set(signature,group);
 }
 if(bySource.size===1)return [{ids:input.ids,selection:whole}];
 return [...bySource.values()].map(ids=>({ids,selection:resolveSingleCoverage({...input,ids},evidence)}));
}
// The assistant and writers must see the same partial/contradictory coverage
// that the auditor sees. A broad approval cannot mask a later scoped correction.
export function resolveBankEvidenceSelection(input:EvidenceSelection,evidence:EvidenceInputs){
 const parts=partitionBankEvidenceSelection(input,evidence);
 if(parts.length===1)return {...parts[0].selection,partial:false,uncoveredIds:parts[0].selection.turns.length?[]:parts[0].ids};
 const known=parts.filter(p=>p.selection.turns.length);
 const uncoveredIds=parts.filter(p=>!p.selection.turns.length&&!p.selection.conflict).flatMap(p=>p.ids);
 const conflict=parts.some(p=>p.selection.conflict)||new Set(known.map(p=>JSON.stringify(p.selection.turns.map(t=>typeof t==='string'?t:{question:t.question,answer:t.answer,kind:t.kind,receiptBasis:t.receiptBasis,receiptProof:t.receiptProof})))).size>1;
 const supersedes=[...new Set(parts.flatMap(p=>[...(p.selection.supersedes??[]),...(p.selection.sourceMemoryId?[p.selection.sourceMemoryId]:[])]))].sort();
 const key=ruleEvidenceReviewId(input.companyId,input.ruleId??'selection',input.bankAccountId,input.direction??'unknown',input.definitionHash??'unbound',input.ids,supersedes);
 return {key,sourceMemoryId:undefined,turns:!conflict&&!uncoveredIds.length?known[0]?.selection.turns??[]:[],conflict,supersedes,partial:uncoveredIds.length>0,uncoveredIds};
}
export async function readConfirmedBankSelection(companyId:string,userId:string,bankAccountId:string,ids:string[]){
 const scope=await buildRuleEvidenceScope(db as unknown as Prisma.TransactionClient,companyId,userId,bankAccountId,ids);
 if(!scope)return null;
 return resolveBankEvidenceSelection({companyId,userId,bankAccountId,ids,ruleId:scope.ruleId,direction:scope.direction,definitionHash:scope.definitionHash,movementSignatures:scope.movementSignatures},await loadBankEvidence(companyId));
}
export async function saveBankClarifications(companyId:string,id:string,answers:BankAnswer[],expected?:BankAnswer[],selection?:{userId:string;bankAccountId:string;ids:string[]},transaction?:Prisma.TransactionClient){
 const content=JSON.stringify(bankAnswers.parse(answers));
 // Keep old memory keys readable. New writes can retain verified selection and
 // rule scope without creating a separate copy of the user's answers.
 const write=async(tx:Prisma.TransactionClient)=>{
   const scope=selection?await buildRuleEvidenceScope(tx,companyId,selection.userId,selection.bankAccountId,selection.ids):null;
   if(selection&&!scope)return false;
   // Same rule lock as the accounting writer. New facts cannot change a
   // used rule's evidence after posting has begun or succeeded.
   if(selection&&scope?.ruleId){
     await lockPostingRules(tx,companyId,[scope.ruleId]);
     const verified=await buildRuleEvidenceScope(tx,companyId,selection.userId,selection.bankAccountId,selection.ids,scope.ruleId);
     if(verified?.ruleId!==scope.ruleId||verified.definitionHash!==scope.definitionHash)return false;
     const used=await tx.bankTransaction.count({where:{matchedRuleId:scope.ruleId,statement:{bankAccount:{companyId}},journalEntry:{status:{not:'void'}}}});
     if(used)return false;
   }
   const selected=selection&&scope?resolveBankEvidenceSelection({companyId,userId:selection.userId,bankAccountId:selection.bankAccountId,ids:selection.ids,ruleId:scope.ruleId,direction:scope.direction,definitionHash:scope.definitionHash,movementSignatures:scope.movementSignatures},await loadBankEvidence(companyId,tx)):null;
   if(selection&&selected&&id!==selected.key&&(selected.conflict||id!==exactBankClarificationId(companyId,selection.userId,selection.bankAccountId,selection.ids)))return false;
   const where={id,companyId,type:bankType};
   const current=await tx.systemMemory.findFirst({where,select:{content:true,keywords:true}});
   const oldScope=parseRuleEvidenceScope(current?.keywords);
   const prior=oldScope?.ruleId===scope?.ruleId&&oldScope?.definitionHash===scope?.definitionHash?oldScope?.supersedes??[]:[];
   const supersedes=[...new Set([...prior,...(selected?.supersedes??[])])];
   const keywords=scope?JSON.stringify({...scope,...(supersedes.length?{supersedes}:{})}):current?.keywords??'';
   if(expected!==undefined){
     if(current&&JSON.stringify(parseBankClarifications(current.content))!==JSON.stringify(expected))return false;
     if(!current&&expected.length&&JSON.stringify(selected?.turns??[])!==JSON.stringify(expected))return false;
   }
   if(current){const changed=await tx.systemMemory.updateMany({where:{...where,content:current.content,keywords:current.keywords},data:{content,keywords}});return changed.count===1;}
   const inserted=await tx.systemMemory.createMany({data:[{...where,title:'Aclaraciones de movimientos seleccionados',keywords,content}],skipDuplicates:true});return inserted.count===1;
 };
 return transaction?write(transaction):runRuleWriteTransaction(raw=>write(raw as unknown as Prisma.TransactionClient));
}
export const confirmedBankRelationshipType = 'confirmed_bank_relationship';

export function bankRelationshipId(companyId: string, name: string) {
  return key(confirmedBankRelationshipType, companyId, name.toLowerCase());
}

export async function readBankRelationships(companyId: string, names: string[]) {
  if (!names.length) return new Map<string, string>();
  const rows = await db.systemMemory.findMany({
    where: { companyId, OR: [
      { type: confirmedBankRelationshipType, id: { in: names.map(name => bankRelationshipId(companyId, name)) } },
      { type: 'fact', title: { in: names } },
    ] },
    select: { title: true, content: true, type: true },
    orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
  });
  const result = new Map<string, string>();
  for (const type of [confirmedBankRelationshipType, 'fact']) {
    for (const row of rows) {
      if (row.type !== type) continue;
      const name = row.title.toLowerCase();
      if (result.has(name) || !row.content.startsWith(row.title + ': ')) continue;
      const role = row.content.slice(row.title.length + 2).trim();
      if (role && role.length <= 400 && !role.includes('\n')) result.set(name, role);
    }
  }
  return result;
}



/** Save a binding in the same transaction as a draft, only from exact user
 * answers already persisted for the actual selection. Never invent evidence. */
export async function bindSelectionEvidenceToRule(tx:Prisma.TransactionClient,companyId:string,userId:string,bankAccountId:string,ids:string[],ruleId:string){
 const scope=await buildRuleEvidenceScope(tx,companyId,userId,bankAccountId,ids,ruleId);
 if(scope?.ruleId!==ruleId)return false;
 const selected=resolveBankEvidenceSelection({companyId,userId,bankAccountId,ids,ruleId,direction:scope.direction,definitionHash:scope.definitionHash,movementSignatures:scope.movementSignatures},await loadBankEvidence(companyId,tx));
 if(selected.conflict||!selected.turns.length)return false;
 const where={id:selected.key,companyId,type:bankType};
 const memory=await tx.systemMemory.findFirst({where,select:{content:true,keywords:true}});
 if(!memory)return false;
 const previous=parseRuleEvidenceScope(memory.keywords);
 if(previous?.ruleId&&previous.ruleId!==ruleId)return false;
 const binding={...scope,...(previous?.supersedes?.length?{supersedes:previous.supersedes}:{})};
 const changed=await tx.systemMemory.updateMany({where:{...where,content:memory.content,keywords:memory.keywords},data:{keywords:JSON.stringify(binding)}});
 return changed.count===1;
}
