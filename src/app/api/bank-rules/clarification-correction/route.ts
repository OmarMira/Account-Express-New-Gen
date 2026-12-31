import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {apiHandler} from '@/lib/api-handler';
import {requireCompanyContext} from '@/lib/context-storage';
import {requireCompanyRole} from '@/lib/rbac';
import {requireModuleEntitlement} from '@/lib/module-entitlement-guard';
import {BankRuleAuditScopeError} from '@/lib/services/bank-rule-audit';
import {correctBankRuleClarification} from '@/lib/services/bank-rule-clarification-correction';
import {receiptBases} from '@/lib/services/economic-clarification-contract';
const schema=z.object({ruleId:z.string().trim().min(1).max(200),editRef:z.string().regex(/^[a-f0-9]{64}$/),answer:z.string().trim().min(1).max(500),confirmed:z.literal(true),receiptBasis:z.enum(receiptBases).optional(),reuseForRule:z.boolean().optional()}).strict();
export const POST=apiHandler(async(request:NextRequest)=>{
 const {companyId,userId}=requireCompanyContext();
 await requireCompanyRole(companyId,['company_admin']);await requireModuleEntitlement('banking');
 const result=schema.safeParse(await request.json().catch(()=>null));
 if(!result.success)return NextResponse.json({error:'Invalid confirmation'},{status:400});
 try{return NextResponse.json(await correctBankRuleClarification(companyId,userId,result.data.ruleId,result.data.editRef,result.data.answer,request.headers.get('x-locale')==='en'?'en':'es',result.data.receiptBasis,result.data.reuseForRule));}
 catch(e){if(e instanceof BankRuleAuditScopeError)return NextResponse.json({error:'Rule selection not found'},{status:404});throw e;}
});
