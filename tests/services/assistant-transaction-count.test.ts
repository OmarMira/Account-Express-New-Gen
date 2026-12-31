import {beforeEach,afterEach,it,expect,vi} from 'vitest';
import {NextRequest} from 'next/server';
const m=vi.hoisted(()=>({count:vi.fn(),aggregate:vi.fn(),rules:vi.fn(),role:vi.fn(),remote:vi.fn()}));
vi.mock('@/lib/db',()=>({db:{companyModuleEntitlement:{findFirst:vi.fn(async ({where}:{where:{moduleKey:string}})=>({enabled:['accounting','banking'].includes(where.moduleKey)}))},bankTransaction:{count:m.count,aggregate:m.aggregate},bankRule:{findMany:m.rules}}}));
vi.mock('@/lib/api-handler',()=>({apiHandler:(fn:unknown)=>fn}));
vi.mock('@/lib/context-storage',()=>({requireCompanyContext:()=>({companyId:'fixture-company',userId:'fixture-admin'})}));
vi.mock('@/lib/rbac',()=>({requireCompanyRole:m.role}));
vi.mock('@/lib/ai-config',()=>({isLocalE5Selected:async()=>true,e5LabAvailable:()=>true,getAiConfig:m.remote}));
import {POST} from '@/app/api/ai-assistant/route';
import {transactionCountIntent,explicitAmount,dispatchLocalTool} from '@/lib/services/e5-local-tool-adapter';
const send=(message:string)=>POST(new NextRequest('http://localhost/api/ai-assistant',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message,mode:'chat'})}),{params:Promise.resolve({})});
beforeEach(()=>{vi.clearAllMocks();vi.stubEnv('AE_E5_LAB','1');vi.stubEnv('AI_DISABLED','0');m.count.mockResolvedValueOnce(3).mockResolvedValueOnce(1);m.aggregate.mockResolvedValue({_sum:{amount:35000},_avg:{amount:11666.66667},_min:{amount:10000.01},_max:{amount:15000}});});
afterEach(()=>vi.unstubAllEnvs());
it.each(['diez mil','10 mil','10000','10.000','10,000','10000 dólares','10000.00'])('parses exact amount: %s',text=>expect(explicitAmount(text)).toBe(1000000));
it.each(['veinte mil','20 mil','20,000'])('parses a different threshold: %s',text=>expect(explicitAmount(text)).toBe(2000000));
it('rejects ambiguous amount and additional qualifiers',()=>{expect(explicitAmount('10 mil del año pasado')).toBeNull();expect(transactionCountIntent('cuántas operaciones mayores a diez mil de enero')?.clarify).toBeTruthy();});
it.each(['cuántas operaciones mayores a diez mil tiene el sistema','cuántos movimientos mayores a 10000','how many transactions greater than 10000'])('strict amount for %s',message=>expect(transactionCountIntent(message)?.args).toEqual({minAmount:10000.01}));
it('strict lower threshold',()=>expect(transactionCountIntent('cuántas transacciones menores a 10')?.args).toEqual({maxAmount:9.99}));
it('never treats list or date requests as an unconditional count',()=>{expect(transactionCountIntent('mostrar movimientos mayores a 10')).toBeNull();expect(transactionCountIntent('cuántos movimientos entre 2026-01-01 y 2026-01-31')).toBeNull();});
it('uses the original company stats executor with exact predicate for count and aggregates',async()=>{
 const res=await send('cuántas operaciones mayores a diez mil tiene el sistema');expect(res.status).toBe(200);expect((await res.json()).reply).toContain('Hay 3 movimientos');
 const where={statement:{companyId:'fixture-company'},amount:{gte:10000.01}};
 expect(m.count).toHaveBeenNthCalledWith(1,{where});expect(m.count).toHaveBeenNthCalledWith(2,{where:{...where,isReconciled:true}});
 expect(m.aggregate).toHaveBeenCalledWith(expect.objectContaining({where}));expect(m.remote).not.toHaveBeenCalled();expect(m.role).toHaveBeenCalledWith('fixture-company',['company_admin']);
});
it('count without threshold uses unfiltered statement scope',async()=>{
 const r=await send('cuántas transacciones tiene el sistema');expect((await r.json()).reply).toContain('Hay 3 movimientos');expect(m.count).toHaveBeenNthCalledWith(1,{where:{statement:{companyId:'fixture-company'}}});
});
it('does not invent a value when the tool fails',async()=>{
 const execute=vi.fn(async()=>({error:'fixture error'}));const router=vi.fn();
 expect(await dispatchLocalTool('cuántas transacciones tiene el sistema',execute,router)).toContain('No pude comprobar');expect(router).not.toHaveBeenCalled();
});
it.each(['cuantas operaciones tengo','cuantos movimientos tenemos','cuantas transacciones tengo'])('first-person count uses the same scope: %s',q=>expect(transactionCountIntent(q)?.args).toEqual({}));
it('local adapter cannot read bank movement counts without banking entitlement',async()=>{
  const {db}=await import('@/lib/db');
  const entitlements=vi.mocked(db.companyModuleEntitlement.findFirst);
  entitlements.mockImplementation(async args=>({enabled:args?.where?.moduleKey==='accounting'} as never));
  try{
    const r=await send('cuántos movimientos tengo');expect(r.status).toBe(200);
    expect((await r.json()).reply).toContain('No pude comprobar');
    expect(m.count).not.toHaveBeenCalled();
    expect(m.aggregate).not.toHaveBeenCalled();
  }finally{entitlements.mockImplementation(async args=>({enabled:['accounting','banking'].includes(String(args?.where?.moduleKey))} as never));}
});
