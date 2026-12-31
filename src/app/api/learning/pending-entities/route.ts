import {loadCompanyEntityDetectionConfig} from '@/lib/services/entity-detector';
import { movementRuleCoverage } from '@/lib/services/bank-rule-coverage';
import { loadEntityFirstContext } from '@/lib/services/rule-matching-engine';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { apiHandler, type RouteContext } from '@/lib/api-handler';
import { requireModuleEntitlement } from '@/lib/module-entitlement-guard';
import { requireCompanyContext } from '@/lib/context-storage';
import { loadConfig, clusterCandidates } from '@/lib/services/entity-detector';
import { handleRouteError } from '@/lib/route-error-handler';
import { eligibleForClassificationWhere } from '@/lib/services/transaction-invariants';

export const GET = apiHandler(async (request: NextRequest, context: RouteContext) => {
  const { userId, companyId } = requireCompanyContext();
  await requireModuleEntitlement('banking');

  try {
    // Load un-reconciled, un-imputed transactions
    const transactions = await db.bankTransaction.findMany({
      where: eligibleForClassificationWhere({
        statement: {
          bankAccount: { companyId },
        },
      }),
      select: {
        id:true,
        statement:{select:{bankAccountId:true}},
        description: true,
        amount: true,
        date: true,
      },
    });

    const rawTransactions = transactions.map((t) => ({
      id:t.id,description: t.description,
      amount: t.amount,
      date: t.date.toISOString(),
    }));

    const config = await loadCompanyEntityDetectionConfig(companyId);
    const candidates = clusterCandidates(rawTransactions, config,{includeMatchedTransactionIds:true});

    const stored=await db.bankRule.findMany({where:{companyId}});
    const policy=await loadEntityFirstContext(companyId);
    const byId=new Map(transactions.map(row=>[row.id,row]));
    const candidatesWithCoverage=candidates.map(c=>{
      const ids=c.matchedTransactionIds??[];
      const covered=ids.map(id=>{
        const movement=byId.get(id);if(!movement)return 'uncovered';
        return movementRuleCoverage({id,description:movement.description,date:movement.date,
          amount:Number(movement.amount),bankAccountId:movement.statement.bankAccountId,companyId},stored,policy);
      });
      const isCovered=covered.length===c.occurrences&&covered.every(state=>state==='active'||state==='draft');
      const coverageStatus=isCovered?(covered.every(state=>state==='active')?'active':'draft'):
        covered.some(state=>state==='active'||state==='draft')?'partial':'uncovered';
      return {...c,isCovered,coverageStatus,reviewCount:covered.filter(state=>state==='review').length};
    });
    const sorted = candidatesWithCoverage.sort((a, b) => b.occurrences - a.occurrences);

    return NextResponse.json({ success: true, candidates: sorted });
  } catch (error) {
    return handleRouteError(error, 'GET_PENDING_ENTITIES_ERROR');
  }
});
