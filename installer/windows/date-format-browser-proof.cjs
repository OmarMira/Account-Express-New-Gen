'use strict';
// Real browser and database acceptance, only inside the native install harness.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const bcrypt = require('bcryptjs');
const { chromium } = require('playwright');

async function dateFormatBrowserProof(url, work, app, data) {
  assert.ok(fs.existsSync(path.join(work,'.owned-acceptance')));
  assert.equal(path.resolve(app),path.join(work,'Program with spaces'));
  assert.equal(path.resolve(data),path.join(work,'Accounting data'));
  const config=JSON.parse(fs.readFileSync(path.join(data,'instance.json'),'utf8'));
  assert.equal(path.resolve(config.dataDir),path.resolve(data));
  assert.equal(path.resolve(config.appDir),path.resolve(app));
  const pgDir=path.join(data,'postgres');
  const pid=fs.readFileSync(path.join(pgDir,'postmaster.pid'),'utf8').split(/\r?\n/);
  assert.equal(path.resolve(pid[1]),path.resolve(pgDir));
  const port=Number(pid[3]);
  assert.ok(Number.isInteger(port)&&port>0&&port!==55481);
  const connectionString='postgresql://accountexpress:'+encodeURIComponent(config.databasePassword)+'@127.0.0.1:'+port+'/accountexpress?schema=public';
  const db=new PrismaClient({adapter:new PrismaPg({connectionString})});
  let browser;
  const checkpoints=[];
  const password=crypto.randomBytes(18).toString('hex')+'Aa!1';
  const email='date-browser-proof@example.invalid';
  const companies=[];
  const day=new Date('2026-04-03T00:00:00.000Z');
  try {
    const identity=await db.$queryRawUnsafe('SHOW data_directory');
    assert.equal(fs.realpathSync.native(identity[0].data_directory),fs.realpathSync.native(pgDir));
    const migration=await db.$queryRawUnsafe('SELECT count(*)::int AS n FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL');
    const expected=fs.readdirSync(path.join(app,'prisma','migrations'),{withFileTypes:true}).filter(entry=>entry.isDirectory()).length;
    assert.equal(migration[0].n,expected);
    assert.equal(await db.user.count(),0); assert.equal(await db.company.count(),0);
    const user=await db.user.create({data:{email,passwordHash:await bcrypt.hash(password,10),firstName:'Date',lastName:'Proof',platformRole:'super_admin',emailVerifiedAt:new Date()}});
    for(const [label,dateFormat] of [['A','DMY'],['B','MDY']]){
      const company=await db.company.create({data:{legalName:'Date lab company '+label,dateFormat,isOnboardingComplete:true}});
      await db.companyMember.create({data:{companyId:company.id,userId:user.id,role:'company_admin'}});
      await db.companyModuleEntitlement.createMany({data:['accounting','banking'].map(moduleKey=>({companyId:company.id,moduleKey,enabled:true}))});
      const cash=await db.glAccount.create({data:{companyId:company.id,code:'1010',name:'Test cash',accountType:'asset',normalBalance:'debit'}});
      const sales=await db.glAccount.create({data:{companyId:company.id,code:'4010',name:'Test sales',accountType:'revenue',normalBalance:'credit'}});
      await db.fiscalPeriod.create({data:{companyId:company.id,name:'2026',startDate:new Date('2026-01-01T00:00:00Z'),endDate:new Date('2026-12-31T00:00:00Z')}});
      const bank=await db.bankAccount.create({data:{companyId:company.id,glAccountId:cash.id,accountName:'Date proof bank '+label,bankName:'Date proof bank '+label,balance:25.25,initialBalance:0,currency:'USD'}});
      const statement=await db.bankStatement.create({data:{companyId:company.id,bankAccountId:bank.id,startDate:new Date('2026-04-01T00:00:00Z'),endDate:new Date('2026-04-30T00:00:00Z'),openingBalance:0,closingBalance:25.25,totalCredits:25.25,format:'csv',fileName:'synthetic-'+label+'.csv'}});
      await db.bankTransaction.create({data:{companyId:company.id,statementId:statement.id,date:day,amount:25.25,description:'Date proof deposit '+label}});
      const entry=await db.journalEntry.create({data:{companyId:company.id,date:day,description:'Date proof entry '+label,status:'draft',lines:{create:[{glAccountId:cash.id,debit:25.25,credit:0},{glAccountId:sales.id,debit:0,credit:25.25}]}}});
      companies.push({company,entry,bank,label});
    }
    // Use Edge if available; no external traffic, no real mail, clean context.
    browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-background-networking','--disable-component-update','--disable-sync']});
    const context=await browser.newContext({viewport:{width:1366,height:768},timezoneId:'America/New_York'});
    await context.route('**/*',route=>new URL(route.request().url()).origin===new URL(url).origin?route.continue():route.abort());
    const page=await context.newPage();
    page.setDefaultTimeout(12000);
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.addInitScript(()=>localStorage.setItem('accountexpress-language',JSON.stringify({state:{language:'es'},version:0})));
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.getByRole('button',{name:'Iniciar Sesión'}).first().click();
    await page.getByLabel('Correo electrónico').fill(email);
    await page.getByLabel('Contraseña',{exact:true}).fill(password);
    await page.getByRole('button',{name:'Iniciar Sesión'}).click();
    const choose=async(label)=>{await page.getByRole('button',{name:'Date lab company '+label}).click();};
    const nav=async(name)=>{await page.getByRole('navigation',{name:'Navegación principal'}).getByRole('button',{name,exact:true}).click();};
    const checkJournal=async(label,visible,placeholder)=>{
      await nav('Registro de Movimientos');
      const row=page.getByRole('row').filter({hasText:'Date proof entry '+label});
      await row.getByText(visible,{exact:true}).waitFor({state:'visible'});
      const start=page.getByPlaceholder(placeholder,{exact:true}).first();
      await start.waitFor({state:'visible'});
      const request=page.waitForRequest(r=>{const u=new URL(r.url());return u.pathname==='/api/journal'&&u.searchParams.get('startDate')==='2026-04-03';});
      await start.fill(visible);
      await request;
      await row.getByText(visible,{exact:true}).waitFor({state:'visible'});
      await start.fill('99/99/9999');
      assert.equal(await start.getAttribute('aria-invalid'),'true');
      await row.getByText(visible,{exact:true}).waitFor({state:'visible'});
      await start.fill('');
      checkpoints.push('journal/filter '+label+' '+placeholder);
    };
    const checkBankAndReports=async(label,visible,placeholder)=>{
      await nav('Cuentas Bancarias');
      await page.getByText('Date proof bank '+label,{exact:true}).first().click();
      await page.getByRole('row').filter({hasText:'Date proof deposit '+label}).getByText(visible,{exact:true}).waitFor();
      checkpoints.push('bancos '+label+' '+placeholder);
      await nav('Conciliación Bancaria');
      await page.getByRole('row').filter({hasText:'Date proof deposit '+label}).getByText(visible,{exact:true}).waitFor();
      await page.getByPlaceholder(placeholder,{exact:true}).first().waitFor();
      checkpoints.push('conciliación '+label+' '+placeholder);
      await nav('Reportes');
      await page.getByPlaceholder(placeholder,{exact:true}).first().waitFor();
      checkpoints.push('reportes '+label+' '+placeholder);
    };
    await choose('A');
    await checkJournal('A','03/04/2026','DD/MM/AAAA');
    await checkBankAndReports('A','03/04/2026','DD/MM/AAAA');
    await page.getByRole('button',{name:/^Cambiar/}).click();
    await choose('B');
    await checkJournal('B','04/03/2026','MM/DD/AAAA');
    await checkBankAndReports('B','04/03/2026','MM/DD/AAAA');
    await page.getByRole('button',{name:/^Cambiar/}).click();
    await choose('A');
    await page.getByRole('button',{name:'Configuración',exact:true}).first().click();
    await page.getByRole('button',{name:'Datos de la Empresa',exact:true}).click();
    const selector=page.locator('#company-date-format');
    await selector.waitFor();
    assert.equal(await selector.inputValue(),'DMY');
    await selector.selectOption('ISO');
    const card=selector.locator('xpath=ancestor::div[@data-slot="card"][1]');
    await card.getByRole('button',{name:'Guardar',exact:true}).click();
    await page.getByText('Formato de fecha guardado',{exact:true}).waitFor();
    await checkJournal('A','2026-04-03','AAAA-MM-DD');
    await checkBankAndReports('A','2026-04-03','AAAA-MM-DD');
    await page.screenshot({path:path.join(work,'date-format-iso.png')});
    for(const {company,entry,label} of companies){
      const actual=await db.company.findUniqueOrThrow({where:{id:company.id}});
      assert.equal(actual.dateFormat,label==='A'?'ISO':'MDY');
      assert.equal((await db.journalEntry.findUniqueOrThrow({where:{id:entry.id}})).date.toISOString(),day.toISOString());
    }
    assert.deepEqual(errors,[]);
    return {migrations:expected,checkpoints,companies:2,formats:3,pageErrors:0,realMailTested:false};
  } finally {
    if(browser)await browser.close();
    await db.$disconnect();
  }
}
module.exports={dateFormatBrowserProof};
