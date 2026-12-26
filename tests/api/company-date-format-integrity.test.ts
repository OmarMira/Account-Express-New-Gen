import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { createSession } from '@/lib/sessions';
import { PUT as settings } from '@/app/api/settings/route';
import { GET as printable } from '@/app/api/export/pdf/route';
import { GET as csv } from '@/app/api/export/csv/route';
import { GET as report } from '@/app/api/reports/export/route';
import { GET as transactions } from '@/app/api/reports/transactions/route';
import { appendEntryToJournalChain, type ChainTx } from '@/lib/journal-chain';
import { verifyJournalChain } from '@/lib/journal-hash';
import { createAuditLogWithRetry } from '@/lib/audit';
import { createBackup, getBackupFile, type BackupData } from '@/lib/backup';
import { sealSnapshot } from '@/lib/backup-format';
import { previewCompanyRestore, restoreCompanyBackupCoordinated } from '@/lib/backup-restore';
import { createTestCompany, createTestUser, createTestCompanyMember, createTestGlAccount, createTestBankAccount, clearDatabase } from '../helpers/factories';

const ctx = { params: Promise.resolve({}) };
const day = (value: string) => new Date(value + 'T00:00:00Z');

async function seed() {
  const company = await createTestCompany('Synthetic date contract');
  const user = await createTestUser('date-contract@example.com');
  await createTestCompanyMember(user.id, company.id);
  const token = await createSession(user.id);
  const companyId = company.id;
  const cash = await createTestGlAccount({companyId, code:'1010', name:'Cash'});
  const sales = await createTestGlAccount({companyId, code:'4010', name:'Sales', accountType:'revenue', normalBalance:'credit'});
  const bank = await createTestBankAccount(companyId,cash.id);
  const statement = await db.bankStatement.create({data:{
    companyId,bankAccountId:bank.id,startDate:day('2026-04-01'),endDate:day('2026-04-30'),
    openingBalance:1000,closingBalance:1025.25,totalCredits:25.25,totalDebits:0,format:'csv',
  }});
  await db.bankTransaction.create({data:{
    companyId,statementId:statement.id,date:day('2026-04-03'),description:'Synthetic deposit',amount:25.25,
  }});
  const entryId = await db.$transaction(async tx => {
    const entry=await tx.journalEntry.create({data:{
      companyId,date:day('2026-04-03'),description:'Synthetic booked sale',status:'posted',
      lines:{create:[{glAccountId:cash.id,debit:25.25,credit:0},{glAccountId:sales.id,debit:0,credit:25.25}]},
    }});
    await appendEntryToJournalChain(tx as unknown as ChainTx,{companyId,entryId:entry.id});
    return entry.id;
  });
  await db.fiscalPeriod.create({data:{companyId,name:'April 2026',startDate:day('2026-04-01'),endDate:day('2026-04-30'),isLocked:true}});
  await createAuditLogWithRetry({companyId,userId:user.id,action:'SYNTHETIC_DATE_CONTRACT',entity:'JournalEntry',entityId:entryId});
  const request=(path:string,body?:object)=>new NextRequest('http://localhost'+path+(path.includes('?')?'&':'?')+'companyId='+companyId,{
    method:body?'PUT':'GET',headers:{Authorization:'Bearer '+token,'x-company-id':companyId,'Content-Type':'application/json'},
    ...(body?{body:JSON.stringify(body)}:{}),
  });
  return {companyId,userId:user.id,bankId:bank.id,entryId,request};
}

async function accounting(companyId:string) {
  // PostgreSQL emits exact persisted decimal and timestamp representations,
  // without Prisma's Decimal proxy or the application's numeric extension.
  const [journal, lines, head, periods, accounts, banks, statements, movements] = await Promise.all([
    db.$queryRaw`SELECT row_to_json(t)::text AS value FROM "JournalEntry" t WHERE "companyId"=${companyId} ORDER BY id`,
    db.$queryRaw`SELECT row_to_json(t)::text AS value FROM "JournalLine" t JOIN "JournalEntry" e ON t."entryId"=e.id WHERE e."companyId"=${companyId} ORDER BY t.id`,
    db.$queryRaw`SELECT "lastHash", "lastEntryId", "companyId" FROM "JournalChainHead" WHERE "companyId"=${companyId}`,
    db.$queryRaw`SELECT row_to_json(t)::text AS value FROM "FiscalPeriod" t WHERE "companyId"=${companyId} ORDER BY id`,
    db.$queryRaw`SELECT row_to_json(t)::text AS value FROM "GlAccount" t WHERE "companyId"=${companyId} ORDER BY id`,
    db.$queryRaw`SELECT row_to_json(t)::text AS value FROM "BankAccount" t WHERE "companyId"=${companyId} ORDER BY id`,
    db.$queryRaw`SELECT row_to_json(t)::text AS value FROM "BankStatement" t WHERE "companyId"=${companyId} ORDER BY id`,
    db.$queryRaw`SELECT row_to_json(t)::text AS value FROM "BankTransaction" t JOIN "BankStatement" s ON t."statementId"=s.id WHERE s."companyId"=${companyId} ORDER BY t.id`,
  ]);
  return JSON.stringify({journal,lines,head,periods,accounts,banks,statements,movements});
}

