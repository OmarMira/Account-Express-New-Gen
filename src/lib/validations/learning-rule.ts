import { z } from 'zod';
import { wildcardExclusionError } from '@/lib/rule-engine/wildcard';

export const conditionSchema = z.object({
  field: z.enum(['description', 'amount','bankAccountId']),
  operator: z.enum([
    'contains',
    'equals',
    'starts_with',
    'ends_with',
    'amount_greater',
    'amount_less',
    'greater_than',
    'less_than',
  ]),
  value: z.string().min(1),
});

export const createLearningRuleSchema = z
  .object({
    pattern: z.string().min(1).optional(),
    lockedDirection: z.enum(['any', 'debit', 'credit']).optional(),
    glAccountCode: z.string().optional(),
    role: z.string().optional(),
    createSubAccount: z.boolean().optional(),
    subAccountName: z.string().nullable().optional(),
    conditions: z.array(conditionSchema).optional(),
    debitGlAccountId: z.string().optional(),
    creditGlAccountId: z.string().optional(),
    debitGlAccountCode: z.string().optional(),
    creditGlAccountCode: z.string().optional(),
    name: z.string().optional(),
    priority: z.number().int().min(0).max(20).optional(),
    meaningEvidence:z.object({confirmed:z.literal(true),bankAccountId:z.string().min(1),
      ids:z.array(z.string().min(1)).min(1).max(500).refine(ids=>new Set(ids).size===ids.length),
      answer:z.string().trim().min(2).max(500),kind:z.enum(['identity','account_selection']).default('identity'),locale:z.enum(['es','en']).default('es')}).optional(),
    // BR-03: optional candidate state. When omitted the rule is persisted
    // inactive ("entender ≠ recordar ≠ crear inactiva ≠ activar"). Activation is
    // a separate permission, so this create path only accepts `false`; an
    // explicit `true` is rejected here, before any write, instead of being
    // silently coerced.
    isActive: z.literal(false).optional(),
  })
  .refine((data) => data.pattern || (data.conditions && data.conditions.length > 0), {
    message: 'pattern or conditions are required',
  })
  .superRefine((data, ctx) => {
    // BRE-011 Decision #1 — shared barrier (not UI-only): reject '*' on
    // excluded operators (amount, regex) at rule write/import.
    if (!data.conditions || data.conditions.length === 0) return;
    const error = wildcardExclusionError(data.conditions);
    if (error) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: error, path: ['conditions'] });
    }
  });
