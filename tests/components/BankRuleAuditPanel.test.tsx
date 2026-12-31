// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import {render, screen, cleanup, waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {afterEach,expect,it,vi} from 'vitest';
import {BankRuleAuditPanel} from '@/components/spa/BankRuleAuditPanel';
vi.mock('@/store/language-store',()=>({useLanguageStore:(selector:any)=>selector({t:(key:string)=>key,language:'es'})}));
afterEach(()=>{cleanup();vi.unstubAllGlobals()});
it('opens a read-only audit, renders historical answer and does not ask again',async()=>{
 const fetchMock=vi.fn(async(_url:string,_init?:RequestInit)=>({ok:true,json:async()=>({data:[{id:'1',name:'Example',status:'review',direction:'debit',active:true,accounts:[],incoming:0,outgoing:1,assigned:0,mismatches:0,overlaps:0,intent:null,relationships:[],history:[{question:'Purpose?',answer:'Loan installment'}],findings:['missing_intent']}]})}));
 vi.stubGlobal('fetch',fetchMock);
 render(<BankRuleAuditPanel companyId="company"/>);const user=userEvent.setup();await user.click(screen.getByRole('button',{name:'bankRules.audit.all'}));await screen.findByTestId('rule-audit-summary');await user.click(screen.getByText('Example').closest('article')!.querySelector('summary')!);
 expect(screen.getByText('Loan installment')).toBeVisible();expect(screen.queryByText('bankRules.audit.clarify')).not.toBeInTheDocument();
 expect(fetchMock).toHaveBeenCalledTimes(1);expect(fetchMock.mock.calls[0][0]).toBe('/api/bank-rules/audit?companyId=company');expect(fetchMock.mock.calls[0][1]).not.toHaveProperty('method');
});

it('reanalyzes exactly the selected rule IDs without changing any rule',async()=>{
 const fetchMock=vi.fn(async(_url:string,_init?:RequestInit)=>({ok:true,json:async()=>({data:[]})}));
 vi.stubGlobal('fetch',fetchMock);render(<BankRuleAuditPanel companyId="company" selectedIds={['r1','r2']}/>);await userEvent.setup().click(screen.getByRole('button',{name:'bankRules.audit.selected'}));await screen.findByTestId('rule-audit-summary');
 expect(fetchMock).toHaveBeenCalledTimes(1);expect(fetchMock.mock.calls[0][1]).toMatchObject({method:'POST',body:JSON.stringify({ruleIds:['r1','r2']})});
});

