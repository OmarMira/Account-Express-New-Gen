import {describe,it,expect} from 'vitest';
import {auditEconomicAccount,receiptPurposeFingerprint} from '@/lib/services/bank-rule-economic-audit';
import {economicClarificationQuestions,receiptBasisLabels} from '@/lib/services/economic-clarification-contract';
import type {GuidanceAccount} from '@/lib/services/entity-account-guidance';
type Input=Parameters<typeof auditEconomicAccount>[0];
const make=(id:string,name:string,accountType:string,normalBalance:string,parentId:string|null=null):GuidanceAccount=>({id,name,code:'TEST-'+id,accountType,normalBalance,parentId,isActive:true});
const fee=make('a','Bank Fees','expense','debit');
const debt=make('b','Loans Payable','liability','credit');
const equity=make('c','Owner Draws','equity','debit');
const draws=make('d','Owner Draws · Example Partner','equity','debit','c');
const revenue=make('e','Service Revenue','revenue','credit');
const purchases=make('f','Purchases','expense','debit');
const material=make('g','Purchases · Example Vendor','expense','debit','f');
const chart=[fee,debt,equity,draws,revenue,purchases,material];
const group=(...answers:string[])=>({samples:['signed bank transaction'],history:answers.map(answer=>({question:'Purpose?',answer}))});
const earned=(g:ReturnType<typeof group>)=>({...g,history:[...g.history,{question:economicClarificationQuestions.recognition_basis.es,answer:receiptBasisLabels.earned_service.es,receiptBasis:'earned_service' as const}]});
const factConfirmed=(g:ReturnType<typeof group>)=>{
 const operations=[{id:'movement-1',description:g.samples[0],amount:100,date:new Date('2025-03-10T00:00:00Z')}];
 const additional={question:economicClarificationQuestions.recognition_basis.es,answer:receiptBasisLabels.earned_service.es,receiptBasis:'earned_service' as const,receiptProof:{providedOn:'2025-03-09',serviceDescription:g.history[0].answer,notPreviouslyRecognized:true as const,correctsPriorPurpose:true as const,movementIds:['movement-1'],purposeHash:receiptPurposeFingerprint(g.history)}};
 return {...g,operations,history:[...g.history,additional]};
};
const audit=(overrides:Partial<Input>={})=>auditEconomicAccount({direction:'debit',account:fee,intent:null,chart,groups:[group('Bank fee')],identity:'Fictitious Co',companyName:'Example Company',...overrides});
describe('independent economic audit',()=>{
 it('compares independent exact evidence to actual catalog, not fixed codes',()=>expect(audit()).toMatchObject({status:'supported',reason:'exact_account',reference:{code:'TEST-a'}}));
 it('does not approve an otherwise direction-compatible but wrong account',()=>expect(audit({account:debt})).toMatchObject({status:'conflict',reason:'account_mismatch'}));
 it('does not claim exact account when chart has two plausible captions',()=>expect(audit({chart:[...chart,make('duplicate','Bank Fees','expense','debit')]})).toMatchObject({status:'review'}));
 it('checks structured intent independently but refuses to infer exact meaning',()=>{
  expect(audit({intent:'OWNER_CONTRIBUTION',direction:'credit',account:revenue,groups:[]})).toMatchObject({status:'conflict',reason:'intent_mismatch'});
  expect(audit({intent:'LOAN_PAYMENT',account:debt,groups:[]})).toMatchObject({status:'review',reason:'intent_only'});
 });
 it('does not invent purpose from a loan account or counterparty identity',()=>expect(audit({account:debt,groups:[group()]})).toMatchObject({status:'review',reason:'missing_purpose'}));
 it('does not certify one group from another group history',()=>expect(audit({groups:[group('Bank fee'),group()]})).toMatchObject({status:'review',reason:'incomplete_history'}));
 it('surfaces a mismatch in one independently confirmed group even if another group is correctly assigned',()=>expect(audit({groups:[group('Bank fee'),group('Loan principal')]})).toMatchObject({status:'conflict',reason:'account_mismatch'}));
 it('does not treat a terse yes as confirmation of any specific purpose',()=>expect(audit({groups:[group('Yes')]})).toMatchObject({status:'review'}));
 it('does not certify an unverified correction',()=>expect(audit({groups:[group('Bank fee','No, not a bank fee')]})).toMatchObject({status:'review'}));
 it('does not approve a combined principal and interest payment',()=>expect(audit({groups:[group('Loan principal and interest')],account:debt})).toMatchObject({status:'review',reason:'split_required'}));
 it('does not confuse funds paid from the company with income',()=>expect(audit({groups:[group('Retiro de socio')],account:debt})).toMatchObject({status:'conflict',reason:'account_mismatch'}));
 it('supports a withdrawal branch but not the exact holder without evidence',()=>expect(audit({groups:[group('Retiro de socio')],account:draws,identity:'Example Partner'})).toMatchObject({status:'review',reason:'compatible_branch'}));
 it('does not reuse a named subaccount belonging to a different entity',()=>expect(audit({groups:[group('Materiales para clientes')],account:material,identity:'Another Vendor'})).toMatchObject({status:'review',reason:'scope_mismatch'}));
 it('does not misclassify materials as a loan payment',()=>expect(audit({groups:[group('Materiales para clientes')],account:debt})).toMatchObject({status:'conflict',reason:'account_mismatch'}));
 it('does not certify service receipt without reviewing recognition basis',()=>expect(audit({direction:'credit',account:revenue,groups:[group('Service income')]})).toMatchObject({status:'review',reason:'recognition_basis'}));
});
it('checks a scoped withdrawal with the exact holder independently present in every matched payment',()=>{
 const g=group('Retiro de socio');g.samples=['Zelle payment to Example Partner Conf #123','Zelle payment to Example Partner Conf #456'];
 expect(audit({groups:[g],account:draws,identity:'Example Partner'})).toMatchObject({status:'supported',reason:'exact_account'});
});
it('uses explicit acquisition/installation evidence without repeating the purpose question or treating principal as the entire payment',()=>{
 expect(audit({account:debt,groups:[group('Adquisición de maquinaria para la empresa','Pago en cuotas')]})).toMatchObject({status:'review',reason:'financing_breakdown'});
});
it('uses recurring rent with exact beneficiary evidence rather than requesting the purpose again',()=>{
 const g={history:[],samples:['Zelle payment from Example Payer for "Renta Example Tenant" Conf #abc','Zelle payment from Example Payer for "Example Tenant" Conf #def']};
 expect(audit({direction:'credit',account:revenue,groups:[g],relationships:['paga la renta de Example Tenant']})).toMatchObject({status:'review',reason:'recognition_basis'});
});
it('does not treat rent relationship as proof when bank memo states something else',()=>{
 const g={history:[],samples:['Zelle payment from Example Payer for "Repair Example Tenant" Conf #abc']};
 expect(audit({direction:'credit',account:revenue,groups:[g],relationships:['paga la renta de Example Tenant']})).toMatchObject({status:'review',reason:'missing_purpose'});
});
it('uses the confirmed financing relation only when every actual movement corroborates it',()=>{
 const g={history:[],samples:['Example Lender vehicle financing'],operations:[{description:'Example Lender vehicle financing',amount:-400}]};
 expect(audit({account:debt,groups:[g],identity:'Example Lender',relationships:['Tu empresa realiza pagos vinculados a financiación vehicular / préstamo en su relación con esta entidad.']})).toMatchObject({status:'review',reason:'financing_breakdown'});
});

