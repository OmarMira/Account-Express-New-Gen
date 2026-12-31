import { createHash } from 'node:crypto';
import { validReceiptDate, type ReceiptProof } from '@/lib/constants/bank-receipt-basis';
import { inspectBankMovementVariants } from './bank-movement-variants';
import { isEvidenceAvailabilityQuestion, clarificationKeyForQuestion, type ReceiptBasis } from './economic-clarification-contract';
import { toCents } from '@/lib/money';
import { asksPriorReceivable, readConfirmedAssetAcquisition } from './asset-acquisition-evidence';
import { readRecurringRentMemo } from './recurring-rent-memo';
import { buildLocalStatementRelationshipHypothesis, summarizeStatementRelationshipEvidence } from './movement-group-interpretation';
import type { TransactionIntent } from '@/lib/constants/transaction-intent';
import { e5ConfirmedGuidance, exactConfirmedPurposeIntent } from './e5-confirmed-guidance';
import { intentConflictsWithDirection, readOutgoingCapitalFacts, resolveConfirmedExpensePurpose, resolveEconomicAccountGuidance, resolveRecurringRentRevenue, resolveScopedAccount, type GuidanceAccount } from './entity-account-guidance';
import { confirmsBusinessCardExpenses, confirmsPersonalCardExpenses, identifiesPersonalCard, isExplicitOwnerWithdrawal, normalizePreviewQuestion, ownersPaymentDisposition, ownersPaymentPerspective, withdrawalBranchRoot } from './owner-account-evidence';

export type HistoricalTurn = { question: string; answer: string; kind?:'identity'|'account_selection'; receiptBasis?:ReceiptBasis; receiptProof?:ReceiptProof };
/** Bind factual recognition to the purpose actually shown and confirmed. */
export function receiptPurposeFingerprint(turns:readonly (HistoricalTurn|string)[]):string {
 const source=turns.flatMap(turn=>typeof turn==='string'?[{question:'',answer:turn}]:
  !turn.kind&&!isEvidenceAvailabilityQuestion(turn.question)&&clarificationKeyForQuestion(turn.question)!=='recognition_basis'?[{question:turn.question,answer:turn.answer}]:[]);
 return createHash('sha256').update(JSON.stringify(source)).digest('hex');
}
export type EconomicAuditResult = {
  direction: 'debit' | 'credit';
  status: 'supported' | 'conflict' | 'review';
  reason: 'exact_account' | 'compatible_branch' | 'account_mismatch' | 'intent_mismatch' |
    'scope_mismatch' | 'split_required' | 'missing_purpose' | 'incomplete_history' | 'conflicting_evidence' |
    'account_not_resolved' | 'intent_only' | 'owner_disposition' | 'recognition_basis' | 'receipt_requires_manual_accounting' | 'financing_breakdown';
  reference?: { code: string; name: string };
  /** Recovered from evidence, not the account name; never authorizes posting. */
  intentCandidate?: TransactionIntent;
};
type Group = { history: HistoricalTurn[]; samples: string[]; operations?: {id?:string;date?:Date;description:string;amount:number}[] };
type Input = { direction: 'debit' | 'credit'; intent: TransactionIntent | null; account?: GuidanceAccount;
  chart: GuidanceAccount[]; groups: Group[]; identity: string; companyName: string; relationships?:string[]; receivableLedgerEmpty?:boolean };

