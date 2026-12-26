// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import { useState } from 'react';
import { CompanyDate } from '@/components/ui/company-date';
import { CompanyDateInput, parseCompanyDateInput } from '@/components/ui/company-date-input';
import { useAuthStore, type Company } from '@/store/auth-store';

const company = (id: string, dateFormat: Company['dateFormat']): Company => ({
  id, dateFormat, legalName: id, taxId: null, isOnboardingComplete: true, role: 'company_admin',
});
beforeEach(() => useAuthStore.getState().logout());
afterEach(() => { cleanup(); useAuthStore.getState().logout(); });
function Form({ onValueChange = () => {}, onValidityChange = () => {} }: { onValueChange?: (value: string) => void; onValidityChange?: (valid: boolean) => void }) {
  const [day, setDay] = useState('2026-04-05');
  return <><CompanyDate value={day} /><CompanyDateInput value={day} aria-label="Fecha" onValidityChange={onValidityChange}
    onValueChange={value => { setDay(value); onValueChange(value); }} /><output data-testid="canonical">{day}</output></>;
}
describe('Company date display and calendar control', () => {
  it('renders the exact format from the active company in both display and input', () => {
    act(() => useAuthStore.getState().setActiveCompany(company('a', 'DMY')));
    render(<Form />);
    expect(screen.getByText('05/04/2026')).toBeInTheDocument();
    expect(screen.getByRole('textbox', {name:'Fecha'})).toHaveValue('05/04/2026');
    act(() => useAuthStore.getState().setActiveCompany(company('b', 'MDY')));
    expect(screen.getByRole('textbox',{name:'Fecha'})).toHaveValue('04/05/2026');
    act(() => useAuthStore.getState().setActiveCompany(company('c', 'ISO')));
    expect(screen.getByRole('textbox',{name:'Fecha'})).toHaveValue('2026-04-05');
    expect(screen.getByTestId('canonical')).toHaveTextContent('2026-04-05');
  });
  it('converts DMY input to ISO, rejects invalid dates rather than applying a stale date, then accepts calendar selection', () => {
    act(() => useAuthStore.getState().setActiveCompany(company('a','DMY')));
    const change=vi.fn(),valid=vi.fn();
    const { container }=render(<Form onValueChange={change} onValidityChange={valid} />);
    const input=screen.getByRole('textbox',{name:'Fecha'});
    fireEvent.change(input,{target:{value:'04/05/2026'}});
    expect(screen.getByTestId('canonical')).toHaveTextContent('2026-05-04');
    expect(change).toHaveBeenLastCalledWith('2026-05-04');
    fireEvent.change(input,{target:{value:'31/02/2026'}});
    expect(input).toHaveAttribute('aria-invalid','true');
    expect(screen.getByTestId('canonical')).toBeEmptyDOMElement();
    expect(valid).toHaveBeenLastCalledWith(false);
    fireEvent.change(container.querySelector('input[type=date]')!,{target:{value:'2024-02-29'}});
    expect(input).toHaveValue('29/02/2024');expect(change).toHaveBeenLastCalledWith('2024-02-29');
    expect(input).not.toHaveAttribute('aria-invalid');
  });
  it('does not carry an invalid date draft into a different company with the same format', () => {
    act(() => useAuthStore.getState().setActiveCompany(company('a','DMY')));
    render(<Form />);
    fireEvent.change(screen.getByRole('textbox',{name:'Fecha'}),{target:{value:'31/02/2026'}});
    act(() => useAuthStore.getState().setActiveCompany(company('b','DMY')));
    expect(screen.getByRole('textbox',{name:'Fecha'})).toHaveValue('');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
  it.each([['MDY','04/05/2026','2026-04-05'],['DMY','04/05/2026','2026-05-04'],['ISO','2026-04-05','2026-04-05']] as const)('interprets %s according to its configured order', (fmt,text,iso) => {
    expect(parseCompanyDateInput(text,fmt)).toBe(iso);
    expect(parseCompanyDateInput('31/02/2026',fmt)).toBeNull();
  });
});

it('retains the last valid filter date while an invalid draft is being edited', () => {
  act(() => useAuthStore.getState().setActiveCompany(company('a','DMY')));
  const change=vi.fn();
  render(<CompanyDateInput aria-label="Filtro" value="2026-04-05" onValueChange={change} retainOnInvalid />);
  fireEvent.change(screen.getByRole('textbox',{name:'Filtro'}),{target:{value:'31/02/2026'}});
  expect(change).not.toHaveBeenCalled();
  expect(screen.getByRole('alert')).toBeInTheDocument();
  fireEvent.change(screen.getByRole('textbox',{name:'Filtro'}),{target:{value:'30/04/2026'}});
  expect(change).toHaveBeenLastCalledWith('2026-04-30');
});
