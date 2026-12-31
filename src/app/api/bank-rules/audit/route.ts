import { NextRequest, NextResponse } from 'next/server';
import { apiHandler } from '@/lib/api-handler';
import { requireCompanyContext } from '@/lib/context-storage';
import { requireCompanyRole } from '@/lib/rbac';
import { requireModuleEntitlement } from '@/lib/module-entitlement-guard';
import { auditBankRules, BankRuleAuditScopeError } from '@/lib/services/bank-rule-audit';

// Only company administrators may see the saved rule evidence.
export const GET = apiHandler(async () => {
  const { companyId,userId } = requireCompanyContext();
  await requireCompanyRole(companyId,['company_admin']);
  await requireModuleEntitlement('banking');
  return NextResponse.json({data:await auditBankRules(companyId,userId)});
});

// POST only carries the selected IDs; the operation remains read-only.
export const POST=apiHandler(async(request:NextRequest)=>{
 const {companyId,userId}=requireCompanyContext();
 await requireCompanyRole(companyId,['company_admin']);await requireModuleEntitlement('banking');
 const body=await request.json().catch(()=>null);const ids=body?.ruleIds;
 if(!Array.isArray(ids)||!ids.length||ids.length>1000||new Set(ids).size!==ids.length||ids.some(id=>typeof id!=='string'||!id.trim()||id.length>200))return NextResponse.json({error:'Invalid rule selection'},{status:400});
 try{return NextResponse.json({data:await auditBankRules(companyId,userId,ids)})}catch(error){if(error instanceof BankRuleAuditScopeError)return NextResponse.json({error:'Rule selection not found'},{status:404});throw error}
});
