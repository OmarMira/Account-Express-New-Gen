import {beforeEach,afterEach,it,expect,vi} from 'vitest';
import {NextRequest} from 'next/server';
const m=vi.hoisted(()=>({chart:vi.fn(),group:vi.fn(),role:vi.fn(),remote:vi.fn()}));
vi.mock('@/lib/db',()=>({db:{companyModuleEntitlement:{findFirst:vi.fn(async ({where}:{where:{moduleKey:string}})=>({enabled:['accounting','banking'].includes(where.moduleKey)}))},glAccount:{findMany:m.chart},journalLine:{groupBy:m.group}}}));
vi.mock('@/lib/api-handler',()=>({apiHandler:(fn:unknown)=>fn}));
vi.mock('@/lib/context-storage',()=>({requireCompanyContext:()=>({companyId:'fixture-company',userId:'fixture-admin'})}));
vi.mock('@/lib/rbac',()=>({requireCompanyRole:m.role}));
vi.mock('@/lib/ai-config',()=>({isLocalE5Selected:async()=>true,e5LabAvailable:()=>true,getAiConfig:m.remote}));
import {POST} from '@/app/api/ai-assistant/route';
import {readAccountObligations} from '@/lib/services/assistant-account-obligations';
import {obligationIntent} from '@/lib/services/e5-local-tool-adapter';
const send=(message:string)=>POST(new NextRequest('http://localhost/api/ai-assistant',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message,mode:'chat'})}),{params:Promise.resolve({})});
const row=(id:string,code:string,name:string,accountType:string,normalBalance:string,parentId:string|null=null)=>({id,code,name,accountType,normalBalance,parentId});
const chart=[row('ar','X01','Cuentas por cobrar','asset','debit'),row('client','X01-1','Cliente ficticio','asset','debit','ar'),row('cash','X02','Caja','asset','debit'),row('ap','X03','Proveedor ficticio','liability','credit'),row('contra','X04','Saldo negativo','liability','credit')];
beforeEach(()=>{vi.clearAllMocks();vi.stubEnv('AE_E5_LAB','1');vi.stubEnv('AI_DISABLED','0');m.chart.mockResolvedValue(chart);});
afterEach(()=>vi.unstubAllEnvs());
it.each(['¿A quién le debo?','cuánta plata estoy debiendo','cuánto debo','accounts payable'])('routes payable: %s',q=>expect(obligationIntent(q)).toBe('payable'));
it.each(['¿Quién me debe?','cuentas por cobrar','who owes us'])('routes receivable: %s',q=>expect(obligationIntent(q)).toBe('receivable'));
it.each(['cuándo tengo que pagar la deuda','cuánto le debo a un proveedor específico','cuentas por cobrar de enero'])('does not silently discard extra qualifiers: %s',q=>expect(obligationIntent(q)).toBeNull());
it('calculates posted liability balances in exact cents, not cash or receivables',async()=>{
 m.group.mockResolvedValue([{glAccountId:'ap',_sum:{debit:2.07,credit:102.17}},{glAccountId:'contra',_sum:{debit:100,credit:1}}]);
 const res=await send('¿A quién le debo?');expect(res.status).toBe(200);const body=await res.json();expect(body.reply).toContain('100.10');expect(body.reply).toContain('Proveedor ficticio');expect(body.reply).toContain('no acreditan por sí solos');
 expect(m.group).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({where:{glAccountId:{in:['ap','contra']},glAccount:{companyId:'fixture-company'},entry:{companyId:'fixture-company',status:'posted',date:{lte:expect.any(Date)}}}}));expect(m.remote).not.toHaveBeenCalled();
});
it('includes receivable descendants, excludes cash and sums direct postings without double-counting',async()=>{
 m.group.mockResolvedValue([{glAccountId:'ar',_sum:{debit:100,credit:75}},{glAccountId:'client',_sum:{debit:54.99,credit:4.98}}]);
 const result=await readAccountObligations('fixture-company','receivable',new Date('2026-12-01'));
 expect(result.total).toBe(75.01);expect(result.accounts.map(a=>a.code)).toEqual(['X01','X01-1']);
 expect(m.group).toHaveBeenCalledWith(expect.objectContaining({where:expect.objectContaining({glAccountId:{in:['ar','client']}})}));
});
it('does not report missing coverage as zero obligations',async()=>{
 m.chart.mockResolvedValue([chart[2]]);const res=await send('¿Quién me debe?');expect((await res.json()).reply).toContain('No hay cuentas identificadas');expect(m.group).not.toHaveBeenCalled();
});