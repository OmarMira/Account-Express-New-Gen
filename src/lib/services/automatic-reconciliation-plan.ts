import { db } from '@/lib/db';
import { AppError } from '@/lib/api-error';
import { sumCents,toCents } from '@/lib/money';
import { evaluateBankRuleDecision, BankRuleDefinitionError } from './bank-rule-decision';
import { loadEntityFirstContext } from './rule-matching-engine';
import { deriveMovementDirection,resolveEffectiveRuleGlAccountId } from './active-rule-integrity';
import { loadPendingHumanDecisionRefs,withoutPendingHumanDecision } from './transaction-invariants';
import type { ApplyAllConflict } from './apply-all-engine';

type Reader=typeof db;
export type ReconciliationLink={id:string;journalEntryId:string;glAccountId:string|null;existingLink:boolean;byRule:boolean};
export type ReconciliationPlan={
 total:number;links:ReconciliationLink[];ruleCandidates:{id:string;ruleId:string;postingMode:'post'|'classify_only'}[];
 conflicts:ApplyAllConflict[];unresolved:{id:string;reason:string;ruleId?:string}[];
};
const day=(d:Date)=>d.toISOString().slice(0,10);

/** One read-only reconciliation plan shared by preview and execution. A rule
 * match is not reconciliation. Only a verified posted journal can be linked. */
