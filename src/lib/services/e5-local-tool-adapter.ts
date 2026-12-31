import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { Prisma } from '@prisma/client';
import { toCents, fromCents } from '@/lib/money';
import { checkPromptInjection } from '@/lib/guardrails';
import { ROLE_LABELS, UI_ROLES } from '@/lib/constants/entity-roles';
import { matchStructureCategory, type StructureCategorySummary } from '@/lib/company-structure-projection';
type Decision={route:string;score:number;margin:number;reason?:string};
type Execute=(name:string,args:Record<string,unknown>)=>Promise<unknown>;
const countFields:Record<string,readonly [string,string]>={rules_count:['totalRules','reglas registradas'],bank_accounts_count:['totalBankAccounts','cuentas bancarias registradas'],gl_accounts_count:['totalGlAccounts','cuentas contables registradas'],transaction_count:['totalTransactions','movimientos bancarios registrados']};
const permittedLists=new Set(['get_bank_transactions','get_bank_rules','get_bank_accounts','get_gl_accounts','get_entity_contexts','get_journal_entries','get_fiscal_periods','get_reconciliation_periods','get_bank_statements','get_users','get_audit_logs']);
const allowedKeys=new Set(['name','accountName','bankName','code','description','pattern','role','status','isActive','balance','currency','bankAccount','date','startDate','endDate','isClosed','conditionType','conditionValue','transactionDirection','glAccount','priority','action','entityType','createdAt','totalAmount','openingBalance','closingBalance','difference','amount','isReconciled','accountType','normalBalance','isLocked','totalCredits','totalDebits','format','statementBalance','bookBalance','startedAt','completedAt','transactionCount','companyRole','entity','source','account','debit','credit']);
type Pending={text:string;resolve:(v:Decision|null)=>void};
let worker:ChildProcessWithoutNullStreams|null=null,active:Pending|null=null,buffer='',queue:Pending[]=[];
let idle:ReturnType<typeof setTimeout>|undefined,timer:ReturnType<typeof setTimeout>|undefined;
function clearIdle(){if(idle)clearTimeout(idle);idle=undefined}
function closeWorker(){clearIdle();if(timer)clearTimeout(timer);timer=undefined;const child=worker;worker=null;buffer='';if(child)child.kill();if(active){active.resolve(null);active=null;}for(const item of queue)item.resolve(null);queue=[];}
function advance(){
 clearIdle();if(active)return;
 if(!queue.length){if(worker)idle=setTimeout(closeWorker,process.env.NODE_ENV==='test'?1000:60000);return}
 if(!worker){
  const py=process.env.AE_E5_LAB_PYTHON,script=process.env.AE_E5_LAB_TOOL_ROUTER;
  if(!py||!script){closeWorker();return}
  const child=spawn(py,[script,'query'],{windowsHide:true,stdio:['pipe','pipe','pipe'],env:{...Object.fromEntries(Object.entries(process.env).filter(([key])=>['systemroot','windir','path','pathext','temp','tmp','userprofile','localappdata','appdata','homedrive','homepath','comspec','processor_architecture','number_of_processors','virtual_env'].includes(key.toLowerCase()))),NODE_ENV:process.env.NODE_ENV,HF_HUB_OFFLINE:'1',TRANSFORMERS_OFFLINE:'1',PYTHONUTF8:'1'}});
  worker=child;child.stderr.resume();child.on('error',()=>{if(worker===child)closeWorker()});child.stdin.on('error',()=>{if(worker===child)closeWorker()});child.on('close',()=>{if(worker===child)closeWorker()});
  child.stdout.setEncoding('utf8');child.stdout.on('data',(chunk:string)=>{
   if(worker!==child)return;buffer+=chunk;if(buffer.length>12000){closeWorker();return}
   const end=buffer.indexOf('\n');if(end<0)return;const line=buffer.slice(0,end).trim();buffer=buffer.slice(end+1);
   if(!active){closeWorker();return}
   const item=active;active=null;if(timer)clearTimeout(timer);timer=undefined;
   try{const r=JSON.parse(line);item.resolve(typeof r.route==='string'&&Number.isFinite(r.score)&&Number.isFinite(r.margin)?r:null)}catch{item.resolve(null);closeWorker();return}
   advance();
  });
 }
 active=queue.shift()!;timer=setTimeout(closeWorker,45000);worker.stdin.write(JSON.stringify({text:active.text})+'\n','utf8');
}
export async function routeLocalTool(text:string):Promise<Decision|null>{
 if(!process.env.AE_E5_LAB_PYTHON||!process.env.AE_E5_LAB_TOOL_ROUTER||!text.trim()||text.length>3000||queue.length>=8)return null;
 return new Promise(resolve=>{queue.push({text,resolve});advance()});
}
const plain=(text:string)=>text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
export function localReadFilters(text:string,tool:string):{args:Record<string,unknown>;clarify?:string}{
 const literalPattern=/["“”]([^"“”]{1,150})["“”]/g;
 const quoted=[...text.matchAll(literalPattern)].map(x=>x[1]);
 const intent=text.replace(literalPattern,'');
 const normal=plain(intent);const args:Record<string,unknown>={};
 const dates=[...intent.matchAll(/\b(20\d{2}-\d{2}-\d{2})\b/g)].map(m=>m[1]);
 const validDate=(d:string)=>{try{return new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d}catch{return false}};
 const temporal=/\b(?:desde|hasta|during|from|through|last month|este mes|mes pasado|enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre|lunes|martes|miercoles|jueves|viernes|sabado|domingo|entre fechas|entre dias|between dates)\b/.test(normal)||/\b20\d{2}\b/.test(normal);
 if(temporal){
  if(!['get_bank_transactions','get_transaction_stats','get_journal_entries'].includes(tool))return {args,clarify:'Esa consulta no admite todavía el filtro temporal. ¿Querés el total sin filtrar?'};
  if(dates.length===2&&dates.every(validDate)&&dates[0]<=dates[1]){args.startDate=dates[0];args.endDate=dates[1]}
  else if(dates.length===1&&validDate(dates[0])&&/\b(?:desde|from)\b/.test(normal))args.startDate=dates[0];
  else if(dates.length===1&&validDate(dates[0])&&/\b(?:hasta|through|until)\b/.test(normal))args.endDate=dates[0];
  else return {args,clarify:'¿Qué intervalo exacto querés consultar? Indicame las fechas de inicio y fin.'};
 }
 if(quoted.length===1&&['get_bank_transactions','get_transaction_stats'].includes(tool))args.description=quoted[0];
 else if(quoted.length===1&&tool==='get_entity_contexts'){if(/\b(?:rol|role)\b/.test(normal))args.role=quoted[0];else args.search=quoted[0]}
 else if(quoted.length>0)return {args,clarify:'¿Qué descripción exacta querés usar como filtro?'};
 if(tool==='get_journal_entries'){
  const draft=/\b(?:borradores?|draft|drafts)\b/.test(normal),posted=/\b(?:contabilizad[oa]s?|confirmad[oa]s?|posted)\b/.test(normal);
  if(draft&&posted)return {args,clarify:'¿Querés asientos en borrador o contabilizados?'};
  if(draft)args.status='draft';if(posted)args.status='posted';
 }
 const limit=normal.match(/\b(?:ultim[oa]s?|primer[oa]s?|last|first|limit|limite)\s+(\d{1,3})\b/);
 if(limit){const n=Number(limit[1]);if(!['get_bank_transactions','get_journal_entries','get_audit_logs'].includes(tool)||n<1||n>100)return {args,clarify:'Indicame un límite de uno a cien para una consulta compatible.'};args.limit=n;}
 if(/\b(?:no conciliad[oa]s?|sin conciliar|unreconciled)\b/.test(normal)){if(tool!=='get_bank_transactions')return {args,clarify:'¿Querés el listado de movimientos no conciliados?'};args.isReconciled=false}
 else if(/\b(?:conciliad[oa]s?|reconciled)\b/.test(normal)){if(tool==='get_bank_transactions')args.isReconciled=true;}
 const extrema=tool==='get_transaction_stats'&&/\b(?:maximo|minimo|mayor importe|mayor monto|importe mas alto|monto mas alto|menor importe|menor monto|importe mas bajo|monto mas bajo|maximum|minimum|highest amount|lowest amount|largest amount|smallest amount)\b/.test(normal);
 if((/\b(?:mayor(?:es)?|menor(?:es)?|superior(?:es)?|inferior(?:es)?|more than|less than|mas de|menos de)\b/.test(normal)&&(!extrema||/\b(?:mayor(?:es)? (?:a|que|de)|menor(?:es)? (?:a|que|de)|superior(?:es)? a|inferior(?:es)? a|more than|less than|mas de|menos de)\s*\$?\s*\d/.test(normal)))||/\$\s*\d/.test(intent)){
  if(!['get_bank_transactions','get_transaction_stats'].includes(tool))return {args,clarify:'¿Querés filtrar el listado por importe? Indicame el intervalo firmado.'};
  const m=normal.match(/\b(?:mayor(?:es)? (?:a|que|de)|superior(?:es)? a|more than|mas de)\s*\$?\s*(-?\d+(?:\.\d{1,2})?)/);const x=normal.match(/\b(?:menor(?:es)? (?:a|que|de)|inferior(?:es)? a|less than|menos de)\s*\$?\s*(-?\d+(?:\.\d{1,2})?)/);
  if(!m&&!x)return {args,clarify:'¿Qué importe mínimo o máximo querés usar?'};
  try{
   // Executor uses inclusive bounds. Strict natural-language operators
   // exclude the boundary by exactly one cent; never widen the range.
   if(m)args.minAmount=fromCents(toCents(m[1])+1);
   if(x)args.maxAmount=fromCents(toCents(x[1])-1);
  }catch{return {args:{},clarify:'El importe indicado no es válido para el filtro.'}}
  if(args.minAmount!==undefined&&args.maxAmount!==undefined&&Number(args.minAmount)>Number(args.maxAmount))return {args:{},clarify:'El importe mínimo supera el máximo.'};
 }
 return {args};
}
/** Resolve only explicit count questions against the existing entity-role contract.
 * This is a read operation, not a guessed accounting interpretation.
 */
