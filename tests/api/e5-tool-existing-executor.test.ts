import { it,expect,vi } from 'vitest';
const m=vi.hoisted(()=>({bankAccounts:vi.fn(async()=>2),transactions:vi.fn(async()=>44),rules:vi.fn(async()=>7),activeRules:vi.fn(async()=>[{id:'a',name:'Rule A',conditionType:'contains',conditionValue:'synthetic',transactionDirection:'debit',glAccount:{code:'1234',name:'Fixture'},priority:1},{id:'b',name:'Rule B',conditionType:'contains',conditionValue:'synthetic2',transactionDirection:'credit',glAccount:null,priority:2}]),gl:vi.fn(async()=>19),glFind:vi.fn(async()=>[{id:'fixture-gl',code:'X-10',name:'Cuenta ficticia',accountType:'expense',normalBalance:'debit'}]),company:vi.fn(async()=>({legalName:'Fixture Co'})),admin:vi.fn(),fetch:vi.fn()}));
vi.mock('@/lib/db',()=>({db:{companyModuleEntitlement:{findFirst:vi.fn(async ({where}:{where:{moduleKey:string}})=>({enabled:['accounting','banking'].includes(where.moduleKey)}))},bankAccount:{count:m.bankAccounts},bankTransaction:{count:m.transactions},bankRule:{count:m.rules,findMany:m.activeRules},glAccount:{count:m.gl,findMany:m.glFind},company:{findUnique:m.company}}}));
vi.mock('@/lib/api-handler',()=>({apiHandler:(fn:unknown)=>fn}));
vi.mock('@/lib/context-storage',()=>({requireCompanyContext:()=>({companyId:'fixture-only',userId:'fixture-admin'}),requireCurrentUserId:()=>'fixture-admin'}));
vi.mock('@/lib/rbac',()=>({requireCompanyRole:m.admin,requireGlobalAdminRole:m.admin}));
vi.mock('@/lib/security/safe-fetch',()=>({safeFetch:m.fetch}));
vi.mock('@/lib/ai-config',()=>({isLocalE5Selected:async()=>true,e5LabAvailable:()=>true,getAiConfig:vi.fn(()=>{throw Error('Remote provider must not be used')})}));
import {POST} from '@/app/api/ai-assistant/route';
it('real E5 routes the user count question through the original company-scoped executor',async()=>{
 vi.stubEnv('AE_E5_LAB','1');
 try{
  const res=await POST(new Request('http://localhost/api/ai-assistant',{method:'POST',headers:{'Content-Type':'application/json','x-locale':'es'},body:JSON.stringify({message:'¿Cuántas reglas tengo en el sistema?',mode:'chat',companyId:'ignored-untrusted'})}) as never,{} as never);
  const body=await res.json();expect(res.status).toBe(200);expect(body.reply).toContain('7 reglas registradas');expect(m.rules).toHaveBeenCalledExactlyOnceWith({where:{companyId:'fixture-only'}});expect(m.admin).toHaveBeenCalledWith('fixture-only',['company_admin']);expect(m.fetch).not.toHaveBeenCalled();
 }finally{vi.unstubAllEnvs();}
},75000);

it('real E5 reads active rules and asks for tax-return form instead of guessing a deadline',async()=>{
 vi.stubEnv('AE_E5_LAB','1');m.activeRules.mockClear();m.rules.mockClear();m.fetch.mockClear();
 try{
  const send=(message:string)=>POST(new Request('http://localhost/api/ai-assistant',{method:'POST',headers:{'Content-Type':'application/json','x-locale':'es'},body:JSON.stringify({message,mode:'chat',companyId:'ignored'})}) as never,{} as never);
  const active=await send('Cuántas reglas automáticas se encuentran habilitadas');expect(active.status).toBe(200);expect((await active.json()).reply).toContain('2 reglas bancarias activas');expect(m.activeRules).toHaveBeenCalledWith(expect.objectContaining({where:{companyId:'fixture-only',isActive:true}}));
  const tax=await send('¿Cuándo tengo que presentar el reporte al IRS?');expect(tax.status).toBe(200);expect((await tax.json()).reply).toContain('formulario');expect(m.rules).not.toHaveBeenCalled();expect(m.fetch).not.toHaveBeenCalled();
 }finally{vi.unstubAllEnvs();}
},100000);
it('real E5 retrieves year-specific federal sources through local helper, no external model',async()=>{
 vi.stubEnv('AE_E5_LAB','1');m.fetch.mockClear();
 try{
  const year=new Date().getFullYear();
  const res=await POST(new Request('http://localhost/api/ai-assistant',{method:'POST',headers:{'Content-Type':'application/json','x-locale':'es'},body:JSON.stringify({message:'IRS federal '+year+': referencia sobre gastos comerciales deducibles en Schedule C',mode:'chat'})}) as never,{} as never);
  const reply=(await res.json()).reply;expect(res.status).toBe(200);expect(reply).toContain('https://www.irs.gov/');expect(reply).toContain(String(year));expect(reply).toContain('no una conclusión fiscal');expect(m.fetch).not.toHaveBeenCalled();
 }finally{vi.unstubAllEnvs();}
},100000);

it('create-rule uses the original chart executor and returns the existing validated draft contract',async()=>{
 vi.stubEnv('AE_E5_LAB','1');m.glFind.mockClear();m.fetch.mockClear();
 try{
  const res=await POST(new Request('http://localhost/api/ai-assistant',{method:'POST',headers:{'Content-Type':'application/json','x-locale':'es'},body:JSON.stringify({message:'Para débito, descripción contiene "Contraparte ficticia", cuenta X-10',mode:'create-rule'})}) as never,{} as never);
  const r=await res.json();expect(res.status).toBe(200);expect(r.isComplete).toBe(true);expect(r.parsedRule).toMatchObject({conditions:[{field:'description',operator:'contains',value:'Contraparte ficticia'}],transactionDirection:'debit',glAccountName:'Cuenta ficticia'});expect(m.glFind).toHaveBeenCalledWith(expect.objectContaining({where:{companyId:'fixture-only',isActive:true}}));expect(m.fetch).not.toHaveBeenCalled();
 }finally{vi.unstubAllEnvs();}
},100000);

it('explicit memory request produces original human-review proposal, no remote or persistence',async()=>{
 vi.stubEnv('AE_E5_LAB','1');m.fetch.mockClear();
 try{
  const res=await POST(new Request('http://localhost/api/ai-assistant',{method:'POST',headers:{'Content-Type':'application/json','x-locale':'es'},body:JSON.stringify({message:'Recordá que el proveedor ficticio tiene condiciones de pago mensuales',mode:'chat'})}) as never,{} as never);
  const body=await res.json();expect(res.status).toBe(200);expect(body.memoryProposal).toMatchObject({content:'el proveedor ficticio tiene condiciones de pago mensuales',type:'fact'});expect(body.reply).toContain('no se guardó');expect(m.admin).toHaveBeenCalledWith('fixture-only',['company_admin']);expect(m.fetch).not.toHaveBeenCalled();
 }finally{vi.unstubAllEnvs();}
},100000);