it('does not hide a confirmed economic mismatch just because another group lacks clarification',()=>{
 expect(audit({account:debt,groups:[group('Bank fee'),group()]})).toMatchObject({status:'conflict',reason:'account_mismatch'});
});
it('identifies the unresolved recognition question rather than asking the purpose again',()=>{
 const groups=[{samples:['Payment from Example Client'],history:[{question:'Is this payment for services already recorded as accounts receivable, or new revenue?',answer:'Yes'}]}];
 expect(audit({direction:'credit',account:revenue,groups})).toMatchObject({status:'review',reason:'recognition_basis'});
});

it('does not derive a subaccount scope from a negated historical answer',()=>{
 const g=group('Retiro de socio','Not Example Partner');
 expect(audit({groups:[g],account:draws,identity:'Example Partner'})).toMatchObject({status:'review'});
});

it('checks receivable ledger before repeating the question on a confirmed service receipt',()=>{
 const customer=make('service-customer','Example Customer','revenue','credit',revenue.id);
 const g=group('Cobro por servicio de reparación de una casa');
 expect(audit({direction:'credit',account:customer,chart:[...chart,customer],identity:'Example Customer',groups:[g],receivableLedgerEmpty:true})).toMatchObject({status:'review',reason:'recognition_basis'});
 expect(audit({direction:'credit',account:customer,chart:[...chart,customer],identity:'Example Customer',groups:[factConfirmed(g)],receivableLedgerEmpty:true})).toMatchObject({status:'supported',reason:'exact_account'});
 const cash=make('cash','Cash and Cash Equivalents','asset','debit');
 expect(audit({direction:'credit',account:cash,chart:[...chart,customer,cash],identity:'Example Customer',groups:[factConfirmed(g)],receivableLedgerEmpty:true})).toMatchObject({status:'conflict',reason:'account_mismatch'});
 expect(audit({direction:'credit',account:customer,chart:[...chart,customer],identity:'Example Customer',groups:[g],receivableLedgerEmpty:false})).toMatchObject({status:'review',reason:'recognition_basis'});
});
it('validates confirmed recurring rent using the same current chart instead of asking the purpose again',()=>{
 const customer=make('rent-customer','Example Tenant','revenue','credit',revenue.id);
 const g={history:[],samples:['Zelle payment from Example Tenant for "Renta Other Tenant" Conf #abc','Zelle payment from Example Tenant for "Other Tenant" Conf #def']};
 expect(audit({direction:'credit',account:customer,chart:[...chart,customer],groups:[g],identity:'Example Tenant',relationships:['paga la renta de Other Tenant'],receivableLedgerEmpty:true})).toMatchObject({status:'supported',reason:'exact_account'});
});

