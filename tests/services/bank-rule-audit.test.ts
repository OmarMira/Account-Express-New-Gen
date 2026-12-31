import {beforeEach,describe,it,expect,vi} from 'vitest';
const m=vi.hoisted(()=>({rules:vi.fn(),accounts:vi.fn(),banks:vi.fn(),movements:vi.fn(),structure:vi.fn(),validate:vi.fn(),memory:vi.fn(),history:vi.fn(),company:vi.fn()}));
vi.mock('@/lib/db',()=>({db:{companyModuleEntitlement:{findFirst:vi.fn(async ({where}:{where:{moduleKey:string}})=>({enabled:['accounting','banking'].includes(where.moduleKey)}))},bankRule:{findMany:m.rules},glAccount:{findMany:m.accounts},bankAccount:{findMany:m.banks},bankTransaction:{findMany:m.movements},company:{findUnique:m.company},systemMemory:{findMany:m.memory},companyMember:{findMany:vi.fn(async()=>[{userId:'operator'}])}}}));
vi.mock('@/lib/services/active-rule-integrity',async(importOriginal)=>({...await importOriginal<typeof import('@/lib/services/active-rule-integrity')>(),validateActiveRuleAccountingIntegrity:m.validate}));
vi.mock('@/lib/services/company-structure-reader',()=>({readCompanyStructure:m.structure}));
import {exactBankClarificationId} from '@/lib/services/assistant-conversation-memory';
import {auditBankRules} from '@/lib/services/bank-rule-audit';
const base={id:'r1',name:'Example counterparty',companyId:'tenant',isActive:true,intent:null,transactionDirection:'debit',priority:1,glAccountId:'a',debitGlAccountId:null,creditGlAccountId:null,conditions:[{field:'description',operator:'contains',value:'EXAMPLE'}],conditionType:'contains',conditionValue:'EXAMPLE',entityContext:null};
const movement=(id:string,amount:number,extras={})=>({id,date:new Date('2026-01-01'),description:'EXAMPLE',amount,matchedRuleId:null,glAccountId:null,statement:{bankAccountId:'bank'},...extras});
beforeEach(()=>{
 vi.resetAllMocks();m.company.mockResolvedValue({legalName:'Fictitious Co'});m.rules.mockResolvedValue([base]);m.accounts.mockResolvedValue([{id:'a',name:'Example liability',code:'2000',isActive:true,accountType:'liability',normalBalance:'credit',parentId:null}]);m.banks.mockResolvedValue([{id:'bank',isActive:true}]);m.movements.mockResolvedValue([movement('out',-125),movement('in',125),movement('zero',0)]);m.structure.mockResolvedValue({categories:[{entities:[{name:'Example counterparty',relationship:'Identified counterparty'}]}]});m.validate.mockResolvedValue(undefined);m.history.mockResolvedValue([{question:'What is the payment?',answer:'A loan installment'}]);m.memory.mockImplementation(async()=>Promise.all(['out','in'].map(async id=>({id:exactBankClarificationId('tenant','operator','bank',[id]),keywords:'legacy',content:JSON.stringify(await m.history('tenant',id)),updatedAt:new Date('2026-01-01')}))));
});
describe('read-only bank rule reanalysis',()=>{
 it('uses signed canonical matches and retrieves current operator historical evidence without guessing the intent',async()=>{
  const [row]=await auditBankRules('tenant','operator');
  expect(row).toMatchObject({incoming:0,outgoing:1,intent:null,history:[{question:'What is the payment?',answer:'A loan installment'}],status:'review',findings:['economic_unverified','missing_intent']});
  expect(m.memory).toHaveBeenCalledWith(expect.objectContaining({where:{companyId:'tenant',type:'bank_account_clarifications'}}));
  expect(m.movements.mock.calls[0][0].where).toMatchObject({statement:{companyId:'tenant',bankAccount:{companyId:'tenant'}},OR:[{companyId:'tenant'},{companyId:null}]});
  expect(m.rules.mock.calls[0][0].where).toEqual({companyId:'tenant'});
 });
 it('detects invalid direction/account without reclassifying the rule',async()=>{
  m.validate.mockRejectedValue(new Error('Active rule references a GL account that is missing, inactive, or does not belong to this company.'));
  const [row]=await auditBankRules('tenant','operator');
  expect(row.status).toBe('risk');expect(row.findings).toContain('invalid_account_or_direction');
 });
 it('reports assigned movements that contradict the current direction or destination',async()=>{
  m.movements.mockResolvedValue([movement('wrong-sign',20,{matchedRuleId:'r1',glAccountId:'a'}),movement('wrong-gl',-20,{matchedRuleId:'r1',glAccountId:'b'})]);
  const [row]=await auditBankRules('tenant','operator');expect(row.assigned).toBe(2);expect(row.mismatches).toBe(2);expect(row.findings).toContain('assigned_mismatch');
 });
 it('does not attach one historical answer to two distinct rules with the same selected movements',async()=>{
  m.rules.mockResolvedValue([base,{...base,id:'r2',glAccountId:'b'}]);
  const rows=await auditBankRules('tenant','operator');expect(rows.every(r=>r.history.length===0&&r.findings.includes('overlap'))).toBe(true);
 });
 it('reports invalid source scope and never trusts an account belonging to another company',async()=>{
  m.rules.mockResolvedValue([{...base,conditions:[...base.conditions,{field:'bankAccountId',operator:'equals',value:'foreign'}],glAccountId:'foreign'}]);
  const [row]=await auditBankRules('tenant','operator');expect(row.accounts).toEqual([]);expect(row.findings).toContain('invalid_bank_scope');expect(row.outgoing).toBe(0);
 });
 it('does not invent answers when history and relationship are absent',async()=>{
  m.history.mockResolvedValue([]);m.structure.mockResolvedValue({categories:[]});
  const [row]=await auditBankRules('tenant','operator');expect(row.findings).toContain('missing_evidence');expect(row.history).toEqual([]);
 });
 it('does not treat unexpected validation failure as a confirmed rule defect',async()=>{
  m.validate.mockRejectedValue(new Error('Database temporarily unavailable'));await expect(auditBankRules('tenant','operator')).rejects.toThrow('Database temporarily unavailable');
 });
});

