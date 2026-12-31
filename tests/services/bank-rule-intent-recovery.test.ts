import {beforeEach,describe,expect,it,vi} from 'vitest';
const m=vi.hoisted(()=>({audit:vi.fn(),find:vi.fn(),update:vi.fn(),used:vi.fn(),transaction:vi.fn(),lock:vi.fn(),auditLog:vi.fn()}));
const reader=vi.hoisted(()=>({bankRule:{findMany:m.find,updateMany:m.update},bankTransaction:{count:m.used},$transaction:m.transaction}));
vi.mock('@/lib/db',()=>({db:reader}));
vi.mock('@/lib/services/bank-rule-audit',()=>({auditBankRules:m.audit}));
vi.mock('@/lib/services/bank-rule-posting-lock',()=>({lockPostingRules:m.lock}));
vi.mock('@/lib/audit',()=>({createAuditLogWithRetry:m.auditLog}));
import {buildIntentRecoveryReview,consolidateRuleIntents,intentRecoveryDecision} from '@/lib/services/bank-rule-intent-recovery';
const rule={id:'r1',updatedAt:new Date('2025-12-30'),intent:null,conditions:[{field:'description',operator:'contains',value:'fixture'}],conditionType:'contains',conditionValue:'fixture',transactionDirection:'debit',glAccountId:'gl1',debitGlAccountId:'gl1',creditGlAccountId:null};
const audit={id:'r1',name:'Fictitious loan',intent:null,intentCandidate:'LOAN_PAYMENT',historicalLocked:false,incoming:0,outgoing:1,findings:['missing_intent','economic_unverified'],history:[{question:'Purpose?',answer:'Loan installment'}],relationships:[],economic:[{direction:'debit',status:'review',reason:'financing_breakdown',intentCandidate:'LOAN_PAYMENT'}]};
beforeEach(()=>{vi.resetAllMocks();m.audit.mockResolvedValue([audit]);m.find.mockResolvedValue([rule]);m.used.mockResolvedValue(0);m.update.mockResolvedValue({count:1});m.transaction.mockImplementation(fn=>fn(reader));});
describe('rule intent recovery metadata only',()=>{
 it('previews the confirmed concept without claiming a financing posting is correct',async()=>{
   const result=await consolidateRuleIntents('c','u',['r1']);
   expect(result.status).toBe('CONFIRMATION_REQUIRED');expect(result.review.rows[0]).toMatchObject({candidate:'LOAN_PAYMENT',eligible:true,stillRequiresReview:true});
   expect(m.transaction).not.toHaveBeenCalled();expect(m.update).not.toHaveBeenCalled();
 });
 it('rejects absent, stale and foreign confirmation fingerprints',async()=>{
   const review=await buildIntentRecoveryReview('c','u',['r1']);
   expect(intentRecoveryDecision(review,true,undefined)).toBe('CONFIRMATION_REQUIRED');
   const foreign=await buildIntentRecoveryReview('c','other',['r1']);
   expect((await consolidateRuleIntents('c','u',['r1'],true,foreign.snapshot)).status).toBe('CONFIRMATION_REQUIRED');
   m.audit.mockResolvedValue([{...audit,history:[{question:'Purpose?',answer:'Different confirmation'}]}]);
   expect((await consolidateRuleIntents('c','u',['r1'],true,review.snapshot)).status).toBe('CONFIRMATION_REQUIRED');
   expect(m.update).not.toHaveBeenCalled();
 });
 it('with consent updates only intent and preserves the outstanding financial review',async()=>{
   const preview=await buildIntentRecoveryReview('c','u',['r1']);
   const result=await consolidateRuleIntents('c','u',['r1'],true,preview.snapshot);
   expect(result).toMatchObject({status:'SAVED',saved:1});
   expect(m.lock).toHaveBeenCalledWith(reader,'c',['r1']);
   expect(m.update).toHaveBeenCalledExactlyOnceWith({where:{id:'r1',companyId:'c',intent:null},data:{intent:'LOAN_PAYMENT'}});
   expect(m.auditLog).toHaveBeenCalledOnce();
   expect(JSON.parse(m.auditLog.mock.calls[0][0].details)).toMatchObject({intent:'LOAN_PAYMENT',previousIntent:null,stillRequiresReview:true});
 });
 it.each([{...audit,historicalLocked:true},{...audit,intentCandidate:null},{...audit,findings:['economic_conflict']}])('does not consolidate a locked, unknown or incompatible rule',async(row)=>{
   m.audit.mockResolvedValue([row]);
   const review=await buildIntentRecoveryReview('c','u',['r1']);
   expect(review.blocked).toBe(true);
   expect((await consolidateRuleIntents('c','u',['r1'],true,review.snapshot)).status).toBe('BLOCKED');
   expect(m.update).not.toHaveBeenCalled();
 });
 it('fails closed when another transaction generates an entry between review and saving',async()=>{
   const review=await buildIntentRecoveryReview('c','u',['r1']);m.used.mockResolvedValue(1);
   await expect(consolidateRuleIntents('c','u',['r1'],true,review.snapshot)).rejects.toThrow('already generated entries');
   expect(m.update).not.toHaveBeenCalled();
 });
 it('refuses selection outside scope and duplicate IDs',async()=>{
   await expect(buildIntentRecoveryReview('c','u',['r1','r1'])).rejects.toThrow('Invalid rule selection');
   m.find.mockResolvedValue([]);await expect(buildIntentRecoveryReview('c','u',['foreign'])).rejects.toThrow('Rule selection not found');
 });
});
