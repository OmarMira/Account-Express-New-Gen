import { AppError } from '@/lib/api-error';
import { getSupportedTypes } from '@/lib/rule-engine/conditions';
import { normalizeText } from '@/lib/rule-engine/conditions/normalize';
import { isBankAccountCondition } from '@/lib/rule-engine/bank-account-scope';
import { normalizeRuleForPrecedence } from './rule-precedence-compat';
import type { RulePrecedenceRule } from './rule-precedence-engine';

type StoredRule = RulePrecedenceRule & { companyId?: string };

export class BankRuleDefinitionError extends AppError {
  constructor(ruleId: string, reason: string) {
    super(409, 'La regla requiere revisión antes de continuar.', 'RULE_DEFINITION_REVIEW_REQUIRED', { ruleId, reason });
  }
}

function canonicalValue(type: string, value: unknown): string {
  if (type.startsWith('amount_')) return String(Number(value));
  if (type === 'description_matches' || type === 'description_reviewed_variants' || type === 'description_recurring_rent') return String(value);
  return normalizeText(String(value ?? ''));
}

/** Read V1-only rules without inventing a missing condition. When both representations
 * exist, the V1 projection must agree with the first non-bank constraint. */
export function validateBankRuleDefinition(rule: StoredRule) {
  try {
    if (rule.conditions != null && !Array.isArray(rule.conditions)) throw new Error('malformed_conditions');
    if (!['debit', 'credit', 'any'].includes(rule.transactionDirection ?? '')) throw new Error('invalid_direction');
    const conditions = normalizeRuleForPrecedence(rule);
    if (!conditions.length) throw new Error('missing_conditions');
    const supported = new Set(getSupportedTypes());
    for (const condition of conditions) {
      if (!supported.has(condition.type)) throw new Error('unsupported_condition');
      if (condition.type.startsWith('amount_')) {
        if (condition.type === 'amount_range') {
          if (!condition.range || condition.range.length !== 2 || !condition.range.every(n=>Number.isFinite(n)&&n>=0)) throw new Error('invalid_amount_range');
        } else if (String(condition.value).trim() === '' || !Number.isFinite(Number(condition.value)) || Number(condition.value)<0) throw new Error('invalid_amount');
      } else if (!String(condition.value).trim()) throw new Error('empty_condition');
    }
    const scope = conditions.filter(c => c.type === 'bank_account_eq');
    if (scope.length > 1 || (scope.length && conditions.length < 2)) throw new Error('invalid_bank_scope');
    if (Array.isArray(rule.conditions) && rule.conditions.length > 0 && (rule.conditionType != null || rule.conditionValue != null)) {
      if (!rule.conditionType || rule.conditionValue == null) throw new Error('partial_legacy_projection');
      const legacy = normalizeRuleForPrecedence({ ...rule, conditions: undefined })[0];
      const primary = conditions.find(c => c.type !== 'bank_account_eq');
      if (!legacy || !primary || legacy.type !== primary.type || canonicalValue(legacy.type, legacy.value) !== canonicalValue(primary.type, primary.value)) {
        throw new Error('legacy_projection_disagrees');
      }
    }
    return conditions;
  } catch (error) {
    throw new BankRuleDefinitionError(rule.id, error instanceof Error ? error.message : 'invalid_definition');
  }
}


/** Represent a legacy pair in the complete condition format, using the same
 * normalization that reads existing rules. In particular, amount comparisons
 * must not become description comparisons. */
export function legacyRuleCondition(conditionType: string | null, conditionValue: string | number | null) {
  const value = conditionValue == null ? null : String(conditionValue);
  const normalized = normalizeRuleForPrecedence({ id:'legacy-input', priority:0, isActive:true, conditionType, conditionValue:value });
  if (normalized.length !== 1 || value === null || !conditionType) throw new BankRuleDefinitionError('new-rule','missing_conditions');
  return { field: normalized[0].type.startsWith('amount_') ? 'amount' : 'description', operator: conditionType, value };
}

/** V1 fields are a lossy compatibility projection, never independent
 * input authority for a rule with full conditions. Use the canonical type when V1
 * cannot express the actual field, rather than storing contradictory data. */
export function projectLegacyRuleFields(conditions: unknown): {conditionType:string;conditionValue:string} {
  const complete = normalizeRuleForPrecedence({id:'projection',priority:0,isActive:true,conditions}).find(c=>c.type!=='bank_account_eq');
  if(!complete)throw new BankRuleDefinitionError('new-rule','missing_primary_condition');
  const raw = Array.isArray(conditions) ? conditions.find(c => !isBankAccountCondition(c)) as {operator?:unknown;value?:unknown} | undefined : undefined;
  if (raw && typeof raw.operator === 'string' && (typeof raw.value === 'string' || typeof raw.value === 'number')) {
    const projection = {conditionType:raw.operator,conditionValue:String(raw.value)};
    try{
      const legacy = normalizeRuleForPrecedence({id:'projection',priority:0,isActive:true,...projection})[0];
      if(legacy && legacy.type===complete.type && canonicalValue(complete.type,complete.value)===canonicalValue(legacy.type,legacy.value))return projection;
    }catch{}
  }
  if(complete.range)throw new BankRuleDefinitionError('new-rule','condition_requires_full_definition');
  // The schema has non-null compatibility columns. Use its existing canonical
  // condition type where the old operator would change the criterion.
  return {conditionType:complete.type,conditionValue:String(complete.value)};
}