it('returns exactly the selected rule without reading another rule’s history',async()=>{
 m.rules.mockResolvedValue([base,{...base,id:'r2',name:'Different',conditionValue:'DIFFERENT',conditions:[{field:'description',operator:'contains',value:'DIFFERENT'}]}]);
 const rows=await auditBankRules('tenant','operator',['r1']);expect(rows.map(r=>r.id)).toEqual(['r1']);expect(m.validate).toHaveBeenCalledTimes(1);expect(m.memory).toHaveBeenCalledTimes(1);
});
it('rejects a rule ID not present in the authenticated company',async()=>{await expect(auditBankRules('tenant','operator',['foreign'])).rejects.toThrow('Invalid rule selection');expect(m.memory).not.toHaveBeenCalled();});

it('marks already posted rules as locked, but checks future posting candidates when explicitly invoked',async()=>{
 m.movements.mockResolvedValue([movement('out',-125,{matchedRuleId:'r1',glAccountId:'a',journalEntry:{status:'posted'}})]);
 const [row]=await auditBankRules('tenant','operator');expect(row.historicalLocked).toBe(true);expect(row.posted).toBe(1);expect(row.economic).toEqual([]);
 const [pending]=await auditBankRules('tenant','operator',['r1'],{forPosting:true});expect(pending.historicalLocked).toBe(false);expect(pending.economic).toHaveLength(1);
});

it('retrieves separate exact evidence for the two monetary directions of a mixed rule',async()=>{
 m.rules.mockResolvedValue([{...base,transactionDirection:'any',debitGlAccountId:'a',creditGlAccountId:'b'}]);
 m.accounts.mockResolvedValue([{id:'a',name:'Bank Fees',code:'fee',isActive:true,accountType:'expense',normalBalance:'debit',parentId:null},{id:'b',name:'Service Revenue',code:'rev',isActive:true,accountType:'revenue',normalBalance:'credit',parentId:null}]);
 m.history.mockImplementation(async(_company,key)=>[{question:'What is the purpose?',answer:key==='out'?'Bank fee':'Service income'}]);
 const [row]=await auditBankRules('tenant','operator');
 expect(m.memory).toHaveBeenCalledWith(expect.objectContaining({where:{companyId:'tenant',type:'bank_account_clarifications'}}));
 expect(row.history.map(t=>t.answer).sort()).toEqual(['Bank fee','Service income']);
 expect(row.economic.find(e=>e.direction==='debit')?.status).toBe('supported');
 expect(row.economic.find(e=>e.direction==='credit')?.reason).toBe('recognition_basis');
});

it('offers the first question even with no historical answers, scoped to exact signed movements',async()=>{
  m.history.mockResolvedValue([]);m.structure.mockResolvedValue({categories:[]});
  const [row]=await auditBankRules('tenant','operator',['r1'],{forCorrection:true});
  expect(row.followups?.[0]).toMatchObject({key:'missing_purpose',count:1});
  expect(row.correctionSources?.[0]).toMatchObject({ids:['out'],index:0,followup:'missing_purpose'});
});
it('offers a financing breakdown without requiring the operator to edit an earlier answer',async()=>{
  m.history.mockResolvedValue([{question:'Purpose?',answer:'Adquisición de maquinaria para la empresa'},{question:'Payment?',answer:'Pago en cuotas'}]);
  const [row]=await auditBankRules('tenant','operator');
  expect(row.followups?.[0]).toMatchObject({key:'financing_breakdown'});
});

it('returns the saved availability answer with the canonical question in both UI languages, without changing the original',async()=>{
 const {economicClarificationQuestions}=await import('@/lib/services/economic-clarification-contract');
 const q=economicClarificationQuestions.financing_breakdown;
 m.history.mockResolvedValue([{question:q.en,answer:'no tengo desglose de nada'}]);
 const [row]=await auditBankRules('tenant','operator');
 expect(row.history[0]).toMatchObject({question:q.en,questionDisplay:{es:q.es,en:q.en},answerKind:'evidence_availability',answer:'no tengo desglose de nada'});
 expect(row.followups??[]).toHaveLength(0);
});
