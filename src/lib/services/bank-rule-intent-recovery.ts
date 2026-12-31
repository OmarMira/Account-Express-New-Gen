import {createHash} from 'node:crypto';
import type {Prisma} from '@prisma/client';
import {db} from '@/lib/db';
import {AppError} from '@/lib/api-error';
import {createAuditLogWithRetry} from '@/lib/audit';
import {auditBankRules} from './bank-rule-audit';
import {lockPostingRules} from './bank-rule-posting-lock';
import type {TransactionIntent} from '@/lib/constants/transaction-intent';

export type IntentRecoveryRow={
  ruleId:string; name:string; candidate:TransactionIntent|null;
  eligible:boolean; reason:string; stillRequiresReview:boolean;
  direction:'debit'|'credit'|'any'; remainingReasons:string[];
};
export type IntentRecoveryReview={snapshot:string;rows:IntentRecoveryRow[];blocked:boolean};
type Reader=Pick<typeof db,'bankRule'>;
const formalBlock=new Set(['invalid_conditions','invalid_account_or_direction','invalid_bank_scope','intent_direction','assigned_mismatch','overlap','economic_conflict']);

/** Deterministic proposal only. No account, rule status or movement changes. */
export async function buildIntentRecoveryReview(companyId:string,userId:string,ids:readonly string[],reader:Reader=db):Promise<IntentRecoveryReview>{
  const sorted=[...ids].sort();
  if(!sorted.length||new Set(sorted).size!==sorted.length)throw new AppError(400,'Invalid rule selection','VALIDATION_ERROR');
  const [audit,rules]=await Promise.all([
    auditBankRules(companyId,userId,sorted),
    reader.bankRule.findMany({where:{companyId,id:{in:sorted}},select:{id:true,updatedAt:true,intent:true,conditions:true,conditionType:true,conditionValue:true,transactionDirection:true,glAccountId:true,debitGlAccountId:true,creditGlAccountId:true}}),
  ]);
  if(rules.length!==sorted.length||audit.length!==sorted.length)throw new AppError(404,'Rule selection not found','NOT_FOUND');
  const rows=sorted.map(id=>{
    const row=audit.find(r=>r.id===id)!;const rule=rules.find(r=>r.id===id)!;
    const candidate=row.intentCandidate??null;
    const reason=row.historicalLocked?'historical_locked':rule.intent!==null?'existing_intent':!candidate?'missing_confirmed_intent':row.findings.some(f=>formalBlock.has(f))?'incompatible_rule':'recoverable';
    const relevant=row.economic.filter(e=>e.direction==='debit'?row.outgoing>0:row.incoming>0);
    const remainingReasons=[...new Set(relevant.filter(e=>e.status!=='supported').map(e=>e.reason))];
    const direction:IntentRecoveryRow['direction']=row.incoming>0&&row.outgoing>0?'any':row.incoming>0?'credit':'debit';
    return {ruleId:id,name:row.name,candidate,eligible:reason==='recoverable',reason,stillRequiresReview:remainingReasons.length>0,direction,remainingReasons};
  });
  const proof=audit.map(row=>({id:row.id,history:row.history,relationships:row.relationships,economic:row.economic,findings:row.findings})).sort((a,b)=>a.id.localeCompare(b.id));
  const snapshot=createHash('sha256').update(JSON.stringify([companyId,userId,rows,rules.sort((a,b)=>a.id.localeCompare(b.id)),proof])).digest('hex');
  return {snapshot,rows,blocked:rows.some(r=>!r.eligible)};
}
export function intentRecoveryDecision(review:IntentRecoveryReview,confirmed?:boolean,snapshot?:string):'BLOCKED'|'CONFIRMATION_REQUIRED'|'SAVED'{
  if(review.blocked)return 'BLOCKED';
  if(!confirmed||snapshot!==review.snapshot)return 'CONFIRMATION_REQUIRED';
  return 'SAVED';
}

/** Explicit separate metadata action. The preview itself is always read-only. */
export async function consolidateRuleIntents(companyId:string,userId:string,ids:string[],confirmed?:boolean,snapshot?:string){
  const review=await buildIntentRecoveryReview(companyId,userId,ids);
  const decision=intentRecoveryDecision(review,confirmed,snapshot);
  if(decision!=='SAVED')return {status:decision,review,saved:0};
  return db.$transaction(async tx=>{
    await lockPostingRules(tx as unknown as Prisma.TransactionClient,companyId,ids);
    const fresh=await buildIntentRecoveryReview(companyId,userId,ids,tx as unknown as Reader);
    const check=intentRecoveryDecision(fresh,true,snapshot);
    if(check!=='SAVED')return {status:check,review:fresh,saved:0};
    const used=await tx.bankTransaction.count({where:{matchedRuleId:{in:ids},statement:{companyId,bankAccount:{companyId}},journalEntry:{status:{not:'void'}}}});
    if(used)throw new AppError(409,'A rule already generated entries. No intent saved.','RULE_ALREADY_POSTED');
    for(const row of fresh.rows){
      if(!row.candidate)throw new AppError(409,'Intent evidence changed.','STALE_INTENT_REVIEW');
      const changed=await tx.bankRule.updateMany({where:{id:row.ruleId,companyId,intent:null},data:{intent:row.candidate}});
      if(changed.count!==1)throw new AppError(409,'Intent evidence changed.','STALE_INTENT_REVIEW');
    }
    // Preserve provenance without leaking the raw historical conversations.
    for(const row of fresh.rows)await createAuditLogWithRetry({
      companyId,userId,action:'RULE_INTENT_RECOVERED',entity:'BankRule',entityId:row.ruleId,
      details:JSON.stringify({previousIntent:null,intent:row.candidate,evidenceSnapshot:fresh.snapshot,stillRequiresReview:row.stillRequiresReview}),
    },tx as unknown as Prisma.TransactionClient);
    return {status:'SAVED' as const,review:fresh,saved:fresh.rows.length};
  });
}
