import { describe, expect, it } from 'vitest';
import { loadConfig } from '@/lib/services/entity-detector';
import { clusterWithConfirmedIdentities } from '@/lib/services/confirmed-identity-grouping';
const transactions = [
  { description: 'Zelle payment from ACME-LABS', amount: 10, date: '2026-01-01' },
  { description: 'Zelle payment to ACMELABS', amount: -90, date: '2026-01-01' },
];
const identities = [
  { id: 'A', canonicalName: 'ACME-LABS', aliases: [], source: 'company_knowledge', mergedIntoId: null },
  { id: 'B', canonicalName: 'ACMELABS', aliases: [], source: 'company_knowledge', mergedIntoId: null },
];
function project(tx = transactions, owners = identities) {
  const config = loadConfig();
  return clusterWithConfirmedIdentities(tx, config, owners);
}
describe('identity ownership before lossy normalized clustering', () => {
  it('preserves distinct confirmed identities in either input order', () => {
    for (const tx of [transactions, [...transactions].reverse()]) {
      const rows = project(tx);
      expect(rows).toHaveLength(2);
      expect(rows.find(row => row.resolvedEntityId === 'A')).toMatchObject({ occurrences: 1, totalAmount: 10, directionProfile: { creditPct: 1, debitPct: 0 }, sampleDescriptions: [transactions[0].description] });
      expect(rows.find(row => row.resolvedEntityId === 'B')).toMatchObject({ occurrences: 1, totalAmount: 90, directionProfile: { creditPct: 0, debitPct: 1 }, sampleDescriptions: [transactions[1].description] });
    }
  });
  it('never lends confirmation to a colliding unknown spelling', () => {
    const rows = project(transactions, [identities[0]]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ resolvedEntityId: 'A', occurrences: 1, totalAmount: 10, sampleDescriptions: [transactions[0].description] });
  });
});

describe('significant numbers in entity names', () => {
  const base = { date: '2026-01-01', amount: -10 };
  const numbered = [
    { ...base, description: 'Zelle payment to MARKET 24 Ref# ABC' },
    { ...base, description: 'Zelle payment to MARKET 25 Ref# DEF' },
  ];
  const owners = [
    { id: 'plain', canonicalName: 'MARKET', aliases: [], source: 'user', mergedIntoId: null },
    { id: '24', canonicalName: 'MARKET 24', aliases: [], source: 'user', mergedIntoId: null },
    { id: '25', canonicalName: 'MARKET 25', aliases: [], source: 'user', mergedIntoId: null },
  ];
  it('resolves the full numbered name, never the unnumbered owner', () => {
    const rows = project(numbered, owners);
    expect(rows.map(row => row.resolvedEntityId)).toEqual(['24', '25']);
    expect(rows.map(row => row.occurrences)).toEqual([1, 1]);
  });
  it('keeps repeated unknown numbered names separate and does not inherit a similar owner', () => {
    const rows = project([...numbered, ...numbered], [owners[0]]);
    expect(rows.map(row => row.canonicalName)).toEqual(['MARKET 24', 'MARKET 25']);
    expect(rows.map(row => row.occurrences)).toEqual([2, 2]);
    expect(rows.every(row => !row.resolvedEntityId)).toBe(true);
  });
  it('does not resolve a numbered alias claimed by two owners', () => {
    const conflict = { ...owners[2], aliases: ['MARKET 24'] };
    const rows = project([numbered[0], numbered[0]], [owners[1], conflict]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ canonicalName: 'MARKET 24', occurrences: 2 });
    expect(rows[0].resolvedEntityId).toBeUndefined();
  });
});

describe('confirmed full-description aliases with significant digits', () => {
  const first = { description: 'PAYMENT TO TOYOTA LOAN 101', amount: -450, date: '2025-03-10' };
  const second = { description: 'PAYMENT TO TOYOTA LOAN 102', amount: -465, date: '2025-04-10' };
  const toyota = { id: 'T', canonicalName: 'Toyota', aliases: ['TOYOTA LOAN', first.description, second.description], source: 'user', mergedIntoId: null };
  it('uses explicitly confirmed full aliases without erasing the reference numbers', () => {
    expect(project([first, second], [toyota])).toMatchObject([{ resolvedEntityId: 'T', occurrences: 2, totalAmount: 915 }]);
    const unknown = { ...first, description: 'PAYMENT TO TOYOTA LOAN 103' };
    expect(project([unknown, unknown], [toyota]).every(row => !row.resolvedEntityId)).toBe(true);
  });
  it('does not inherit a full alias if the exact extracted name has another owner', () => {
    const row = { description: 'Zelle payment to MARKET 24', amount: -10, date: '2026-01-01' };
    const a = { ...toyota, id: 'A', aliases: [row.description] };
    const b = { ...toyota, id: 'B', canonicalName: 'MARKET 24', aliases: [] };
    expect(project([row, row], [a,b]).every(candidate => !candidate.resolvedEntityId)).toBe(true);
  });
});
