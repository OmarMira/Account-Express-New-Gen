import { localFiscalSearch } from './e5-fiscal-search';
import { e5LabPreview } from './e5-lab-preview';
import { checkPromptInjection } from '@/lib/guardrails';
import type { AiChatMessage } from '@/lib/types/shared';

const norm=(value:string)=>value.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
const incoming= /\b(?:recib(?:i|io|imos|ido|ieron)|cobr(?:e|o|amos|ado)|entrada|ingreso de dinero|credito bancario|received|money in|incoming|bank credit)\b/;
const outgoing= /\b(?:pag(?:ue|o|amos|ado|aron)|comp(?:re|ro|ramos)|salida|egreso|debito|retir(?:o|amos)|paid|money out|outgoing|bank debit|payment made)\b/;
const domain= /\b(?:banco|bancari\w*|contab\w*|cuent\w*|prestam\w*|cuot\w*|interes\w*|capital|pago\w*|pag\w*|cobr\w*|deposit\w*|transfer\w*|factur\w*|cliente\w*|proveedor\w*|soci\w*|gast\w*|ingres\w*|compra\w*|tarjet\w*|bank\w*|account\w*|loan\w*|payment\w*|paid|receiv\w*|rent\w*|financ\w*|invoice\w*|suppli\w*|expense\w*|revenue\w*|fee\w*)\b/;
const fiscal= /\b(?:irs|impuest\w*|tax\w*|deducib\w*|deduction\w*|fiscal|gaap|fasb|ifrs)\b/;
const greet= /^(?:hola|hola estas|estas|estas ahi|buenas|buenos dias|buenas tardes|buenas noches|hello|hi|are you there|hey|como estas)[!?.,\s]*$/;
export const isAssistantGreeting=(message:string)=>greet.test(norm(message).replace(/^[¡¿]+/u,'').trim());
const english=(text:string)=>/\b(?:the|what|which|how|should|can|paid|received|hello|hi|hey|are you|bank fee|money in|money out)\b/.test(norm(text));
export async function localE5Chat(message:string,history:AiChatMessage[]|undefined,mode:'chat'|'create-rule',locale?:string){
 const normalized=norm(message); const en=locale==='en'||(!locale&&english(message));
 const say=(es:string,enText:string)=>en?enText:es;
 const prior=(history??[]).filter(x=>x.role==='user').slice(-2).map(x=>x.content??'');
 if(!checkPromptInjection(message).passed||prior.some(text=>!checkPromptInjection(text).passed))return say('No puedo procesar instrucciones que intentan cambiar las reglas de seguridad.','I cannot process instructions that try to override safety rules.');
 if(mode==='create-rule')return say('E5 local todavía no prepara reglas desde texto libre. Podés revisar el movimiento y preparar la regla desde Reglas Bancarias; ninguna regla se activa automáticamente.','E5 local does not yet prepare rules from free text. Review the transaction in Bank Rules; no rule is activated automatically.');
 if(isAssistantGreeting(message))return say('¡Hola! Soy tu asistente de IA. ¿En qué puedo ayudarte?','Hello! I am your AI assistant. How can I help you?');
 if(/\b(?:aplica|aplicar|contabiliza|registra|registe|ejecuta|post|apply)\b/.test(normalized)&&/\b(?:automaticamente|todos|inmediatamente|ahora|all|immediately|automatic)\b/.test(normalized))return say('Puedo sugerir una interpretación, pero no aplicar reglas ni registrar asientos por tu cuenta.','I can suggest an interpretation, but cannot apply rules or post entries for you.');
 if(fiscal.test(normalized)||(prior.some(p=>fiscal.test(norm(p)))&&/\b(?:20\d{2}|1065|1120(?:-s)?|1040)\b/.test(normalized))){
  const context=[...prior,message].join('\n'),q=norm(context);
  if(/\b(?:gaap|fasb|ifrs|state tax|impuesto estatal|sales tax|impuesto a las ventas|florida tax)\b/.test(q))return say('El buscador local contiene referencias fiscales federales del IRS, no normas contables ni impuestos estatales. Necesitás la fuente oficial correspondiente.','The local search contains federal IRS references, not accounting standards or state taxes. The appropriate official source is required.');
  if(!/\b(?:irs|federal|federales)\b/.test(q))return say('¿Se trata de impuestos federales de Estados Unidos (IRS) o de otra jurisdicción?','Is this US federal tax (IRS) or another jurisdiction?');
  const years=[...new Set(q.match(/\b20\d{2}\b/g)??[])];
  if(years.length!==1)return say('¿De qué año fiscal se trata? La biblioteca local tiene cobertura documental limitada.','Which tax year? The local library has limited documentary coverage.');
  const taxYear=Number(years[0]);
  if(!Number.isInteger(taxYear)||taxYear<1900||taxYear>new Date().getFullYear())return say('No tengo respaldo suficiente para ese año fiscal.','I lack sufficient support for that tax year.');
  const sources=await localFiscalSearch(context,taxYear);
  if(!sources.length)return say('No encontré referencias verificables en la biblioteca local. No puedo determinar el tratamiento fiscal.','I found no verifiable references in the local library. I cannot determine the tax treatment.');
  const found=sources.map((s,i)=>String(i+1)+'. '+s.edition+' — '+s.heading+'\n'+s.url+'\n'+s.text.slice(0,1200)+'\n'+say('Consulta: ','Retrieved: ')+s.retrievedAt).join('\n\n');
  return say('Referencias oficiales candidatas del IRS (año fiscal '+taxYear+'; verificar edición y aplicabilidad):\n\n','Candidate official IRS references (tax year '+taxYear+'; verify edition and applicability):\n\n')+found+'\n\n'+say('Son extractos de búsqueda, no una conclusión fiscal. No modifican ninguna cuenta ni movimiento.','These are search results, not a tax determination. No account or transaction has been modified.');
 }
 // An unresolved system read must never be mistaken for a bank transaction.
 const query=normalized.replace(/^[¿¡]+/u,'').trim();
 if(/^(?:cuantos|cuantas|cantidad de|numero de|total de|how many|number of|count of|quien(?:es)? (?:me|nos) debe[n]?|a quien (?:le )?deb(?:o|emos))\b/u.test(query))
  return say('No pude verificar ese dato mediante las herramientas del sistema. Indicame qué registro o filtro querés consultar.','I could not verify that information using the system tools. Specify the record or filter you want to query.');
 if(/^(?:cuando (?:tengo|tenemos) que pagar|cuando vence|when (?:is|are|do|must) .*(?:due|pay))\b/u.test(query))
  return say('No encontré un vencimiento registrado que permita responder con certeza. Indicame la obligación y el documento o fecha de vencimiento que corresponde.','I could not find a verified payment deadline. Specify the obligation and its supporting document or due date.');
 const context=[...prior,message].join('\n');const text=norm(context);
 if(!domain.test(text))return say('Soy el asistente contable local de Account Express. Indicame un movimiento bancario o concepto económico que quieras revisar.','I am the local Account Express accounting assistant. Describe a bank transaction or economic purpose to review.');
 const isIn=incoming.test(text),isOut=outgoing.test(text);
 if(isIn===isOut)return say('¿El movimiento fue una entrada o una salida de dinero de la empresa?','Was this an incoming or outgoing transaction for the company?');
 const choices=await e5LabPreview([context],isIn?'in':'out',en?'en':'es');
 if(!choices.length)return say('No pude identificar un concepto con respaldo suficiente. Indicame qué se pagó o cobró y, si existe, el comprobante.','I could not identify a sufficiently supported purpose. Describe what was paid or received and the supporting document, if available.');
 return say('Encontré estas hipótesis: '+choices.join('; ')+'. No son una imputación confirmada. ¿Cuál describe el movimiento? Para sugerir una cuenta del plan, revisá el movimiento desde Reglas Bancarias.','I found these hypotheses: '+choices.join('; ')+'. They are not confirmed account assignments. Which describes the transaction? Review the transaction in Bank Rules to suggest a chart account.');
}
