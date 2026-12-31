import { beforeEach, describe, expect, it, vi } from 'vitest';
const m=vi.hoisted(()=>({mode:'legacy',enabled:false,proposal:vi.fn(),policy:vi.fn(async()=>({knownSocioPatterns:[],entityFirstMode:false}))}));
vi.mock('@/lib/rule-engine/flag',()=>({getEngineMode:()=>m.mode,isRuleEngineV2Enabled:()=>m.enabled}));
vi.mock('@/lib/services/rule-matching-engine',()=>({loadEntityFirstContext:m.policy,entityFirstCheck:()=>({skipSocioRules:false})}));
vi.mock('@/lib/services/rule-engine-adapter',()=>({runRuleEngineV2:m.proposal}));
import { resolveImportRule, consultActiveImportRule, type RuleRecord } from '@/lib/services/rule-precedence-import-resolver';
const rule: RuleRecord={id:'r1',name:'Fictitious service',companyId:'c1',priority:1,conditions:[{field:'description',operator:'contains',value:'service'},{field:'amount',operator:'amount_greater',value:100}],conditionType:'contains',conditionValue:'service',transactionDirection:'credit',glAccountId:'g1',creditGlAccountId:'g1',debitGlAccountId:null,isActive:true};
const tx={id:'t1',date:new Date('2026-01-01'),description:'service receipt',amount:150,bankAccountId:'b1',reference:'synthetic-reference'};
const proposal={role:'CLIENTE',glAccountCode:'custom',glAccountId:'g2',suggestSubAccount:false,subAccountName:null};
beforeEach(()=>{vi.clearAllMocks();m.mode='legacy';m.enabled=false;m.proposal.mockResolvedValue({outcome:'pending',deterministicResult:'no_match'});});
describe('deterministic import and informational consultation',()=>{
  it.each(['legacy','precedence','v2'])('%s uses same real conditions and never asks AI for confirmed rule',async mode=>{
    m.mode=mode;m.enabled=mode==='v2';
    expect(await resolveImportRule(tx,[rule],'c1')).toMatchObject({matchedRuleId:'r1',glAccountId:'g1'});
    expect(await consultActiveImportRule(tx,[rule],'c1')).toMatchObject({status:'matched',matchedRuleId:'r1',glAccountId:'g1'});
    expect(m.proposal).not.toHaveBeenCalled();
  });
  it.each(['legacy','precedence','v2'])('%s refuses an incomplete match',async mode=>{
    m.mode=mode;m.enabled=false;
    const movement={...tx,amount:5};
    expect(await resolveImportRule(movement,[rule],'c1')).toMatchObject({matchedRuleId:null,glAccountId:null});
    expect(await consultActiveImportRule(movement,[rule],'c1')).toMatchObject({status:'no_match'});
  });
  it('genuine no-match can request an advisory proposal, without handing any active rules to AI',async()=>{
    m.mode='v2';m.enabled=true;m.proposal.mockResolvedValue({outcome:'pending',deterministicResult:'no_match',aiProposal:proposal});
    const movement={...tx,amount:5};
    expect(await resolveImportRule(movement,[rule],'c1')).toMatchObject({matchedRuleId:null,glAccountId:null,aiProposal:proposal});
    expect(m.proposal).toHaveBeenCalledExactlyOnceWith(movement,[],{status:'not_run'},'c1');
  });
  it('does not accept an AI branch claiming a rule winner after no-match',async()=>{
    m.mode='v2';m.enabled=true;m.proposal.mockResolvedValue({outcome:'matched',matchedRuleId:'r1',classification:{glAccountId:'g1'},deterministicResult:'winner'});
    expect(await resolveImportRule({...tx,amount:5},[rule],'c1')).toMatchObject({matchedRuleId:null,glAccountId:null});
  });
  it('provider error leaves movement pending',async()=>{
    m.mode='v2';m.enabled=true;m.proposal.mockResolvedValue({outcome:'pending',errorCode:'engine_execution_error'});
    expect(await resolveImportRule({...tx,amount:5},[rule],'c1')).toEqual({matchedRuleId:null,glAccountId:null});
  });
  it('overlap must not invoke AI or silently select a winner',async()=>{
    m.mode='v2';m.enabled=true;const rules=[rule,{...rule,id:'r2',priority:20}];
    expect(await resolveImportRule(tx,rules,'c1')).toMatchObject({matchedRuleId:null,glAccountId:null,deterministicResult:'ambiguous'});
    expect(await consultActiveImportRule(tx,rules,'c1')).toMatchObject({status:'ambiguous',evidence:{candidateRuleIds:expect.arrayContaining(['r1','r2'])}});
    expect(m.proposal).not.toHaveBeenCalled();
  });
  it('invalid effective account and foreign rule never produce assignment',async()=>{
    expect(await resolveImportRule(tx,[{...rule,creditGlAccountId:null,debitGlAccountId:'wrong'}],'c1')).toMatchObject({matchedRuleId:null,glAccountId:null});
    expect(await consultActiveImportRule(tx,[{...rule,creditGlAccountId:null,debitGlAccountId:'wrong'}],'c1')).toMatchObject({status:'invalid'});
    expect(await resolveImportRule(tx,[{...rule,companyId:'other'}],'c1')).toMatchObject({matchedRuleId:null});
  });
  it('invalid definition blocks rather than consulting another evaluator',async()=>{
    await expect(resolveImportRule(tx,[{...rule,conditionValue:'contradiction'}],'c1')).resolves.toMatchObject({matchedRuleId:null,glAccountId:null,deterministicResult:'definition_review',definitionReviewRuleIds:[rule.id]});
    expect(m.proposal).not.toHaveBeenCalled();
  });
});
