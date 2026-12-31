import {loadCompanyEntityDetectionConfig} from '@/lib/services/entity-detector';
import { evaluateBankRuleDecision,validateBankRuleDefinition } from '@/lib/services/bank-rule-decision';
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

    // ── FK-based coverage detection ──────────────────────────────────
    const entityContexts = await db.entityContext.findMany({
      where: { companyId },
      select: { id: true, pattern: true },
    });

    const contextByPattern = new Map<string, string>(
      entityContexts.map((ctx) => [ctx.pattern.toLowerCase(), ctx.id]),
    );

    const stored=await db.bankRule.findMany({where:{companyId}});
    const valid=stored.filter(rule=>{try{validateBankRuleDefinition(rule);return true;}catch{return false;}});
    const active=valid.filter(rule=>rule.isActive);
    const drafts=valid.filter(rule=>!rule.isActive).map(rule=>({...rule,isActive:true}));
    const policy=await loadEntityFirstContext(companyId);
    const byId=new Map(transactions.map(row=>[row.id,row]));
    const byRule=new Map(valid.map(rule=>[rule.id,rule]));
    const candidatesWithCoverage=candidates.map(c=>{
      const contextId=contextByPattern.get(c.canonicalName.toLowerCase());
      const ids=c.matchedTransactionIds??[];
      const covered=ids.map(id=>{
        const movement=byId.get(id);if(!movement||!contextId)return 'uncovered';
        const input={id,description:movement.description,date:movement.date,amount:Number(movement.amount),bankAccountId:movement.statement.bankAccountId,companyId};
        const match=evaluateBankRuleDecision(input,active,policy);
        if(match.ambiguous)return 'uncovered';
        if(match.winner)return byRule.get(match.winner.ruleId)?.entityContextId===contextId?'active':'uncovered';
        const draft=evaluateBankRuleDecision(input,drafts,policy);
        return draft.winner&&byRule.get(draft.winner.ruleId)?.entityContextId===contextId?'draft':'uncovered';
      });
      const isCovered=covered.length===c.occurrences&&covered.every(state=>state!=='uncovered');
      const coverageStatus=isCovered?(covered.every(state=>state==='active')?'active':'draft'):covered.some(state=>state!=='uncovered')?'partial':'uncovered';
      return {...c,isCovered,coverageStatus};
    });
    const sorted = candidatesWithCoverage.sort((a, b) => b.occurrences - a.occurrences);

    return NextResponse.json({ success: true, candidates: sorted });
  } catch (error) {
    return handleRouteError(error, 'GET_PENDING_ENTITIES_ERROR');
  }
});
