import {requiresMovementBreakdown} from './movement-breakdown-policy';
import { createHash } from 'node:crypto';
import { db } from '@/lib/db';
import { auditBankRules } from './bank-rule-audit';
import { deriveMovementDirection,resolveEffectiveRuleGlAccountId } from './active-rule-integrity';
import type { MatchResult } from './apply-all-engine';

export type PostingReviewRow = {
 ruleId:string;ruleName:string;account:{code:string;name:string}|null;
 direction:'debit'|'credit';postingMode?:'post'|'classify_only';transactionIds:string[];
 movements:{id:string;date:string;description:string;amount:number}[];
 reasons:string[];historicalUse:boolean;
};
export type PostingReview = {snapshot:string;rows:PostingReviewRow[];blocked:boolean};
type Reader=Pick<typeof db,'bankRule'|'bankTransaction'|'glAccount'|'fiscalPeriod'>;
const technicalBlock=new Set(['invalid_conditions','invalid_account_or_direction','invalid_bank_scope','intent_direction','overlap','economic_conflict']);
const sort=(a:string,b:string)=>a.localeCompare(b);

/** A deterministic, read-only review of EXACTLY the proposed posting batch.
 * A missing intent field never invalidates independent historical evidence.
 * The canonical auditor resolves economic evidence; no provider is invoked.
 */
export async function buildPostingReview(companyId:string,userId:string,match:MatchResult,reader:Reader=db):Promise<PostingReview>{
 const sortedRules=[...match.matchedRules].sort((a,b)=>sort(a.rule.id,b.rule.id));
 const ids=sortedRules.map(r=>r.rule.id), movementIds=sortedRules.flatMap(r=>r.txIds);
 if(new Set(ids).size!==ids.length||new Set(movementIds).size!==movementIds.length)throw Error('Posting review received duplicate rules or movements');
 if(!ids.length)return {snapshot:createHash('sha256').update(JSON.stringify([companyId,userId,[]])).digest('hex'),rows:[],blocked:false};
 const [audited,rules,movements,accounts,lockedPeriods]=await Promise.all([
  auditBankRules(companyId,userId,ids,{forPosting:true,reader:reader as typeof db,postingMovementIds:movementIds}),
  reader.bankRule.findMany({where:{companyId,id:{in:ids}},select:{id:true,name:true,isActive:true,postingMode:true,transactionDirection:true,intent:true,conditions:true,conditionType:true,conditionValue:true,glAccountId:true,debitGlAccountId:true,creditGlAccountId:true}}),
  reader.bankTransaction.findMany({where:{id:{in:movementIds},statement:{companyId,bankAccount:{companyId}},OR:[{companyId},{companyId:null}]},select:{id:true,date:true,description:true,amount:true,glAccountId:true,matchedRuleId:true,journalEntryId:true,isReconciled:true,isIgnored:true,statement:{select:{bankAccountId:true,bankAccount:{select:{glAccountId:true}}}}}}),
  reader.glAccount.findMany({where:{companyId},select:{id:true,code:true,name:true,accountType:true,normalBalance:true,parentId:true,isActive:true}}),
  reader.fiscalPeriod.findMany({where:{companyId,isLocked:true},select:{startDate:true,endDate:true}}),
 ]);
 if(rules.length!==ids.length||movements.length!==movementIds.length||audited.length!==ids.length)throw Error('Posting review scope changed');
 const byRule=new Map(rules.map(r=>[r.id,r])),byTx=new Map(movements.map(r=>[r.id,r])),byAccount=new Map(accounts.map(r=>[r.id,r]));
 const rows:PostingReviewRow[]=[];
 for(const entry of sortedRules){
   const rule=byRule.get(entry.rule.id)!;
   const audit=audited.find(r=>r.id===rule.id)!;
   const groups=new Map<'debit'|'credit',typeof movements>();
   for(const id of entry.txIds){
    const item=byTx.get(id)!;const direction=deriveMovementDirection(Number(item.amount));
    if(!direction)throw Error('Invalid posting amount');
    if(!groups.has(direction))groups.set(direction,[]);
    groups.get(direction)!.push(item);
   }
   for(const [direction,items] of [...groups.entries()].sort(([a],[b])=>sort(a,b))){
    const account=byAccount.get(resolveEffectiveRuleGlAccountId(rule,direction)??'');
    const reasons=audit.findings.filter(f=>technicalBlock.has(f)).map(String);
    if(!rule.isActive)reasons.push('rule_not_postable');
    if(rule.postingMode!=='classify_only'&&items.some(m=>requiresMovementBreakdown(m.description)))reasons.push('movement_breakdown_required');
    if(!account?.isActive)reasons.push('invalid_account_or_direction');
    if(account&&items.some(m=>m.statement.bankAccount?.glAccountId===account.id))reasons.push('bank_counterparty_same');
    if(items.some(m=>lockedPeriods.some(p=>m.date>=p.startDate&&m.date<=p.endDate)))reasons.push('fiscal_period_locked');
    if(direction!==rule.transactionDirection&&rule.transactionDirection!=='any')reasons.push('invalid_account_or_direction');
    if(items.some(m=>m.glAccountId||m.matchedRuleId||m.journalEntryId||m.isReconciled||m.isIgnored))reasons.push('already_assigned');
    const decision=audit.economic.find(e=>e.direction===direction);
    // Never use a risk-free technical check as a substitute for economic proof.
    if(decision?.status!=='supported')reasons.push(decision?'economic_reason_'+decision.reason:'economic_unverified');
    rows.push({ruleId:rule.id,ruleName:rule.name,postingMode:rule.postingMode==='classify_only'?'classify_only':'post',account:account?{code:account.code,name:account.name}:null,direction,
      transactionIds:items.map(m=>m.id).sort(),
      movements:items.map(m=>({id:m.id,date:m.date.toISOString().slice(0,10),description:m.description,amount:Number(m.amount)})).sort((a,b)=>sort(a.id,b.id)),
      reasons:[...new Set(reasons)].sort(),historicalUse:Boolean(audit.generated ?? audit.posted)});
   }
 }
 const evidence=audited.map(a=>({id:a.id,economic:a.economic,findings:a.findings,history:a.history,relationships:a.relationships})).sort((a,b)=>sort(a.id,b.id));
 const snapshot=createHash('sha256').update(JSON.stringify([companyId,userId,rows,rules.sort((a,b)=>sort(a.id,b.id)),movements.sort((a,b)=>sort(a.id,b.id)),accounts.sort((a,b)=>sort(a.id,b.id)),evidence])).digest('hex');
 return {snapshot,rows,blocked:rows.some(row=>row.reasons.length>0)};
}
export function postingReviewDecision(review:PostingReview,confirmed:boolean|undefined,snapshot:string|undefined):'BLOCKED'|'CONFIRMATION_REQUIRED'|'EXECUTED'{
 if(review.blocked)return 'BLOCKED';
 if(review.rows.length&&(!confirmed||snapshot!==review.snapshot))return 'CONFIRMATION_REQUIRED';
 return 'EXECUTED';
}
