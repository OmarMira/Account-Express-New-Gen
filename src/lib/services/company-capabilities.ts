import { MODULE_CATALOG, type ModuleKey, type ImplementationStatus } from '@/lib/constants/module-catalog';
import { resolveCompanyModuleEntitlement, type ModuleEntitlementReason } from '@/lib/services/module-entitlement-engine';

export type OperationalCapability = {
  key: string;
  description: string;
  module: ModuleKey;
  implementation: ImplementationStatus;
  available: boolean;
};
export type CompanyCapabilityContext = {
  modules: readonly { key: ModuleKey; implementation: ImplementationStatus; available: boolean; reason: ModuleEntitlementReason }[];
  capabilities: readonly OperationalCapability[];
};

/** Resolves implementation and company entitlement, not user authorization.
 * Existing authenticated route/role checks are required independently. No default
 * entitlement fallback; an unknown feature is never implied by a module. */
export async function resolveCompanyCapabilities(companyId: string): Promise<CompanyCapabilityContext> {
  if (!companyId) throw new Error('Active company is required to resolve capabilities');
  const modules = await Promise.all(MODULE_CATALOG.map(async entry => {
    const result = await resolveCompanyModuleEntitlement(companyId, entry.key);
    return { key: entry.key, implementation: entry.implementationStatus, available: result.effectiveEnabled === true && entry.implementationStatus !== 'UNAVAILABLE', reason: result.reason };
  }));
  const capabilities = MODULE_CATALOG.flatMap((entry, index) =>
    (entry.capabilities ?? []).map(feature => ({
      key: feature.key, description: feature.description, module: entry.key,
      implementation: feature.implementationStatus,
      available: modules[index].available && feature.implementationStatus === 'AVAILABLE',
    })));
  if (new Set(capabilities.map(feature => feature.key)).size !== capabilities.length) throw new Error('Duplicate operational capability');
  return { modules, capabilities };
}

export function hasCapability(context: CompanyCapabilityContext, key: string): boolean {
  return context.capabilities.some(feature => feature.key === key && feature.available);
}

/** Authoritative product context, generated from catalog and entitlement, not user text.
 * External accounting facts may exist, but do not imply documents stored by this product. */
export function describeCompanyCapabilities(context: CompanyCapabilityContext): string {
  const available = context.capabilities.filter(feature => feature.available).map(feature => '- ' + feature.key + ': ' + feature.description);
  const unavailable = context.capabilities.filter(feature => !feature.available).map(feature => '- ' + feature.key + ': ' + feature.implementation);
  return [
    'ACTIVE COMPANY PRODUCT CAPABILITIES (not additional permissions):',
    'Module status: ' + context.modules.map(m => m.key + '=' + m.implementation + '/' + (m.available ? 'enabled' : 'not enabled')).join('; '),
    'Available operations (only when authenticated permission and actual tool exist):', ...available,
    'Unavailable or incomplete operations:', ...unavailable,
    'Do not represent unlisted features as implemented. Do not ask for documents or records as if Account Express stores them unless an available capability explicitly supports them. External facts may be clarified only when material and not already available. A module label, account balance or relationship is not proof of an invoice or document. Use the existing ledger and confirmed evidence first. Never infer authorization to write or post.',
  ].join('\n');
}

/** Tool metadata lives with definitions; do not duplicate a provider allowlist.
 * Module-neutral admin tools must explicitly declare an empty requirement and
 * retain the original RBAC gate at the authenticated route. */
export type CapabilityBoundTool = { requires: readonly string[]; function: {name:string} };
export function findAvailableTool<T extends CapabilityBoundTool>(context: CompanyCapabilityContext, tools: readonly T[], name: string): T | undefined {
  return tools.find(tool => tool.function.name === name && tool.requires.every(key => hasCapability(context,key)));
}
export function availableToolDefinitions<T extends CapabilityBoundTool>(context: CompanyCapabilityContext, tools: readonly T[]) {
  // Provider receives the same filtered definitions that the executor enforces.
  return tools.filter(tool => findAvailableTool(context,tools,tool.function.name)===tool).map(({ requires:_, ...definition }) => definition);
}