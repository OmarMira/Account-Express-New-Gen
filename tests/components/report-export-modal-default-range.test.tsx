// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { ContextualHelpProvider, HelpNavButton } from '@/components/app/ContextualHelp';
import { TrialBalanceTab } from '@/components/reports/TrialBalanceTab';
import { ReportExportModal } from '@/components/reports/ReportExportModal';

afterEach(cleanup);

function currentUtcMonthRange() {
  const now = new Date();
  return {
    start: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
      .toISOString()
      .slice(0, 10),
    end: now.toISOString().slice(0, 10),
  };
}

it('F1 explains the balance and blocks report downloads and print', async () => {
  const rect = vi.spyOn(HTMLElement.prototype,'getBoundingClientRect').mockReturnValue(new DOMRect(100,100,100,32));
  const open = vi.spyOn(window,'open').mockReturnValue(null);
  const print = vi.spyOn(window,'print').mockImplementation(() => {});
  const fetchMock = vi.fn(async () => ({ok:true,json:async()=>({accounts:[],totalDebits:0,totalCredits:0})}));
  vi.stubGlobal('fetch',fetchMock);
  try {
    render(<ContextualHelpProvider available scope="reports"><HelpNavButton/><TrialBalanceTab companyId="test"/></ContextualHelpProvider>);
    const target = (key:string) => document.querySelector<HTMLElement>(`[data-context-help="reports.${key}"]`)!;
    await waitFor(() => expect(target('refresh')).not.toBeDisabled());
    fireEvent.keyDown(window,{key:'F1'});
    fireEvent.click(target('csv'));
    expect(screen.getByTestId('context-help-popover')).toHaveTextContent('Descargar CSV');
    fireEvent.click(target('pdf'));
    fireEvent.click(target('print'));
    expect(open).not.toHaveBeenCalled();
    expect(print).not.toHaveBeenCalled();
    fireEvent.keyDown(window,{key:'Escape'});
    fireEvent.click(target('csv'));
    expect(open).toHaveBeenCalledOnce();
  } finally { cleanup(); vi.unstubAllGlobals(); rect.mockRestore(); open.mockRestore(); print.mockRestore(); }
});
describe('ReportExportModal default export window', () => {
  it('opens on the current UTC calendar month instead of a hardcoded 2025 window', () => {
    render(<ReportExportModal isOpen onClose={() => {}} companyId="c1" />);

    const { start, end } = currentUtcMonthRange();
    expect(screen.getByLabelText('Desde')).toHaveValue(start);
    expect(screen.getByLabelText('Hasta')).toHaveValue(end);

    // Guard against the dead 5-month 2025 window coming back.
    expect(start).not.toBe('2025-01-01');
    expect(end).not.toBe('2025-05-31');
    expect(start.slice(0, 7)).toBe(end.slice(0, 7));
  });

  it('renders the localized modal title instead of the hardcoded literal', () => {
    render(<ReportExportModal isOpen onClose={() => {}} companyId="c1" />);

    expect(screen.getByText('Exportar Reportes Financieros')).toBeInTheDocument();
  });
});
