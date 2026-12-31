import { NextRequest, NextResponse } from 'next/server';
import { apiHandler } from '@/lib/api-handler';
import { requireModuleEntitlement } from '@/lib/module-entitlement-guard';
import { requireCompanyContext } from '@/lib/context-storage';
import { buildAutomaticReconciliationPlan } from '@/lib/services/automatic-reconciliation-plan';

export const POST=apiHandler(async(request:NextRequest)=>{
  const {companyId}=requireCompanyContext();
  await requireModuleEntitlement('banking');
  const {bankAccountId,matchByAmount=true,createJournalEntries=false,periodId}=await request.json();
  if(typeof bankAccountId!=='string'||!bankAccountId)return NextResponse.json({error:'bankAccountId is required'},{status:400});
  const plan=await buildAutomaticReconciliationPlan(companyId,bankAccountId,matchByAmount,undefined,periodId);
  // Separately report ready reconciliation and proposed rule application:
  // neither is a prediction that accounting entries have already been created.
  return NextResponse.json({success:true,total:plan.total,matched:plan.links.length,
    matchedByRule:plan.links.filter(l=>l.byRule).length,matchedByAmount:plan.links.filter(l=>!l.byRule).length,
    pendingRuleCount:createJournalEntries?plan.ruleCandidates.length:0,unresolvedRuleMatches:plan.unresolved.length,
    conflicts:plan.conflicts,unresolved:plan.unresolved});
});
