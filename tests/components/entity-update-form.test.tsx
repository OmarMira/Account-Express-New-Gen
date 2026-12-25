// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EntityUpdateForm } from '@/app/company-knowledge/[id]/edit/entity-update-form';
vi.mock('@/store/language-store', () => ({ useLanguageStore: (selector: (state: { language: string }) => unknown) => selector({ language: 'es' }) }));
const props = { id: 'entity-1', companyId: 'company-1', canonicalName: 'Ejemplo', aliases: ['alias'], relationship: 'vendor' };
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('entity update form', () => {
  it('sends changed fields as a JSON proposal in the validated company context', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ pendingApprovalId: 'pending-1' }) });
    vi.stubGlobal('fetch', fetchMock);
    render(<EntityUpdateForm {...props} />);
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Nuevo nombre' } });
    fireEvent.change(screen.getByLabelText('Alias (separados por comas)'), { target: { value: 'uno, dos, ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Proponer actualización' }));
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('todavía no se modificó'));
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith('/api/company-knowledge/entity-1/propose-update?companyId=company-1', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ updates: { canonicalName: 'Nuevo nombre', aliases: ['uno', 'dos'] } }),
    });
  });

  it('represents an explicit removal of relationship with null instead of an empty string', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ pendingApprovalId: 'pending-1' }) });
    vi.stubGlobal('fetch', fetchMock);
    render(<EntityUpdateForm {...props} />);
    fireEvent.change(screen.getByLabelText('Relación'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Proponer actualización' }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ updates: { relationship: null } });
  });

  it('does not send unchanged data or lose entered edits on a rejected request', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, json: async () => ({ error: 'denied' }) });
    vi.stubGlobal('fetch', fetchMock);
    render(<EntityUpdateForm {...props} />);
    fireEvent.click(screen.getByRole('button', { name: 'Proponer actualización' }));
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toContain('No hay cambios');
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Conservar' } });
    fireEvent.click(screen.getByRole('button', { name: 'Proponer actualización' }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Revisá las propuestas'));
    expect((screen.getByLabelText('Nombre') as HTMLInputElement).value).toBe('Conservar');
    expect(screen.queryByRole('status')).toBeNull();
  });
});
