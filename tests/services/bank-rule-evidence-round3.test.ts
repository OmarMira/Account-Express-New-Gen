import {describe,it,expect} from 'vitest';
import {ruleMovementSignature,type RuleEvidenceScope} from '@/lib/services/bank-rule-evidence';
import {evidenceScopeCovers} from '@/lib/services/assistant-conversation-memory';

const signature=(description:string,amount=100)=>ruleMovementSignature({description,amount});
const base:RuleEvidenceScope={version:1,kind:'rule-evidence',bankAccountId:'test-bank',sourceIds:['reviewed'],confirmedBy:'reviewer',direction:'credit',ruleId:'test-rule',definitionHash:'a'.repeat(64),coverage:'matching_rule'};
describe('rule-evidence concept scope',()=>{
 it('removes only a parsed reference, never the transfer memo or the direction',()=>{
  const source=signature('Zelle payment from Fictional Person for "Repair" Conf #REF1');
  expect(signature('Zelle payment from Fictional Person for "Repair" Conf #REF2')).toBe(source);
  expect(signature('Zelle payment from Fictional Person for "Refund" Conf #REF2')).not.toBe(source);
  expect(signature('Zelle payment from Fictional Person for "Repair" Conf #REF2',-100)).not.toBe(source);
  expect(signature('NOVA PAYMENT ref123')).not.toBe(signature('NOVA PAYMENT ref124'));
 });
 it('preserves legacy reviewed movement IDs but does not extend unproven coverage',()=>{
  expect(evidenceScopeCovers(base,{ids:['reviewed']})).toBe(true);
  expect(evidenceScopeCovers(base,{ids:['new'],movementSignatures:[{id:'new',signature:signature('NOVA PAYMENT') }]})).toBe(false);
 });
 it('requires the reviewed observable concept and detects edited original movements',()=>{
  const approved=signature('NOVA PAYMENT');
  const scope={...base,movementSignatures:[{id:'reviewed',signature:approved}]};
  expect(evidenceScopeCovers(scope,{ids:['new'],movementSignatures:[{id:'new',signature:approved}]})).toBe(true);
  expect(evidenceScopeCovers(scope,{ids:['new'],movementSignatures:[{id:'new',signature:signature('NOVA REFUND')}]})).toBe(false);
  expect(evidenceScopeCovers(scope,{ids:['reviewed'],movementSignatures:[{id:'reviewed',signature:signature('NOVA REFUND')}]})).toBe(false);
 });
});