it('separates economic findings from the missing structured intent and shows the specific remaining check',async()=>{
 const rows=[{id:'1',name:'Rule backed',status:'review',direction:'debit',active:true,accounts:[],incoming:0,outgoing:1,assigned:0,mismatches:0,overlaps:0,intent:null,relationships:[],history:[],findings:['missing_intent'],economic:[{direction:'debit',status:'supported',reason:'exact_account',reference:{code:'DYN',name:'Actual account'}}]},
 {id:'2',name:'Loan to review',status:'review',direction:'debit',active:true,accounts:[],incoming:0,outgoing:1,assigned:0,mismatches:0,overlaps:0,intent:null,relationships:['Confirmed lender'],history:[],findings:['missing_intent','economic_unverified'],economic:[{direction:'debit',status:'review',reason:'financing_breakdown'}]}];
 vi.stubGlobal('fetch',vi.fn(async()=>({ok:true,json:async()=>({data:rows})})));
 render(<BankRuleAuditPanel companyId="company"/>);const user=userEvent.setup();await user.click(screen.getByRole('button',{name:'bankRules.audit.all'}));
 const summary=await screen.findByTestId('economic-audit-summary');expect(summary).toHaveTextContent('bankRules.audit.workflow_ready: 1');expect(summary).toHaveTextContent('bankRules.audit.workflow_manual: 1');
 const backed=screen.getByText('Rule backed').closest('article')!;
 expect(backed).toHaveClass('border-l-emerald-500');
 expect(backed.querySelector('[data-testid=rule-status-label]')).toHaveTextContent('bankRules.audit.workflow_ready');
 expect(backed.querySelector('[data-testid=rule-status-label]')).toHaveTextContent('bankRules.audit.intent_pending');
 expect(backed.querySelector('[data-testid=rule-status-label]')).not.toHaveTextContent('bankRules.audit.review');
 const pending=screen.getByText('Loan to review').closest('article')!;
 expect(pending).toHaveClass('border-l-amber-500');
 const details=pending.querySelector('details')!; const status=pending.querySelector('[data-testid=rule-status-label]')!; expect(status).toHaveTextContent('bankRules.audit.workflow_manual');expect(status).toHaveTextContent('(bankRules.audit.intent_pending)');expect(details.open).toBe(false);await user.click(status);expect(details.open).toBe(false);await user.click(details.querySelector('summary')!);expect(details.open).toBe(true);expect(screen.getByText('bankRules.audit.economic_reason_financing_breakdown',{exact:false})).toBeVisible();
 expect(screen.queryByText('bankRules.audit.clarify')).not.toBeInTheDocument();
});
it('only consolidates recovered intent after an explicit second confirmation, leaving accounting review pending',async()=>{
 const rule={id:'r1',name:'Confirmed loan',status:'review',direction:'debit',active:true,accounts:[],incoming:0,outgoing:1,assigned:0,mismatches:0,overlaps:0,intent:null,intentCandidate:'LOAN_PAYMENT',relationships:[],history:[{question:'Purpose?',answer:'Loan installment'}],findings:['missing_intent','economic_unverified'],economic:[{direction:'debit',status:'review',reason:'financing_breakdown',intentCandidate:'LOAN_PAYMENT'}]};
 const review={snapshot:'a'.repeat(64),blocked:false,rows:[{ruleId:'r1',name:rule.name,candidate:'LOAN_PAYMENT',eligible:true,reason:'recoverable',stillRequiresReview:true}]};
 let saved=false;
 const mock=vi.fn(async(url:string,init?:RequestInit)=>{
   if(url.includes('/intent-recovery')){
     const request=JSON.parse(String(init?.body));
     if(request.confirmed){expect(request).toEqual({ruleIds:['r1'],confirmed:true,snapshot:review.snapshot});saved=true;return {ok:true,json:async()=>({status:'SAVED',saved:1,review})};}
     expect(request).toEqual({ruleIds:['r1']});return {ok:true,json:async()=>({status:'CONFIRMATION_REQUIRED',review,saved:0})};
   }
   return {ok:true,json:async()=>({data:[saved?{...rule,intent:'LOAN_PAYMENT',intentCandidate:undefined}:rule]})};
 });
 vi.stubGlobal('fetch',mock);
 render(<BankRuleAuditPanel companyId="company"/>);const user=userEvent.setup();await user.click(screen.getByRole('button',{name:'bankRules.audit.all'}));await screen.findByTestId('rule-audit-summary');
 expect(saved).toBe(false);
 await user.click(screen.getByRole('button',{name:'bankRules.audit.intent_recovery_prepare'}));
 expect(await screen.findByTestId('intent-recovery-preview')).toHaveTextContent('bankRules.audit.intent_recovery_review_remains');
 expect(saved).toBe(false);await user.click(screen.getByRole('button',{name:'common.cancel'}));expect(saved).toBe(false);
 await user.click(screen.getByRole('button',{name:'bankRules.audit.intent_recovery_prepare'}));
 await screen.findByTestId('intent-recovery-preview');
 await user.click(screen.getByRole('button',{name:'bankRules.audit.intent_recovery_confirm'}));
 await waitFor(()=>expect(saved).toBe(true));expect(await screen.findByText('bankRules.audit.intent_recovery_saved')).toBeVisible();
 expect(screen.getByTestId('economic-audit-summary')).toHaveTextContent('bankRules.audit.workflow_manual: 1');
});

