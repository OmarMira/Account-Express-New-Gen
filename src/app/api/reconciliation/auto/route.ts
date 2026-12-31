import { runRuleWriteTransaction } from '@/lib/services/rule-write-transaction';
import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { apiHandler } from '@/lib/api-handler';
import { requireModuleEntitlement } from '@/lib/module-entitlement-guard';
import { requireCompanyContext } from '@/lib/context-storage';
import { requireCompanyRole } from '@/lib/rbac';
import { assertActiveFiscalPeriod } from '@/lib/fiscal-period-guard';
import { lockReconciliationBank } from '@/lib/accounting-operation-locks';
import { createAuditLogWithRetry } from '@/lib/audit';
import { lockBankTransactionsForDecision } from '@/lib/services/transaction-invariants';
import { buildAutomaticReconciliationPlan } from '@/lib/services/automatic-reconciliation-plan';
import { executeApplyAllUseCase } from '@/lib/services/apply-all-use-case';

/** Rule application and reconciliation are separate operations. Only the
 * reviewed Apply All path can produce new rule-based accounting entries.
 * Reconciliation links valid already-posted journals and never writes one. */
export const POST=apiHandler(async(request:NextRequest)=>{
 const {userId,companyId}=requireCompanyContext();
 await requireCompanyRole(companyId,['company_admin']);
 await requireModuleEntitlement('banking');
 const {bankAccountId,createJournalEntries=false,periodId,matchByAmount=true,confirmed=false,reviewSnapshot,selectedRuleIds}=await request.json();
 if(typeof bankAccountId!=='string'||!bankAccountId)return NextResponse.json({error:'bankAccountId is required'},{status:400});
 if(selectedRuleIds!==undefined&&(!Array.isArray(selectedRuleIds)||!selectedRuleIds.length||selectedRuleIds.length>200||!selectedRuleIds.every((id:unknown)=>typeof id==='string'&&!!id)||new Set(selectedRuleIds).size!==selectedRuleIds.length))return NextResponse.json({error:'Invalid selected rules'},{status:400});
 const initial=await buildAutomaticReconciliationPlan(companyId,bankAccountId,matchByAmount,db,periodId);
 const selected=initial.ruleCandidates.filter(c=>!selectedRuleIds||selectedRuleIds.includes(c.ruleId));
 let appliedCount=0,journalEntriesCreated=0,draftEntriesCreated=0,classifiedOnlyCount=0;
 if(createJournalEntries&&selected.length){
   const applied=await executeApplyAllUseCase(companyId,{
     userId,bankAccountId,selectedMovementIds:selected.map(c=>c.id),selectedRuleIds,origin:'auto-reconciliation',
     requirePostingReview:true,confirmed:confirmed===true,
     reviewSnapshot:typeof reviewSnapshot==='string'&&/^[a-f0-9]{64}$/.test(reviewSnapshot)?reviewSnapshot:undefined,
   });
   if(applied.enforcement?.status==='CONFIRMATION_REQUIRED'||applied.enforcement?.status==='BLOCKED'){
     return NextResponse.json({success:false,status:applied.enforcement.status,postingReview:applied.postingReview,
       decision:applied.enforcement.decision,block:applied.enforcement.block,matched:0,total:initial.total,
       pendingRuleCount:selected.length,conflicts:initial.conflicts,unresolved:initial.unresolved});
   }
   appliedCount=applied.applyResult.appliedCount;
   journalEntriesCreated=applied.applyResult.journalEntryCount;
   draftEntriesCreated=applied.applyResult.draftEntryCount??0;
   classifiedOnlyCount=applied.applyResult.classifyOnlyCount??0;
 }
 // Posting, if authorized, has committed through the shared accounting
 // operation. This phase only reconciles valid existing journal links.
 try{
  const result=await runRuleWriteTransaction(async raw=>{
   const tx=raw as unknown as typeof db;
   await lockReconciliationBank(tx,companyId,bankAccountId);
   const before=await buildAutomaticReconciliationPlan(companyId,bankAccountId,matchByAmount,tx,periodId);
   const ids=before.links.map(l=>l.id);
   await lockBankTransactionsForDecision(tx,companyId,ids);
   const journalIds=[...new Set(before.links.map(l=>l.journalEntryId))].sort();
   if(journalIds.length)await tx.$queryRaw(Prisma.sql`SELECT id FROM "JournalEntry" WHERE "companyId"=${companyId} AND id IN (${Prisma.join(journalIds)}) ORDER BY id FOR UPDATE`);
   const fresh=await buildAutomaticReconciliationPlan(companyId,bankAccountId,matchByAmount,tx,periodId);
   const reviewed=new Map(before.links.map(l=>[l.id,l.journalEntryId]));
   let matchedByRule=0,matchedByAmount=0;
   for(const link of fresh.links){
    if(reviewed.get(link.id)!==link.journalEntryId)continue;
    const row=await tx.bankTransaction.findFirst({where:{id:link.id,statement:{companyId,bankAccountId}},select:{date:true}});
    if(!row)continue;
    await assertActiveFiscalPeriod(companyId,row.date,tx);
    const updated=await tx.bankTransaction.updateMany({
      where:{id:link.id,statement:{companyId,bankAccountId},isReconciled:false,isIgnored:false,journalEntryId:link.existingLink?link.journalEntryId:null},
      data:{isReconciled:true,reconciledAt:new Date(),...(periodId?{reconciliationPeriodId:periodId}:{}),
        ...(!link.existingLink?{journalEntryId:link.journalEntryId,glAccountId:link.glAccountId}:{})},
    });
    if(updated.count===1){if(link.byRule)matchedByRule++;else matchedByAmount++;}
   }
   if(periodId){
    const transactionCount=await tx.bankTransaction.count({where:{reconciliationPeriodId:periodId}});
    await tx.reconciliationPeriod.update({where:{id:periodId,companyId},data:{transactionCount}});
   }
   const matched=matchedByRule+matchedByAmount;
   await createAuditLogWithRetry({companyId,userId,action:'auto_reconcile',entity:'BankTransaction',
     details:JSON.stringify({bankAccountId,matchedByRule,matchedByAmount,totalMatched:matched,journalEntriesCreated,classifiedOnlyCount,periodId})},raw as unknown as Prisma.TransactionClient);
   return {matched,matchedByRule,matchedByAmount,total:initial.total,journalEntriesCreated,draftEntriesCreated,classifiedOnlyCount,
     unresolvedRuleMatches:fresh.unresolved.length+fresh.ruleCandidates.length,conflicts:fresh.conflicts,unresolved:fresh.unresolved};
  });
  return NextResponse.json({success:true,status:'EXECUTED',...result});
 }catch(error){
  // The accounting transaction is durable even if reconciliation is interrupted.
  // Never claim it rolled back or retry posting blindly.
  if(appliedCount>0)return NextResponse.json({success:true,status:'RECONCILIATION_PENDING',matched:0,total:initial.total,
    matchedByRule:0,matchedByAmount:0,journalEntriesCreated,draftEntriesCreated,classifiedOnlyCount,
    message:'The reviewed application was saved; reconciliation is still pending. No entry will be generated again.'});
  throw error;
 }
});

