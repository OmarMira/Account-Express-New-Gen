import { civilDateFromParts } from './accounting/civil-date';
import { AppError } from './api-error';

export type StatementDateOrder = 'MDY' | 'DMY';

export function isStatementDateOrder(value: unknown): value is StatementDateOrder {
  return value === 'MDY' || value === 'DMY';
}

/** Only dates drawn from the actual date column or recognized period boundaries. */
export function numericStatementDate(value: string, yearless = false) {
  const match = value.trim().split(/[T\s]/)[0]?.match(yearless
    ? /^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2}|\d{4}))?$/
    : /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (!match) return null;
  const year = match[3] === undefined ? null : Number(match[3]) + (match[3].length === 2 ? 2000 : 0);
  return { first: Number(match[1]), second: Number(match[2]), year };
}

export function orderedNumericDate(value: string, order: StatementDateOrder, yearless = false, year = 2000): Date | null {
  const parts = numericStatementDate(value, yearless);
  if (!parts) return null;
  return civilDateFromParts(parts.year ?? year,
    order === 'MDY' ? parts.first : parts.second,
    order === 'MDY' ? parts.second : parts.first);
}

export class StatementDateOrderError extends AppError {
  constructor(code: 'STATEMENT_DATE_ORDER_REQUIRED' | 'STATEMENT_DATE_ORDER_CONFLICT', example?: string) {
    super(422, code === 'STATEMENT_DATE_ORDER_REQUIRED'
      ? 'Confirmá si el extracto usa mes/día o día/mes.'
      : 'Las fechas del extracto no tienen un formato coherente.', code,
      example ? { example } : undefined);
  }
}

/** No guessing from company, currency, language, or filename. */
export function resolveStatementDateOrder(
  values: readonly string[],
  explicit?: StatementDateOrder,
  yearless = false,
  compatible: (order: StatementDateOrder) => boolean = () => true,
): StatementDateOrder {
  let mdy = true;
  let dmy = true;
  let example: string | undefined;
  for (const value of values) {
    const parts = numericStatementDate(value, yearless);
    if (!parts) continue;
    const m = orderedNumericDate(value, 'MDY', yearless);
    const d = orderedNumericDate(value, 'DMY', yearless);
    // Nonexistent dates do not provide orientation evidence.
    if (!m && !d) continue;
    if (!m) mdy = false;
    if (!d) dmy = false;
    if (m && d && parts.first !== parts.second) example ??= value.trim().split(/[T\s]/)[0];
  }
  mdy = mdy && compatible('MDY');
  dmy = dmy && compatible('DMY');
  if (explicit) {
    if (explicit === 'MDY' ? !mdy : !dmy) throw new StatementDateOrderError('STATEMENT_DATE_ORDER_CONFLICT');
    return explicit;
  }
  if (!mdy && !dmy) throw new StatementDateOrderError('STATEMENT_DATE_ORDER_CONFLICT');
  if (mdy && !dmy) return 'MDY';
  if (dmy && !mdy) return 'DMY';
  if (example) throw new StatementDateOrderError('STATEMENT_DATE_ORDER_REQUIRED', example);
  // Equal day/month or unambiguous ISO/text dates: the choice cannot change a date.
  return 'MDY';
}
