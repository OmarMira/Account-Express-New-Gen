import { spawn } from 'node:child_process';
import { toCents } from '@/lib/money';

// Laboratory only: E5 returns concept hypotheses, never a GL code or a write command.
const LABELS: Record<string, readonly [string, string]> = {
  loan_principal: ['capital de un prestamo', 'loan principal'], loan_interest: ['intereses de un prestamo', 'loan interest'],
  card_payable: ['saldo de tarjeta', 'credit card balance'], bank_fee: ['comision bancaria', 'bank fee'],
  purchase_asset: ['compra de un activo', 'asset purchase'], professional_fee: ['honorarios profesionales', 'professional fees'],
  work_materials: ['materiales para un trabajo', 'work materials'], supplier_advance: ['anticipo a proveedor', 'supplier advance'],
  rental_income: ['cobro de alquiler', 'rent received'], refundable_deposit: ['deposito reembolsable', 'refundable deposit'],
  unearned_rent: ['alquiler cobrado por anticipado', 'rent collected in advance'], receivable_collection: ['cobro de una cuenta pendiente', 'receivable collection'],
  partner_contribution: ['aporte de capital de socio', 'member capital contribution'], partner_loan: ['prestamo recibido de socio', 'member loan received'],
  related_loan: ['prestamo a empresa relacionada', 'loan to a related company'], transfer_own: ['transferencia entre cuentas propias', 'transfer between own accounts'],
  service_income: ['cobro por servicios prestados', 'service income'], inventory_asset: ['mercaderia para reventa', 'inventory for resale'],
  vehicle_fuel: ['combustible de vehiculo comercial', 'business vehicle fuel'], loan_received: ['prestamo recibido', 'loan received'],
  owner_draw: ['retiro personal de socio', 'owner draw'], due_to_owner: ['cancelacion de deuda con socio', 'repayment of amount due to owner'],
  payroll_payable: ['pago de nomina registrada', 'settlement of accrued payroll'], prepaid_insurance: ['seguro por cobertura futura', 'prepaid insurance'],
  sales_return: ['devolucion de una venta', 'sales return'],
};
type Part={label:string;cents:number;quote:string};
type Detailed={hypotheses:string[];parts:Part[]};
const empty=():Detailed=>({hypotheses:[],parts:[]});
// Share the same literal-money criterion with the deterministic clarification
// route; a bank reference or date is not a verifiable split amount.
const monetaryLiterals=(text:string)=>[...text.matchAll(/\$\s*(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?(?!\d|[.,]\d)/g)];
export const hasLiteralAmountEvidence=(text:string)=>monetaryLiterals(text).length>0;
export function parseE5PreviewRows(rows:unknown[],texts:string[],locale:'es'|'en',trustedCents?:number):Detailed{
 if(rows.length!==texts.length||!rows.length)return empty();
 const valid=rows.map(row=>{
  const x=row as {status?:unknown;hypotheses?:unknown;alternatives?:unknown;reason?:unknown};
  if(x?.status!=='review'||x.reason==='conflicting_or_untrusted_evidence')return [];
  const filter=(v:unknown)=>Array.isArray(v)?v.filter((t):t is string=>typeof t==='string'&&Object.hasOwn(LABELS,t)):[];
  const primary=filter(x.hypotheses);return (primary.length?primary:filter(x.alternatives)).slice(0,3);
 });
 const common=valid[0].filter(label=>valid.every(list=>list.includes(label))).slice(0,3);
 const lang=locale==='es'?0:1;
 const hypotheses=common.map(label=>LABELS[label][lang]);
 const parts:Part[]=[];
 if(rows.length===1&&Number.isSafeInteger(trustedCents)&&trustedCents!>0){
  const row=rows[0] as {reason?:unknown;extraction?:{status?:unknown;write?:unknown;parts?:unknown}};
  const raw=row?.extraction;
  if(row?.reason!=='conflicting_or_untrusted_evidence'&&raw?.status==='candidate'&&raw.write===false&&Array.isArray(raw.parts)&&raw.parts.length>=2&&raw.parts.length<=5){
   const seen=new Set<string>();let sum=0;
   for(const item of raw.parts){
    const {purpose,cents,quote}=item??{};
    if(typeof purpose!=='string'||!Object.hasOwn(LABELS,purpose)||seen.has(purpose)||!Number.isSafeInteger(cents)||cents<=0||typeof quote!=='string'||!quote||!texts[0].includes(quote))return {hypotheses,parts:[]};
    const literal=monetaryLiterals(quote).some(m=>{try{return toCents(m[0].replace(/[$,\s]/g,''))===cents}catch{return false}});
    if(!literal)return {hypotheses,parts:[]};
    seen.add(purpose);sum+=cents;if(!Number.isSafeInteger(sum))return {hypotheses,parts:[]};
    parts.push({label:LABELS[purpose][lang],cents,quote});
   }
   if(sum!==trustedCents)return {hypotheses,parts:[]};
  }
 }
 return {hypotheses,parts};
}
export async function e5LabPreviewDetailed(texts:string[],direction:'in'|'out',locale:'es'|'en',trustedCents?:number):Promise<Detailed>{
 if(process.env.AI_DISABLED?.trim()==='1')return empty();
 const python=process.env.AE_E5_LAB_PYTHON,worker=process.env.AE_E5_LAB_WORKER;
 const unique=[...new Set(texts.map(t=>t.trim()).filter(Boolean))];
 if(!python||!worker||!unique.length||unique.length>12||unique.some(t=>t.length>3000))return empty();
 const trusted=unique.length===1&&Number.isSafeInteger(trustedCents)&&trustedCents!>0?trustedCents:undefined;
 return new Promise(resolve=>{
  const env={...Object.fromEntries(Object.entries(process.env).filter(([key])=>['systemroot','windir','path','pathext','temp','tmp','userprofile','localappdata','appdata','homedrive','homepath','comspec','processor_architecture','number_of_processors','virtual_env'].includes(key.toLowerCase()))),NODE_ENV:process.env.NODE_ENV,HF_HUB_OFFLINE:'1',TRANSFORMERS_OFFLINE:'1',PYTHONUTF8:'1'};
  const child=spawn(python,[worker],{windowsHide:true,stdio:['pipe','pipe','ignore'],env});
  let buffer='',settled=false;
  const finish=(result:Detailed)=>{if(settled)return;settled=true;clearTimeout(timer);resolve(result)};
  const timer=setTimeout(()=>{child.kill();finish(empty())},45000);
  child.on('error',()=>finish(empty()));child.stdin.on('error',()=>finish(empty()));child.stdout.setEncoding('utf8');
  child.stdout.on('data',(chunk:string)=>{buffer+=chunk;if(buffer.length>40000){child.kill();finish(empty())}});
  child.on('close',code=>{if(code!==0)return finish(empty());try{finish(parseE5PreviewRows(buffer.trim().split(/\r?\n/).map(line=>JSON.parse(line)),unique,locale,trusted))}catch{finish(empty())}});
  child.stdin.end(unique.map(text=>JSON.stringify({text,direction,...(trusted===undefined?{}:{cents:trusted})})).join('\n')+'\n','utf8');
 });
}
export async function e5LabPreview(texts:string[],direction:'in'|'out',locale:'es'|'en'):Promise<string[]>{
 return (await e5LabPreviewDetailed(texts,direction,locale)).hypotheses;
}