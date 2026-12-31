import {beforeEach,expect,it,vi} from 'vitest';
import {NextRequest} from 'next/server';
const m=vi.hoisted(()=>({context:vi.fn(),role:vi.fn(),entitlement:vi.fn(),consolidate:vi.fn()}));
vi.mock('@/lib/api-handler',()=>({apiHandler:(fn:any)=>fn}));
vi.mock('@/lib/context-storage',()=>({requireCompanyContext:m.context}));
vi.mock('@/lib/rbac',()=>({requireCompanyRole:m.role}));
vi.mock('@/lib/module-entitlement-guard',()=>({requireModuleEntitlement:m.entitlement}));
vi.mock('@/lib/services/bank-rule-intent-recovery',()=>({consolidateRuleIntents:m.consolidate}));
vi.mock('@/lib/services/bank-rule-audit',()=>({BankRuleAuditScopeError:class extends Error{}}));
import {POST} from '@/app/api/bank-rules/intent-recovery/route';
const request=(body:unknown)=>new NextRequest('http://localhost/api/bank-rules/intent-recovery',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
beforeEach(()=>{vi.resetAllMocks();m.context.mockReturnValue({companyId:'tenant',userId:'operator'});m.consolidate.mockResolvedValue({status:'CONFIRMATION_REQUIRED',review:{snapshot:'a'.repeat(64),rows:[],blocked:false},saved:0});});
it('requires banking company admin and passes only the authenticated scope',async()=>{
 const response=await POST(request({ruleIds:['r1']}) as never,{} as never);
 expect(response.status).toBe(200);expect(m.role).toHaveBeenCalledWith('tenant',['company_admin']);expect(m.entitlement).toHaveBeenCalledWith('banking');expect(m.consolidate).toHaveBeenCalledExactlyOnceWith('tenant','operator',['r1'],undefined,undefined);
});
it.each([{ruleIds:['r1'],companyId:'foreign'},{ruleIds:['r1','r1']},{ruleIds:[]},{ruleIds:['r1'],snapshot:'short'},{ruleIds:['r1'],accountId:'foreign'}])('rejects extraneous authority or invalid input',async(body)=>{
 expect((await POST(request(body) as never,{} as never)).status).toBe(400);expect(m.consolidate).not.toHaveBeenCalled();
});
it('does not invoke recovery if tenant role fails',async()=>{
 m.role.mockRejectedValueOnce(Error('Denied'));await expect(POST(request({ruleIds:['r1']}) as never,{} as never)).rejects.toThrow('Denied');expect(m.consolidate).not.toHaveBeenCalled();
});