export async function buildAutomaticReconciliationPlan(
 companyId:string,bankAccountId:string,matchByAmount:boolean,reader:Reader=db,periodId?:string,
):Promise<ReconciliationPlan>{
 const bank=await reader.bankAccount.findFirst({where:{id:bankAccountId,companyId,isActive:true},select:{id:true,glAccountId:true}});
 if(!bank)throw new AppError(404,'Bank account not found','BANK_ACCOUNT_NOT_FOUND');
 if(periodId&&!await reader.reconciliationPeriod.findFirst({where:{id:periodId,companyId,bankAccountId,status:'open'},select:{id:true}}))
   throw new AppError(409,'Open reconciliation period not found','RECONCILIATION_PERIOD_CLOSED');
 const pending=withoutPendingHumanDecision(await loadPendingHumanDecisionRefs(reader,companyId));
 const [rows,rules,journals,policy,lockedPeriods]=await Promise.all([
   reader.bankTransaction.findMany({where:{AND:[{statement:{companyId,bankAccountId},isReconciled:false,isIgnored:false},pending]},orderBy:[{date:'asc'},{id:'asc'}]}),
   reader.bankRule.findMany({where:{companyId,isActive:true},orderBy:{priority:'asc'}}),
   reader.journalEntry.findMany({where:{companyId,status:'posted',lines:{some:{glAccountId:bank.glAccountId}}},select:{id:true,date:true,lines:{select:{glAccountId:true,debit:true,credit:true}},transactions:{select:{id:true}}}}),
   loadEntityFirstContext(companyId,reader),
   reader.fiscalPeriod.findMany({where:{companyId,isLocked:true},select:{startDate:true,endDate:true}}),
 ]);
 const result:ReconciliationPlan={total:rows.length,links:[],ruleCandidates:[],conflicts:[],unresolved:[]};
 const byJournal=new Map(journals.map(j=>[j.id,j]));
 const facts=(j:typeof journals[number])=>{
  const bankLines=j.lines.filter(l=>l.glAccountId===bank.glAccountId);
  const counter=[...new Set(j.lines.filter(l=>l.glAccountId!==bank.glAccountId).map(l=>l.glAccountId))];
  const amount=bankLines.reduce((sum,l)=>sumCents(sum,toCents(l.debit),-toCents(l.credit)),0);
  const balanced=j.lines.reduce((s,l)=>sumCents(s,toCents(l.debit),-toCents(l.credit)),0)===0;
  return {amount,balanced,counter};
 };
 const unresolved=(id:string,reason:string,ruleId?:string)=>result.unresolved.push({id,reason,...(ruleId?{ruleId}:{})});
 const unlinked=rows.filter(r=>!r.journalEntryId&&!r.journalLineId);
 // Build exact inverse candidate counts. A duplicate amount/date must never
 // randomly take a journal away from another bank movement.
 const available=journals.filter(j=>j.transactions.length===0);
 const amountMatches=new Map(unlinked.map(row=>[row.id,available.filter(j=>{const f=facts(j);return f.balanced&&f.counter.length===1&&f.amount===toCents(row.amount)&&day(j.date)===day(row.date);})]));
 const claimantCounts=new Map<string,number>();
 for(const list of amountMatches.values())for(const j of list)claimantCounts.set(j.id,(claimantCounts.get(j.id)??0)+1);
 for(const row of rows){
  if(lockedPeriods.some(period=>row.date>=period.startDate&&row.date<=period.endDate)){unresolved(row.id,'fiscal_period_locked');continue;}
  const amount=Number(row.amount), direction=deriveMovementDirection(amount);
  if(!direction){unresolved(row.id,'invalid_amount');continue;}
  // Historical journal ownership is authoritative, never re-run a new rule over
  // that accounting decision or replace its account.
  if(row.journalEntryId){
    const j=byJournal.get(row.journalEntryId);
    if(!j){unresolved(row.id,'linked_journal_not_posted_or_wrong_bank');continue;}
    const f=facts(j);
    if(!f.balanced||f.amount!==toCents(row.amount)||day(j.date)!==day(row.date)||(row.glAccountId&&!f.counter.includes(row.glAccountId))||j.transactions.some(t=>t.id!==row.id)){
      unresolved(row.id,'existing_journal_mismatch');continue;
    }
    result.links.push({id:row.id,journalEntryId:j.id,glAccountId:row.glAccountId,existingLink:true,byRule:!!row.matchedRuleId});
    continue;
  }
  if(row.journalLineId){unresolved(row.id,'existing_journal_line_requires_review');continue;}
  let match;
  try{match=evaluateBankRuleDecision({id:row.id,date:row.date,description:row.description,amount,bankAccountId,companyId},rules,policy);}
  catch(error){if(error instanceof BankRuleDefinitionError){unresolved(row.id,'rule_definition_review');continue;}throw error;}
  if(match.reason==='RULE_DEFINITION_REVIEW'){unresolved(row.id,'rule_definition_review',match.definitionReviewRuleIds[0]);continue;}
  if(match.ambiguous){
    result.conflicts.push({transaction:{id:row.id,date:row.date,description:row.description,amount},rules:match.candidates.map(c=>({id:c.ruleId,name:rules.find(r=>r.id===c.ruleId)?.name??c.ruleId}))});
    continue;
  }
  const rule=rules.find(r=>r.id===match.winner?.ruleId);
  const target=rule?resolveEffectiveRuleGlAccountId(rule,direction):null;
  const possible=amountMatches.get(row.id)??[];
  if(possible.length){
    if(!matchByAmount||possible.length!==1||claimantCounts.get(possible[0].id)!==1){unresolved(row.id,'journal_amount_ambiguous_or_disabled',rule?.id);continue;}
    const j=possible[0],counter=facts(j).counter[0];
    if((row.glAccountId&&row.glAccountId!==counter)||(rule&&target!==counter)){unresolved(row.id,'existing_journal_mismatch',rule?.id);continue;}
    result.links.push({id:row.id,journalEntryId:j.id,glAccountId:row.glAccountId??counter,existingLink:false,byRule:!!row.matchedRuleId});
    continue;
  }
  if(row.glAccountId||row.matchedRuleId){unresolved(row.id,'classified_without_posted_journal');continue;}
  if(rule){
    if(!target||target===bank.glAccountId){unresolved(row.id,'rule_requires_review',rule.id);continue;}
    result.ruleCandidates.push({id:row.id,ruleId:rule.id,postingMode:rule.postingMode==='classify_only'?'classify_only':'post'});
  }
 }
 return result;
}
