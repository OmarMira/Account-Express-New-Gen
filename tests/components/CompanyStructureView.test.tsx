/** @vitest-environment jsdom */
import '@testing-library/jest-dom/vitest';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CompanyStructureView } from '@/components/spa/CompanyStructureView';
const auth = vi.hoisted(() => ({ activeCompany: { id: 'a', legalName: 'Example company' } }));
const lang = vi.hoisted(() => ({ t: (key: string, values?: Record<string, string | number>) => ({ 'bankRules.statementAnalysis.relationshipSharedOwners':'Socios en común', 'companyStructure.roleSingular.SOCIO':'Socio', 'companyStructure.rolePlural.SOCIO':'Socios', 'companyStructure.roleSingular.CLIENTE':'Cliente', 'companyStructure.rolePlural.CLIENTE':'Clientes', 'companyStructure.entityCount': String(values?.count) + ' entidad', 'companyStructure.entityCountPlural': String(values?.count) + ' entidades' } as Record<string,string>)[key] ?? key }));
vi.mock('@/store/auth-store', () => ({ useAuthStore: (select: any) => select(auth) }));
vi.mock('@/store/language-store', () => ({ useLanguageStore: (select: any) => select(lang) }));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); auth.activeCompany = {id:'a',legalName:'Example company'}; });
it('builds a diagram from confirmed bank relationships even without EntityContext rows', async () => {
  const fetcher = vi.fn(async () => ({ok:true,json:async()=>({data:[],pagination:{totalPages:1},remembered:[{id:'m1',name:'example person',relationship:'Confirmed business partner'}]})}));
  vi.stubGlobal('fetch',fetcher);
  const user = userEvent.setup();
  render(<CompanyStructureView />);
  const group = await screen.findByRole('button',{name:/Confirmed business partner/});
  expect(within(group).getByText('Example Person')).toBeVisible();
  expect(screen.queryByText('companyStructure.emptyTitle')).not.toBeInTheDocument();
  expect(fetcher.mock.calls[0][0]).toContain('includeRemembered=1');
  await user.click(group);
  expect(await screen.findByRole('dialog',{name:'Confirmed business partner'})).toBeVisible();
});
it('groups arbitrary confirmed labels dynamically, preserves structured roles and loads additional pages',async()=>{
  vi.stubGlobal('fetch',vi.fn(async (url:string)=>{const page=new URL(url,'http://localhost').searchParams.get('page'); return {ok:true,json:async()=>page==='1'?{data:[{id:'one',pattern:'Same person',role:'SOCIO'}],pagination:{totalPages:1},remembered:[{id:'m1',name:'Same person',relationship:'Socio'},{id:'m2',name:'Other person',relationship:'Custom relation'}],rememberedHasMore:true}:{data:[],pagination:{totalPages:1},remembered:[{id:'m3',name:'Third person',relationship:'Custom relation'}],rememberedHasMore:false}};}));
  render(<CompanyStructureView />);
  const group=await screen.findByRole('button',{name:/Custom relation/});expect(within(group).getByText('Other Person')).toBeVisible();expect(within(group).getByText('Third Person')).toBeVisible();
  const partner=screen.getByRole('button',{name:/Socio/});expect(within(partner).getAllByText('Same Person')).toHaveLength(1);
  expect(screen.getByText('3 entidades')).toBeVisible();
});
it('does not display remembered names from a different company during switching',async()=>{
  let resolveOld:(v:any)=>void = ()=>{};
  vi.stubGlobal('fetch',vi.fn(async (url:string)=>{
    const company=new URL(url,'http://localhost').searchParams.get('companyId');
    if(company==='a') return await new Promise(resolve=>{resolveOld=resolve;});
    return {ok:true,json:async()=>({data:[],pagination:{totalPages:1},remembered:[{id:'b',name:'new entity',relationship:'New relation'}]})};
  }));
  const view=render(<CompanyStructureView />);
  await waitFor(()=>expect(fetch).toHaveBeenCalled());
  auth.activeCompany={id:'b',legalName:'New company'};
  view.rerender(<CompanyStructureView />);
  expect(await screen.findByText('New Entity')).toBeVisible();
  resolveOld({ok:true,json:async()=>({data:[],remembered:[{id:'old',name:'old entity',relationship:'Old relation'}]})});
  await waitFor(()=>expect(screen.queryByText('Old Entity')).not.toBeInTheDocument());
});
it.each([[1,'Socio','Cliente','2 entidades'],[2,'Socios','Clientes','4 entidades']] as const)('inflects confirmed participant categories with %i entities per category',async(count,partner,client,total)=>{
  const remembered = Array.from({length:count},(_,i)=>({id:'partner-'+i,name:'Partner '+i,relationship:'Tu empresa tiene un socio.'}));
  const data = Array.from({length:count},(_,i)=>({id:'client-'+i,pattern:'Customer '+i,role:'CLIENTE'}));
  vi.stubGlobal('fetch',vi.fn(async()=>({ok:true,json:async()=>({data,pagination:{totalPages:1},remembered})})));
  render(<CompanyStructureView />);
  expect(await screen.findByRole('heading',{name:partner})).toBeVisible();
  expect(screen.getByRole('heading',{name:client})).toBeVisible();
  expect(screen.getByText(total)).toBeVisible();
});
it('uses singular entity count for a single actual relationship',async()=>{
  vi.stubGlobal('fetch',vi.fn(async()=>({ok:true,json:async()=>({data:[],pagination:{totalPages:1},remembered:[{id:'m',name:'One partner',relationship:'Tu empresa tiene un socio.'}]})})));
  render(<CompanyStructureView />);
  expect(await screen.findByText('1 entidad')).toBeVisible();
});

it('uses a concise shared-owners heading and shows the complete legal name and confirmed relationship in the larger dialog', async () => {
  const relationship = 'Tu empresa comparte los mismos socios con la entidad.';
  const name = 'EXAMPLE COMPANY WITH A LONG LEGAL NAME LLC';
  vi.stubGlobal('fetch',vi.fn(async()=>({ok:true,json:async()=>({data:[],pagination:{totalPages:1},remembered:[{id:'m',name,relationship}]})})));
  render(<CompanyStructureView />);
  const card = await screen.findByRole('button',{name:/Socios en común/});
  expect(within(card).getByText(name)).toBeVisible();
  await userEvent.setup().click(card);
  const dialog=await screen.findByRole('dialog',{name:'Socios en común'});
  expect(dialog).toHaveClass('sm:max-w-xl');
  expect(within(dialog).getByText(name)).not.toHaveClass('truncate');
  expect(within(dialog).getByText(relationship)).toBeVisible();
});