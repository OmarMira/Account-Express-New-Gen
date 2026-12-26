import type { FlowTransaction } from '../../types/accounting-flow';
import { csvCell } from '../csv-cell';

export function formatFlowToCSV(transactions: FlowTransaction[], companyName: string): string {
  const headers = [
    'ID',
    'Fecha',
    'Descripción',
    'Cuenta Contrapartida',
    'Código Contrapartida',
    'Monto',
    'Tipo',
    'Origen',
    'Compañía',
  ];

  const rows = transactions.map((t) => [
    csvCell(t.id),
    t.date,
    csvCell(t.description),
    csvCell(t.account),
    csvCell(t.accountCode),
    t.amount.toFixed(2),
    t.type === 'inflow' ? 'Entrada' : 'Salida',
    t.source === 'journal' ? 'Asiento Contable' : 'Transacción Bancaria',
    csvCell(companyName),
  ]);

  return [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
}
