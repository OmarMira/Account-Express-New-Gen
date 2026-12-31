import { PrismaPg } from '@prisma/adapter-pg';
const raw=process.env.DATABASE_URL??'';
const url=new URL(raw);
if(url.hostname!=='127.0.0.1'||url.pathname!=='/accountexpress_test_point7'||!url.port||['5432','55481'].includes(url.port)||process.env.AE_E5_LAB!=='1')throw Error('Refusing any non-disposable database');
const {PrismaClient}=await import('@prisma/client');
const db=new PrismaClient({adapter:new PrismaPg({connectionString:raw})});
try {
 const company=await db.company.findFirstOrThrow({where:{legalName:process.env.E2E_COMPANY_NAME}});
 const bankGL=await db.glAccount.create({data:{companyId:company.id,code:'1099',name:'Fictional bank cash',accountType:'asset',normalBalance:'debit'}});
 await db.glAccount.create({data:{companyId:company.id,code:'84521',name:'Service Revenue',accountType:'revenue',normalBalance:'credit'}});
 await db.glAccount.create({data:{companyId:company.id,code:'10273',name:'Accounts Receivable',accountType:'asset',normalBalance:'debit',balance:0}});
 const bank=await db.bankAccount.create({data:{companyId:company.id,glAccountId:bankGL.id,accountName:'Fictional Checking',bankName:'Fictional Bank',balance:1000,initialBalance:1000,isActive:true}});
 const statement=await db.bankStatement.create({data:{companyId:company.id,bankAccountId:bank.id,startDate:new Date('2025-03-01'),endDate:new Date('2025-03-31'),openingBalance:1000,closingBalance:1120,format:'csv',fileName:'synthetic.csv'}});
 await db.bankTransaction.createMany({data:[
 {statementId:statement.id,date:new Date('2025-03-10'),description:'FICT-SERVICE CONSULTING',amount:100,isReconciled:false},
 {statementId:statement.id,date:new Date('2025-03-11'),description:'FICT-SERVICE CONSULTING',amount:20,isReconciled:false},
 ]});
 console.log('BANK_RULE_BROWSER_FIXTURE_READY');
} finally {await db.$disconnect();}