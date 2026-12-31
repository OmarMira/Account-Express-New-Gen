import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {apiHandler} from '@/lib/api-handler';
import {requireCompanyContext} from '@/lib/context-storage';
import {requireCompanyRole} from '@/lib/rbac';
import {requireModuleEntitlement} from '@/lib/module-entitlement-guard';
import {BankRuleAuditScopeError} from '@/lib/services/bank-rule-audit';
import {consolidateRuleIntents} from '@/lib/services/bank-rule-intent-recovery';
const bodySchema=z.object({ruleIds:z.array(z.string().trim().min(1).max(200)).min(1).max(1000).refine(ids=>new Set(ids).size===ids.length),confirmed:z.boolean().optional(),snapshot:z.string().regex(/^[a-f0-9]{64}$/).optional()}).strict();
export const POST=apiHandler(async(request:NextRequest)=>{
  const {companyId,userId}=requireCompanyContext();
  await requireCompanyRole(companyId,['company_admin']);
  await requireModuleEntitlement('banking');
  const body=bodySchema.safeParse(await request.json().catch(()=>null));
  if(!body.success)return NextResponse.json({error:'Invalid intent recovery selection'},{status:400});
  try{
    const result=await consolidateRuleIntents(companyId,userId,body.data.ruleIds,body.data.confirmed,body.data.snapshot);
    return NextResponse.json(result);
  }catch(e){if(e instanceof BankRuleAuditScopeError)return NextResponse.json({error:'Rule selection not found'},{status:404});throw e;}
});