it('recovers an existing intent only from confirmed economic purpose, not an account caption',()=>{
 expect(audit({groups:[group('Bank fee')]}).intentCandidate).toBe('OPERATING_EXPENSE');
 expect(audit({groups:[group()]}).intentCandidate).toBeUndefined();
 expect(audit({groups:[group('Bank fee'),group()]}).intentCandidate).toBeUndefined();
 expect(audit({account:debt,groups:[group('Adquisici\u00f3n de maquinaria para la empresa','Pago en cuotas')]})).toMatchObject({status:'review',reason:'financing_breakdown',intentCandidate:'LOAN_PAYMENT'});
 const service=group('Cobro por servicio de reparaci\u00f3n de una casa');
 expect(audit({direction:'credit',account:revenue,groups:[service],receivableLedgerEmpty:false})).toMatchObject({status:'review',reason:'recognition_basis',intentCandidate:'CUSTOMER_PAYMENT'});
 expect(audit({direction:'credit',account:revenue,groups:[{samples:['Payment'],history:[{question:'Is this payment for services already recorded as accounts receivable, or new revenue?',answer:'Yes'}]}]}).intentCandidate).toBeUndefined();
});

it('uses explicit service purpose with plural or ordinary spelling variation without guessing from a company name',()=>{
  const customer=make('service-another','Another Customer','revenue','credit',revenue.id);
  for(const purpose of ['Cobro por transportes de pasajeros','Pago de trasportes de personas','Cobro por reparaciones de equipos']){
    expect(audit({direction:'credit',account:customer,chart:[...chart,customer],identity:'Another Customer',groups:[group(purpose)],receivableLedgerEmpty:true})).toMatchObject({status:'review',reason:'recognition_basis'});
    expect(audit({direction:'credit',account:customer,chart:[...chart,customer],identity:'Another Customer',groups:[factConfirmed(group(purpose))],receivableLedgerEmpty:true})).toMatchObject({status:'supported'});
  }
  expect(audit({direction:'credit',account:customer,chart:[...chart,customer],identity:'Another Customer',groups:[group('Anticipo por transportes')],receivableLedgerEmpty:true})).toMatchObject({status:'review'});
});

it.each(['no','no tengo desglose de nada','No dispongo del documento','I need to request a statement','Capital 300, intereses 100','No es un gasto de transporte'])('keeps the economic purpose separate from a breakdown response: %s',async(answer)=>{
 const {economicClarificationQuestions}=await import('@/lib/services/economic-clarification-contract');
 const g={history:[{question:economicClarificationQuestions.financing_breakdown.en,answer}],samples:['Example Lender vehicle financing'],operations:[{description:'Example Lender vehicle financing',amount:-400}]};
 expect(audit({account:debt,groups:[g],identity:'Example Lender',relationships:['Tu empresa realiza pagos vinculados a financiación vehicular / préstamo en su relación con esta entidad.']})).toMatchObject({status:'review',reason:'financing_breakdown',intentCandidate:'LOAN_PAYMENT'});
});

