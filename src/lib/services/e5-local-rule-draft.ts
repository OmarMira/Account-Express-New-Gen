import { checkPromptInjection } from '@/lib/guardrails';
type Account={code:string;name:string;accountType?:string};
type Condition={field:'description'|'amount';operator:'contains'|'starts_with'|'ends_with'|'equals'|'amount_greater'|'amount_less';value:string|number};
const nrm=(s:string)=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
type Execute=(name:string,args:Record<string,unknown>)=>Promise<unknown>;
type DraftResult={reply:string;isComplete:boolean;parsedRule?:{name:string;conditions:Condition[];glAccountName?:string;debitGlAccountName?:string;creditGlAccountName?:string;transactionDirection:'any'|'debit'|'credit';priority:number}};
export async function localRuleDraft(message:string,history:{role:string;content:string}[]|undefined,execute:Execute):Promise<DraftResult>{
 const incomplete=(reply:string)=>({reply,isComplete:false});
 const previous=(history??[]).filter(x=>x.role==='user').slice(-3).map(x=>x.content);
 if(!checkPromptInjection(message).passed||previous.some(x=>!checkPromptInjection(x).passed))return incomplete('Contenido no permitido detectado.');
 const text=[...previous,message].join('\n'),norm=nrm(text);
 if(/\b(?:aplica(?:r)?|activa(?:r)?|contabiliza(?:r)?)\b/.test(norm)&&/\b(?:automaticamente|ahora|todos)\b/.test(norm))return incomplete('Solo puedo preparar un borrador. La activación requiere revisión y autorización separada.');
 const patterns=[...text.matchAll(/(?:descripci[oó]n|description)\s+(contiene|contains|empieza con|starts with|termina con|ends with|es igual a|equals)\s+["“]([^"”]{1,200})["”]/gi)];
 if(!patterns.length)return incomplete('¿Qué texto exacto debe coincidir con la descripción bancaria y con qué criterio: contiene, empieza, termina o coincide exactamente?');
 if(/\b(?:o bien|alternativamente|either|or)\b/.test(norm))return incomplete('Hay alternativas de criterio. ¿Querés que se cumplan todas las condiciones o que baste alguna?');
 const operators:Record<string,Condition['operator']>={contiene:'contains',contains:'contains','empieza con':'starts_with','starts with':'starts_with','termina con':'ends_with','ends with':'ends_with','es igual a':'equals',equals:'equals'};
 const conditions:Condition[]=patterns.map(m=>({field:'description',operator:operators[nrm(m[1])],value:m[2]}));
 for(const m of text.matchAll(/(?:importe|amount)\s+(mayor a|menor a|greater than|less than)\s+\$?\s*(-?\d+(?:\.\d{1,2})?)/gi)){
  const amount=Number(m[2]);if(!Number.isFinite(amount)||amount<0)return incomplete('Indicá el importe como magnitud positiva y seleccioná por separado si son entradas o salidas.');
  conditions.push({field:'amount',operator:/mayor|greater/i.test(m[1])?'amount_greater':'amount_less',value:amount});
 }
 if(conditions.length>5)return incomplete('La regla admite hasta cinco condiciones. ¿Cuáles querés conservar?');
 const debit=/\b(?:debito|egreso|salida|withdrawal|outflow)\b/.test(norm),credit=/\b(?:credito|ingreso|entrada|deposit|inflow)\b/.test(norm),both=/\b(?:ambas direcciones|ambos sentidos|both directions)\b/.test(norm);
 if(!debit&&!credit&&!both)return incomplete('¿La regla se aplica a salidas, entradas o ambas direcciones?');
 const codes=[...new Set([...text.matchAll(/\b(?:cuenta(?:\s+contable)?|account(?:\s+code)?)\s+(?:c[oó]digo\s+)?([A-Za-z0-9][A-Za-z0-9.-]{1,40})\b/gi)].map(x=>x[1]))];
 const debitCode=text.match(/\b(?:d[eé]bito|egreso|salida|withdrawal|outflow)\s*[:=]?\s*(?:a\s+)?(?:cuenta|account)\s+([A-Za-z0-9][A-Za-z0-9.-]{1,40})\b/i)?.[1];
 const creditCode=text.match(/\b(?:cr[eé]dito|ingreso|entrada|deposit|inflow)\s*[:=]?\s*(?:a\s+)?(?:cuenta|account)\s+([A-Za-z0-9][A-Za-z0-9.-]{1,40})\b/i)?.[1];
 const split=debit&&credit&&!both;
 if(split&&(!debitCode||!creditCode))return incomplete('¿Qué código del plan corresponde a las salidas y cuál a las entradas?');
 if(!split&&codes.length!==1)return incomplete('¿Qué código de cuenta existente del plan querés asociar a la regla?');
 const rows=await execute('get_gl_accounts',{});
 if(!Array.isArray(rows))return incomplete('No pude consultar el plan de cuentas de la empresa activa.');
 const resolveName=(code:string)=>{const accounts=rows.filter((r):r is Account=>typeof r?.code==='string'&&typeof r?.name==='string'&&r.code===code);if(accounts.length!==1)return null;const name=accounts[0].name;return rows.filter(r=>typeof r?.name==='string'&&r.name.toLowerCase()===name.toLowerCase()).length===1?name:null};
 let accountFields:Record<string,string>;let direction:'debit'|'credit'|'any';
 if(split){const d=resolveName(debitCode!),c=resolveName(creditCode!);if(!d||!c)return incomplete('Una cuenta no existe, está inactiva o su nombre no es inequívoco. Revisá el plan.');accountFields={debitGlAccountName:d,creditGlAccountName:c};direction='any';}
 else{const a=resolveName(codes[0]);if(!a)return incomplete('No encontré una cuenta activa única e inequívoca con ese código. Elegí una del plan de cuentas.');accountFields={glAccountName:a};direction=both?'any':debit?'debit':'credit';}
 return {reply:'Preparé una propuesta de regla. Revisá sus condiciones y cuenta antes de guardarla.',isComplete:true,parsedRule:{name:'Regla '+String(conditions[0].value),conditions,...accountFields,transactionDirection:direction,priority:10}};
}
