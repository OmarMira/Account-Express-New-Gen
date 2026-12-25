import { db } from '@/lib/db';
import { fromCents, sumCents, toCents } from '@/lib/money';

/**
 * IDs de los asientos de cierre anual de una empresa, resueltos estructuralmente:
 * cada cierre registra un AuditLog(action='YEAR_CLOSED', entity='JournalEntry',
 * entityId=<id del asiento de cierre>). No usamos heurística textual sobre
 * description/reference para identificarlos.
 */
export async function getYearCloseEntryIds(companyId: string): Promise<string[]> {
  const closeLogs = await db.auditLog.findMany({
    where: { companyId, action: 'YEAR_CLOSED', entity: 'JournalEntry', entityId: { not: null } },
    select: { entityId: true },
  });
  return closeLogs.map((l) => l.entityId).filter((id): id is string => Boolean(id));
}

export async function aggregateFinancialData(
  companyId: string,
  startDate: Date,
  endDate: Date,
  type: string,
) {
  // Obtener todas las líneas de asientos contables posteados
  // Para balances acumulados (Trial Balance y Balance Sheet), vamos desde el inicio de los tiempos hasta endDate.
  // Para el Estado de Resultados (Income Statement), vamos estrictamente en el rango [startDate, endDate].
  const isPeriodBased = type === 'income_statement';

  // El Income Statement mide el desempeño del período: los asientos de cierre anual
  // (que trasladan el resultado a Retained Earnings) NO deben borrar esa lectura histórica.
  // El Balance Sheet, en cambio, SÍ debe seguir incluyéndolos porque el patrimonio
  // refleja el cierre. Por eso la exclusión aplica únicamente al P&L.
  const yearCloseEntryIds = isPeriodBased ? await getYearCloseEntryIds(companyId) : [];

  const journalLines = await db.journalLine.findMany({
    where: {
      entry: {
        companyId,
        status: 'posted',
        date: isPeriodBased ? { gte: startDate, lte: endDate } : { lte: endDate },
        ...(isPeriodBased && yearCloseEntryIds.length > 0
          ? { id: { notIn: yearCloseEntryIds } }
          : {}),
      },
    },
    include: {
      glAccount: true,
    },
  });

  // Consolidar saldos por cuenta contable
  const accountBalances = new Map<
    string,
    {
      code: string;
      name: string;
      accountType: string;
      debitCents: number;
      creditCents: number;
      normalBalance: string;
    }
  >();

  for (const line of journalLines) {
    const acc = line.glAccount;
    if (!acc || !acc.isActive) continue;
    const key = acc.code;
    if (!accountBalances.has(key)) {
      accountBalances.set(key, {
        code: acc.code,
        name: acc.name,
        accountType: acc.accountType,
        debitCents: 0,
        creditCents: 0,
        normalBalance: acc.normalBalance,
      });
    }
    const entry = accountBalances.get(key)!;
    entry.debitCents = sumCents(entry.debitCents, toCents(line.debit));
    entry.creditCents = sumCents(entry.creditCents, toCents(line.credit));
  }

  const accountsList: {
    code: string;
    name: string;
    accountType: string;
    debit: number;
    credit: number;
    balance: number;
    normalBalance: string;
  }[] = [];

  const netBalancesCents = new Map<string, number>();
  let totalDebits = 0;
  let totalCredits = 0;

  for (const entry of accountBalances.values()) {
    const netBalance =
      entry.normalBalance === 'debit'
        ? sumCents(entry.debitCents, -entry.creditCents)
        : sumCents(entry.creditCents, -entry.debitCents);

    netBalancesCents.set(entry.code, netBalance);
    accountsList.push({
      code: entry.code,
      name: entry.name,
      accountType: entry.accountType,
      debit: fromCents(entry.debitCents),
      credit: fromCents(entry.creditCents),
      balance: fromCents(netBalance),
      normalBalance: entry.normalBalance,
    });

    totalDebits = sumCents(totalDebits, entry.debitCents);
    totalCredits = sumCents(totalCredits, entry.creditCents);
  }

  // Ordenar cuentas por código
  accountsList.sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }));

  if (type === 'trial_balance') {
    return {
      type: 'trial_balance',
      accounts: accountsList,
      totalDebits: fromCents(totalDebits),
      totalCredits: fromCents(totalCredits),
      balanced: totalDebits === totalCredits,
    };
  }

  if (type === 'income_statement') {
    const revenues = accountsList.filter((a) => a.accountType === 'revenue');
    const expenses = accountsList.filter((a) => a.accountType === 'expense');

    const totalRevenue = revenues.reduce((sum, r) => sumCents(sum, netBalancesCents.get(r.code)!), 0);
    const totalExpense = expenses.reduce((sum, e) => sumCents(sum, netBalancesCents.get(e.code)!), 0);
    const netIncome = sumCents(totalRevenue, -totalExpense);

    return {
      type: 'income_statement',
      revenues,
      expenses,
      totalRevenue: fromCents(totalRevenue),
      totalExpense: fromCents(totalExpense),
      netIncome: fromCents(netIncome),
    };
  }

  if (type === 'balance_sheet') {
    // Para Balance Sheet, necesitamos también calcular la Utilidad Neta del Ejercicio histórica (hasta endDate)
    // para integrarla en el patrimonio.
    // The balance sheet already loaded exactly this historical scope. Reuse
    // the same rows for net income (including inactive historical accounts).
    const allHistoricalLines = journalLines;

    let historicalRevenue = 0;
    let historicalExpense = 0;

    for (const l of allHistoricalLines) {
      const net = sumCents(toCents(l.debit), -toCents(l.credit));
      if (l.glAccount.accountType === 'revenue') {
        historicalRevenue = sumCents(historicalRevenue, -net); // normal balance is credit
      } else if (l.glAccount.accountType === 'expense') {
        historicalExpense = sumCents(historicalExpense, net); // normal balance is debit
      }
    }

    const netIncome = sumCents(historicalRevenue, -historicalExpense);

    const assets = accountsList.filter((a) => a.accountType === 'asset');
    const liabilities = accountsList.filter((a) => a.accountType === 'liability');
    const equities = accountsList.filter((a) => a.accountType === 'equity');

    const totalAssets = assets.reduce((sum, a) => sumCents(sum, netBalancesCents.get(a.code)!), 0);
    const totalLiabilities = liabilities.reduce((sum, l) => sumCents(sum, netBalancesCents.get(l.code)!), 0);
    const totalEquitiesWithoutIncome = equities.reduce((sum, e) => sumCents(sum, netBalancesCents.get(e.code)!), 0);
    const totalEquity = sumCents(totalEquitiesWithoutIncome, netIncome);

    return {
      type: 'balance_sheet',
      assets,
      liabilities,
      equities: [
        ...equities,
        {
          code: '3030',
          name: 'Utilidad del Ejercicio',
          accountType: 'equity',
          debit: 0,
          credit: fromCents(netIncome),
          balance: fromCents(netIncome),
          normalBalance: 'credit',
        },
      ],
      totalAssets: fromCents(totalAssets),
      totalLiabilities: fromCents(totalLiabilities),
      totalEquity: fromCents(totalEquity),
      balanced: totalAssets === sumCents(totalLiabilities, totalEquity),
    };
  }

  throw new Error(`Tipo de reporte no soportado: ${type}`);
}

