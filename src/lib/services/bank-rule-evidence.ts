import type { db } from '@/lib/db';
import {createHash} from 'node:crypto';
import {z} from 'zod';
import type {Prisma} from '@prisma/client';
import {evaluateBankRuleDecision,validateBankRuleDefinition} from './bank-rule-decision';
import {deriveMovementDirection,resolveEffectiveRuleGlAccountId} from './active-rule-integrity';
import {bankMovementEvidenceSignature} from './bank-movement-variants';
import {loadEntityFirstContext} from './rule-matching-engine';

const scopeSchema=z.object({version:z.literal(1),kind:z.literal('rule-evidence'),bankAccountId:z.string().min(1),sourceIds:z.array(z.string().min(1)).min(1).max(500),confirmedBy:z.string().min(1),direction:z.enum(['credit','debit']).nullable(),ruleId:z.string().min(1).nullable(),definitionHash:z.string().regex(/^[a-f0-9]{64}$/).nullable(),coverage:z.enum(['selection','matching_rule']).optional(),movementSignatures:z.array(z.object({id:z.string().min(1),signature:z.string().regex(/^[a-f0-9]{64}$/)})).max(500).optional(),supersedes:z.array(z.string().min(1)).max(100).optional()});
export function ruleMovementSignature(row:{description:string;amount:number}) {
 return createHash('sha256').update(bankMovementEvidenceSignature(row)).digest('hex');
}
export type RuleEvidenceScope=z.infer<typeof scopeSchema>;
export function parseRuleEvidenceScope(value:string|null|undefined):RuleEvidenceScope|null{
 try{const parsed=scopeSchema.safeParse(JSON.parse(value??''));return parsed.success?parsed.data:null;}catch{return null;}
}
type StoredRule=Parameters<typeof validateBankRuleDefinition>[0]&{intent?:string|null;entityContextId?:string|null;postingMode?:string|null;glAccountId?:string|null;debitGlAccountId?:string|null;creditGlAccountId?:string|null};
export function ruleEvidenceReviewId(companyId:string,ruleId:string,bankAccountId:string,direction:string,fingerprint:string,ids:string[],priorIds:string[]=[]){return createHash('sha256').update(JSON.stringify(['rule-evidence-review',companyId,ruleId,bankAccountId,direction,fingerprint,ids.toSorted(),priorIds.toSorted()])).digest('hex');}
export function ruleEvidenceDefinitionHash(rule:StoredRule,direction:'credit'|'debit'){
 const conditions=validateBankRuleDefinition(rule).map(c=>JSON.stringify(c)).sort();
 return createHash('sha256').update(JSON.stringify([conditions,rule.transactionDirection,direction,resolveEffectiveRuleGlAccountId(rule,direction),rule.intent??null,rule.entityContextId??null,rule.postingMode??'post'])).digest('hex');
}
/** Authoritative answer text stays in SystemMemory.content. The same row's
 * keywords contains validated, non-executable scope and original operator.
 * An ambiguous selection or mixed direction remains selection-only. */
export async function buildRuleEvidenceScope(tx:Prisma.TransactionClient,companyId:string,userId:string,bankAccountId:string,ids:string[],targetRuleId?:string):Promise<RuleEvidenceScope|null>{
 const unique=[...new Set(ids)].sort();if(!unique.length||unique.length!==ids.length||unique.length>500)return null;
 const movements=await tx.bankTransaction.findMany({where:{id:{in:unique},statement:{companyId,bankAccountId,bankAccount:{companyId}},OR:[{companyId},{companyId:null}]},select:{id:true,date:true,description:true,amount:true}});
 if(movements.length!==unique.length)return null;
 const directions=new Set(movements.map(m=>deriveMovementDirection(Number(m.amount))));
 const direction=directions.size===1?([...directions][0]??null):null;
 const scope:RuleEvidenceScope={version:1,kind:'rule-evidence',bankAccountId,sourceIds:unique,movementSignatures:movements.map(m=>({id:m.id,signature:ruleMovementSignature({...m,amount:Number(m.amount)})})),confirmedBy:userId,direction,ruleId:null,definitionHash:null};
 if(!direction)return scope;
 const stored=await tx.bankRule.findMany({where:{companyId}});
 const valid=stored.map(r=>({...r,isActive:true}));
 const policy=await loadEntityFirstContext(companyId,tx as unknown as typeof db);
 const winners=new Set(movements.map(m=>evaluateBankRuleDecision({...m,amount:Number(m.amount),bankAccountId,companyId},valid,policy).winner?.ruleId??null));
 const winner=winners.size===1?[...winners][0]:null;
 if(!winner||(targetRuleId&&winner!==targetRuleId))return scope;
 const rule=valid.find(r=>r.id===winner);if(!rule)return scope;
 return {...scope,ruleId:rule.id,definitionHash:ruleEvidenceDefinitionHash(rule,direction)};
}
