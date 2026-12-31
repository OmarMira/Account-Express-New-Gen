import { resolveAccountGuidance, resolveScopedAccount, type GuidanceAccount } from './entity-account-guidance';
import type { TransactionIntent } from '@/lib/constants/transaction-intent';

// Generic economic categories only. Account IDs/codes and entity names always come from the tenant chart.
const normalize=(text:string)=>text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
type Concept={purpose:string[];captions:string[];direction:'in'|'out';type:string;balance:string;intent:TransactionIntent};
const concepts:Concept[]=[
 {purpose:['loan principal','capital de un prestamo','capital del prestamo'],captions:['loan payable','loans payable','notes payable','loan principal payable','prestamos por pagar','prestamo por pagar','deuda financiera','capital del prestamo'],direction:'out',type:'liability',balance:'credit',intent:'LOAN_PAYMENT'},
 {purpose:['loan interest','intereses de un prestamo','intereses del prestamo'],captions:['interest expense','loan interest expense','gastos por intereses','gastos de intereses','intereses pagados'],direction:'out',type:'expense',balance:'debit',intent:'OPERATING_EXPENSE'},
 {purpose:['bank fee','comision bancaria','comisiones bancarias'],captions:['bank fees','bank charges','bank service charges','comisiones bancarias','gastos bancarios'],direction:'out',type:'expense',balance:'debit',intent:'OPERATING_EXPENSE'},
 {purpose:['credit card balance','saldo de tarjeta','saldo de tarjeta de credito'],captions:['credit card payable','credit cards payable','tarjetas de credito por pagar'],direction:'out',type:'liability',balance:'credit',intent:'CREDIT_CARD_PAYMENT'},
 {purpose:['professional fees','honorarios profesionales'],captions:['professional fees','professional services','honorarios profesionales','servicios profesionales'],direction:'out',type:'expense',balance:'debit',intent:'OPERATING_EXPENSE'},
 {purpose:['business vehicle fuel','combustible de vehiculo comercial'],captions:['fuel expense','vehicle fuel','gastos de combustible','combustible'],direction:'out',type:'expense',balance:'debit',intent:'OPERATING_EXPENSE'},
 {purpose:['inventory for resale','mercaderia para reventa'],captions:['inventory','merchandise inventory','inventario','mercaderias'],direction:'out',type:'asset',balance:'debit',intent:'OTHER'},
 {purpose:['prepaid insurance','seguro por cobertura futura'],captions:['prepaid insurance','seguros pagados por anticipado','seguros anticipados'],direction:'out',type:'asset',balance:'debit',intent:'OTHER'},
 {purpose:['refundable deposit','deposito reembolsable'],captions:['security deposits payable','refundable deposits received','depositos de garantia recibidos','depositos reembolsables recibidos'],direction:'in',type:'liability',balance:'credit',intent:'OTHER'},
 {purpose:['service income','cobro por servicios prestados'],captions:['service income','service revenue','ingresos por servicios','ingresos de servicios'],direction:'in',type:'revenue',balance:'credit',intent:'CUSTOMER_PAYMENT'},
 {purpose:['rent received','cobro de alquiler'],captions:['rent income','rental income','rental revenue','ingresos por alquileres','ingresos por renta'],direction:'in',type:'revenue',balance:'credit',intent:'RENT_PAYMENT'},
];
/** Frequency describes WHEN, not WHAT was paid. Permit only a neutral
 * frequency qualifier at the edges of an otherwise exact confirmed concept.
 * Never strip negation, ownership, quantities or an additional purpose. */
const frequencyQualifier=/^(?:monthly|weekly|quarterly|annual|yearly|recurring|mensual(?:es)?|semanal(?:es)?|trimestral(?:es)?|anual(?:es)?|recurrente(?:s)?)$/;
export function normalizedConfirmedPurpose(answer:string){
 const tokens=normalize(answer).replace(/^(?:es|fue|it is|its|it was) /,'').split(' ');
 while(tokens.length>1&&frequencyQualifier.test(tokens[0]))tokens.shift();
 while(tokens.length>1&&frequencyQualifier.test(tokens[tokens.length-1]))tokens.pop();
 return tokens.join(' ');
}
const answerConcept=(answer:string)=>concepts.find(item=>item.purpose.includes(normalizedConfirmedPurpose(answer)));
/** Semantic evidence is independent of the chart/account lookup. */
export const exactConfirmedPurposeIntent=(answer:string)=>answerConcept(answer)?.intent;
const loanBoth=(text:string)=>/\b(?:capital|principal)\b.*\b(?:interes(?:es)?|interest)\b|\b(?:interes(?:es)?|interest)\b.*\b(?:capital|principal)\b/.test(normalize(text));
export function e5ConfirmedGuidance(input:{answers:string[];samples:string[];accounts:GuidanceAccount[];eligibleIds:ReadonlySet<string>;direction:'in'|'out';locale:'es'|'en';identity:string}){
 const {answers,samples,accounts,eligibleIds,direction,locale,identity}=input;
 const spanish=locale==='es';
 const distinct=[...new Set(answers.map(answerConcept).filter((item):item is Concept=>Boolean(item)))];
 // A payment containing several parts must never be mapped to one account for its total.
 if(direction==='out' && [...answers,...samples].some(loanBoth)) return {kind:'split' as const,reason:spanish?'La cuota incluye capital e intereses. Necesitás el desglose del financiador antes de elegir las cuentas; no corresponde imputar todo a una sola.':'The installment includes principal and interest. Review the lender breakdown before choosing the accounts; the whole amount does not belong to one account.'};
 if(distinct.length!==1||distinct[0].direction!==direction)return null;
 const c=distinct[0];const evidence=answers.find(a=>answerConcept(a)===c)!;
 // Match the chart's captions, not IDs, with exact bilingual category labels; a
 // generic category is never enough to reuse a named subaccount for another party.
 const matches=accounts.filter(a=>eligibleIds.has(a.id) && a.isActive!==false && a.accountType===c.type && a.normalBalance===c.balance &&
   !accounts.some(child=>child.parentId===a.id) && a.name.split(' / ').some(name=>{
     const parts=name.split('\u00b7').map(normalize).filter(Boolean);
     return c.captions.includes(parts[0])&&parts.slice(1).every(scope=>normalize(identity)===scope);
   }) && !resolveScopedAccount(a,accounts,[identity,...samples,evidence]).scopeMismatch);
 if(matches.length!==1)return null;
 const reason=spanish?'El concepto que confirmaste coincide con una cuenta compatible de tu plan. Revisala antes de asignar.':'Your confirmed purpose matches a compatible account in your chart. Review it before assigning.';
 const guidance=resolveAccountGuidance({accountCode:matches[0].code,intent:c.intent,evidence,accountReason:reason,needsClarification:false},accounts,samples,direction==='in'?{creditPct:1,debitPct:0}:{creditPct:0,debitPct:1},locale,evidence,[identity]);
 if(guidance.needsClarification||guidance.scopeMismatch||guidance.account?.id!==matches[0].id)return null;
 return {kind:'suggestion' as const,guidance};
}