// The chart's account classes are domain constraints, not vendor, account-code,
// or phrase-based answers. A broad intent is NEVER proof of an exact account.
// In particular payments may include accrued amounts, advances or mixed parts.
const classes: Partial<Record<TransactionIntent, readonly string[]>> = {
  OWNER_CONTRIBUTION: ['equity'], CUSTOMER_PAYMENT: ['revenue','asset','liability'],
  LOAN_PAYMENT: ['liability','expense'], CREDIT_CARD_PAYMENT: ['liability','expense','equity','asset'],
  OPERATING_EXPENSE: ['expense','liability','asset'], TAX_PAYMENT: ['liability','expense','asset'],
  TRANSFER: ['asset','liability','equity'],
};
const normal = (text: string) => text.normalize('NFD').replace(/\p{M}/gu,'').trim().toLowerCase();
const words = (text:string)=>normal(text).replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const contains = (text:string,phrase:string)=>(' '+words(text)+' ').includes(' '+words(phrase)+' ');
const scopeConfirmed=(account:GuidanceAccount,root:GuidanceAccount,group:Group,identity:string,chart:GuidanceAccount[])=>{
  if(account.id===root.id)return false;
  const parts=account.name.split(' \u00b7 ').slice(1).filter(Boolean);
  // Require all actual subaccount scopes to be corroborated by the movements
  // or explicit answers, including the identity. A rule caption alone is not evidence.
  return group.samples.length>0 && chart.filter(a=>a.isActive!==false&&a.parentId===account.parentId&&words(a.name)===words(account.name)).length===1 && parts.length>0 && parts.some(p=>words(p)===words(identity)) &&
    parts.every(p=>group.samples.every(sample=>contains(sample,p)) || group.history.some(turn=>!(/\b(?:no|not|never|ni|nunca|quizas|maybe|unsure)\b/.test(normal(turn.answer)))&&contains(turn.answer,p)));
};
/** Conservative lexical normalization for explicit operator purpose. A one-letter
 * deletion/insertion in a long domain word is accepted only with an explicit
 * receipt/payment context; no counterparty or account names are embedded. */
const serviceTerms=['servicio','servicios','service','services','transporte','transportes','transportation','reparacion','reparaciones','repair','repairs','consultoria','consultorias','consulting','honorarios'];
function singleInsertion(shorter:string,longer:string):boolean{
  if(longer.length!==shorter.length+1)return false;
  let i=0;while(i<shorter.length&&shorter[i]===longer[i])i++;
  return shorter.slice(i)===longer.slice(i+1);
}
function explicitServicePurpose(text:string):boolean{
  const normalized=words(text),tokens=normalized.split(' ');
  if(tokens.some(token=>serviceTerms.includes(token)))return true;
  return /\b(?:pago|cobro|ingreso|payment|receipt|income)\b/.test(normalized)&&
    tokens.some(token=>token.length>=7&&serviceTerms.some(term=>term.length>=8&&(singleInsertion(token,term)||singleInsertion(term,token))));
}
/** Preserve the actual operator answer; interpret only grammatical exclusions
 * of alternative receipt bases. Unknown, contradictory, or unscoped negation
 * remains unresolved rather than being dropped or counted as positive evidence.
 * This is a domain grammar, independent of account code, company and model. */
const unparsedNegation = /\b(?:no es|no fue|no son|not a|not an|not the|not for|no corresponde|no era)\b/;
const excludedReceiptBasis = /^(?:anticipo(?:s)?|advance(?:s)?|deposito(?:s)?|deposit(?:s)?|devolucion(?:es)?|reembolso(?:s)?|refund(?:s)?|prestamo(?:s)?|loan(?:s)?|saldo(?:s)? pendiente(?:s)?|cuenta(?:s)? por cobrar|outstanding balance(?:s)?|accounts? receivable)$/;
const alternativeReceiptTerms=/\b(?:anticipo|anticipos|advance|advances|deposito|depositos|deposit|deposits|devolucion|reembolso|refund|prestamo|loan|saldo pendiente|cuentas? por cobrar|outstanding balance|accounts? receivable)\b/;
function affirmativeReceiptEvidence(answer:string):string|null{
  if(!unparsedNegation.test(normal(answer)))return answer;
  const clauses=normal(answer).split(/[,;.!?]+|\s+(?:pero|but)\s+/).map(c=>c.trim()).filter(Boolean);
  const positive:string[]=[];
  let excluded=0;
  for(const clause of clauses){
    const denial=clause.match(/^(?:no (?:es|fue|son|era)|not)\s+(.+)$/);
    if(denial){
      const alternatives=denial[1].split(/\s+(?:ni|o|nor|or|y|and)\s+/).map(p=>p.replace(/^(?:un|una|unos|unas|el|la|los|las|a|an|the)\s+/,'').trim());
      if(!alternatives.length||alternatives.some(p=>!excludedReceiptBasis.test(p)))return null;
      excluded+=alternatives.length;
    }else{
      if(/\b(?:no|not|never|nunca|ni|nor)\b/.test(clause)||alternativeReceiptTerms.test(clause))return null;
      positive.push(clause);
    }
  }
  const asserted=positive.join(' ');
  return excluded>0&&positive.length>0&&explicitServicePurpose(asserted)&&/\b(?:ingreso|ingresos|cobro|pago|revenue|income|receipt|payment)\b/.test(asserted)?asserted:null;
}
const isUncertain = (text: string) => /\b(?:no se|no estoy segur[oa]|quizas|tal vez|dudo|maybe|not sure|unsure|perhaps)\b/.test(normal(text));
const sameBranch = (child: GuidanceAccount, ancestor: GuidanceAccount, chart: GuidanceAccount[]) => {
  const seen=new Set<string>(); let node: GuidanceAccount | undefined=child;
  while(node && !seen.has(node.id)){
    if(node.accountType!==ancestor.accountType || node.normalBalance!==ancestor.normalBalance) return false;
    if(node.id===ancestor.id)return true;
    seen.add(node.id);node=chart.find(a=>a.id===node!.parentId && a.isActive!==false);
  }
  return false;
};

