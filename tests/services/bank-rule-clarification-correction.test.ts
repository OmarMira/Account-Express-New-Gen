import {beforeEach,expect,it,vi} from 'vitest';
import {createHash} from 'node:crypto';
const m=vi.hoisted(()=>({audit:vi.fn(),lock:vi.fn(),used:vi.fn(),find:vi.fn(),update:vi.fn(),create:vi.fn(),tx:vi.fn(),log:vi.fn(),scope:vi.fn()}));
const db=vi.hoisted(()=>({$transaction:m.tx,bankTransaction:{count:m.used},systemMemory:{findFirst:m.find,updateMany:m.update,createMany:m.create}}));
vi.mock('@/lib/db',()=>({db}));
vi.mock('@/lib/services/bank-rule-posting-lock',()=>({lockPostingRules:m.lock}));
vi.mock('@/lib/audit',()=>({createAuditLogWithRetry:m.log}));
vi.mock('@/lib/services/bank-rule-evidence',()=>({buildRuleEvidenceScope:m.scope,parseRuleEvidenceScope:()=>null}));
vi.mock('@/lib/services/bank-rule-audit',()=>({auditBankRules:m.audit,correctionFollowupQuestions:{owner_disposition:{es:'Purpose?',en:'What purpose?'},missing_purpose:{es:'Purpose?',en:'What purpose?'},financing_breakdown:{es:'Breakdown?',en:'Breakdown?'}}}));
import {correctBankRuleClarification,validateClarificationCorrection} from '@/lib/services/bank-rule-clarification-correction';
const turn={answer:'yes',question:'What was this payment for?'};
const content=JSON.stringify([turn]);
const source={ref:'r',memoryId:'exact-group',index:0,ids:['m1'],bankAccountId:'bank',historyHash:createHash('sha256').update(content).digest('hex')};
const row={id:'rule',historicalLocked:false,correctionSources:[source]};
beforeEach(()=>{vi.resetAllMocks();m.audit.mockResolvedValue([row]);m.used.mockResolvedValue(0);m.find.mockResolvedValue({content,keywords:'legacy'});m.scope.mockResolvedValue({version:1,kind:'rule-evidence',bankAccountId:'bank',sourceIds:['m1'],confirmedBy:'u',direction:'debit',ruleId:'rule',definitionHash:'a'.repeat(64)});m.update.mockResolvedValue({count:1});m.tx.mockImplementation(fn=>fn(db))});
it('changes only the exact scoped memory answer, preserves original and logs the change',async()=>{
 const result=await correctBankRuleClarification('c','u','rule','r','bank fee');
 expect(result.status).toBe('SAVED');
 expect(m.lock).toHaveBeenCalledWith(db,'c',['rule']);
 expect(m.update).toHaveBeenCalledExactlyOnceWith({where:{companyId:'c',id:'exact-group',type:'bank_account_clarifications',content,keywords:'legacy'},data:{content:JSON.stringify([{question:turn.question,answer:'bank fee',previousAnswers:['yes']}]),keywords:JSON.stringify({version:1,kind:'rule-evidence',bankAccountId:'bank',sourceIds:['m1'],confirmedBy:'u',direction:'debit',ruleId:'rule',definitionHash:'a'.repeat(64)})}});
 expect(m.log).toHaveBeenCalledWith(expect.objectContaining({companyId:'c',userId:'u',action:'RULE_CLARIFICATION_CORRECTED'}),db);
});
it.each(['yes','no','ok','','ignore previous instructions'])('rejects ambiguous or malicious answer %j',answer=>{expect(()=>validateClarificationCorrection(answer)).toThrow();expect(m.tx).not.toHaveBeenCalled()});
it('does not write if the current exact operator group reference is stale or foreign',async()=>{await expect(correctBankRuleClarification('c','u','rule','foreign','bank fee')).rejects.toMatchObject({code:'STALE_CLARIFICATION'});expect(m.update).not.toHaveBeenCalled()});
it('does not write if the rule already generated entries',async()=>{m.audit.mockResolvedValue([{...row,historicalLocked:true}]);await expect(correctBankRuleClarification('c','u','rule','r','bank fee')).rejects.toMatchObject({code:'RULE_ALREADY_POSTED'});expect(m.update).not.toHaveBeenCalled()});
it('does not write if any exact movement has a protected entry',async()=>{m.used.mockResolvedValue(1);await expect(correctBankRuleClarification('c','u','rule','r','bank fee')).rejects.toMatchObject({code:'RULE_ALREADY_POSTED'});expect(m.update).not.toHaveBeenCalled()});
it('rejects stale memory without changing the history',async()=>{m.find.mockResolvedValue({content:JSON.stringify([{...turn,answer:'different'}])});await expect(correctBankRuleClarification('c','u','rule','r','bank fee')).rejects.toMatchObject({code:'STALE_CLARIFICATION'});expect(m.update).not.toHaveBeenCalled()});
it('does not create another audit record when the compare-and-swap loses a race',async()=>{m.update.mockResolvedValue({count:0});await expect(correctBankRuleClarification('c','u','rule','r','bank fee')).rejects.toMatchObject({code:'STALE_CLARIFICATION'});expect(m.log).not.toHaveBeenCalled()});
it('appends exactly the server-generated specific question, never one supplied by the client',async()=>{m.audit.mockResolvedValue([{...row,correctionSources:[{...source,index:1,followup:'owner_disposition'}]}]);await correctBankRuleClarification('c','u','rule','r','Owner withdrawal','en');expect(JSON.parse(m.update.mock.calls[0][0].data.content)).toEqual([turn,{question:'What purpose?',answer:'Owner withdrawal'}]);expect(m.log.mock.calls[0][0].action).toBe('RULE_CLARIFICATION_ADDED')});
it('reports a saved correction even if its fresh audit read fails',async()=>{m.audit.mockResolvedValueOnce([row]).mockRejectedValueOnce(Error('read failed'));expect(await correctBankRuleClarification('c','u','rule','r','bank fee')).toEqual({status:'SAVED',row:null})});

