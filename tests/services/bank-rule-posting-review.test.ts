import {beforeEach,describe,expect,it,vi} from 'vitest';
const m=vi.hoisted(()=>({rules:vi.fn(),transactions:vi.fn(),accounts:vi.fn(),periods:vi.fn(),audit:vi.fn()}));
vi.mock('@/lib/db',()=>({db:{bankRule:{findMany:m.rules},bankTransaction:{findMany:m.transactions},glAccount:{findMany:m.accounts},fiscalPeriod:{findMany:m.periods}}}));
vi.mock('@/lib/services/bank-rule-audit',()=>({auditBankRules:m.audit}));
import {buildPostingReview,postingReviewDecision} from '@/lib/services/bank-rule-posting-review';
import type {MatchResult} from '@/lib/services/apply-all-engine';
const rule={id:'rule',name:'Confirmed service',isActive:true,postingMode:'post',transactionDirection:'credit',intent:null,conditions:[{field:'description',operator:'contains',value:'Example'}],conditionType:'contains',conditionValue:'Example',glAccountId:'account',debitGlAccountId:null,creditGlAccountId:'account'};
const account={id:'account',name:'Service Revenue',code:'DYNAMIC',accountType:'revenue',normalBalance:'credit',parentId:null,isActive:true};
const tx={id:'tx',date:new Date('2026-03-10'),description:'Example payment',amount:125,glAccountId:null,matchedRuleId:null,journalEntryId:null,isReconciled:false,isIgnored:false,statement:{bankAccountId:'bank'}};
const audit={id:'rule',assigned:0,findings:['missing_intent'],economic:[{direction:'credit',status:'supported',reason:'exact_account'}],history:[{question:'Purpose?',answer:'Confirmed service'}],relationships:[]};
const match:MatchResult={matchedRules:[{rule:{id:'rule',name:rule.name,priority:1},txIds:['tx'],confidenceDistribution:{high:1,medium:0,low:0}}],transactions:[{id:'tx',description:tx.description,amount:125}],totalAmount:125,totalCount:1,remaining:0};
beforeEach(()=>{vi.resetAllMocks();m.rules.mockResolvedValue([rule]);m.transactions.mockResolvedValue([tx]);m.accounts.mockResolvedValue([account]);m.audit.mockResolvedValue([audit]);m.periods.mockResolvedValue([]);});
describe('preventive posting review',()=>{
 it('always demands explicit confirmation of the exact preview even if the account is supported',async()=>{
  const review=await buildPostingReview('tenant','operator',match);
  expect(review.blocked).toBe(false);expect(review.rows[0]).toMatchObject({ruleId:'rule',account:{code:'DYNAMIC',name:'Service Revenue'},movements:[{id:'tx',date:'2026-03-10',amount:125}]});
  expect(postingReviewDecision(review,false,review.snapshot)).toBe('CONFIRMATION_REQUIRED');
  expect(postingReviewDecision(review,true,undefined)).toBe('CONFIRMATION_REQUIRED');
  expect(postingReviewDecision(review,true,'stale')).toBe('CONFIRMATION_REQUIRED');
  expect(postingReviewDecision(review,true,review.snapshot)).toBe('EXECUTED');
  expect(m.audit).toHaveBeenCalledWith('tenant','operator',['rule'],expect.objectContaining({forPosting:true,postingMovementIds:['tx'],reader:expect.any(Object)}));
 });
 it('blocks confirmed incompatible account without an override',async()=>{
  m.audit.mockResolvedValue([{...audit,economic:[{direction:'credit',status:'conflict',reason:'account_mismatch'}]}]);
  const review=await buildPostingReview('tenant','operator',match);expect(review.rows[0].reasons).toContain('economic_reason_account_mismatch');expect(postingReviewDecision(review,true,review.snapshot)).toBe('BLOCKED');
 });
 it('blocks missing decisive economic information rather than accepting direction alone',async()=>{
  m.audit.mockResolvedValue([{...audit,economic:[{direction:'credit',status:'review',reason:'missing_purpose'}]}]);
  const review=await buildPostingReview('tenant','operator',match);expect(postingReviewDecision(review,true,review.snapshot)).toBe('BLOCKED');
 });
 it('invalidates a previously confirmed account after the actual destination changes',async()=>{
  const old=await buildPostingReview('tenant','operator',match);
  m.rules.mockResolvedValue([{...rule,creditGlAccountId:'other',glAccountId:'other'}]);m.accounts.mockResolvedValue([account,{...account,id:'other',name:'Other Revenue',code:'OTHER'}]);
  const next=await buildPostingReview('tenant','operator',match);expect(next.snapshot).not.toBe(old.snapshot);expect(postingReviewDecision(next,true,old.snapshot)).toBe('CONFIRMATION_REQUIRED');
 });
 it('invalidates even equal movement count if the actual description, date or amount changes',async()=>{
  const old=await buildPostingReview('tenant','operator',match);m.transactions.mockResolvedValue([{...tx,amount:126}]);
  const next=await buildPostingReview('tenant','operator',match);expect(next.snapshot).not.toBe(old.snapshot);
 });
 it('blocks movement already assigned and prevents double posting',async()=>{
  m.transactions.mockResolvedValue([{...tx,journalEntryId:'posted'}]);
  const result=await buildPostingReview('tenant','operator',match);expect(result.rows[0].reasons).toContain('already_assigned');expect(result.blocked).toBe(true);
 });
 it('rejects foreign movements and duplicate transaction IDs',async()=>{
  m.transactions.mockResolvedValue([]);await expect(buildPostingReview('tenant','operator',match)).rejects.toThrow('scope changed');
  await expect(buildPostingReview('tenant','operator',{...match,matchedRules:[{...match.matchedRules[0],txIds:['tx','tx']}]})).rejects.toThrow('duplicate');
 });
 it('cannot use preview from another user or company',async()=>{
  const first=await buildPostingReview('tenant','operator',match),second=await buildPostingReview('tenant','other',match);
  expect(first.snapshot).not.toBe(second.snapshot);
  expect(m.transactions.mock.calls[0][0].where.statement).toMatchObject({companyId:'tenant',bankAccount:{companyId:'tenant'}});
 });
 it('previews classification-only without granting permission to post and exposes previous use',async()=>{
  m.rules.mockResolvedValue([{...rule,postingMode:'classify_only'}]);m.audit.mockResolvedValue([{...audit,assigned:5,posted:5}]);
  const result=await buildPostingReview('tenant','operator',match);expect(result.rows[0]).toMatchObject({historicalUse:true,postingMode:'classify_only',reasons:[]});expect(postingReviewDecision(result,false,result.snapshot)).toBe('CONFIRMATION_REQUIRED');
 });
 it('no movements means no posting and no confirmation dance',async()=>{
  const r=await buildPostingReview('tenant','operator',{...match,matchedRules:[],transactions:[],totalCount:0});expect(r.rows).toEqual([]);expect(postingReviewDecision(r,false,undefined)).toBe('EXECUTED');
 });
 it('does not allow a rule to debit and credit the same bank GL account',async()=>{
  const original=await buildPostingReview('tenant','operator',match);
  m.transactions.mockResolvedValue([{...tx,statement:{bankAccountId:'bank',bankAccount:{glAccountId:account.id}}}]);
  const review=await buildPostingReview('tenant','operator',match);
  expect(review.rows[0].reasons).toContain('bank_counterparty_same');expect(review.blocked).toBe(true);
  expect(review.snapshot).not.toBe(original.snapshot);expect(postingReviewDecision(review,true,review.snapshot)).toBe('BLOCKED');
 });

 it('blocks a closed fiscal period in the preview, even for a verified account',async()=>{
  m.periods.mockResolvedValue([{startDate:new Date('2026-03-10'),endDate:new Date('2026-03-10')}]);
  const review=await buildPostingReview('tenant','operator',match);expect(review.blocked).toBe(true);
  expect(review.rows[0].reasons).toContain('fiscal_period_locked');expect(postingReviewDecision(review,true,review.snapshot)).toBe('BLOCKED');
 });

});