/** Independent, read-only check of economic evidence retrieved for exact movement groups.
 * An account's name, counterparty's role, or a stored rule intent alone cannot establish its purpose.
 * Use the same existing guidance/owner predicates as rule creation, never a model call.
 */
export function auditEconomicAccount(input: Input): EconomicAuditResult {
  const {direction,intent,account,chart,groups,identity,companyName}=input;
  const result=(status:EconomicAuditResult['status'],reason:EconomicAuditResult['reason'],ref?:GuidanceAccount,intentCandidate?:TransactionIntent):EconomicAuditResult=>
    ({direction,status,reason,...(ref?{reference:{code:ref.code,name:ref.name}}:{}),...(intentCandidate?{intentCandidate}:{})});
  const consistentIntent=(results:EconomicAuditResult[],selected:EconomicAuditResult):EconomicAuditResult=>{
    const candidate=results[0]?.intentCandidate;
    const {intentCandidate:_,...rest}=selected;
    return candidate&&results.every(r=>r.intentCandidate===candidate)?{...rest,intentCandidate:candidate}:rest;
  };
  const profile=direction==='debit'?{debitPct:1,creditPct:0}:{debitPct:0,creditPct:1};
  if(!account || account.isActive===false)return result('review','account_not_resolved');
  if(intent && (intentConflictsWithDirection(intent,profile) || (classes[intent]&&!classes[intent]!.includes(account.accountType))))
    return result('conflict','intent_mismatch');
  if(!groups.length)return result('review',intent?'intent_only':'missing_purpose');
  // The same account guidance used during creation consumes the actual
  // chart and a ledger observation. Empty only rules out a recorded receivable;
  // the separately confirmed economic purpose establishes the revenue.
  const receiptDecision=(kind:'rent'|'service',evidence:string):EconomicAuditResult=>{
    const candidate=kind==='rent'?'RENT_PAYMENT':'CUSTOMER_PAYMENT';
    if(input.receivableLedgerEmpty!==true)return result('review','recognition_basis',undefined,candidate);
    const eligible=chart.filter(a=>a.isActive!==false);
    const decision=kind==='rent'
      ?resolveRecurringRentRevenue(eligible,identity,'es')
      :resolveEconomicAccountGuidance({treatment:'SERVICE_REVENUE',ownership:'',ownershipEvidence:'',parentAccountCode:'',subaccountName:''},eligible,profile,'es',evidence,identity);
    const target=decision&&'account' in decision?decision.account:undefined;
    if(account.accountType!=='revenue')return result('conflict','account_mismatch',target,candidate);
    if(target&&account.id===target.id)return result('supported','exact_account',target,candidate);
    return result('review',target?'account_mismatch':'account_not_resolved',target,candidate);
  };
  const relationshipEvidence=(group:Group):EconomicAuditResult|null=>{
    const relations=input.relationships??[];
    // Relationship text alone never proves a transaction. The same recurring
    // rent reader used by the rules must identify each actual payment.
    if(direction==='credit'&&group.samples.length&&relations.some(relation=>
      group.samples.every(sample=>Boolean(readRecurringRentMemo(sample,relation)))&&
      group.samples.some(sample=>readRecurringRentMemo(sample,relation)?.explicit)))
      return receiptDecision('rent','');
    if(direction==='debit'&&group.operations?.length){
      const evidence=summarizeStatementRelationshipEvidence(identity,group.operations.map((op,i)=>({transactionId:String(i),description:op.description,date:null,amountCents:toCents(op.amount),direction:op.amount<0?'debit':op.amount>0?'credit':'zero'})),'es');
      const hypothesis=buildLocalStatementRelationshipHypothesis(evidence,'','es');
      if(hypothesis && relations.some(r=>words(r)===words(hypothesis.relationship))&&
        evidence.clues.length===1 && /\b(?:financiaci[oó]n|pr[eé]stamo)\b/i.test(evidence.clues[0].clue))
        return result('review','financing_breakdown',undefined,'LOAN_PAYMENT');
    }
    return null;
  };
  if(groups.every(g=>!g.history.length)){
    const fromRelations=groups.map(relationshipEvidence);
    if(fromRelations.every(r=>r&&r.reason===fromRelations[0]?.reason))return consistentIntent(fromRelations as EconomicAuditResult[],fromRelations[0]!);
    return result('review',intent?'intent_only':'missing_purpose');
  }
  const evaluate=(group:Group):EconomicAuditResult=>{
    const {samples}=group;
    // An answer about availability of documentary evidence does not replace
    // the previously confirmed economic purpose or established relationship.
    const history=group.history.filter(turn=>!turn.kind&&!isEvidenceAvailabilityQuestion(turn.question));
    if(!history.length)return relationshipEvidence(group)??result('review',group.history.some(t=>t.kind)?'missing_purpose':'incomplete_history');
    const basisTurns=history.filter(t=>clarificationKeyForQuestion(t.question)==='recognition_basis'&&t.receiptBasis);
    const bases=new Set(basisTurns.map(t=>t.receiptBasis));
    if(bases.size>1)return result('review','conflicting_evidence');
    const rawAnswers=history.filter(t=>!basisTurns.includes(t)).map(t=>t.answer).filter(Boolean);
    if(rawAnswers.some(isUncertain))return result('review','conflicting_evidence');
    const answers:string[]=[];
    for(const answer of rawAnswers){
      if(!unparsedNegation.test(normal(answer))){answers.push(answer);continue;}
      const asserted=direction==='credit'?affirmativeReceiptEvidence(answer):null;
      if(!asserted)return result('review','conflicting_evidence');
      answers.push(asserted);
    }
    const explicit=answers.join('\n');
    if(resolveScopedAccount(account,chart,[identity,...samples,...answers]).scopeMismatch)
      return result('review','scope_mismatch');
    const e5=e5ConfirmedGuidance({answers,samples,accounts:chart,eligibleIds:new Set(chart.filter(a=>a.isActive!==false).map(a=>a.id)),direction:direction==='debit'?'out':'in',locale:'es',identity});
    if(e5?.kind==='split')return result('review','split_required');
    const candidates: {account:GuidanceAccount; intent?:TransactionIntent; exact:boolean}[]=[];
    if(e5?.kind==='suggestion'&&e5.guidance.account)candidates.push({account:e5.guidance.account,intent:e5.guidance.intent??undefined,exact:true});
    if(direction==='debit'){
      const acquisition=readConfirmedAssetAcquisition(history,'es');
      if(acquisition?.debt&&acquisition.purchase)return result('review','conflicting_evidence');
      if(acquisition?.debt){
        // Installments can contain interest or fees. A purchase and installment
        // are confirmed, but a whole-payment liability posting is not.
        return result('review','financing_breakdown',undefined,'LOAN_PAYMENT');
      }
      let expense=resolveConfirmedExpensePurpose(chart,explicit,identity,'es');
      // Match the creation flow's legacy group-confirmation protocol and
      // invoice-backed context. A bare yes or a relationship by itself is not sufficient.
      if(!expense&&group.operations?.length){
        const variant=inspectBankMovementVariants(group.operations);
        const groupAnswer=[...history].reverse().find(turn=>[
          'todos corresponden al mismo concepto',
          'todos corresponden al mismo concepto si es asi indica cual si son distintos responde distintos',
          'do all movements have the same purpose',
          'do all movements have the same purpose if so state the purpose otherwise answer different'
        ].includes(normalizePreviewQuestion(turn.question)));
        if(groupAnswer&&/^(?:si|yes|correcto|correct|exacto|exactly|asi es|es correcto|afirmativo)$/.test(normalizePreviewQuestion(groupAnswer.answer))&&
          variant?.memos.length&&variant.memos.every(memo=>/\b(?:invoice|factura|honorarios|professional fees)\b/i.test(memo))){
          const matches=(input.relationships??[]).map(r=>resolveConfirmedExpensePurpose(chart,r,identity,'es',true)).filter((r):r is NonNullable<typeof r>=>Boolean(r));
          if(matches.length===1)expense=matches[0];
        }
      }
      if(expense)candidates.push({account:expense.account,intent:expense.intent,exact:false});
      const capital=readOutgoingCapitalFacts(explicit,companyName,profile);
      const dispositions=history.map(t=>ownersPaymentDisposition(t.answer,t.question)).filter(Boolean);
      const ownerPerspective=history.map(t=>ownersPaymentPerspective(t.answer,t.question)).filter(Boolean);
      const personalCard=history.some(t=>identifiesPersonalCard(t.answer,t.question));
      const personalCosts=history.some(t=>confirmsPersonalCardExpenses(t.answer,t.question));
      const businessCosts=history.some(t=>confirmsBusinessCardExpenses(t.answer,t.question));
      const draw=answers.some(isExplicitOwnerWithdrawal)||
        (dispositions.includes('withdrawal')&&(ownerPerspective.includes('owners')||capital?.ownership==='owners'))||
        (personalCard&&personalCosts&&!businessCosts);
      if(new Set(dispositions).size>1||new Set(ownerPerspective).size>1||personalCosts&&businessCosts)
        return result('review','conflicting_evidence');
      if(draw){
        if(dispositions.some(v=>v!=='withdrawal')||capital?.ownership==='paying_company'||businessCosts||candidates.length)
          return result('review','conflicting_evidence');
        if(account.accountType!=='equity'||account.normalBalance!=='debit')return result('conflict','account_mismatch');
        // The exact holder is not certified by a generic withdrawal classification.
        const root=withdrawalBranchRoot(account,chart);
        return root?(scopeConfirmed(account,root,group,identity,chart)?result('supported','exact_account',account):result('review','compatible_branch',root)):result('review','account_not_resolved');
      }
      if(capital?.ownership==='paying_company'){
        const decision=resolveEconomicAccountGuidance(capital,chart,profile,'es',explicit,identity);
        if(decision&&'account' in decision&&decision.account)candidates.push({account:decision.account,exact:true});
        else return result('review','account_not_resolved');
      }
      if(capital?.ownership==='owners'||ownerPerspective.includes('owners'))
        return result('review','owner_disposition');
    }
    // The operator's explicit purpose (not the bank channel or party name)
    // takes priority over a generic role. Do not read a question as evidence.
    if(direction==='credit'){
      const service=answers.find(answer=>explicitServicePurpose(answer)&&
        !/\b(?:anticipo|advance|deposito|deposit|devolucion|reembolso|refund|prestamo|loan|no|not)\b/.test(words(answer)));
      // A dropdown label is not independent evidence of the underlying fact.
      // Existing exact semantic guidance can establish a compatible purpose,
      // but unknown free text may not pass simply because no banned word occurs.
      if(bases.has('earned_service')){
        const exactPurpose=rawAnswers.length>0&&rawAnswers.every(answer=>exactConfirmedPurposeIntent(answer)==='CUSTOMER_PAYMENT');
        // A factual correction is separately affirmed by an operator. Its
        // date and coverage are bound to these actual transactions; it does
        // not make unverified original prose or future movements authoritative.
        const proof=basisTurns.length===1?basisTurns[0].receiptProof:undefined;
        const factsVerified=Boolean(proof&&proof.notPreviouslyRecognized===true&&proof.correctsPriorPurpose===true&&Boolean(proof.serviceDescription?.trim())&&validReceiptDate(proof.providedOn)&&proof.purposeHash===receiptPurposeFingerprint(group.history)&&
          group.operations?.length&&group.operations.every(op=>op.id&&proof.movementIds.includes(op.id)&&op.date instanceof Date&&Number.isFinite(op.date.getTime())&&proof.providedOn<=op.date.toISOString().slice(0,10)));
        if(!rawAnswers.length||(!exactPurpose&&!factsVerified)||(intent&&intent!=='CUSTOMER_PAYMENT')||candidates.some(c=>c.intent&&c.intent!=='CUSTOMER_PAYMENT'))return result('review','conflicting_evidence');
        return receiptDecision('service',factsVerified&&proof?proof.serviceDescription:service??explicit);
      }
      if(bases.has('advance')||bases.has('recorded_receivable'))return result('review','receipt_requires_manual_accounting');
      if(service||bases.size||(account.accountType==='revenue'&&answers.length))return result('review','recognition_basis',undefined,service||bases.size?'CUSTOMER_PAYMENT':undefined);
    }
    // A service/rent receipt is not enough to decide cash-basis revenue vs a
    // recorded receivable or advance. Do not certify the exact posting here.
    if(direction==='credit'&&(history.some(turn=>asksPriorReceivable(turn.question))||candidates.some(c=>c.intent==='CUSTOMER_PAYMENT'||c.intent==='RENT_PAYMENT')))
      return result('review','recognition_basis');
    if(!candidates.length)return result('review',intent?'intent_only':'account_not_resolved');
    if(candidates.some(c=>c.intent&&intent&&c.intent!==intent))return result('review','conflicting_evidence');
    if(candidates.some(c=>!candidates.every(other=>sameBranch(c.account,other.account,chart)||sameBranch(other.account,c.account,chart))))
      return result('review','conflicting_evidence');
    const candidate=candidates.find(c=>c.exact)??candidates[0];
    const recovered=candidate.intent&&candidates.every(c=>c.intent===candidate.intent)?candidate.intent:undefined;
    if(account.id===candidate.account.id && candidate.exact && new Set(answers.map(normal)).size===1)
      return result('supported','exact_account',candidate.account,recovered);
    if(sameBranch(account,candidate.account,chart)||sameBranch(candidate.account,account,chart)){
      if(sameBranch(account,candidate.account,chart)&&scopeConfirmed(account,candidate.account,group,identity,chart)&&new Set(answers.map(normal)).size===1)
        return result('supported','exact_account',account,recovered);
      return result('review','compatible_branch',candidate.account,recovered);
    }
    return account.accountType!==candidate.account.accountType&&new Set(answers.map(normal)).size===1
      ?result('conflict','account_mismatch',candidate.account,recovered)
      :result('review','account_mismatch',candidate.account,recovered);
  };
  const results=groups.map(evaluate);
  if(results.every(r=>r.status==='supported'))return consistentIntent(results,results[0]);
  const confirmedConflict=results.find(r=>r.status==='conflict');
  if(confirmedConflict)return consistentIntent(results,confirmedConflict);
  if(results.some(r=>r.reason==='incomplete_history'))return result('review','incomplete_history');
  if(results.every(r=>r.reason===results[0].reason&&r.reference?.code===results[0].reference?.code))return consistentIntent(results,results[0]);
  return result('review','conflicting_evidence');
}
