import type { CompanyDateFormat } from '@prisma/client';

export const COMPANY_DATE_FORMATS = ['MDY', 'DMY', 'ISO'] as const satisfies readonly CompanyDateFormat[];
export type { CompanyDateFormat };
export const DEFAULT_COMPANY_DATE_FORMAT: CompanyDateFormat = 'MDY';

export function isCompanyDateFormat(value: unknown): value is CompanyDateFormat {
  return typeof value === 'string' && COMPANY_DATE_FORMATS.some((format) => format === value);
}

/** Neutral ISO outside company scope; existing tenant default otherwise. */
export function resolveCompanyDateFormat(company: { dateFormat?: unknown } | null): CompanyDateFormat {
  if (!company) return 'ISO';
  return isCompanyDateFormat(company.dateFormat) ? company.dateFormat : DEFAULT_COMPANY_DATE_FORMAT;
}

export const COMPANY_DATE_FORMAT_EXAMPLES: Record<CompanyDateFormat, string> = {
  MDY: '12/26/2026',
  DMY: '26/12/2026',
  ISO: '2026-12-26',
};
