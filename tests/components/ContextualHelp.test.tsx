// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ContextualHelpProvider, HelpNavButton, positionHelp } from '@/components/app/ContextualHelp';
import { useLanguageStore } from '@/store/language-store';
import es from '@/i18n/locales/es';
import en from '@/i18n/locales/en';
import { QuickActionsCard, SummaryMiniCards, AdminStatCards, AdminQuickActions } from '@/components/dashboard/DashboardPageBlocks';
import SuperAdminDashboardPage from '@/components/spa/admin/SuperAdminDashboardPage';
import { useAuthStore } from '@/store/auth-store';
import AdminCompaniesPage from '@/components/spa/admin/AdminCompaniesPage';
import { ExportPage } from '@/components/spa/ExportPage';
import { ImportDropZone } from '@/components/import/ImportDropZone';
import { FlowKpiCards } from '@/components/accounting-flow/FlowKpiCards';

const action = vi.fn();
const pointerAction = vi.fn();
const submitAction = vi.fn();
function Fixture({ available = true, scope = 'rules' }: { available?: boolean; scope?: string }) {
  return <ContextualHelpProvider available={available} scope={scope}>
    <HelpNavButton />
    <h1 data-context-help="rules.heading">Fixture</h1>
    <button data-context-help="rules.apply" onClick={action} onPointerDown={pointerAction}>Apply</button>
    <span data-context-help="rules.row" data-context-help-detail="Synthetic rule · Example account">Example</span>
    <button data-context-help="rules.delete" onClick={action}>Remove</button>
    <form onSubmit={submitAction}><input aria-label="Fixture value" data-context-help="rules.formValue" /></form>
  </ContextualHelpProvider>;
}
beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  useLanguageStore.getState().setLanguage('es');
  vi.spyOn(HTMLElement.prototype,'getBoundingClientRect').mockReturnValue(new DOMRect(100,100,100,32));
  vi.clearAllMocks();
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('Contextual help pilot', () => {
  it('covers a rule with its local values and blocks click, pointer and submit during help', async () => {
    render(<Fixture />);
    const button = screen.getByTestId('context-help-toggle');
    fireEvent.click(button);
    expect(button).toHaveAttribute('aria-pressed','true');
    const apply = screen.getByRole('button',{name:'Apply'});
    fireEvent.pointerDown(apply);
    fireEvent.click(apply);
    expect(pointerAction).not.toHaveBeenCalled();
    expect(action).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.getByTestId('context-help-popover')).toHaveTextContent('Aplicar todas'));
    fireEvent.click(screen.getByText('Example'));
    expect(screen.getByTestId('context-help-popover')).toHaveTextContent('Synthetic rule · Example account');
    fireEvent.submit(screen.getByRole('textbox').closest('form')!);
    expect(submitAction).not.toHaveBeenCalled();
    fireEvent.keyDown(window,{key:'Escape'});
    expect(button).toHaveAttribute('aria-pressed','false');
    expect(screen.queryByTestId('context-help-popover')).not.toBeInTheDocument();
    fireEvent.click(apply);
    expect(action).toHaveBeenCalledOnce();
  });
  it('uses the shared sidebar tooltip rather than a native browser title', async () => {
    render(<Fixture />);
    const button = screen.getByTestId('context-help-toggle');
    expect(button).toHaveAttribute('data-slot','tooltip-trigger');
    expect(button).not.toHaveAttribute('title');
    fireEvent.focus(button);
    await waitFor(() => expect(document.querySelector('[data-slot="tooltip-content"]')).toHaveTextContent('Ayuda contextual'));
    expect(document.querySelector('[data-slot="tooltip-content"]')).toHaveClass('bg-primary');
  });
  it('responds on unimplemented screens without disabling their normal actions', async () => {
    render(<Fixture available={false} scope="other" />);
    fireEvent.click(screen.getByTestId('context-help-toggle'));
    expect(screen.getByTestId('context-help-toggle')).toHaveAttribute('aria-pressed','false');
    expect(screen.getByTestId('context-help-popover')).toHaveTextContent('Ayuda aún no disponible');
    fireEvent.click(screen.getByRole('button',{name:'Apply'}));
    expect(action).toHaveBeenCalledOnce();
  });
  it('F1 toggles and Escape exits; leaving the page clears the active mode', async () => {
    const view = render(<Fixture />);
    fireEvent.keyDown(window,{key:'F1'});
    expect(screen.getByTestId('context-help-toggle')).toHaveAttribute('aria-pressed','true');
    fireEvent.keyDown(window,{key:'F1'});
    expect(screen.getByTestId('context-help-toggle')).toHaveAttribute('aria-pressed','false');
    fireEvent.keyDown(window,{key:'F1'});
    view.rerender(<Fixture available={false} scope="other" />);
    expect(screen.getByTestId('context-help-toggle')).toHaveAttribute('aria-pressed','false');
    expect(document.documentElement.hasAttribute('data-context-help-active')).toBe(false);
  });
  it('shows English explanations in English instead of mixed language', async () => {
    useLanguageStore.getState().setLanguage('en');
    render(<Fixture />);
    fireEvent.click(screen.getByTestId('context-help-toggle'));
    fireEvent.click(screen.getByRole('button',{name:'Apply'}));
    expect(screen.getByTestId('context-help-popover')).toHaveTextContent('Apply all');
    expect(screen.getByTestId('context-help-popover')).not.toHaveTextContent('Aplicar todas');
    expect(screen.getByTestId('context-help-toggle')).toHaveAccessibleName('Help · F1');
  });
  it('explains Dashboard counts and blocks shortcuts and cash-flow refresh in either language', () => {
    const refresh = vi.fn();
    const navigate = vi.fn();
    const t = useLanguageStore.getState().t;
    render(<ContextualHelpProvider available scope="dashboard">
      <HelpNavButton />
      <h2 data-context-help="dashboard.heading">Panel</h2>
      <SummaryMiniCards t={t} loading={false} data={{totalBankBalance:100, reconciledCount:3, unreconciledCount:9, postedEntries:2}} />
      <FlowKpiCards summary={{totalInflows:100,totalOutflows:20,netFlow:80,transactionCount:4}} onRefresh={refresh} />
      <QuickActionsCard t={t} onNewEntry={navigate} onImportStatement={navigate} onRunReports={navigate} />
    </ContextualHelpProvider>);
    fireEvent.keyDown(window, {key:'F1'});
    expect(screen.getByTestId('context-help-popover')).toHaveTextContent('Panel');
    fireEvent.click(screen.getByText('9'));
    expect(screen.getByTestId('context-help-popover')).toHaveTextContent('Movimientos sin conciliar');
    expect(screen.getByTestId('context-help-popover')).toHaveTextContent('9');
    fireEvent.click(document.querySelector('[data-context-help="dashboard.refreshFlow"]')!);
    fireEvent.click(document.querySelector('[data-context-help="dashboard.newEntry"]')!);
    expect(refresh).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
    fireEvent.keyDown(window,{key:'Escape'});
    fireEvent.click(document.querySelector('[data-context-help="dashboard.newEntry"]')!);
    expect(navigate).toHaveBeenCalledOnce();
  });
  it('has a matching translation for every help description in both languages', () => {
    expect(Object.keys(es.contextHelp).sort()).toEqual(Object.keys(en.contextHelp).sort());
    expect(Object.keys(es.contextHelp.rules).sort()).toEqual(Object.keys(en.contextHelp.rules).sort());
    expect(Object.keys(es.contextHelp.dashboard).sort()).toEqual(Object.keys(en.contextHelp.dashboard).sort());
    expect(Object.keys(es.contextHelp.journal).sort()).toEqual(Object.keys(en.contextHelp.journal).sort());
    expect(Object.keys(es.contextHelp.banks).sort()).toEqual(Object.keys(en.contextHelp.banks).sort());
    expect(Object.keys(es.contextHelp.imports).sort()).toEqual(Object.keys(en.contextHelp.imports).sort());
    expect(Object.keys(es.contextHelp.reconcile).sort()).toEqual(Object.keys(en.contextHelp.reconcile).sort());
    expect(Object.keys(es.contextHelp.movements).sort()).toEqual(Object.keys(en.contextHelp.movements).sort());
    expect(Object.keys(es.contextHelp.reports).sort()).toEqual(Object.keys(en.contextHelp.reports).sort());
    expect(Object.keys(es.contextHelp.exports).sort()).toEqual(Object.keys(en.contextHelp.exports).sort());
    expect(Object.keys(es.contextHelp.settings).sort()).toEqual(Object.keys(en.contextHelp.settings).sort());
    expect(Object.keys(es.contextHelp.workflow).sort()).toEqual(Object.keys(en.contextHelp.workflow).sort());
    expect(Object.keys(es.contextHelp.structure).sort()).toEqual(Object.keys(en.contextHelp.structure).sort());
    expect(Object.keys(es.contextHelp.assistant).sort()).toEqual(Object.keys(en.contextHelp.assistant).sort());
    expect(Object.keys(es.contextHelp.selection).sort()).toEqual(Object.keys(en.contextHelp.selection).sort());
    expect(Object.keys(es.contextHelp.admin).sort()).toEqual(Object.keys(en.contextHelp.admin).sort());
    expect(Object.keys(es.contextHelp.adminCompanies).sort()).toEqual(Object.keys(en.contextHelp.adminCompanies).sort());
    expect(Object.keys(es.contextHelp.adminUsers).sort()).toEqual(Object.keys(en.contextHelp.adminUsers).sort());
    expect(Object.keys(es.contextHelp.adminLogs).sort()).toEqual(Object.keys(en.contextHelp.adminLogs).sort());
    expect(Object.keys(es.contextHelp.accounts).sort()).toEqual(Object.keys(en.contextHelp.accounts).sort());
    expect(Object.keys(es.contextHelp.activity).sort()).toEqual(Object.keys(en.contextHelp.activity).sort());
    expect(Object.keys(es.contextHelp.activity.chartGroup).sort()).toEqual(Object.keys(en.contextHelp.activity.chartGroup).sort());
    for (const entry of Object.values(es.contextHelp.rules)) expect(entry.body.length).toBeGreaterThan(10);
    for (const entry of Object.values(en.contextHelp.rules)) expect(entry.body.length).toBeGreaterThan(10);
  });
  it.each(['es','en'] as const)('explains every new review control without executing it (%s)', (locale) => {
    useLanguageStore.getState().setLanguage(locale);
    const dictionary=locale==='es'?es:en;
    const keys=['audit','auditResult','recoverConcepts','saveConcepts','postingReview','reviewRule','postingMovements','subaccountChoice','subaccountParent','subaccountCreate','correctClarification'] as const;
    const controls = [...keys.map(key=>({key:'rules.'+key,entry:dictionary.contextHelp.rules[key]})),
      ...(['activeEngine','processing'] as const).map(key=>({key:'assistant.'+key,entry:dictionary.contextHelp.assistant[key]})),
      ...(['localAI','pendingEntities','entityLookup','entityMemory'] as const).map(key=>({key:'settings.'+key,entry:dictionary.contextHelp.settings[key]})),
      ...(['deferredRules','authorityConflict'] as const).map(key=>({key:'imports.'+key,entry:dictionary.contextHelp.imports[key]}))];
    render(<ContextualHelpProvider available scope="rules"><HelpNavButton/>{controls.map(({key})=><button key={key} data-context-help={key} onClick={action}>{key}</button>)}</ContextualHelpProvider>);
    fireEvent.keyDown(window,{key:'F1'});
    for (const {key,entry} of controls) {
      fireEvent.click(screen.getByRole('button',{name:key}));
      expect(screen.getByTestId('context-help-popover')).toHaveTextContent(entry.title);
      expect(screen.getByTestId('context-help-popover')).toHaveTextContent(entry.body);
    }
    expect(action).not.toHaveBeenCalled();
    fireEvent.keyDown(window,{key:'Escape'});
  });
  it('explains export formats and prevents changing them or opening exports', () => {
    const open = vi.spyOn(window,'open').mockReturnValue(null);
    render(<ContextualHelpProvider available scope="exports"><HelpNavButton/><ExportPage/></ContextualHelpProvider>);
    const target = (key:string) => document.querySelector<HTMLElement>(`[data-context-help="exports.${key}"]`)!;
    fireEvent.keyDown(window,{key:'F1'});
    fireEvent.click(target('pdf'));
    expect(screen.getByTestId('context-help-popover')).toHaveTextContent('Elegir PDF');
    fireEvent.click(target('generate'));
    expect(open).not.toHaveBeenCalled();
    expect(screen.getByTestId('context-help-popover')).toHaveTextContent('CSV');
    fireEvent.click(target('allData'));
    expect(screen.getByTestId('context-help-popover')).toHaveTextContent('No reemplaza un respaldo completo');
    fireEvent.keyDown(window,{key:'Escape'});
  });
  it('admin console has its own working F1 control and protects audit log details', async () => {
    const before=useAuthStore.getState();
    useAuthStore.setState({user:{id:'lab-admin',firstName:'Lab',lastName:'Admin',role:'super_admin'} as never,currentView:'admin-audit-logs'});
    vi.stubGlobal('fetch',vi.fn(async(url:string)=>({ok:true,json:async()=>url.includes('/audit-logs')?{auditLogs:[{id:'1',action:'TEST',entity:'fixture',details:'private synthetic detail',createdAt:'2025-01-01T00:00:00Z',user:null,company:null}]}:{companiesCount:1,usersCount:1,logsCount:1}})));
    try {
      render(<SuperAdminDashboardPage/>);
      await screen.findByText('private synthetic detail');
      const button=screen.getByTestId('context-help-toggle');
      fireEvent.click(button);
      expect(button).toHaveAttribute('aria-pressed','true');
      fireEvent.click(document.querySelector('td[data-context-help="adminLogs.details"]')!);
      expect(screen.getByTestId('context-help-popover')).toHaveTextContent('Información adicional');
      expect(screen.getByTestId('context-help-popover')).not.toHaveTextContent('private synthetic detail');
      fireEvent.click(document.querySelector('button[data-context-help="admin.dashboard"]')!);
      expect(useAuthStore.getState().currentView).toBe('admin-audit-logs');
      fireEvent.keyDown(window,{key:'Escape'});
      expect(button).toHaveAttribute('aria-pressed','false');
    } finally {cleanup();useAuthStore.setState({user:before.user,currentView:before.currentView});}
  });
  it('F1 on global companies blocks edit, deletion and access navigation', async () => {
    const f=vi.fn(async()=>({ok:true,json:async()=>({companies:[{id:'company-demo',legalName:'Demo company',isActive:true,createdAt:'2025-01-01T00:00:00Z'}]})}));
    vi.stubGlobal('fetch',f);
    render(<ContextualHelpProvider available scope="adminCompanies"><HelpNavButton/><AdminCompaniesPage/></ContextualHelpProvider>);
    await screen.findByText('Demo company');
    fireEvent.keyDown(window,{key:'F1'});
    const target=(key:string)=>document.querySelector(`[data-context-help="adminCompanies.${key}"]`)!;
    fireEvent.click(target('delete'));
    expect(screen.getByTestId('context-help-popover')).toHaveTextContent('Eliminar empresa');
    fireEvent.click(target('edit'));
    fireEvent.click(target('access'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(f.mock.calls).toHaveLength(1);
    fireEvent.keyDown(window,{key:'Escape'});
    fireEvent.click(target('delete'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
  it('explains administrator metrics without navigating, and does not invent server load', () => {
    const navigate=vi.fn();
    const t=useLanguageStore.getState().t;
    render(<ContextualHelpProvider available scope="admin"><HelpNavButton/><AdminStatCards t={t} stats={{companiesCount:2,usersCount:3,logsCount:170,systemLoad:null}} loading={false} onNavigate={navigate}/><AdminQuickActions t={t} onNavigate={navigate}/></ContextualHelpProvider>);
    fireEvent.keyDown(window,{key:'F1'});
    fireEvent.click(document.querySelector('[data-context-help="admin.companiesCount"]')!);
    expect(screen.getByTestId('context-help-popover')).toHaveTextContent('Total de empresas');
    expect(navigate).not.toHaveBeenCalled();
    fireEvent.click(document.querySelector('[data-context-help="admin.load"]')!);
    expect(screen.getByTestId('context-help-popover')).toHaveTextContent('dato no disponible');
    fireEvent.keyDown(window,{key:'Escape'});
    fireEvent.click(document.querySelector('[data-context-help="admin.companiesCount"]')!);
    expect(navigate).toHaveBeenCalledWith('admin-companies');
  });
  it('blocks dropped files and file picker clicks while explaining imports', () => {
    const added = vi.fn(), remove = vi.fn(), clear = vi.fn();
    const file = new File(['date,amount'], 'example.csv', {type:'text/csv'});
    render(<ContextualHelpProvider available scope="imports"><HelpNavButton/><ImportDropZone files={[]} onFilesAdded={added} onRemoveFile={remove} onClearFiles={clear} onError={vi.fn()}/></ContextualHelpProvider>);
    const zone = document.querySelector('[data-context-help="imports.drop"]')!;
    fireEvent.keyDown(window,{key:'F1'});
    fireEvent.click(zone);
    expect(screen.getByTestId('context-help-popover')).toHaveTextContent('Seleccionar archivos');
    fireEvent.drop(zone,{dataTransfer:{files:[file]}});
    expect(added).not.toHaveBeenCalled();
    fireEvent.keyDown(window,{key:'Escape'});
    fireEvent.drop(zone,{dataTransfer:{files:[file]}});
    expect(added).toHaveBeenCalledWith([file]);
  });
  it('repositions next to the target and chooses an alternate side near viewport edges', () => {
    const right = positionHelp({left:80,right:160,top:100,bottom:130},300,100,900,650);
    expect(right.side).toBe('right');
    expect(right.left).toBeGreaterThan(160);
    const bottom = positionHelp({left:20,right:340,top:80,bottom:130},330,100,370,650);
    expect(bottom.side).toBe('bottom');
    expect(bottom.top).toBeGreaterThan(130);
    const top = positionHelp({left:20,right:340,top:550,bottom:600},330,100,370,650);
    expect(top.side).toBe('top');
    expect(top.top+100).toBeLessThan(550);
  });
});