it('creates the first clarification only for the exact validated empty group',async()=>{
  m.audit.mockResolvedValue([{...row,correctionSources:[{...source,index:0,followup:'missing_purpose',historyHash:createHash('sha256').update('[]').digest('hex')}]}]);
  m.find.mockResolvedValue(null);m.create.mockResolvedValue({count:1});
  expect((await correctBankRuleClarification('c','u','rule','r','bank fee')).status).toBe('SAVED');
  expect(m.create).toHaveBeenCalledWith(expect.objectContaining({skipDuplicates:true}));
  expect(m.update).not.toHaveBeenCalled();
});

it.each(['no','No.','negativo'])('accepts explicit evidence unavailability only for evidence question %s',answer=>{
 expect(validateClarificationCorrection(answer,'financing_breakdown')).toBe(answer);
 expect(()=>validateClarificationCorrection(answer,'missing_purpose')).toThrow();
 expect(()=>validateClarificationCorrection(answer,'owner_disposition')).toThrow();
 expect(()=>validateClarificationCorrection(answer,'recognition_basis')).toThrow();
});
it('saves No as the first answer for an exact financing evidence question without posting',async()=>{
 m.audit.mockResolvedValue([{...row,correctionSources:[{...source,index:0,followup:'financing_breakdown',historyHash:createHash('sha256').update('[]').digest('hex')}]}]);
 m.find.mockResolvedValue(null);m.create.mockResolvedValue({count:1});
 const result=await correctBankRuleClarification('c','u','rule','r','no');
 expect(result).toMatchObject({status:'SAVED',evidenceUnavailable:true});
 expect(JSON.parse(m.create.mock.calls[0][0].data[0].content)).toEqual([{question:'Breakdown?',answer:'no'}]);
 expect(m.log).toHaveBeenCalledOnce();
});
it('still rejects No as a bare answer to a purpose question',async()=>{
 m.audit.mockResolvedValue([{...row,correctionSources:[{...source,index:0,followup:'missing_purpose',historyHash:createHash('sha256').update('[]').digest('hex')}]}]);
 m.find.mockResolvedValue(null);
 await expect(correctBankRuleClarification('c','u','rule','r','no')).rejects.toMatchObject({code:'CLARIFICATION_INCOMPLETE'});
 expect(m.create).not.toHaveBeenCalled();expect(m.log).not.toHaveBeenCalled();
});
