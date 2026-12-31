import {beforeEach,afterEach,it,expect,vi} from 'vitest';
import {NextRequest} from 'next/server';
const m=vi.hoisted(()=>({entities:vi.fn(),count:vi.fn(),memories:vi.fn(),role:vi.fn(),remote:vi.fn(),entitlement:vi.fn()}));
vi.mock('@/lib/db',()=>({db:{companyModuleEntitlement:{findFirst:vi.fn(async ({where}:{where:{moduleKey:string}})=>({enabled:['accounting','banking'].includes(where.moduleKey)}))},entityContext:{findMany:m.entities,count:m.count},systemMemory:{findMany:m.memories}}}));
vi.mock('@/lib/api-handler',()=>({apiHandler:(fn:unknown)=>fn}));
vi.mock('@/lib/context-storage',()=>({requireCompanyContext:()=>({companyId:'fixture-company',userId:'fixture-admin'})}));
vi.mock('@/lib/rbac',()=>({requireCompanyRole:m.role}));
vi.mock('@/lib/module-entitlement-guard',()=>({requireModuleEntitlement:m.entitlement}));
vi.mock('@/lib/ai-config',()=>({isLocalE5Selected:async()=>true,e5LabAvailable:()=>true,getAiConfig:m.remote}));
import {POST} from '@/app/api/ai-assistant/route';
import {GET as structureGET} from '@/app/api/entity-context/route';
import {entityRoleCountIntent,dispatchLocalTool} from '@/lib/services/e5-local-tool-adapter';
import {projectCompanyStructure,matchStructureCategory} from '@/lib/company-structure-projection';
import {translations,getTranslation} from '@/lib/i18n';
const row=(id:string,pattern:string,role:string)=>({id,pattern,role});
const memory=(id:string,title:string,relationship:string)=>({id,title,content:title+': '+relationship});
const legacy=[row('1','Alpha','CLIENTE'),row('2','Other','PROVEEDOR'),row('3','Ignored','IGNORADA')];
const remembered=[
 memory('a','Alpha','Tu empresa tiene un cliente.'), // Duplicate pair across sources.
 memory('b','Bravo','Tu empresa tiene un cliente.'),
 memory('c','Charlie','Tu empresa tiene un cliente.'),
 memory('d','Delta','Tu empresa tiene un cliente.'),
 memory('e','Accounting one','Contadora de la empresa'),
 memory('f','Accounting two','Contadora de la empresa'),
 memory('g','Consultant','Asesor externo'),
 memory('h','Malformed','not a role')
];
remembered[7].content='does not have the correct prefix';
const send=(message:string)=>POST(new NextRequest('http://localhost/api/ai-assistant',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message,mode:'chat'})}),{params:Promise.resolve({})});
beforeEach(()=>{vi.clearAllMocks();vi.stubEnv('AE_E5_LAB','1');vi.stubEnv('AI_DISABLED','0');m.entities.mockResolvedValue(legacy);m.count.mockResolvedValue(legacy.length);m.memories.mockResolvedValue(remembered);});
afterEach(()=>vi.unstubAllEnvs());
it.each(['cuantos clientes tiene el sistema','¿Cuántos clientes tengo?','cantidad de clientes registrados','cuántos clientes hay','how many customers are registered'])('uses actual projection for %s',async q=>{
 const res=await send(q);expect(res.status).toBe(200);expect((await res.json()).reply).toContain('categoría "Clientes" tiene 4 entidades confirmadas');
 expect(m.entities).toHaveBeenCalledWith(expect.objectContaining({where:{companyId:'fixture-company'}}));
 expect(m.memories).toHaveBeenCalledWith(expect.objectContaining({where:{companyId:'fixture-company',type:'confirmed_bank_relationship'}}));
 expect(m.entitlement).toHaveBeenCalledWith('banking');expect(m.remote).not.toHaveBeenCalled();
});
it.each(['cuantos contadores','cuántas contadoras tengo','cantidad de contadores registrados'])('reads a user-created category without fixed role catalog: %s',async q=>{
 const res=await send(q);expect((await res.json()).reply).toContain('categoría "Contadora de la empresa" tiene 2 entidades confirmadas');
});
it('uses a different previously unknown live category without changing code',async()=>{
 const res=await send('cuántos asesores tengo');expect((await res.json()).reply).toContain('categoría "Asesor externo" tiene 1 entidad confirmada');
});
it('reads confirmed provider category rather than guessing',async()=>{
 const res=await send('cuántos proveedores tengo');expect((await res.json()).reply).toContain('categoría "Proveedor" tiene 1 entidad confirmada');
});
it('does not tell the user there are zero clients on a failed query',async()=>{
 m.memories.mockRejectedValue(new Error('fixture unavailable'));
 expect((await (await send('cuantos clientes hay')).json()).reply).toContain('No pude consultar la estructura empresarial');
});
it('screen endpoint and assistant use exactly the same grouping and source',async()=>{
 const resource=await structureGET(new NextRequest('http://localhost/api/entity-context?companyId=fixture-company&page=1&limit=1000&sortBy=role&sortDir=asc&includeRemembered=1&rememberedPage=1&rememberedLimit=1000'),{params:Promise.resolve({})});
 const data=await resource.json();expect(resource.status).toBe(200);
 const items=[...data.data,...data.remembered.map((m:any)=>({id:'memory:'+m.id,pattern:m.name,role:m.relationship}))];
 const result=projectCompanyStructure(items,key=>getTranslation(translations.es,key,key));
 expect(result.categories.find(c=>c.id==='CLIENTE')?.items.length).toBe(4);
 expect(result.categories.find(c=>c.label==='Contadora de la empresa')?.items.length).toBe(2);
 expect(result.totalEntities).toBe(8); // 4 clients, 1 supplier, 2 accountants, 1 adviser.
 const res=await send('cuántas entidades tengo');expect((await res.json()).reply).toContain('Hay 8 entidades confirmadas');
});
it('ambiguity is explicit, not resolved by guessing',()=>{
 const r=matchStructureCategory([{id:'a',label:'Contador externo',count:1,entities:[]},{id:'b',label:'Contadora interna',count:2,entities:[]}],'contadores');
 expect(r.kind).toBe('ambiguous');
});
it.each(['cuántos clientes pagaron en enero','cuántos pagos de clientes','cuántos movimientos de clientes','cuántos clientes y proveedores','mostrar movimientos de clientes','pagamos a un proveedor'])('does not silently drop extra qualifications: %s',q=>expect(entityRoleCountIntent(q)).toBeNull());
it('does not load the router for a category count',async()=>{
 const router=vi.fn();const execute=vi.fn(async()=>({totalEntities:1,categories:[{id:'SOCIO',label:'Socio',count:1,entities:[{name:'Fictitious',relationship:'SOCIO'}]}]}));
 expect(await dispatchLocalTool('cuántos socios tenemos',execute,router)).toContain('tiene 1 entidad confirmada');expect(execute).toHaveBeenCalledExactlyOnceWith('get_company_structure',{});expect(router).not.toHaveBeenCalled();
});