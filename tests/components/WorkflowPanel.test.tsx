// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, waitFor, fireEvent, screen } from '@testing-library/react';
import { ContextualHelpProvider, HelpNavButton } from '@/components/app/ContextualHelp';
import { WorkflowPanel } from '@/components/workflow/WorkflowPanel';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => '/',
}));
vi.mock('@/store/auth-store', () => ({
  useAuthStore: (selector: (state: { activeCompany: { id: string }; setCurrentView: () => void }) => unknown) =>
    selector({ activeCompany: { id: 'synthetic-company' }, setCurrentView: vi.fn() }),
}));
const tFn = (key:string) => key;
vi.mock('@/store/language-store', () => ({
  useLanguageStore: (selector: (state: { t: (key: string) => string }) => unknown) =>
    selector({ t: tFn }),
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('WorkflowPanel connection routes', () => {
  it('shows workflow help without navigating when a stage is consulted', async () => {
    const keys = ['accounts','banks','import','rules','reconciliation','journal','reports'];
    vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:true,json:async()=>Object.fromEntries(keys.map(key=>[key,{completed:true,count:1}]))}));
    const rect=vi.spyOn(HTMLElement.prototype,'getBoundingClientRect').mockReturnValue(new DOMRect(100,100,100,32));
    try {
      const {container}=render(<ContextualHelpProvider available scope="workflow"><HelpNavButton/><WorkflowPanel/></ContextualHelpProvider>);
      await waitFor(()=>expect(container.querySelector('[data-workflow-node="rules"]')).not.toBeNull());
      fireEvent.keyDown(window,{key:'F1'});
      fireEvent.click(container.querySelector('[data-workflow-node="rules"]')!);
      expect(screen.getByTestId('context-help-popover').textContent).toContain('contextHelp.overview');
      expect(container.querySelector('[data-workflow-node="rules"]')?.hasAttribute('data-context-help-selected')).toBe(true);
      fireEvent.keyDown(window,{key:'Escape'});
    } finally {cleanup();rect.mockRestore();}
  });
  it('renders separate arrows for direct and optional routes', async () => {
    const keys = ['accounts', 'banks', 'import', 'rules', 'reconciliation', 'journal', 'reports'];
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => Object.fromEntries(keys.map(key => [key, { completed: true, count: 1 }])),
    }));
    const { container } = render(<WorkflowPanel />);
    await waitFor(() => expect(container.querySelectorAll('path[marker-end]')).toHaveLength(8));
    const routes = [...container.querySelectorAll('path[marker-end]')].map(path => path.getAttribute('d'));
    expect(routes).toEqual([
      'M 250 75 H 274',
      'M 250 225 H 265 V 100 H 274',
      'M 400 130 V 164',
      'M 520 75 H 544',
      'M 520 190 H 535 V 100 H 544',
      'M 520 225 H 544',
      'M 670 130 V 164',
      'M 790 225 H 805 V 150 H 814',
    ]);
  });

  it('shows all unfinished steps and incoming arrows in orange and leaves them accessible', async () => {
    vi.stubGlobal('fetch', vi.fn().mockImplementation(async (url: string) => url.includes('summary=1') ? ({ ok: true, json: async () => ({ rulesCreated: 1, pendingGroups: 2, totalGroups: 3 }) }) : ({
      ok: true,
      json: async () => ({
        accounts: { completed: true, count: 2 },
        banks: { completed: true, count: 1 },
        import: { completed: true, count: 3 },
        rules: { completed: false, count: 1, total: 3 },
        reconciliation: { completed: false, count: 1, total: 3 },
        journal: { completed: false, count: 0, total: 3, pendingEntries: 1, postedEntries: 1 },
        reports: { completed: false, count: 1 },
      }),
    })));
    const { container } = render(<WorkflowPanel />);
    await waitFor(() => expect(container.querySelector('[data-workflow-node="rules"]')?.getAttribute('data-workflow-state')).toBe('active'));
    for (const key of ['accounts', 'banks', 'import']) {
      expect(container.querySelector(`[data-workflow-node="${key}"]`)?.getAttribute('data-workflow-state')).toBe('completed');
    }
    for (const key of ['rules', 'reconciliation', 'journal', 'reports']) {
      const node = container.querySelector(`[data-workflow-node="${key}"]`);
      expect(node?.getAttribute('data-workflow-state')).toBe('active');
      expect(node?.hasAttribute('disabled')).toBe(false);
    }
    expect(container.querySelector('[data-workflow-edge="import-reconciliation"]')?.getAttribute('marker-end')).toBe('url(#arrow-active)');
    expect(container.querySelector('[data-workflow-edge="rules-journal"]')?.getAttribute('marker-end')).toBe('url(#arrow-active)');
    expect(container.querySelector('[data-workflow-edge="accounts-import"]')?.getAttribute('marker-end')).toBe('url(#arrow-completed)');
  });
});
