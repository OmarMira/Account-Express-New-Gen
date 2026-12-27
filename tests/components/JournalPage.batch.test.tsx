// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { JournalPage } from '@/components/spa/JournalPage';
import { ContextualHelpProvider, HelpNavButton } from '@/components/app/ContextualHelp';

const auth = { activeCompany: { id: 'co' }, journalInitialStatusFilter: 'all' };
vi.mock('@/store/auth-store', () => ({
  useAuthStore: Object.assign((select: (state: typeof auth) => unknown) => select(auth), { getState: () => auth }),
}));

afterEach(() => { cleanup(); vi.unstubAllGlobals(); auth.journalInitialStatusFilter = 'all'; });

function setup(paginated = false, fail = false, help = false) {
  const rows = [
    { id: 'a', description: 'Primer borrador', status: 'draft' },
    { id: 'b', description: 'Segundo borrador', status: 'draft' },
    { id: 'c', description: 'Ya confirmado', status: 'posted' },
  ].map((row) => ({ ...row, companyId: 'co', date: '2025-01-14T00:00:00.000Z', _totalDebit: 50 }));
  const posted: string[] = [];
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    if (init?.method === 'POST') {
      const id = url.split('/').at(-1)!;
      expect(JSON.parse(String(init.body))).toEqual({ action: 'post' });
      posted.push(id);
      if (fail && id === 'a') return Response.json({}, { status: 500 });
      const row = rows.find((entry) => entry.id === id)!;
      row.status = 'posted';
      return Response.json(row);
    }
    if (url.startsWith('/api/settings')) return Response.json({ periods: [] });
    if (url.startsWith('/api/journal/accounts')) return Response.json({ data: [] });
    const cursor = new URL(url, 'http://test.invalid').searchParams.get('cursor');
    if (paginated && cursor) return Response.json({ data: rows.slice(1), nextCursor: null });
    if (paginated) return Response.json({ data: rows.slice(0, 1), nextCursor: 'a' });
    return Response.json({ data: rows, nextCursor: null });
  }));
  render(help ? <ContextualHelpProvider available scope="journal"><HelpNavButton/><JournalPage/></ContextualHelpProvider> : <JournalPage />);
  return { user: userEvent.setup(), posted };
}

it('F1 explains draft selection and prevents posting or opening the form', async () => {
  const rect = vi.spyOn(HTMLElement.prototype,'getBoundingClientRect').mockReturnValue(new DOMRect(100,100,100,32));
  try {
    const {user, posted} = setup(false,false,true);
    const checkbox = await screen.findByRole('checkbox',{name:'Seleccionar borrador: Primer borrador'});
    await user.click(checkbox);
    const target = (key:string) => document.querySelector<HTMLElement>(`[data-context-help="journal.${key}"]`)!;
    fireEvent.keyDown(window,{key:'F1'});
    fireEvent.click(target('batch'));
    expect(screen.getByTestId('context-help-popover')).toHaveTextContent('Confirmar seleccionados');
    fireEvent.click(target('newEntry'));
    fireEvent.click(checkbox);
    expect(checkbox).toBeChecked();
    expect(posted).toEqual([]);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.keyDown(window,{key:'Escape'});
    await user.click(target('batch'));
    await waitFor(() => expect(posted).toEqual(['a']));
  } finally { cleanup(); rect.mockRestore(); }
});
it('no escribe al seleccionar y confirma solo la fila tildada en un clic', async () => {
  const { user, posted } = setup();
  await user.click(await screen.findByRole('checkbox', { name: 'Seleccionar borrador: Primer borrador' }));
  expect(posted).toEqual([]);
  await user.click(screen.getByRole('button', { name: 'Confirmar borradores seleccionados (1)' }));
  await waitFor(() => expect(posted).toEqual(['a']));
  await waitFor(() => expect(screen.queryByRole('checkbox', { name: /Primer borrador/ })).not.toBeInTheDocument());
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

it('selecciona los borradores de todas las páginas del filtro y respeta exclusiones', async () => {
  const { user, posted } = setup(true);
  await screen.findByRole('checkbox', { name: 'Seleccionar borrador: Primer borrador' });
  expect(screen.queryByText('Segundo borrador')).not.toBeInTheDocument();
  await user.click(screen.getByRole('checkbox', { name: 'Seleccionar todos los borradores habilitados del filtro' }));
  expect(await screen.findByRole('button', { name: 'Confirmar borradores seleccionados (2)' })).toBeEnabled();
  expect(posted).toEqual([]);
  expect(screen.getByText('Ya confirmado')).toBeInTheDocument();
  expect(screen.queryByRole('checkbox', { name: /Ya confirmado/ })).not.toBeInTheDocument();
  await user.click(screen.getByRole('checkbox', { name: 'Seleccionar borrador: Primer borrador' }));
  await user.click(screen.getByRole('button', { name: 'Confirmar borradores seleccionados (1)' }));
  await waitFor(() => expect(posted).toEqual(['b']));
});


it('stops after a failed first posting without sending the next draft', async () => {
  const { user, posted } = setup(false, true);
  await user.click(await screen.findByRole('checkbox', { name: /Primer borrador/ }));
  await user.click(screen.getByRole('checkbox', { name: /Segundo borrador/ }));
  const button = screen.getByRole('button', { name: /Confirmar borradores seleccionados/ });
  await user.click(button);
  await waitFor(() => expect(posted).toEqual(['a']));
  await waitFor(() => expect(screen.getByRole('checkbox', { name: /Segundo borrador/ })).toBeEnabled());
  expect(posted).toEqual(['a']);
});
it('opens the existing journal with draft filter from reconciliation without posting or selecting any entry', async () => {
  auth.journalInitialStatusFilter = 'draft';
  const { posted } = setup();
  await screen.findByRole('checkbox', { name: 'Seleccionar borrador: Primer borrador' });
  expect(fetch).toHaveBeenCalledWith(expect.stringContaining('status=draft'));
  expect(screen.getByRole('button', { name: 'Confirmar borradores seleccionados (0)' })).toBeDisabled();
  expect(posted).toEqual([]);
});
it('orders each header in both directions through the API and never posts an entry', async () => {
  const { user, posted } = setup();
  await screen.findByRole('button', { name: 'Fecha' });
  expect(screen.getByRole('columnheader', { name: 'Fecha' })).toHaveAttribute('aria-sort', 'descending');
  const columns = [['Fecha','date','asc'],['Referencia','reference','asc'],['Descripción','description','asc'],['Total Destinos','totalDebit','desc'],['Total Orígenes','totalCredit','desc'],['Estado','status','asc']];
  for (const [label,key,initial] of columns) {
    await user.click(await screen.findByRole('button', { name: label, exact: true }));
    await waitFor(() => expect(screen.getByRole('columnheader',{name:label})).toHaveAttribute('aria-sort',initial==='asc'?'ascending':'descending'));
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining('sortBy='+key+'&sortOrder='+initial));
    await user.click(await screen.findByRole('button', { name: label, exact: true }));
    await waitFor(() => expect(screen.getByRole('columnheader',{name:label})).toHaveAttribute('aria-sort',initial==='asc'?'descending':'ascending'));
    if (key!=='date') expect(fetch).toHaveBeenCalledWith(expect.stringContaining('sortBy='+key+'&sortOrder='+(initial==='asc'?'desc':'asc')));
  }
  expect(posted).toEqual([]);
});
