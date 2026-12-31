import {db} from '@/lib/db';
import {collectRuleAutoMatchIds} from '@/lib/services/rule-draft-preview';
import {readCompanyStructure} from '@/lib/services/company-structure-reader';

type RuleActivityInput={ruleName?:string;ruleIds?:string[]};
const norm=(x:string)=>x.normalize('NFKC').trim().replace(/\s+/g,' ').toLocaleLowerCase();
export async function readRuleActivity(companyId:string,input:RuleActivityInput={}){
 const name=input.ruleName?.trim();
 if(name&&input.ruleIds)throw new Error('Conflicting rule filters');
 if(input.ruleIds&&(!input.ruleIds.length||input.ruleIds.length>100||new Set(input.ruleIds).size!==input.ruleIds.length))throw new Error('Invalid rule IDs');
 const rules=await db.bankRule.findMany({where:{companyId,...(name?{name:{equals:name,mode:'insensitive' as const}}:input.ruleIds?{id:{in:input.ruleIds}}:{})},include:{glAccount:{select:{id:true,name:true,accountType:true}},debitGlAccount:{select:{id:true,name:true,accountType:true}},creditGlAccount:{select:{id:true,name:true,accountType:true}},entityContext:{select:{pattern:true,role:true}},_count:{select:{transactions:{where:{statement:{companyId}}}}}},orderBy:{priority:'asc'},...(name?{take:2}:{})});
 if(name&&rules.length>1)return {status:'ambiguous' as const,rules:[]};
 if((name&&!rules.length)||(input.ruleIds&&input.ruleIds.length!==rules.length))return {status:'not_found' as const,rules:[]};
 const matches=await collectRuleAutoMatchIds(companyId,rules.map(r=>({id:r.id,conditions:r.conditions,conditionType:r.conditionType,conditionValue:r.conditionValue,transactionDirection:r.transactionDirection,priority:r.priority,isActive:true})));
 const structure=await readCompanyStructure(companyId);
 const relations=structure.categories.flatMap(g=>g.entities);
 // Link only exact, persisted rule participants; the name is a lookup key,
 // never an inference that a transaction has a given economic purpose.
 const describe=rules.map(r=>{
  const head=norm(r.name.split(' · ')[0]);
  const known=relations.filter(e=>norm(e.name)===head||norm(e.name)===norm(r.entityContext?.pattern??'')).map(e=>e.relationship);
  if(r.entityContext?.role)known.push(r.entityContext.role);
  const accounts=[r.glAccount,r.debitGlAccount,r.creditGlAccount].filter((a):a is NonNullable<typeof a>=>a!==null);
  return {id:r.id,name:r.name,active:r.isActive,intent:r.intent,relationships:[...new Set(known)],accounts:[...new Set(accounts.map(a=>a.name))],matchCount:matches.get(r.id)?.size??0,assignedCount:r._count.transactions};
 });
 const allIds=new Set<string>();
 for(const ids of matches.values())for(const id of ids)allIds.add(id);
 return {status:'ok' as const,rules:describe,uniqueMatchCount:allIds.size,assignedCount:describe.reduce((n,r)=>n+r.assignedCount,0)};
}