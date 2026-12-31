import { describe, expect, it } from 'vitest';
import { resolveApplyAllRule } from '@/lib/services/rule-precedence-apply-all-resolver';
import type { RuleRecord } from '@/lib/services/rule-precedence-import-resolver';
const ctx = { knownSocioPatterns: [], entityFirstMode: false, rolePriorities:{}, entityContexts:[] };
const rule: RuleRecord = { id:'r1', name:'Fictitious service', companyId:'c1', priority:1,
  conditions:[{field:'description',operator:'contains',value:'service'},{field:'amount',operator:'amount_greater',value:100}],
  conditionType:'contains',conditionValue:'service',transactionDirection:'credit',
  glAccountId:'g1',creditGlAccountId:'g1',debitGlAccountId:null,isActive:true };
const tx={id:'t1',date:new Date('2026-01-01'),description:'service receipt',amount:150,bankAccountId:'b1'};
describe('unified apply resolver using real conditions',()=>{
  it('returns complete winner data',async()=>expect(await resolveApplyAllRule(tx,[rule],'c1',ctx)).toMatchObject({matchedRuleId:'r1',resolvedRule:{id:'r1',name:rule.name,glAccountId:'g1',creditGlAccountId:'g1'},evaluatedConditions:expect.any(Array)}));
  it.each([5,100,0,-150])('refuses partial, boundary, zero or opposite movement %s',async amount=>expect((await resolveApplyAllRule({...tx,amount},[rule],'c1',ctx)).matchedRuleId).toBeNull());
  it('reports overlap regardless of priority, no automatic winner',async()=>{const r=await resolveApplyAllRule(tx,[rule,{...rule,id:'r2',priority:20}],'c1',ctx);expect(r.matchedRuleId).toBeNull();expect(r.ambiguousCandidates?.map(c=>c.ruleId).sort()).toEqual(['r1','r2']);});
  it('rejects malformed or contradictory definitions',async()=>await expect(resolveApplyAllRule(tx,[{...rule,conditionValue:'different'}],'c1',ctx)).resolves.toMatchObject({matchedRuleId:null,resolvedRule:null,definitionReviewRuleIds:['r1']}));
  it('does not match an inactive or foreign-company rule',async()=>expect((await resolveApplyAllRule(tx,[{...rule,isActive:false},{...rule,id:'foreign',companyId:'c2'}],'c1',ctx)).matchedRuleId).toBeNull());
  it('requires effective account for the actual movement direction',async()=>expect((await resolveApplyAllRule(tx,[{...rule,creditGlAccountId:null,debitGlAccountId:'wrong'}],'c1',ctx)).matchedRuleId).toBeNull());
  it('keeps unambiguous V1-only rule working',async()=>expect((await resolveApplyAllRule(tx,[{...rule,conditions:null}],'c1',ctx)).matchedRuleId).toBe('r1'));
  it('evaluates bank scope as opaque ID',async()=>{const scoped={...rule,conditions:[...(rule.conditions as any[]),{field:'bankAccountId',operator:'equals',value:'b1'}]};expect((await resolveApplyAllRule(tx,[scoped],'c1',ctx)).matchedRuleId).toBe('r1');expect((await resolveApplyAllRule({...tx,bankAccountId:'B1'},[scoped],'c1',ctx)).matchedRuleId).toBeNull();});
});