export function structureCountTarget(message:string):string|null {
 const q=plain(message).trim().replace(/^[¿¡]+|[?!.,]+$/gu,'').trim();
 const match=q.match(/^(?:cuant[oa]s|cantidad de|numero de|total de|how many|count of|number of)\s+(?:de\s+)?(.+?)(?:\s+(?:tiene (?:el sistema|la empresa|esta empresa|mi empresa|nuestra empresa)|(?:tengo|tenemos)(?: (?:registrad[oa]s|en (?:el sistema|la empresa|mi empresa|nuestra empresa)))?|hay(?: (?:en (?:el sistema|la empresa|esta empresa|mi empresa|nuestra empresa)|registrad[oa]s))?|registrad[oa]s(?: en (?:el sistema|la empresa|mi empresa|nuestra empresa))?|de (?:la empresa|esta empresa|el sistema)|are (?:registered|in the system)|in (?:the system|the company)|does (?:the system|the company) have))?$/u);
 if(!match)return null;
 return match[1].trim();
}
export function entityRoleCountIntent(message:string):{role:string;label:string}|null {
 const term=structureCountTarget(message); if(!term)return null;
 const englishRoles:Partial<Record<(typeof UI_ROLES)[number],string[]>>={
  CLIENTE:['customer','customers','client','clients'],PROVEEDOR:['vendor','vendors','supplier','suppliers'],SOCIO:['partner','partners'],INQUILINO:['tenant','tenants'],EMPLEADO:['employee','employees'],
 };
 for(const role of UI_ROLES){
  const label=plain(ROLE_LABELS[role]);
  const plural=label+(/[aeiou]$/u.test(label)?'s':'es');
  if([label,plural,...(englishRoles[role]??[])].includes(term))return {role,label:ROLE_LABELS[role]};
 }
 return null;
}
/** Parse an explicitly stated whole-number amount; no inferred monetary value. */
export function explicitAmount(text:string):number|null {
 const q=plain(text).trim().replace(/^(?:usd\s+|\$\s*)/,'').replace(/\s+(?:dolares|dollars|usd)$/,'');
 if(/^-?\d+(?:\.\d{1,2})?$/.test(q)){try{return toCents(q)}catch{return null}}
 if(/^-?\d{1,3}(?:[.,]\d{3})+$/.test(q)){try{return toCents(q.replace(/[.,]/g,''))}catch{return null}}
 const vocab:Record<string,number>={uno:1,un:1,una:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10,once:11,doce:12,trece:13,catorce:14,quince:15,dieciseis:16,diecisiete:17,dieciocho:18,diecinueve:19,veinte:20,treinta:30,cuarenta:40,cincuenta:50,sesenta:60,setenta:70,ochenta:80,noventa:90,cien:100};
 const match=q.match(/^(?:(\d{1,3}|[a-z]+(?: y [a-z]+)?)\s+)?mil$/);
 const group=match?match[1]??'uno':q;
 const single=(word:string)=>/^\d{1,3}$/.test(word)?Number(word):vocab[word];
 const parts=group.split(' y ');
 const first=single(parts[0]);const second=parts.length===2?single(parts[1]):0;
 if(first===undefined||second===undefined||parts.length>2||(parts.length===2&&(first<30||first>90||first%10!==0||second<1||second>9)))return null;
 try{return toCents(String((first+second)*(match?1000:1)))}catch{return null}
}

