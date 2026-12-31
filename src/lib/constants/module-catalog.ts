/**
 * Static commercial module catalog.
 *
 * This is a pure data module: it declares which commercial modules exist, how
 * each one is currently implemented, and its (placeholder) price. It performs
 * NO entitlement resolution, NO pricing computation, and NO subscription
 * handling — prices are deliberately plain decimal strings so no float
 * arithmetic can ever touch them.
 */

export type ModuleKey = 'accounting' | 'banking' | 'purchases' | 'sales' | 'inventory';

export type ImplementationStatus = 'AVAILABLE' | 'PARTIAL' | 'UNAVAILABLE';

/** Operational features belong to the same module catalog, not a provider-specific list.
 * A commercial entitlement alone never establishes that a feature is implemented. */
export interface ModuleCapability {
  key: string;
  description: string;
  implementationStatus: ImplementationStatus;
}

export interface ModuleCatalogEntry {
  capabilities?: readonly ModuleCapability[];
  key: ModuleKey;
  displayName: string;
  implementationStatus: ImplementationStatus;
  /** Decimal string with exactly two decimals (e.g. '0.00'). Never a number. */
  price: string;
  dependencies: ModuleKey[];
}

export const MODULE_KEYS: readonly ModuleKey[] = [
  'accounting',
  'banking',
  'purchases',
  'sales',
  'inventory',
];

export const MODULE_CATALOG: readonly ModuleCatalogEntry[] = [
  {
    key: 'accounting',
    displayName: 'Accounting',
    implementationStatus: 'AVAILABLE',
    price: '0.00',
    dependencies: [],
    capabilities: [
      { key: 'chart.read', description: 'Read chart of accounts and balances', implementationStatus: 'AVAILABLE' },
      { key: 'journal.read', description: 'Read recorded journal entries and lines', implementationStatus: 'AVAILABLE' },
      { key: 'obligations.read', description: 'Read payable and receivable balances in recorded accounting entries; not invoices or their due dates', implementationStatus: 'AVAILABLE' },
      { key: 'fiscal_periods.read', description: 'Read configured fiscal periods and lock status', implementationStatus: 'AVAILABLE' },
      { key: 'reports.read', description: 'Read accounting reports and exports', implementationStatus: 'AVAILABLE' },
      { key: 'budget.compare', description: 'Technical budget comparison endpoint; no operational budget creation or commercial quotations', implementationStatus: 'PARTIAL' },
    ],
  },
  {
    key: 'banking',
    displayName: 'Banking',
    implementationStatus: 'AVAILABLE',
    price: '0.00',
    dependencies: ['accounting'],
    capabilities: [
      { key: 'bank_accounts.read', description: 'Read bank accounts', implementationStatus: 'AVAILABLE' },
      { key: 'bank_movements.read', description: 'Read imported bank movements and statistics', implementationStatus: 'AVAILABLE' },
      { key: 'bank_statements.read', description: 'Read bank statements and statement dates', implementationStatus: 'AVAILABLE' },
      { key: 'bank_rules.read', description: 'Read bank rules and official matching activity', implementationStatus: 'AVAILABLE' },
      { key: 'reconciliation.read', description: 'Read reconciliation periods and state', implementationStatus: 'AVAILABLE' },
      { key: 'business_relationships.read', description: 'Read confirmed company structure and entity relationships', implementationStatus: 'AVAILABLE' },
      { key: 'bank_rules.review', description: 'Review bank rule evidence and exact movement clarifications without posting', implementationStatus: 'AVAILABLE' },
      { key: 'bank_rules.draft', description: 'Prepare a proposed bank rule; cannot authorize posting', implementationStatus: 'AVAILABLE' },
    ],
  },
  {
    key: 'purchases',
    displayName: 'Purchases',
    implementationStatus: 'PARTIAL',
    price: '0.00',
    dependencies: ['accounting'],
  },
  {
    key: 'sales',
    displayName: 'Sales',
    implementationStatus: 'PARTIAL',
    price: '0.00',
    dependencies: ['accounting'],
  },
  {
    key: 'inventory',
    displayName: 'Inventory',
    implementationStatus: 'UNAVAILABLE',
    price: '0.00',
    dependencies: [],
  },
];

export function isModuleKey(value: unknown): value is ModuleKey {
  return (MODULE_KEYS as readonly unknown[]).includes(value);
}