it('edits the selected historical answer with Enter, refreshes only that row and preserves its open detail',async()=>{
 const base={id:'r1',name:'Clarification fixture',status:'review',direction:'debit',active:true,accounts:[],incoming:0,outgoing:1,assigned:0,mismatches:0,overlaps:0,intent:null,relationships:[],findings:['missing_intent','economic_unverified'],economic:[{direction:'debit',status:'review',reason:'account_not_resolved'}],history:[{question:'Purpose?',answer:'yes',editRef:'a'.repeat(64)}]};
 const updated={...base,history:[{question:'Purpose?',answer:'bank fee',previousAnswers:['yes'],editRef:'b'.repeat(64)}],economic:[{direction:'debit',status:'supported',reason:'exact_account'}],findings:['missing_intent']};
 const mock=vi.fn(async(url:string,init?:RequestInit)=>url.includes('clarification-correction')?{ok:true,json:async()=>({status:'SAVED',row:updated})}:{ok:true,json:async()=>({data:[base]})});
 vi.stubGlobal('fetch',mock);render(<BankRuleAuditPanel companyId="company"/>);const user=userEvent.setup();await user.click(screen.getByRole('button',{name:'bankRules.audit.all'}));await screen.findByTestId('rule-audit-summary');
 const article=screen.getByText(base.name).closest('article')!;const details=article.querySelector('details')!;
 await user.click(details.querySelector('summary')!);await user.click(screen.getByRole('button',{name:'bankRules.audit.correction_edit'}));const input=screen.getByRole('textbox',{name:'bankRules.audit.correction_answer'});await user.clear(input);await user.type(input,'bank fee{enter}');
 expect(await screen.findByText('bank fee')).toBeVisible();expect(details.open).toBe(true);expect(article).toHaveTextContent('bankRules.audit.workflow_ready');expect(article).toHaveTextContent('bankRules.audit.correction_previous');
 expect(mock).toHaveBeenCalledTimes(2);expect(JSON.parse(String(mock.mock.calls[1][1]?.body))).toEqual({ruleId:'r1',editRef:'a'.repeat(64),answer:'bank fee',confirmed:true});
});

it('displays the recorded answer in the active language and explains the remaining evidence without repeating the question',async()=>{
 const row={id:'r1',name:'Reviewed finance',status:'review',direction:'debit',active:true,accounts:[],incoming:0,outgoing:1,assigned:0,mismatches:0,overlaps:0,intent:null,relationships:[],history:[{question:'Do you have the breakdown?',questionDisplay:{es:'Desglose disponible?',en:'Do you have the breakdown?'},answerKind:'evidence_availability',answer:'no tengo desglose de nada'}],findings:['missing_intent','economic_unverified'],economic:[{direction:'debit',status:'review',reason:'financing_breakdown',intentCandidate:'LOAN_PAYMENT'}]};
 vi.stubGlobal('fetch',vi.fn(async()=>({ok:true,json:async()=>({data:[row]})})));render(<BankRuleAuditPanel companyId="company"/>);const user=userEvent.setup();await user.click(screen.getByRole('button',{name:'bankRules.audit.all'}));await screen.findByTestId('rule-audit-summary');await user.click(screen.getByText('Reviewed finance').closest('article')!.querySelector('summary')!);
 expect(screen.getByText('Desglose disponible?')).toBeVisible();expect(screen.queryByText('Do you have the breakdown?')).not.toBeInTheDocument();expect(screen.getByText('no tengo desglose de nada')).toBeVisible();expect(screen.getByText('bankRules.audit.workflow_manual_split')).toBeVisible();expect(screen.queryByText('bankRules.audit.correction_followup_title')).not.toBeInTheDocument();
});

