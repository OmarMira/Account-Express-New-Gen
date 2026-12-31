import { memoryDirectionCompatible, exactMovementDirection } from '@/lib/services/direction-filter';
import { describe, it, expect } from 'vitest';
import { roleIsValidForDirection, classifyDirection } from '@/lib/services/direction-filter';

describe('roleIsValidForDirection', () => {
  // ── Pure credit profiles (creditPct >= 0.8) ──────────────────────
  describe('with pure credit profile (creditPct=1, debitPct=0)', () => {
    const creditProfile = { creditPct: 1, debitPct: 0 };

    it('allows CLIENTE (expects credit)', () => {
      const result = roleIsValidForDirection('CLIENTE', creditProfile);
      expect(result).toEqual({ valid: true });
    });

    it('allows INGRESO (expects credit)', () => {
      const result = roleIsValidForDirection('INGRESO', creditProfile);
      expect(result).toEqual({ valid: true });
    });

    it('allows INQUILINO (expects credit)', () => {
      const result = roleIsValidForDirection('INQUILINO', creditProfile);
      expect(result).toEqual({ valid: true });
    });

    it('rejects PROVEEDOR (expects debit)', () => {
      const result = roleIsValidForDirection('PROVEEDOR', creditProfile);
      expect(result).toMatchObject({ valid: false });
      expect(result.reason).toBeTruthy();
    });

    it('rejects EMPLEADO (expects debit)', () => {
      const result = roleIsValidForDirection('EMPLEADO', creditProfile);
      expect(result).toMatchObject({ valid: false });
      expect(result.reason).toBeTruthy();
    });

    it('rejects GASTO_OPERATIVO (expects debit)', () => {
      const result = roleIsValidForDirection('GASTO_OPERATIVO', creditProfile);
      expect(result).toMatchObject({ valid: false });
      expect(result.reason).toBeTruthy();
    });

    it('rejects TARJETA_CREDITO (expects debit)', () => {
      const result = roleIsValidForDirection('TARJETA_CREDITO', creditProfile);
      expect(result).toMatchObject({ valid: false });
      expect(result.reason).toBeTruthy();
    });

    it('rejects PRESTAMO (expects debit)', () => {
      const result = roleIsValidForDirection('PRESTAMO', creditProfile);
      expect(result).toMatchObject({ valid: false });
      expect(result.reason).toBeTruthy();
    });
  });

  // ── Pure debit profiles (debitPct >= 0.8) ────────────────────────
  describe('with pure debit profile (creditPct=0, debitPct=1)', () => {
    const debitProfile = { creditPct: 0, debitPct: 1 };

    it('allows PROVEEDOR (expects debit)', () => {
      const result = roleIsValidForDirection('PROVEEDOR', debitProfile);
      expect(result).toEqual({ valid: true });
    });

    it('allows EMPLEADO (expects debit)', () => {
      const result = roleIsValidForDirection('EMPLEADO', debitProfile);
      expect(result).toEqual({ valid: true });
    });

    it('allows GASTO_OPERATIVO (expects debit)', () => {
      const result = roleIsValidForDirection('GASTO_OPERATIVO', debitProfile);
      expect(result).toEqual({ valid: true });
    });

    it('allows TARJETA_CREDITO (expects debit)', () => {
      const result = roleIsValidForDirection('TARJETA_CREDITO', debitProfile);
      expect(result).toEqual({ valid: true });
    });

    it('allows PRESTAMO (expects debit)', () => {
      const result = roleIsValidForDirection('PRESTAMO', debitProfile);
      expect(result).toEqual({ valid: true });
    });

    it('rejects CLIENTE (expects credit)', () => {
      const result = roleIsValidForDirection('CLIENTE', debitProfile);
      expect(result).toMatchObject({ valid: false });
      expect(result.reason).toBeTruthy();
    });

    it('rejects INGRESO (expects credit)', () => {
      const result = roleIsValidForDirection('INGRESO', debitProfile);
      expect(result).toMatchObject({ valid: false });
      expect(result.reason).toBeTruthy();
    });

    it('rejects INQUILINO (expects credit)', () => {
      const result = roleIsValidForDirection('INQUILINO', debitProfile);
      expect(result).toMatchObject({ valid: false });
      expect(result.reason).toBeTruthy();
    });
  });

  // ── Ambas (mixed) profile ───────────────────────────────────────
  describe('with mixed profile (creditPct=0.5, debitPct=0.5)', () => {
    const mixedProfile = { creditPct: 0.5, debitPct: 0.5 };

    it('allows CLIENTE (expects credit)', () => {
      const result = roleIsValidForDirection('CLIENTE', mixedProfile);
      expect(result).toEqual({ valid: true });
    });

    it('allows PROVEEDOR (expects debit)', () => {
      const result = roleIsValidForDirection('PROVEEDOR', mixedProfile);
      expect(result).toEqual({ valid: true });
    });

    it('allows INGRESO (expects credit)', () => {
      const result = roleIsValidForDirection('INGRESO', mixedProfile);
      expect(result).toEqual({ valid: true });
    });

    it('allows EMPLEADO (expects debit)', () => {
      const result = roleIsValidForDirection('EMPLEADO', mixedProfile);
      expect(result).toEqual({ valid: true });
    });
  });

  // ── Bypass roles (always pass regardless of profile) ────────────
  describe('bypass roles', () => {
    const aggressiveCredit = { creditPct: 0.95, debitPct: 0.05 };
    const aggressiveDebit = { creditPct: 0.05, debitPct: 0.95 };

    it('allows SOCIO with pure credit', () => {
      expect(roleIsValidForDirection('SOCIO', aggressiveCredit)).toEqual({ valid: true });
    });

    it('allows SOCIO with pure debit', () => {
      expect(roleIsValidForDirection('SOCIO', aggressiveDebit)).toEqual({ valid: true });
    });

    it('allows SOCIO with ambas', () => {
      expect(roleIsValidForDirection('SOCIO', { creditPct: 0.5, debitPct: 0.5 })).toEqual({ valid: true });
    });

    it('allows OTRO with pure credit', () => {
      expect(roleIsValidForDirection('OTRO', aggressiveCredit)).toEqual({ valid: true });
    });

    it('allows OTRO with pure debit', () => {
      expect(roleIsValidForDirection('OTRO', aggressiveDebit)).toEqual({ valid: true });
    });

    it('allows IGNORADA with pure credit', () => {
      expect(roleIsValidForDirection('IGNORADA', aggressiveCredit)).toEqual({ valid: true });
    });

    it('allows IGNORADA with pure debit', () => {
      expect(roleIsValidForDirection('IGNORADA', aggressiveDebit)).toEqual({ valid: true });
    });
  });

  // ── Threshold boundary test (0.79 vs 0.80) ────────────────────────
  describe('mixed profiles including minority movements', () => {
    it.each([{creditPct:.8,debitPct:.2},{creditPct:.2,debitPct:.8},{creditPct:.99,debitPct:.01},{creditPct:.01,debitPct:.99}])('retains both directions for %j', profile => {
      expect(classifyDirection(profile)).toBe('ambas');
      expect(roleIsValidForDirection('CLIENTE',profile)).toEqual({valid:true});
      expect(roleIsValidForDirection('PROVEEDOR',profile)).toEqual({valid:true});
    });
  });
});
describe('recorded memory direction', () => {
  it('distinguishes observed pure direction from mixed or unknown', () => {
    expect(exactMovementDirection({ debitPct: 1, creditPct: 0 })).toBe('debit');
    expect(exactMovementDirection({ debitPct: 0, creditPct: 1 })).toBe('credit');
    expect(exactMovementDirection({ debitPct: 0.8, creditPct: 0.2 })).toBeUndefined();
    expect(exactMovementDirection()).toBeUndefined();
  });
  it('uses explicit direction as a scope and retains legacy neutral context', () => {
    expect(memoryDirectionCompatible('debit', 'credit')).toBe(false);
    expect(memoryDirectionCompatible('debit', undefined)).toBe(false);
    expect(memoryDirectionCompatible('credit', 'credit')).toBe(true);
    expect(memoryDirectionCompatible(null, 'debit')).toBe(true);
    expect(memoryDirectionCompatible('any', undefined)).toBe(true);
  });
});