it('distinguishes an affirmative economic purpose from explicitly excluded recognition alternatives',()=>{
 const positive=group('Ingreso por servicios de consultoría prestados por la empresa, no es un anticipo ni un saldo pendiente.');
 expect(audit({direction:'credit',account:revenue,groups:[positive],receivableLedgerEmpty:true})).toMatchObject({status:'review',reason:'recognition_basis'});
 expect(audit({direction:'credit',account:revenue,groups:[factConfirmed(positive)],receivableLedgerEmpty:true})).toMatchObject({status:'supported',reason:'exact_account'});
 expect(audit({direction:'credit',account:revenue,groups:[positive],receivableLedgerEmpty:false})).toMatchObject({status:'review',reason:'recognition_basis'});
 for(const answer of ['No es un ingreso por servicios','Ingreso por servicios, no es un servicio','Ingreso por servicios, no estoy seguro','Anticipo por servicios, no es un saldo pendiente','Income from services, not an advance but a loan']){
  expect(audit({direction:'credit',account:revenue,groups:[group(answer)],receivableLedgerEmpty:true}).status).not.toBe('supported');
 }
 expect(audit({direction:'credit',account:revenue,groups:[factConfirmed(group('Revenue for consulting services, not an advance or outstanding balance'))],receivableLedgerEmpty:true})).toMatchObject({status:'supported'});
});

// Independent audit N2/N3: adversarial free text and provenance.
it.each(['Ingreso por servicios que nunca se prestaron','Payment for consulting services never delivered','Es un cliente de servicios','Es una transaccion para Service Revenue (cuenta R1)'])('never certifies free text by matching service keywords: %s',answer=>{
 expect(audit({direction:'credit',account:revenue,groups:[group(answer)],receivableLedgerEmpty:true}).status).not.toBe('supported');
});
it.each(['identity','account_selection'] as const)('does not treat wizard %s as economic purpose',kind=>{
 const g={samples:['Payment'],history:[{question:'Who or what is the entity for your business?',answer:'Payment for consulting services',kind}]};
 expect(audit({direction:'credit',account:revenue,groups:[g],receivableLedgerEmpty:true})).toMatchObject({status:'review',reason:'missing_purpose'});
});
it('does not accept an asserted recognition answer outside its question',()=>{
 const g={samples:['Payment'],history:[{question:'Purpose?',answer:'Cobro por servicios prestados',receiptBasis:'earned_service' as const}]};
 expect(audit({direction:'credit',account:revenue,groups:[g],receivableLedgerEmpty:true})).toMatchObject({status:'review',reason:'recognition_basis'});
});
it('a structured answer cannot silently override contrary economic evidence',()=>{
 for(const answer of ['Ingreso por servicios que nunca se prestaron','Payment for consulting services never delivered','Anticipo por servicios'])expect(audit({direction:'credit',account:revenue,groups:[earned(group(answer))],receivableLedgerEmpty:true}).status).not.toBe('supported');
});

it('a new purpose outside the service vocabulary requires separately confirmed date and recognition facts' ,()=>{
 const g=group('Clases de cerámica ya dictadas a los alumnos');
 expect(audit({direction:'credit',account:revenue,groups:[earned(g)],receivableLedgerEmpty:true})).toMatchObject({status:'review',reason:'conflicting_evidence'});
 expect(audit({direction:'credit',account:revenue,groups:[g],receivableLedgerEmpty:true})).toMatchObject({status:'review',reason:'recognition_basis'});
 expect(audit({direction:'credit',account:revenue,groups:[factConfirmed(g)],receivableLedgerEmpty:true})).toMatchObject({status:'supported',reason:'exact_account'});
});

// Round 3: the recognition choice does not prove the free-text purpose.
it.each([
 'El servicio se prestara el mes que viene',
 'Pago por un trabajo que todavia esta pendiente de realizar',
 'Cobro de la factura 1042 que ya teniamos registrada como venta',
 'Devolvieron el dinero que les habiamos entregado',
 'We will perform the work next quarter',
 'Aporte de capital de mi socio',
])('requires review despite an earned-service choice: %s',answer=>{
 expect(audit({direction:'credit',account:revenue,groups:[earned(group(answer))],receivableLedgerEmpty:true}).status).toBe('review');
});

it('recognition facts cannot certify a new movement, changed purpose or a service delivered after receipt',()=>{
 const g=factConfirmed(group('Clases de cerámica ya dictadas a los alumnos'));
 const options={direction:'credit' as const,account:revenue,receivableLedgerEmpty:true};
 expect(audit({...options,groups:[g]}).status).toBe('supported');
 expect(audit({...options,groups:[{...g,operations:[{...g.operations[0],id:'new-movement'}]}]}).status).toBe('review');
 expect(audit({...options,groups:[{...g,operations:[{...g.operations[0],date:new Date('2025-03-08')}]}]}).status).toBe('review');
 expect(audit({...options,groups:[{...g,history:[{...g.history[0],answer:'Aporte de capital de mi socio'},g.history[1]]}]}).status).toBe('review');
 expect(audit({...options,receivableLedgerEmpty:false,groups:[g]}).status).toBe('review');
});