it('pressing Enter without changing an answer reanalyzes visibly without saving it again',async()=>{
 const row={id:'r1',name:'Unresolved finance',status:'review',direction:'debit',active:true,accounts:[],incoming:0,outgoing:1,assigned:0,mismatches:0,overlaps:0,intent:null,relationships:[],history:[{question:'Breakdown?',answerKind:'evidence_availability',answer:'no tengo desglose de nada',editRef:'ref'}],findings:['economic_unverified','missing_intent'],economic:[{direction:'debit',status:'review',reason:'financing_breakdown',intentCandidate:'LOAN_PAYMENT'}]};
 const mock=vi.fn(async(_url:string,_init?:RequestInit)=>({ok:true,json:async()=>({data:[row]})}));vi.stubGlobal('fetch',mock);
 render(<BankRuleAuditPanel companyId="company"/>);const user=userEvent.setup();
 await user.click(screen.getByRole('button',{name:'bankRules.audit.all'}));await screen.findByTestId('rule-audit-summary');await user.click(screen.getByText('Unresolved finance').closest('article')!.querySelector('summary')!);await user.click(screen.getByRole('button',{name:'bankRules.audit.correction_edit'}));await user.type(screen.getByRole('textbox',{name:'bankRules.audit.correction_answer'}),'{enter}');
 expect(await screen.findByText('bankRules.audit.workflow_refreshed_manual')).toBeVisible();
 expect(mock).toHaveBeenCalledTimes(2);expect(mock.mock.calls[1][0]).toContain('/api/bank-rules/audit?');expect(mock.mock.calls[1][1]).toMatchObject({method:'POST'});expect(screen.getByTestId('economic-audit-summary')).toHaveTextContent('bankRules.audit.workflow_manual: 1');
});
it('shows a direct action for a conflicting account and opens the existing rule editor',async()=>{
 const row={id:'r1',name:'Wrong account',status:'risk',direction:'credit',active:true,accounts:[],incoming:1,outgoing:0,assigned:0,mismatches:0,overlaps:0,intent:null,relationships:[],history:[],findings:['economic_conflict'],economic:[{direction:'credit',status:'conflict',reason:'account_mismatch',reference:{code:'4020',name:'Revenue'}}]};
 const open=vi.fn(()=>true);vi.stubGlobal('fetch',vi.fn(async()=>({ok:true,json:async()=>({data:[row]})})));render(<BankRuleAuditPanel companyId="company" onReviewRule={open}/>);const user=userEvent.setup();await user.click(screen.getByRole('button',{name:'bankRules.audit.all'}));await screen.findByTestId('rule-audit-summary');await user.click(screen.getByText('Wrong account').closest('article')!.querySelector('summary')!);await user.click(screen.getByRole('button',{name:'bankRules.audit.workflow_edit_rule'}));expect(open).toHaveBeenCalledWith('r1');
});

it('collects distinct service facts and prevents a partially filled factual correction from being submitted',async()=>{
 const row={id:'r1',name:'Service to verify',status:'review',direction:'credit',active:true,accounts:[],incoming:1,outgoing:0,assigned:0,mismatches:0,overlaps:0,intent:null,relationships:[],history:[{question:'Purpose?',answer:'A bespoke service'}],findings:['economic_unverified'],economic:[{direction:'credit',status:'review',reason:'recognition_basis'}],followups:[{key:'recognition_basis',ref:'a'.repeat(64),count:1,answerKind:'receipt_basis',question:{es:'¿Qué tipo de cobro es?',en:'What kind of receipt is it?'}}]};
 const fetchMock=vi.fn(async(url:string,_init?:RequestInit)=>url.includes('clarification-correction')?{ok:true,json:async()=>({status:'SAVED',row:{...row,followups:[]}})}:{ok:true,json:async()=>({data:[row]})});
 vi.stubGlobal('fetch',fetchMock);render(<BankRuleAuditPanel companyId="company"/>);const user=userEvent.setup();
 await user.click(screen.getByRole('button',{name:'bankRules.audit.all'}));await screen.findByTestId('rule-audit-summary');await user.click(screen.getByText(row.name).closest('article')!.querySelector('summary')!);
 await user.click(screen.getByRole('button',{name:'bankRules.audit.correction_followup_answer'}));
 await user.selectOptions(screen.getByRole('combobox',{name:'bankRules.audit.correction_answer'}),'earned_service');
 await user.type(screen.getByLabelText('bankRules.audit.receipt_service_description'),'Reparación de lámpara');
 expect(screen.getByRole('button',{name:'bankRules.audit.correction_save'})).toBeDisabled();
 const date=screen.getByLabelText('bankRules.audit.receipt_service_date');
 await user.type(date,'2025-03-09');
 expect(screen.getByRole('button',{name:'bankRules.audit.correction_save'})).toBeDisabled();
 await user.click(screen.getByRole('checkbox',{name:'bankRules.audit.receipt_facts_confirm'}));
 await user.click(screen.getByRole('button',{name:'bankRules.audit.correction_save'}));
 await waitFor(()=>expect(fetchMock).toHaveBeenCalledTimes(2));
 expect(JSON.parse(String(fetchMock.mock.calls[1][1]?.body))).toMatchObject({confirmed:true,receiptBasis:'earned_service',receiptFacts:{providedOn:'2025-03-09',serviceDescription:'Reparación de lámpara',notPreviouslyRecognized:true,correctsPriorPurpose:true}});
});
