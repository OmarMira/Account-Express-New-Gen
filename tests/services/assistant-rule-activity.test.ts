import {beforeEach,afterEach,it,expect,vi} from 'vitest';
import {NextRequest} from 'next/server';
const m=vi.hoisted(()=>({rules:vi.fn(),matches:vi.fn(),structure:vi.fn(),entitlement:vi.fn(),role:vi.fn(),remote:vi.fn()}));
vi.mock('@/lib/db',()=>({db:{companyModuleEntitlement:{findFirst:vi.fn(async ({where}:{where:{moduleKey:string}})=>({enabled:['accounting','banking'].includes(where.moduleKey)}))},bankRule:{findMany:m.rules}}}));
vi.mock('@/lib/services/rule-draft-preview',()=>({collectRuleAutoMatchIds:m.matches}));
vi.mock('@/lib/services/company-structure-reader',()=>({readCompanyStructure:m.structure}));
vi.mock('@/lib/api-handler',()=>({apiHandler:(fn:unknown)=>fn}));
vi.mock('@/lib/context-storage',()=>({requireCompanyContext:()=>({companyId:'fixture-company',userId:'fixture-user'})}));
vi.mock('@/lib/rbac',()=>({requireCompanyRole:m.role}));
vi.mock('@/lib/module-entitlement-guard',()=>({requireModuleEntitlement:m.entitlement}));
vi.mock('@/lib/ai-config',()=>({isLocalE5Selected:async()=>true,e5LabAvailable:()=>true,getAiConfig:m.remote}));
import {readRuleActivity} from '@/lib/services/assistant-rule-activity';
import {POST} from '@/app/api/ai-assistant/route';
const rule=(id:string,name:string,assigned:number)=>({id,name,isActive:true,conditions:[],conditionType:'contains',conditionValue:'fixture',transactionDirection:'debit',priority:1,intent:null,glAccount:{id:'x',name:'Loans payable',accountType:'liability'},debitGlAccount:null,creditGlAccount:null,entityContext:null,_count:{transactions:assigned}});
const first=rule('r1','Empresa ficticia · Cuota',1);
const second=rule('r2','Otro proveedor · Préstamo',2);
const send=(message:string)=>POST(new NextRequest('http://localhost/api/ai-assistant',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message,mode:'chat'})}),{params:Promise.resolve({})});
beforeEach(()=>{vi.clearAllMocks();vi.stubEnv('AE_E5_LAB','1');vi.stubEnv('AI_DISABLED','0');m.structure.mockResolvedValue({categories:[{id:'g',label:'Financiación',count:1,entities:[{name:'Empresa ficticia',relationship:'Préstamo por compra de equipo'}]}]});m.matches.mockResolvedValue(new Map([['r1',new Set(['a','b'])],['r2',new Set(['b','c','d'])]]));});
afterEach(()=>vi.unstubAllEnvs());
it('uses the exact company rule, distinguishes screen matches from assigned records',async()=>{
 m.rules.mockResolvedValue([first]);const r=await send('cuántas transacciones tiene la regla Empresa ficticia · Cuota');
 expect(r.status).toBe(200);expect((await r.json()).reply).toContain('tiene 2 coincidencias según la pantalla de Reglas Bancarias y 1 movimientos ya asociados');
 expect(m.rules).toHaveBeenCalledWith(expect.objectContaining({where:{companyId:'fixture-company',name:{equals:'Empresa ficticia · Cuota',mode:'insensitive'}},take:2}));
 expect(m.matches).toHaveBeenCalledWith('fixture-company',[expect.objectContaining({id:'r1'})]);expect(m.entitlement).toHaveBeenCalledWith('banking');expect(m.remote).not.toHaveBeenCalled();
});
it('counts unique movements across matching rules and exposes only confirmed relationships',async()=>{
 m.rules.mockResolvedValue([first,second]);const result=await readRuleActivity('fixture-company',{ruleIds:['r1','r2']});
 expect(result.status).toBe('ok');if(result.status==='ok'){expect(result.uniqueMatchCount).toBe(4);expect(result.rules.map(r=>r.matchCount)).toEqual([2,3]);expect(result.rules[0].relationships).toEqual(['Préstamo por compra de equipo']);expect(result.rules[1].relationships).toEqual([]);}
 expect(m.rules).toHaveBeenCalledWith(expect.objectContaining({where:{companyId:'fixture-company',id:{in:['r1','r2']}}}));
});
it('does not accept IDs outside the company',async()=>{
 m.rules.mockResolvedValue([first]);const result=await readRuleActivity('fixture-company',{ruleIds:['r1','unverified']});expect(result.status).toBe('not_found');expect(m.matches).not.toHaveBeenCalled();
});
it('does not return zero for a nonexistent rule',async()=>{
 m.rules.mockResolvedValue([]);expect((await (await send('cuántos movimientos de la regla Desconocida')).json()).reply).toContain('No encontré una regla');expect(m.matches).not.toHaveBeenCalled();
});
it('asks when exact names are duplicated',async()=>{
 m.rules.mockResolvedValue([first,second]);expect((await (await send('cuántos movimientos de la regla Duplicada')).json()).reply).toContain('más de una regla');expect(m.matches).not.toHaveBeenCalled();
});