describe('Company date format preserves financial and recovery contracts (real DB)',()=>{
  beforeEach(async()=>{await clearDatabase();await db.auditLog.deleteMany({where:{hash:{not:null}}});});
  afterEach(async()=>{await clearDatabase();});
  it('changes presentation in all printable routes but not filters, exchange dates, ledger or historical audit rows',async()=>{
    const s=await seed();
    const baseline=await accounting(s.companyId);
    const history=await db.auditLog.findMany({where:{companyId:s.companyId},orderBy:{id:'asc'}});
    const range='&startDate=2026-04-03&endDate=2026-04-03';
    const apiPath='/api/reports/transactions?startDate=2026-04-03&endDate=2026-04-03';
    const baselineResponse=await transactions(s.request(apiPath),ctx);
    expect(baselineResponse.status).toBe(200);
    const baselineApi=await baselineResponse.json();
    expect(JSON.stringify(baselineApi)).toContain('2026-04-03T00:00:00.000Z');
    for(const [dateFormat,visible] of [['MDY','04/03/2026'],['DMY','03/04/2026'],['ISO','2026-04-03']] as const){
      expect((await settings(s.request('/api/settings',{dateFormat}),ctx)).status).toBe(200);
      for(const path of [
        '/api/export/pdf?type=transactions'+range,
        '/api/export/pdf?type=trial_balance&asOfDate=2026-04-03',
        '/api/export/pdf?type=reconciliation&bankAccountId='+s.bankId,
        '/api/export/pdf?type=accountant_handoff'+range,
      ]){
        const result=await printable(s.request(path),ctx);
        expect(result.status,path).toBe(200);
        expect(await result.text(),path).toContain(visible);
      }
      const printableFinancial=await report(s.request('/api/reports/export?type=trial_balance&format=print'+range),ctx);
      expect(printableFinancial.status).toBe(200);
      expect(await printableFinancial.text()).toContain(visible);
      const exchange=await csv(s.request('/api/export/csv?type=transactions'+range),ctx);
      expect(exchange.status).toBe(200);
      expect(await exchange.text()).toContain('2026-04-03');
      expect(await (await transactions(s.request(apiPath),ctx)).json()).toEqual(baselineApi);
      expect(await accounting(s.companyId)).toEqual(baseline);
      expect((await verifyJournalChain(s.companyId)).valid).toBe(true);
      for(const row of history) expect(await db.auditLog.findUnique({where:{id:row.id}})).toEqual(row);
    }
  },45000);
  it('restores a current backup and a sealed pre-preference snapshot without changing the historical records',async()=>{
    const s=await seed();
    await db.company.update({where:{id:s.companyId},data:{dateFormat:'DMY'}});
    const baseline=await accounting(s.companyId);
    const history=await db.auditLog.findMany({where:{companyId:s.companyId},orderBy:{id:'asc'}});
    const saved=await createBackup(s.companyId,s.userId);
    const current=getBackupFile(saved.filename)!.data;
    const snapshot=JSON.parse(current) as BackupData;
    expect(snapshot.manifest.version).toBe('2.2.0');
    expect(snapshot.data.company[0].dateFormat).toBe('DMY');
    expect((await previewCompanyRestore(s.companyId,current)).blockers).toEqual([]);
    await db.company.update({where:{id:s.companyId},data:{dateFormat:'ISO'}});
    const restored=await restoreCompanyBackupCoordinated(s.companyId,current);
    expect(restored.status,JSON.stringify(restored)).toBe('committed');
    expect((await db.company.findUniqueOrThrow({where:{id:s.companyId}})).dateFormat).toBe('DMY');
    expect(await accounting(s.companyId)).toEqual(baseline);
    // Construct a synthetic old authenticated backup: no historical archive is modified.
    const legacy=structuredClone(snapshot);
    legacy.manifest.version='2.1.0';
    delete (legacy.data.company[0] as Partial<typeof legacy.data.company[0]>).dateFormat;
    sealSnapshot(legacy);
    const legacyText=JSON.stringify(legacy);
    expect((await previewCompanyRestore(s.companyId,legacyText)).blockers).toEqual([]);
    const legacyRestored=await restoreCompanyBackupCoordinated(s.companyId,legacyText);
    expect(legacyRestored.status,JSON.stringify(legacyRestored)).toBe('committed');
    expect((await db.company.findUniqueOrThrow({where:{id:s.companyId}})).dateFormat).toBe('MDY');
    expect(await accounting(s.companyId)).toEqual(baseline);
    expect((await verifyJournalChain(s.companyId)).valid).toBe(true);
    for(const row of history) expect(await db.auditLog.findUnique({where:{id:row.id}})).toEqual(row);
    expect(getBackupFile(saved.filename)!.data).toBe(current);
    expect(JSON.parse(legacyText).data.company[0]).not.toHaveProperty('dateFormat');
  },60000);
});
