import { NextRequest,NextResponse } from 'next/server';
import {db} from '@/lib/db';
import {apiHandler,type RouteContext} from '@/lib/api-handler';
import {requireModuleEntitlement} from '@/lib/module-entitlement-guard';
import {requireCompanyContext} from '@/lib/context-storage';
import {loadCompanyEntityDetectionConfig,clusterCandidates,partitionEntityCandidate} from '@/lib/services/entity-detector';
import {enrichCandidates,buildScanPattern} from '@/lib/services/entity-enricher';
import {loadEntityFirstContext,loadRolePriorities} from '@/lib/services/rule-matching-engine';
import {movementRuleCoverage} from '@/lib/services/bank-rule-coverage';
import {eligibleForClassificationWhere,loadPendingHumanDecisionRefs,withoutPendingHumanDecision} from '@/lib/services/transaction-invariants';

/** Read-only rule preparation: actual uncovered movements, same rule contract,
 * then exact bank-account and signed-direction groups, never a majority guess. */
export const POST=apiHandler(async(_request:NextRequest,_context:RouteContext)=>{
 const {companyId}=requireCompanyContext();
 await requireModuleEntitlement('banking');
 const config=await loadCompanyEntityDetectionConfig(companyId);
 const [banks,rules,policy,pending,glAccounts,contexts,rolePriorities]=await Promise.all([
   db.bankAccount.findMany({where:{companyId,isActive:true},select:{id:true,accountName:true}}),
   db.bankRule.findMany({where:{companyId}}),loadEntityFirstContext(companyId),
   loadPendingHumanDecisionRefs(db,companyId),
   db.glAccount.findMany({where:{companyId,isActive:true},select:{id:true,name:true,code:true,accountType:true}}),
   db.entityContext.findMany({where:{companyId}}),loadRolePriorities(),
 ]);
 if(!banks.length)return NextResponse.json({patterns:[],reviewCount:0});
 const bankById=new Map(banks.map(b=>[b.id,b.accountName]));
 const rows=await db.bankTransaction.findMany({where:{AND:[
   eligibleForClassificationWhere({statement:{companyId,bankAccountId:{in:banks.map(b=>b.id)},bankAccount:{companyId}}}),
   withoutPendingHumanDecision(pending)
 ]},select:{id:true,description:true,date:true,amount:true,statement:{select:{bankAccountId:true}}}});
 let reviewCount=0;
 const uncovered=rows.flatMap(r=>{
   const amount=Number(r.amount),bankAccountId=r.statement.bankAccountId;
   if(!Number.isFinite(amount)||amount===0)return [];
   const state=movementRuleCoverage({id:r.id,date:r.date,description:r.description,amount,bankAccountId,companyId},rules,policy);
   if(state==='review')reviewCount++;
   return state==='uncovered'?[{id:r.id,description:r.description,amount,date:r.date.toISOString(),bankAccountId,bankAccountName:bankById.get(bankAccountId)}]:[];
 });
 const rowMap=new Map(uncovered.map(m=>[m.id,m]));
 const grouped=clusterCandidates(uncovered,config,{extraNumberStrip:true,includeMatchedTransactionIds:true});
 const candidates=grouped.flatMap(c=>partitionEntityCandidate(c,rowMap));
 const descriptions=new Map(candidates.map(c=>[c.id,c.sampleDescriptions[0]??'']));
 // The full identity group already met the occurrence threshold. A minority
 // directional or bank subgroup must not be lost by applying it a second time.
 const enriched=await enrichCandidates(candidates,descriptions,{companyId,prismaClient:db,contexts,glAccounts,rolePriorities,
   knownSocioPatterns:policy.knownSocioPatterns,entityFirstMode:policy.entityFirstMode},{minOccurrences:1});
 const patterns=enriched.map(e=>buildScanPattern(e,e.canonicalName.toLowerCase(),{
   count:e.occurrences,sample:e.sampleDescriptions[0]??'',totalAmount:e.totalAmount??0,
   debitCount:e.directionProfile.debitPct===1?e.occurrences:0,creditCount:e.directionProfile.creditPct===1?e.occurrences:0
 })).sort((a,b)=>b.occurrences-a.occurrences);
 return NextResponse.json({patterns,reviewCount});
});