export function transactionCountIntent(message:string):{args:Record<string,unknown>;clarify?:string}|null{
 const q=plain(message).trim().replace(/^[¿¡]+|[?!.,]+$/gu,'').trim();
 const match=q.match(/^(?:cuantas|cuantos|cantidad de|numero de|total de|how many|count of|number of)\s+(?:movimientos(?: bancarios)?|transacciones(?: bancarias)?|operaciones(?: bancarias)?|transactions|bank transactions)(?:\s+(.+))?$/);
 if(!match)return null;
 const rest=(match[1]??'').replace(/\s+(?:hay|tiene (?:el sistema|la empresa|mi empresa|nuestra empresa)|tengo|tenemos|in the system)$/,'').trim();
 if(!rest||/^(?:hay|tiene (?:el sistema|la empresa|mi empresa|nuestra empresa)|tengo|tenemos|in the system|registrad[oa]s)$/.test(rest))return {args:{}};
 const threshold=rest.match(/^(mayor(?:es)? (?:a|que|de)|superior(?:es)? a|mas de|menor(?:es)? (?:a|que|de)|inferior(?:es)? a|menos de|greater than|more than|less than)\s+(.+)$/);
 if(!threshold)return null; // other filters continue through the existing selector.
 const cents=explicitAmount(threshold[2]);
 if(cents===null)return {args:{},clarify:'Indicame el importe exacto del filtro, sin otros datos ambiguos.'};
 const lower=/^(?:mayor|superior|mas|greater|more)/.test(threshold[1]);
 try{return {args:lower?{minAmount:fromCents(cents+1)}:{maxAmount:fromCents(cents-1)}}}catch{return {args:{},clarify:'El importe indicado no es válido.'}}
}
/** Match the name exactly through the existing company-scoped stats executor. */
export function transactionRuleCountIntent(message:string):string|null {
 const q=message.trim().replace(/^[¿¡]+|[?!]+$/gu,'').trim();
 const match=q.match(/^(?:cu[aá]nt[oa]s|cantidad de|n[uú]mero de|total de|how many)\s+(?:transacciones|movimientos(?: bancarios)?|operaciones(?: bancarias)?|transactions)\s+(?:tiene (?:la )?regla|(?:asociad[oa]s|asignad[oa]s|vinculad[oa]s) a (?:la )?regla|de (?:la )?regla|matched (?:to|by) rule|for rule)\s+(.+)$/iu);
 if(!match)return null;
 const raw=match[1].trim(),name=raw.replace(/^["“”]|["“”]$/gu,'').trim();
 return name.length>0&&name.length<=150?name:null;
}
export function obligationIntent(message:string):'payable'|'receivable'|null {
 const q=plain(message).trim().replace(/^[¿¡]+|[?!.,]+$/gu,'').trim();
 // Only unqualified balance inquiries. Dates, named counterparties and payment
 // deadlines need further evidence rather than being silently dropped.
 if(/^(?:a quien (?:le )?deb(?:o|emos)|cuanta (?:plata|dinero) (?:estoy debiendo|debemos|debo)|cuanto (?:debo|debemos|adeudo)|cuanto tengo que pagar|(?:mis |las )?cuentas por pagar|(?:mostrar|mostrame|dame|listar|ver|total de) (?:las )?(?:cuentas por pagar|pasivos)|who do (?:i|we) owe|how much do (?:i|we) owe|accounts payable)$/u.test(q))return 'payable';
 if(/^(?:quien (?:me|nos) debe|a quien (?:le )?tengo que cobrar|quienes (?:me|nos) deben|cuanta (?:plata|dinero) (?:me|nos) deben|cuanto (?:me|nos) deben|(?:mis |las )?cuentas por cobrar|(?:mostrar|mostrame|dame|listar|ver|total de) (?:las )?cuentas por cobrar|who owes (?:me|us)|how much are we owed|accounts receivable)$/u.test(q))return 'receivable';
 return null;
}
export async function dispatchLocalTool(message:string,execute:Execute,router=routeLocalTool,guide?:(route:string)=>string|null):Promise<string|null>{
 if(!checkPromptInjection(message).passed)return 'No puedo procesar instrucciones que intentan cambiar las reglas de seguridad.';
 const obligation=obligationIntent(message);
 if(obligation){
  const result=await execute('get_account_obligations',{direction:obligation}) as {accountCoverage?:number;total?:number;asOf?:string;accounts?:Array<{code:string;name:string;balance:number}>}|null;
  if(!result||typeof result.total!=='number'||!Array.isArray(result.accounts)||typeof result.accountCoverage!=='number')return 'No pude verificar los saldos contabilizados de la empresa.';
  const label=obligation==='payable'?'Saldos acreedores positivos de pasivos contabilizados':'Saldos deudores positivos de cuentas por cobrar contabilizadas';
  if(!result.accountCoverage)return 'No hay cuentas identificadas en el plan activo para esa consulta. No puedo determinar obligaciones sin cuentas y registros que las respalden.';
  const rows=result.accounts.slice(0,30).map(a=>'['+a.code+' '+a.name+'](/accounts?code='+encodeURIComponent(a.code)+'): '+a.balance.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}));
  return label+' al '+String(result.asOf)+': '+result.total.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+'.'+(rows.length?'\n'+rows.join('\n'):' No hay saldos positivos registrados.')+(result.accounts.length>30?'\nSe muestran las primeras 30 cuentas; el total incluye todas.':'')+'\nSon saldos del libro diario contabilizado en cuentas activas; no acreditan por sí solos quién debe pagar ni la fecha de vencimiento. Los movimientos o facturas no contabilizados no están incluidos.';
 }

 const ruleName=transactionRuleCountIntent(message);
 if(ruleName){
  const raw=await execute('get_rule_activity',{ruleName}) as {status?:string;rules?:Array<{name:string;matchCount:number;assignedCount:number}>}|null;
  if(raw?.status==='not_found')return 'No encontré una regla con ese nombre exacto en la empresa activa.';
  if(raw?.status==='ambiguous')return 'Hay más de una regla con ese nombre. Indicame cuál querés consultar.';
  if(raw?.status!=='ok'||raw.rules?.length!==1)return 'No pude comprobar la actividad de esa regla.';
  const rule=raw.rules[0];
  return 'La regla "'+rule.name+'" tiene '+rule.matchCount+' coincidencias según la pantalla de Reglas Bancarias y '+rule.assignedCount+' movimientos ya asociados.';
 }
 const transactionCount=transactionCountIntent(message);
 if(transactionCount){
  if(transactionCount.clarify)return transactionCount.clarify;
  const raw=await execute('get_transaction_stats',transactionCount.args) as Record<string,unknown>|null;
  const n=raw?.totalCount;
  return typeof n==='number'&&Number.isSafeInteger(n)&&n>=0?'Hay '+n+(n===1?' movimiento bancario':' movimientos bancarios')+(Object.keys(transactionCount.args).length?' con el filtro de importe firmado solicitado':' registrados')+' en la empresa activa.':'No pude comprobar la cantidad de movimientos.';
 }
 const target=structureCountTarget(message);
 if(target){
  const role=entityRoleCountIntent(message);
  // The financial record families are handled by the original query contract;
  // do not reinterpret them as a category merely because a label contains a word.
  const reserved=/\b(?:reglas?|rules?|movimientos?|transacciones?|operaciones?|asientos?|journal|cuentas?|accounts?|periodos?|periods?|extractos?|statements?|usuarios?|users?|conciliaciones?|audit|auditoria)\b/u.test(target);
  if(role||!reserved){
   const result=await execute('get_company_structure',{}) as {totalEntities?:number;categories?:StructureCategorySummary[]}|null;
   if(!result||!Array.isArray(result.categories)){
    if(role)return 'No pude consultar la estructura empresarial.';
   }else{
    if(/^(?:entidades|relaciones confirmadas|confirmed entities|business entities)$/u.test(target)&&typeof result.totalEntities==='number')return 'Hay '+result.totalEntities+' entidades confirmadas en la estructura de la empresa activa.';
    const match=matchStructureCategory(result.categories,target,role?.role);
    if(match.kind==='matched'){
     const {group}=match;
     return 'En la estructura de la empresa activa, la categoría "'+group.label+'" tiene '+group.count+(group.count===1?' entidad confirmada.':' entidades confirmadas.');
    }
    if(match.kind==='no_registered_role')return 'En la estructura de la empresa activa no hay entidades confirmadas en la categoría '+role?.label+'.';
    if(match.kind==='ambiguous')return 'Hay varias categorías posibles: '+match.groups.map(g=>g.label).join('; ')+'. ¿Cuál querés consultar?';
   }
  }
 }
 // Reject write operations: routing a read is not authorization for a write.
 const decision=await router(message);
 if(!decision)return null;
 const {route,score,margin}=decision;
 // Instructional help has no operation authority and is rendered from the
 // active company's capability catalog, not invented by the model.
 if(route.startsWith('guide_')){
  if(score<.82||(margin<.006&&decision.reason!=='instructional_request'))return null;
  return guide?.(route)??null;
 }
 if(route==='transaction_interpretation'||route==='unsupported')return null;
 if(score<.82||margin<.006)return 'No pude identificar con certeza qué información del sistema querés consultar. ¿Podés precisar el dato?';
 if(route==='fiscal_deadline'&&/\b(?:1065|1120(?:-s)?|1040|941|940|1099)\b/i.test(message)&&/\b20\d{2}\b/.test(message))return null;
 if(route==='fiscal_deadline')return '¿Qué declaración federal o formulario del IRS querés presentar y de qué año fiscal? El vencimiento depende de eso y de la clasificación tributaria.';
 if(route==='fiscal_reference')return null; // Separate year-aware document tool; not an invented answer.
 if(route==='rules_count'||route==='rules_active_count'){
  const words=plain(message);
  const inactive=/\b(?:inactiv[ao]s?|deshabilitad[ao]s?|no (?:estan |se encuentran )?(?:activ[ao]s?|activad[ao]s?|habilitad[ao]s?|vigentes?)|inactive|disabled)\b/.test(words);
  const all=/\b(?:total|todas?|incluid[ao]s?|incluso|aunque|including|all)\b/.test(words);
  if(inactive&&!all){
   const total=await execute('get_company_summary',{}) as Record<string,unknown>|null;
   const active=await execute('get_bank_rules',{});
   const n=total?.totalRules;
   if(typeof n!=='number'||!Number.isSafeInteger(n)||!Array.isArray(active)||active.length>n)return 'No pude comprobar las reglas inactivas de la empresa.';
   return 'Hay '+(n-active.length)+' reglas bancarias inactivas en la empresa activa.';
  }
 }
 if(Object.hasOwn(countFields,route)){
  const filters=localReadFilters(message,route==='transaction_count'?'get_transaction_stats':'get_company_summary');if(filters.clarify)return filters.clarify;if(route==='transaction_count'&&Object.keys(filters.args).length){const raw=await execute('get_transaction_stats',filters.args) as Record<string,unknown>;return typeof raw?.totalCount==='number'?'Hay '+raw.totalCount+' movimientos en el filtro solicitado.':'No pude obtener los movimientos del filtro solicitado.';}
  const raw=await execute('get_company_summary',{}) as Record<string,unknown>|null;
  const [field,label]=countFields[route];const n=raw?.[field];
  return typeof n==='number'&&Number.isSafeInteger(n)&&n>=0?'Hay '+n+' '+label+' en la empresa activa.':'No pude obtener el dato de la empresa activa.';
 }
 if(route==='rules_active_count'){
  const rows=await execute('get_bank_rules',{});
  return Array.isArray(rows)?'Hay '+rows.length+' reglas bancarias activas en la empresa activa.':'No pude obtener las reglas activas.';
 }
 if(route==='get_company_summary'){
  const raw=await execute(route,{}) as Record<string,unknown>|null;
  if(!raw||Object.hasOwn(raw,'error'))return 'No pude obtener el resumen de la empresa activa.';
  return 'Empresa activa: '+String(raw.companyName??'No disponible')+'.\n'+Object.values(countFields).map(([f,l])=>typeof raw[f]==='number'?String(raw[f])+' '+l:'Sin dato de '+l).join('\n');
 }
 if(route==='get_transaction_stats'){const f=localReadFilters(message,route);if(f.clarify)return f.clarify;const raw=await execute(route,f.args) as Record<string,unknown>;if(typeof raw?.totalCount!=='number'||typeof raw?.sumOfAmounts!=='number')return 'No pude obtener las estadísticas.';if(raw.totalCount===0)return 'No hay movimientos para la consulta solicitada.';
 const q=plain(message.replace(/["“”][^"“”]+["“”]/g,''));
 const high=/\b(?:maximo|mayor importe|mayor monto|importe mas alto|monto mas alto|maximum|highest amount|largest amount)\b/.test(q);
 const low=/\b(?:minimo|menor importe|menor monto|importe mas bajo|monto mas bajo|minimum|lowest amount|smallest amount)\b/.test(q);
 if(high&&!low&&typeof raw.maxAmount==='number')return 'El mayor importe firmado de los movimientos consultados es '+raw.maxAmount+'.';
 if(low&&!high&&typeof raw.minAmount==='number')return 'El menor importe firmado de los movimientos consultados es '+raw.minAmount+'.';
 return 'Movimientos: '+raw.totalCount+'; neto: '+raw.sumOfAmounts+'; promedio: '+String(raw.averageAmount??'N/D')+'; mínimo: '+String(raw.minAmount??'N/D')+'; máximo: '+String(raw.maxAmount??'N/D')+'; conciliados: '+String(raw.reconciledCount??'N/D')+'; sin conciliar: '+String(raw.unreconciledCount??'N/D')+'.';}
 if(permittedLists.has(route)){
  const filters=localReadFilters(message,route);if(filters.clarify)return filters.clarify;const rows=await execute(route,filters.args);
  if(!Array.isArray(rows))return 'No pude obtener la consulta solicitada de la empresa activa.';
  if(!rows.length)return 'No hay resultados para la consulta solicitada.';
  const format=(row:unknown,keys=allowedKeys)=>Object.entries((row??{}) as Record<string,unknown>).filter(([k])=>keys.has(k)).flatMap(([k,v])=>{if(typeof v==='string'||typeof v==='number'||typeof v==='boolean')return [k+': '+String(v)];if(v instanceof Date)return [k+': '+v.toISOString()];if(Prisma.Decimal?.isDecimal(v))return [k+': '+String(v)];return []}).join(' · ');
  const visible=rows.slice(0,20).map(row=>{
   const main=format(row);
   if(route!=='get_journal_entries'||!Array.isArray(row?.lines))return main;
   const lines=row.lines.slice(0,100).map((line:unknown)=>format(line,new Set(['account','debit','credit','description'])));
   return main+'\n'+lines.join('\n')+(row.lines.length>100?'\nSe muestran las primeras 100 líneas.':'');
  });
 return 'Resultados de la herramienta solicitada ('+rows.length+' devueltos; se muestran hasta 20):\n'+visible.join('\n');
 }
 return null;
}
