import { db } from '@/lib/db';
import { normalizePreviewQuestion } from './owner-account-evidence';

export async function readReceivableLedger(companyId: string, client: Pick<typeof db, 'glAccount'> = db) {
  const assets = await client.glAccount.findMany({
    where: { companyId, accountType: 'asset' },
    select: { id: true, code: true, parentId: true, name: true, balance: true,
      _count: { select: { journalLines: { where: { entry: { companyId, status: { not: 'void' } } } } } } },
  });
  const ids = new Set(assets.filter(account =>
    /^(?:accounts? receivable|cuentas? por cobrar|trade debtors|deudores comerciales)$/.test(normalizePreviewQuestion(account.name)) || account.name.split(' / ').some(label => /^(?:accounts? receivable|cuentas? por cobrar|trade debtors|deudores comerciales)$/.test(normalizePreviewQuestion(label))))
    .map(account => account.id));
  if (!ids.size) return { empty: false, codes: new Set<string>() };
  for (let changed = true; changed;) {
    changed = false;
    for (const account of assets) {
      if (account.parentId && ids.has(account.parentId) && !ids.has(account.id)) {
        ids.add(account.id);
        changed = true;
      }
    }
  }
  // Include disabled accounts, descendants and draft entries. Unknown evidence
  // is not negative evidence; never bypass a question on an incomplete read.
  const branch = assets.filter(account => ids.has(account.id));
  return {
    empty: branch.every(account => account._count?.journalLines === 0 && account.balance != null && Number(account.balance) === 0),
    codes: new Set(branch.map(account => account.code)),
  };
}
