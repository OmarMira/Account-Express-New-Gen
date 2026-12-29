import { beforeEach, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { PUT, DELETE } from '@/app/api/accounts/[id]/route';
const h=vi.hoisted(()=>{
  const base={id:'a',companyId:'c',name:'Old',code:'X-01',parentId:'p',isSystem:false,balance:0,accountType:'expense',normalBalance:'debit',_count:{children:0,journalLines:0,transactions:0,bankAccounts:0,bankRules:0,creditBankRules:0,debitBankRules:0,entityContexts:0}};
  const tx={ glAccount:{findFirst:vi.fn(),update:vi.fn(),delete:vi.fn()},$queryRaw:vi.fn() };
  const db={glAccount:{findFirst:vi.fn(),findMany:vi.fn()},journalLine:{count:vi.fn()},$transaction:vi.fn(async(fn:any)=>fn(tx))};
  return {base,tx,db,audit:vi.fn(),invalidate:vi.fn()};
});
vi.mock('@/lib/db',()=>({db:h.db}));
vi.mock('@/lib/api-handler',()=>({apiHandler:(fn:unknown)=>fn}));
vi.mock('@/lib/context-storage',()=>({requireCompanyContext:()=>({companyId:'c',userId:'u'})}));
vi.mock('@/lib/rbac',()=>({requireCompanyRole:vi.fn()}));
vi.mock('@/lib/module-entitlement-guard',()=>({requireModuleEntitlement:vi.fn()}));
vi.mock('@/lib/cache',()=>({journalAccountsCache:{invalidate:h.invalidate}}));
vi.mock('@/lib/audit',()=>({createAuditLogWithRetry:h.audit}));
vi.mock('@/lib/config-loader',()=>({readJsonConfig:vi.fn()}));
vi.mock('@/lib/logger',()=>({logger:{warn:vi.fn()}}));
const request=(method:'PUT'|'DELETE',body={name:'New'})=> (method==='PUT'?PUT:DELETE)(new NextRequest('http://localhost/api/accounts/a?companyId=c&unusedOnly=1',{method,headers:{'content-type':'application/json','x-locale':'es'},...(method==='PUT'?{body:JSON.stringify(body)}:{})}),{params:Promise.resolve({id:'a'})} as any);
beforeEach(()=>{vi.clearAllMocks();h.db.glAccount.findFirst.mockResolvedValue(h.base);h.db.glAccount.findMany.mockResolvedValue([]);h.db.journalLine.count.mockResolvedValue(0);h.tx.$queryRaw.mockResolvedValue([{id:'a'}]);h.tx.glAccount.findFirst.mockResolvedValue(h.base);h.tx.glAccount.update.mockResolvedValue({...h.base,name:'New'});h.tx.glAccount.delete.mockResolvedValue(h.base);});
it.each(['children','journalLines','transactions','bankAccounts','bankRules','creditBankRules','debitBankRules','entityContexts'] as const)('blocks both writes when %s are linked',async key=>{
  h.tx.glAccount.findFirst.mockResolvedValue({...h.base,_count:{...h.base._count,[key]:1}});
  for(const method of ['PUT','DELETE'] as const)expect((await request(method)).status).toBe(409);
  expect(h.tx.glAccount.update).not.toHaveBeenCalled();expect(h.tx.glAccount.delete).not.toHaveBeenCalled();expect(h.audit).not.toHaveBeenCalled();
});
it('blocks even empty fixed accounts and nonzero balances',async()=>{
  h.tx.glAccount.findFirst.mockResolvedValue({...h.base,isSystem:true,parentId:null});
  for(const method of ['PUT','DELETE'] as const)expect((await request(method)).status).toBe(403);
  h.tx.glAccount.findFirst.mockResolvedValue({...h.base,balance:1});
  for(const method of ['PUT','DELETE'] as const)expect((await request(method)).status).toBe(409);
  expect(h.tx.glAccount.update).not.toHaveBeenCalled();expect(h.tx.glAccount.delete).not.toHaveBeenCalled();
});
it('permits an unused account through the same audited endpoint, locking and checking first',async()=>{
  expect((await request('PUT')).status).toBe(200);expect(h.tx.glAccount.update).toHaveBeenCalledWith(expect.objectContaining({where:{id:'a'},data:{name:'New'}}));
  expect(h.tx.$queryRaw.mock.invocationCallOrder[0]).toBeLessThan(h.tx.glAccount.update.mock.invocationCallOrder[0]);
  expect((await request('DELETE')).status).toBe(200);expect(h.tx.glAccount.delete).toHaveBeenCalledWith({where:{id:'a'}});expect(h.audit).toHaveBeenCalledTimes(2);
});
it('rejects changes beyond the name and a missing tenant-scoped lock',async()=>{
  expect((await request('PUT',{name:'New',parentId:'other'} as any)).status).toBe(400);
  h.tx.$queryRaw.mockResolvedValue([]);expect((await request('DELETE')).status).toBe(404);expect(h.tx.glAccount.delete).not.toHaveBeenCalled();
});
