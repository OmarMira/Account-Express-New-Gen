import { beforeEach, expect, it, vi } from 'vitest';
import { MODULE_CATALOG } from '@/lib/constants/module-catalog';
const resolve = vi.hoisted(() => vi.fn());
vi.mock('@/lib/services/module-entitlement-engine', () => ({ resolveCompanyModuleEntitlement: resolve }));
import { describeCompanyCapabilities, hasCapability, resolveCompanyCapabilities } from '@/lib/services/company-capabilities';
beforeEach(() => {
  resolve.mockReset().mockImplementation(async (_company: string,key: string) => ({
    effectiveEnabled: key === 'accounting' || key === 'banking',
    reason: key === 'accounting' || key === 'banking' ? 'EFFECTIVE_ENABLED' : 'COMMERCIALLY_DISABLED',
  }));
});
it('uses the existing catalog and company entitlement engine; never infers invoice capability', async () => {
  const context = await resolveCompanyCapabilities('tenant-a');
  expect(resolve.mock.calls).toEqual(MODULE_CATALOG.map(entry => ['tenant-a',entry.key]));
  expect(hasCapability(context,'journal.read')).toBe(true);
  expect(hasCapability(context,'bank_rules.review')).toBe(true);
  expect(hasCapability(context,'invoice.read')).toBe(false);
  expect(hasCapability(context,'budget.compare')).toBe(false);
});
it('does not confer commercial or partially implemented features merely because an entitlement is enabled', async () => {
  resolve.mockResolvedValue({effectiveEnabled:true,reason:'EFFECTIVE_ENABLED'});
  const context = await resolveCompanyCapabilities('tenant-b');
  expect(hasCapability(context,'invoice.read')).toBe(false);
  expect(hasCapability(context,'budget.compare')).toBe(false);
});
it('respects tenant-specific module disablement and never reuses another company context', async () => {
  resolve.mockImplementation(async (company:string,key:string)=>({effectiveEnabled:company==='tenant-a'&&key==='accounting',reason:'COMMERCIALLY_DISABLED'}));
  expect(hasCapability(await resolveCompanyCapabilities('tenant-a'),'chart.read')).toBe(true);
  expect(hasCapability(await resolveCompanyCapabilities('tenant-b'),'chart.read')).toBe(false);
  expect(hasCapability(await resolveCompanyCapabilities('tenant-a'),'bank_movements.read')).toBe(false);
});
it('fails closed on missing company or failed entitlement read', async () => {
  await expect(resolveCompanyCapabilities('')).rejects.toThrow();
  resolve.mockRejectedValue(new Error('unavailable'));
  await expect(resolveCompanyCapabilities('tenant-a')).rejects.toThrow('unavailable');
});
it('renders the same available and unavailable facts for every consumer, without granting permissions', async () => {
  const text = describeCompanyCapabilities(await resolveCompanyCapabilities('tenant-a'));
  expect(text).toContain('journal.read');
  expect(text).toContain('budget.compare: PARTIAL');
  expect(text).toContain('sales=PARTIAL/not enabled');
  expect(text).toContain('not additional permissions');
  expect(text).toContain('Do not represent unlisted features as implemented');
});

it('filters the same registered definitions that are executable and fails closed for unknown tools', async ()=>{
  const c=await resolveCompanyCapabilities('tenant-a');
  const tools=[{requires:['journal.read'],type:'function',function:{name:'journal'}},{requires:['invoice.read'],type:'function',function:{name:'invoice'}}];
  const {availableToolDefinitions,findAvailableTool}=await import('@/lib/services/company-capabilities');
  expect(availableToolDefinitions(c,tools)).toEqual([{type:'function',function:{name:'journal'}}]);
  expect(findAvailableTool(c,tools,'invoice')).toBeUndefined();
  expect(findAvailableTool(c,tools,'unknown')).toBeUndefined();
});
