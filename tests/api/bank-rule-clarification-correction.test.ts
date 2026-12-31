import {beforeEach,expect,it,vi} from 'vitest';
import {NextRequest} from 'next/server';
const m=vi.hoisted(()=>({ctx:vi.fn(),role:vi.fn(),module:vi.fn(),correct:vi.fn()}));
vi.mock('@/lib/api-handler',()=>({apiHandler:(f:any)=>f}));
vi.mock('@/lib/context-storage',()=>({requireCompanyContext:m.ctx}));
vi.mock('@/lib/rbac',()=>({requireCompanyRole:m.role}));
vi.mock('@/lib/module-entitlement-guard',()=>({requireModuleEntitlement:m.module}));
vi.mock('@/lib/services/bank-rule-clarification-correction',()=>({correctBankRuleClarification:m.correct}));
vi.mock('@/lib/services/bank-rule-audit',()=>({BankRuleAuditScopeError:class extends Error{}}));
import {POST} from '@/app/api/bank-rules/clarification-correction/route';
const valid={ruleId:'rule',editRef:'a'.repeat(64),answer:'bank fee',confirmed:true};
const request=(x:unknown)=>new NextRequest('http://localhost/api/bank-rules/clarification-correction',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(x)});
beforeEach(()=>{vi.resetAllMocks();m.ctx.mockReturnValue({companyId:'c',userId:'u'});m.correct.mockResolvedValue({status:'SAVED',row:null})});
it('uses authenticated tenant, current user, explicit confirmation and banking permission',async()=>{expect((await POST(request(valid) as never,{} as never)).status).toBe(200);expect(m.role).toHaveBeenCalledWith('c',['company_admin']);expect(m.module).toHaveBeenCalledWith('banking');expect(m.correct).toHaveBeenCalledWith('c','u','rule','a'.repeat(64),'bank fee','es',undefined,undefined)});
it.each([{...valid,companyId:'foreign'},{...valid,confirmed:false},{...valid,editRef:'x'},{...valid,question:'injected question'},{...valid,answer:''}])('rejects invalid or unauthorized fields',async body=>{expect((await POST(request(body) as never,{} as never)).status).toBe(400);expect(m.correct).not.toHaveBeenCalled()});
it('does not invoke a correction if role check fails',async()=>{m.role.mockRejectedValue(Error('denied'));await expect(POST(request(valid) as never,{} as never)).rejects.toThrow('denied');expect(m.correct).not.toHaveBeenCalled()});

it('forwards a recognition choice and separate reuse permission only after authentication',async()=>{expect((await POST(request({...valid,receiptBasis:'earned_service',reuseForRule:true}) as never,{} as never)).status).toBe(200);expect(m.correct).toHaveBeenCalledWith('c','u','rule','a'.repeat(64),'bank fee','es','earned_service',true)});
it('rejects a fabricated recognition choice',async()=>{expect((await POST(request({...valid,receiptBasis:'arbitrary'}) as never,{} as never)).status).toBe(400);expect(m.correct).not.toHaveBeenCalled()});
