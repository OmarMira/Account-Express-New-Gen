import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';
import { GET } from '@/app/api/journal/route';
import { db } from '@/lib/db';
import { createSession } from '@/lib/sessions';
import { createTestCompany, createTestUser, createTestCompanyMember, createTestGlAccount, clearDatabase } from '../helpers/factories';

const ctx = { params: Promise.resolve({}) };
let companyId: string, token: string;
const ids: Record<string,string> = {};
async function list(params: Record<string,string>): Promise<{data: {id:string; date:string; description:string; reference:string|null; status:string; _totalDebit:number; _totalCredit:number}[]; nextCursor:string|null; hasMore:boolean}> {
  const query = new URLSearchParams({ companyId, ...params });
  const response = await GET(new NextRequest('http://localhost/api/journal?' + query, { headers: { Authorization: 'Bearer ' + token, 'x-company-id': companyId } }), ctx);
  expect(response.status).toBe(200);
  return response.json();
}

beforeEach(async () => {
  await clearDatabase();
  const company = await createTestCompany('Journal sort lab');
  companyId = company.id;
  const user = await createTestUser('journal-sort-'+crypto.randomUUID()+'@example.invalid');
  await createTestCompanyMember(user.id, companyId);
  token = await createSession(user.id);
  const cash = await createTestGlAccount({companyId, code:'1010', name:'Cash'});
  const sales = await createTestGlAccount({companyId, code:'4010', name:'Sales', accountType:'revenue', normalBalance:'credit'});
  for (const [label,date,reference,amount,status] of [
    ['Alpha','2026-04-03','C',30.10,'draft'], ['Beta','2026-01-12','A',2.05,'posted'],
    ['Gamma','2026-12-01','B',100.25,'draft'], ['Delta','2026-04-03',null,30.10,'void'],
  ] as const) {
    const row=await db.journalEntry.create({data:{companyId,description:label,date:new Date(date+'T00:00:00Z'),reference,status,lines:{create:[{glAccountId:cash.id,debit:amount,credit:0},{glAccountId:sales.id,debit:0,credit:amount}]}}});
    ids[label]=row.id;
  }
  const other=await createTestCompany('Unrelated lab');
  await db.journalEntry.create({data:{companyId:other.id,date:new Date('2026-12-25T00:00:00Z'),description:'Do not expose',reference:'Z',status:'draft'}});
});
afterEach(async()=>{await clearDatabase()});

describe('journal ordering of complete filtered ledger',()=>{
  it('sorts real canonical dates and strings across cursor pages, with stable IDs',async()=>{
    const first=await list({sortBy:'date',sortOrder:'asc',cursor:'',limit:'2'});
    const second=await list({sortBy:'date',sortOrder:'asc',cursor:first.nextCursor!,limit:'2'});
    const merged=[...first.data,...second.data];
    expect(merged.map(x=>x.date)).toEqual(['2026-01-12T00:00:00.000Z','2026-04-03T00:00:00.000Z','2026-04-03T00:00:00.000Z','2026-12-01T00:00:00.000Z']);
    expect(new Set(merged.map(x=>x.id)).size).toBe(4);
    const ref=await list({sortBy:'reference',sortOrder:'asc'});
    expect(ref.data.map(x=>x.reference)).toEqual(['A','B','C',null]);
    const refFirst=await list({sortBy:'reference',sortOrder:'desc',cursor:'',limit:'2'});
    const refSecond=await list({sortBy:'reference',sortOrder:'desc',cursor:refFirst.nextCursor!,limit:'2'});
    expect([...refFirst.data,...refSecond.data].map(x=>x.reference)).toEqual(['C','B','A',null]);
    const desc=await list({sortBy:'description',sortOrder:'desc'});
    expect(desc.data.map(x=>x.description)).toEqual(['Gamma','Delta','Beta','Alpha']);
    const states=await list({sortBy:'status',sortOrder:'asc'});
    expect(states.data.map(x=>x.status)).toEqual(['draft','draft','posted','void']);
  });
  it('orders debit and credit totals exactly before pagination, including ties and filters',async()=>{
    for(const key of ['totalDebit','totalCredit']){
      const first=await list({sortBy:key,sortOrder:'desc',cursor:'',limit:'2'});
      const second=await list({sortBy:key,sortOrder:'desc',cursor:first.nextCursor!,limit:'2'});
      const merged=[...first.data,...second.data];
      expect(merged.map(x=>x._totalDebit)).toEqual([100.25,30.1,30.1,2.05]);
      expect(new Set(merged.map(x=>x.id)).size).toBe(4);
      expect(second.hasMore).toBe(false);
      expect(merged.map(x=>x.id).slice(1,3)).toEqual([ids.Alpha,ids.Delta].sort().reverse());
      const page=await list({sortBy:key,sortOrder:'asc',page:'2',limit:'2'});
      expect(page.data.map(x=>x._totalDebit)).toEqual([30.1,100.25]);
    }
    const filtered=await list({sortBy:'totalDebit',sortOrder:'asc',status:'draft',startDate:'2026-04-01',endDate:'2026-04-30',search:'Alpha'});
    expect(filtered.data.map(x=>x.id)).toEqual([ids.Alpha]);
    expect(await db.journalEntry.count({where:{companyId}})).toBe(4);
  });
  it('rejects unrecognized sort fields and directions',async()=>{
    for(const args of ['sortBy=companyId','sortBy=date&sortOrder=DROP']){
      const res=await GET(new NextRequest('http://localhost/api/journal?companyId='+companyId+'&'+args,{headers:{Authorization:'Bearer '+token,'x-company-id':companyId}}),ctx);
      expect(res.status).toBe(400);
    }
  });
});
