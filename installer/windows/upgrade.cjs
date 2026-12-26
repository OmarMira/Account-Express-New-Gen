'use strict';
// Installer transaction coordinator: only the explicitly identified Account Express installation.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { inspect, preflight, availableBytes } = require('./preflight.cjs');
const { MARKER, readConfig, requestControl, start, restrictDirectory, environment } = require('./runtime.cjs');
const { spawnSync } = require('node:child_process');

const samePath = (a,b) => path.resolve(a).toLowerCase() === path.resolve(b).toLowerCase();
const readJson = file => {
  const stat=fs.lstatSync(file);
  if(!stat.isFile() || stat.isSymbolicLink() || stat.size>1024*1024) throw new Error('Unsafe installation metadata');
  return JSON.parse(fs.readFileSync(file,'utf8'));
};
function versionParts(version) {
  if(typeof version!=='string'||!/^\d+\.\d+\.\d+$/.test(version))throw new Error('Invalid release version');
  const parts=version.split('.').map(Number);
  if(parts.some(n=>!Number.isSafeInteger(n)))throw new Error('Invalid release version');
  return parts;
}
function compareVersions(a,b){const left=versionParts(a),right=versionParts(b);for(let i=0;i<3;i++){if(left[i]!==right[i])return left[i]<right[i]?-1:1;}return 0;}
function manifest(file){const m=readJson(file);versionParts(m.version);if(typeof m.postgres!=='string'||!/^16\.\d+$/.test(m.postgres))throw new Error('Unsupported PostgreSQL runtime');return m;}
function determineMode({programDir,dataDir,candidateFile,registeredDir,programBytes=1,dataBytes=1}) {
  const candidate=manifest(candidateFile);
  const app=inspect(programDir,'program',true).selected;
  const pending=app+'.aeng-upgrade.json';
  if(fs.existsSync(pending)) return {mode:'recover',appDir:app,pending};
  if(registeredDir&&!samePath(inspect(registeredDir,'program',true).selected,app))throw new Error('Another registered Account Express installation exists');
  const marker=path.join(app,MARKER);
  if(fs.existsSync(marker)){
    if(fs.lstatSync(marker).isSymbolicLink())throw new Error('Unsafe installation marker');
    const cfg=readConfig(app);
    if(!cfg)throw new Error('Installation ownership missing');
    const ownedData=inspect(cfg.dataDir,'data',true).selected;
    if(!samePath(ownedData,cfg.dataDir))throw new Error('Unsafe data directory');
    if(dataDir&&!samePath(inspect(dataDir,'data',true).selected,ownedData))throw new Error('Existing installation uses a different data directory');
    const old=manifest(path.join(app,'payload.json'));
    const comparison=compareVersions(candidate.version,old.version);
    if(comparison<0)throw new Error('Downgrade refused');
    return {mode:comparison===0?'same':'upgrade',appDir:app,dataDir:ownedData,currentVersion:old.version,newVersion:candidate.version};
  }
  if(registeredDir)throw new Error('Registered installation cannot be authenticated; no files changed');
  const check=preflight({programDir:app,dataDir,requiredProgramBytes:programBytes,requiredDataBytes:dataBytes});
  if(!check.ok)throw new Error('Fresh installation refused: '+check.code);
  return {mode:'fresh',appDir:check.programDir,dataDir:check.dataDir,newVersion:candidate.version};
}
// No following links, no deleting source trees. The copy digest is relative to its root.
function treeManifest(root,copyTo){
  const digest=crypto.createHash('sha256');const buffer=Buffer.allocUnsafe(1024*1024);let bytes=0,files=0;
  const visit=(dir,rel)=>{
    for(const entry of fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){
      const src=path.join(dir,entry.name),name=path.join(rel,entry.name),stat=fs.lstatSync(src);
      if(stat.isSymbolicLink()||(!stat.isDirectory()&&!stat.isFile()))throw new Error('Unsafe link or special file in installation');
      const target=copyTo?path.join(copyTo,name):null;
      if(stat.isDirectory()){if(target)fs.mkdirSync(target);digest.update('D\0'+name+'\0');visit(src,name);continue;}
      if(target)fs.copyFileSync(src,target,fs.constants.COPYFILE_EXCL);
      const hash=crypto.createHash('sha256');const fd=fs.openSync(src,'r');
      try{let n;while((n=fs.readSync(fd,buffer,0,buffer.length,null))>0)hash.update(buffer.subarray(0,n));}finally{fs.closeSync(fd);}
      digest.update('F\0'+name+'\0'+stat.size+'\0'+hash.digest('hex')+'\0');bytes+=stat.size;files++;
    }
  };
  visit(root,'');return {hash:digest.digest('hex'),bytes,files};
}
function sameManifest(a,b){return a.hash===b.hash&&a.bytes===b.bytes&&a.files===b.files;}
async function stopOwned(cfg){
  const live=await requestControl(cfg,'/status');
  if(live?.running){const stopped=await requestControl(cfg,'/stop');if(!stopped)throw new Error('Cannot stop owned runtime');}
  const deadline=Date.now()+45000;
  while(fs.existsSync(path.join(cfg.dataDir,'runtime.lock'))&&live?.running&&Date.now()<deadline)await new Promise(r=>setTimeout(r,150));
  for(const item of ['runtime.lock','runtime.json',path.join('postgres','postmaster.pid')])if(fs.existsSync(path.join(cfg.dataDir,item)))throw new Error('Database or runtime still active; no update');
}
function atomicJson(file,value){const tmp=file+'.tmp-'+crypto.randomUUID();const fd=fs.openSync(tmp,'wx',0o600);try{fs.writeFileSync(fd,JSON.stringify(value));fs.fsyncSync(fd);}finally{fs.closeSync(fd);}fs.renameSync(tmp,file);}
function updatePaths(app,data,id){if(!/^[0-9a-f-]{36}$/i.test(id))throw new Error('Invalid update transaction');return {journal:app+'.aeng-upgrade.json',oldProgram:app+'.aeng-previous-'+id,clone:data+'.aeng-staging-'+id,oldData:data+'.aeng-backup-'+id,failedProgram:app+'.aeng-failed-'+id,failedData:data+'.aeng-failed-'+id};}
function ownerConfig(data,app,ownerId){const cfg=readJson(path.join(data,'instance.json'));if(cfg.version!==1||cfg.ownerId!==ownerId||!samePath(cfg.appDir,app)||!samePath(cfg.dataDir,data))throw new Error('Update data ownership mismatch');for(const key of ['sessionSecret','hmacSecret','identityKey','databasePassword','controlToken'])if(typeof cfg[key]!=='string'||cfg[key].length<32)throw new Error('Invalid instance configuration');return cfg;}
function markerFor(app,cfg){const marker=path.join(app,MARKER);atomicJson(marker,{version:1,ownerId:cfg.ownerId,dataDir:cfg.dataDir});}
function createsJournal(record){const fd=fs.openSync(record.paths.journal,'wx',0o600);try{fs.writeFileSync(fd,JSON.stringify(record));fs.fsyncSync(fd);}finally{fs.closeSync(fd);}}
function save(record,phase){record.phase=phase;atomicJson(record.paths.journal,record);}
function validateRecord(app){
  app=inspect(app,'program',true).selected;
  const journal=app+'.aeng-upgrade.json',record=readJson(journal);
  if(!samePath(app,record.appDir)||!record.ownerId||!record.dataDir||!['preparing','program-saved','prepared','validating','validated','moving-original','switching','committed','rolled-back'].includes(record.phase))throw new Error('Invalid update journal');
  const data=inspect(record.dataDir,'data',true).selected;
  if(!samePath(data,record.dataDir)||samePath(data,app))throw new Error('Unsafe update paths');
  const paths=updatePaths(app,data,record.id);
  for(const key of Object.keys(paths))if(!samePath(paths[key],record.paths[key]))throw new Error('Update journal path mismatch');
  return {...record,appDir:app,dataDir:data,paths};
}
function preserveJournal(record,outcome){const target=record.appDir+'.aeng-update-'+record.id+'-'+outcome+'.json';if(fs.existsSync(target))throw new Error('Update result already recorded');fs.renameSync(record.paths.journal,target);}
function assureOldProgram(record){const m=readJson(path.join(record.paths.oldProgram,MARKER));if(m.ownerId!==record.ownerId||!samePath(m.dataDir,record.dataDir)||manifest(path.join(record.paths.oldProgram,'payload.json')).version!==record.currentVersion||!sameManifest(treeManifest(record.paths.oldProgram),record.programFingerprint))throw new Error('Old program backup verification failed');}
async function prepareUpdate(options){
  const decision=determineMode(options);if(decision.mode!=='upgrade')throw new Error('Update must have a newer verified version');
  const app=decision.appDir,data=decision.dataDir,cfg=readConfig(app),id=crypto.randomUUID(),paths=updatePaths(app,data,id);
  for(const file of Object.values(paths))if(fs.existsSync(file))throw new Error('Update destination already exists');
  await stopOwned(cfg);
  const pgData=path.join(data,'postgres');
  if(!fs.existsSync(path.join(pgData,'PG_VERSION'))){
    const unexpected=fs.readdirSync(data).some(name=>!['instance.json','relay.json','postgres'].includes(name));
    if(unexpected||(fs.existsSync(pgData)&&(!fs.statSync(pgData).isDirectory()||fs.readdirSync(pgData).length)))throw new Error('Existing database is missing or incomplete; update blocked');
  }
  const programFingerprint=treeManifest(app),dataFingerprint=treeManifest(data);
  const needProgram=BigInt(options.programBytes||0),needData=BigInt(dataFingerprint.bytes)+BigInt(options.dataBytes||0);
  const sameVolume=fs.statSync(app).dev===fs.statSync(data).dev;
  if(sameVolume?availableBytes(app)<needProgram+needData:availableBytes(app)<needProgram||availableBytes(data)<needData)throw new Error('Not enough disk space for verified update copy');
  const record={version:1,id,ownerId:cfg.ownerId,appDir:app,dataDir:data,paths,currentVersion:decision.currentVersion,newVersion:decision.newVersion,programFingerprint,dataFingerprint,phase:'preparing'};
  createsJournal(record);
  try{
    // Move the whole old program intact: no mixed versions and no old shortcut can open it.
    fs.renameSync(app,paths.oldProgram);save(record,'program-saved');assureOldProgram(record);await stopOwned(cfg);
    fs.mkdirSync(paths.clone);restrictDirectory(paths.clone);
    const copied=treeManifest(data,paths.clone);
    if(!sameManifest(copied,dataFingerprint)||!sameManifest(treeManifest(paths.clone),dataFingerprint)||!sameManifest(treeManifest(data),dataFingerprint))throw new Error('Backup copy verification failed');
    save(record,'prepared');return {prepared:true,version:record.newVersion};
  }catch(error){throw new Error('Update preparation stopped; recover the owned transaction before restarting: '+error.message);}
}
function checked(program,args,env,cwd,capture=true){const r=spawnSync(program,args,{env,cwd,shell:false,windowsHide:true,encoding:'utf8',stdio:capture?'pipe':'inherit',maxBuffer:8*1024*1024});if(r.error||r.status!==0)throw new Error(path.basename(program)+' failed during update verification');return (r.stdout||'').trim();}
async function freePort(){const net=require('node:net');return new Promise((resolve,reject)=>{const server=net.createServer();server.once('error',reject);server.listen(0,'127.0.0.1',()=>{const port=server.address().port;server.close(()=>resolve(port));});});}
function pg(app,cfg,command,args){return checked(path.join(app,'runtime','postgres','bin',command+'.exe'),args,environment({PGPASSWORD:cfg.databasePassword,PGCONNECT_TIMEOUT:'5'}),app,command!=='pg_ctl');}
function query(app,cfg,port,sql){return pg(app,cfg,'psql',['-h','127.0.0.1','-p',String(port),'-U','accountexpress','-d','accountexpress','-v','ON_ERROR_STOP=1','-Atc',sql]);}
function safeIdentifier(value){if(typeof value!=='string'||!/^[_A-Za-z][_A-Za-z0-9]*$/.test(value))throw new Error('Unexpected database identifier');return '"'+value+'"';}
function protectedSchema(app,cfg,port){const rows=query(app,cfg,port,"SELECT table_name||'|'||column_name FROM information_schema.columns WHERE table_schema='public' AND table_name <> '_prisma_migrations' ORDER BY table_name, ordinal_position");const map={};for(const row of rows.split(/\r?\n/).filter(Boolean)){const [table,column]=row.split('|');safeIdentifier(table);safeIdentifier(column);(map[table]??=[]).push(column);}for(const name of ['Company','User','CompanyMember','JournalEntry','JournalLine','BankTransaction','BankStatement','AuditLog','FiscalPeriod','GlAccount'])if(!map[name])throw new Error('Existing customer database is incomplete');return map;}
function fingerprints(app,cfg,port,schema){const result={};for(const [table,columns] of Object.entries(schema)){const select=columns.map(safeIdentifier).join(',');const sql=`SELECT count(*)::text||'|'||encode(sha256(convert_to(COALESCE(string_agg(h,'' ORDER BY h),''),'UTF8')),'hex') FROM (SELECT encode(sha256(convert_to(to_jsonb(r)::text,'UTF8')),'hex') AS h FROM (SELECT ${select} FROM ${safeIdentifier(table)}) r) hashes`;result[table]=query(app,cfg,port,sql);}return result;}
function verifyMigrationHistory(app,cfg,port){
  const failed=query(app,cfg,port,'SELECT count(*) FROM _prisma_migrations WHERE finished_at IS NULL AND rolled_back_at IS NULL');if(failed!=='0')throw new Error('Previous failed database migration must be recovered first');
  const rows=query(app,cfg,port,"SELECT migration_name||'|'||checksum FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL ORDER BY migration_name");
  for(const row of rows.split(/\r?\n/).filter(Boolean)){const [name,hash]=row.split('|');if(!/^[A-Za-z0-9_]+$/.test(name)||!/^[a-f0-9]{64}$/i.test(hash))throw new Error('Invalid migration history');const file=path.join(app,'prisma','migrations',name,'migration.sql');if(!fs.existsSync(file)||crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')!==hash)throw new Error('Installed migration history differs from the update');}
}
async function migrateCopy(app,cfg){
  const pgData=path.join(cfg.dataDir,'postgres');if(!fs.existsSync(path.join(pgData,'PG_VERSION'))){if(fs.existsSync(pgData)&&fs.readdirSync(pgData).length)throw new Error('Incomplete existing database directory');return {existing:false,tables:0};}
  if(fs.readFileSync(path.join(pgData,'PG_VERSION'),'utf8').trim()!=='16')throw new Error('PostgreSQL major version migration is not supported');
  const port=await freePort();let running=false;
  try{
    pg(app,cfg,'pg_ctl',['-D',pgData,'-l',path.join(cfg.dataDir,'update-postgres.log'),'-o','-h 127.0.0.1 -p '+port,'-w','-t','30','start']);running=true;
    const real=query(app,cfg,port,'SHOW data_directory');if(!samePath(fs.realpathSync.native(real),fs.realpathSync.native(pgData)))throw new Error('Database copy identity mismatch');
    verifyMigrationHistory(app,cfg,port);const schema=protectedSchema(app,cfg,port),before=fingerprints(app,cfg,port,schema);
    const url=`postgresql://accountexpress:${encodeURIComponent(cfg.databasePassword)}@127.0.0.1:${port}/accountexpress?schema=public`;
    checked(path.join(app,'runtime','node','node.exe'),[path.join(app,'node_modules','prisma','build','index.js'),'migrate','deploy','--schema',path.join(app,'prisma','schema.prisma')],environment({DATABASE_URL:url,SISTEMA1_MIGRATION_DATABASE_URL:url,JITI_FS_CACHE:'false'}),app);
    verifyMigrationHistory(app,cfg,port);const after=fingerprints(app,cfg,port,schema);
    if(JSON.stringify(before)!==JSON.stringify(after))throw new Error('Existing database records changed unexpectedly; update blocked');
    return {existing:true,tables:Object.keys(schema).length};
  }finally{if(running)pg(app,cfg,'pg_ctl',['-D',pgData,'-m','fast','-w','-t','30','stop']);}
}
async function finishUpdate(app){
  const record=validateRecord(app),p=record.paths;if(record.phase!=='prepared')throw new Error('Update was not prepared');assureOldProgram(record);
  if(manifest(path.join(app,'payload.json')).version!==record.newVersion)throw new Error('Installed candidate version mismatch');
  if(!sameManifest(treeManifest(p.clone),record.dataFingerprint)||!sameManifest(treeManifest(record.dataDir),record.dataFingerprint))throw new Error('Database copy changed before validation');
  const oldCfg=ownerConfig(record.dataDir,app,record.ownerId);const cfg={...oldCfg,dataDir:p.clone};
  save(record,'validating');atomicJson(path.join(p.clone,'instance.json'),cfg);markerFor(app,cfg);
  let proof;
  try{proof=await migrateCopy(app,cfg);await start(app,cfg,0,false);await stopOwned(cfg);}catch(error){try{await stopOwned(cfg);}catch{}throw error;}
  if(!sameManifest(treeManifest(record.dataDir),record.dataFingerprint))throw new Error('Original customer data changed during validation');
  // Restore the exact private instance configuration, including the original path, before committing the copy.
  fs.copyFileSync(path.join(record.dataDir,'instance.json'),path.join(p.clone,'instance.json'));
  fs.unlinkSync(path.join(app,MARKER));save(record,'validated');save(record,'moving-original');fs.renameSync(record.dataDir,p.oldData);save(record,'switching');fs.renameSync(p.clone,record.dataDir);markerFor(app,oldCfg);
  save(record,'committed');return {updated:true,pendingCommit:true,version:record.newVersion,verifiedTables:proof.tables,originalPreserved:true};
}
function commitUpdate(app){
  const record=validateRecord(app);if(record.phase!=='committed')throw new Error('Update has not been validated');
  const cfg=readConfig(record.appDir);if(!cfg||cfg.ownerId!==record.ownerId||!samePath(cfg.dataDir,record.dataDir)||manifest(path.join(record.appDir,'payload.json')).version!==record.newVersion||!sameManifest(treeManifest(record.paths.oldData),record.dataFingerprint))throw new Error('Update commit ownership or backup missing');
  assureOldProgram(record);preserveJournal(record,'committed');return {committed:true,version:record.newVersion};
}
async function stopVerifiedClone(record,cfg){
  const data=cfg.dataDir,pgData=path.join(data,'postgres'),pidFile=path.join(pgData,'postmaster.pid');
  try{await stopOwned(cfg);return;}catch{}
  if(fs.existsSync(pidFile)){
    const pid=fs.readFileSync(pidFile,'utf8').split(/\r?\n/);const port=Number(pid[3]);
    if(!Number.isInteger(port)||port<1||port>65535||!samePath(pid[1],pgData))throw new Error('Unverified staging PostgreSQL process');
    const old=record.paths.oldProgram;const directory=query(old,cfg,port,'SHOW data_directory');
    if(!samePath(fs.realpathSync.native(directory),fs.realpathSync.native(pgData)))throw new Error('Staging PostgreSQL identity mismatch');
    pg(old,cfg,'pg_ctl',['-D',pgData,'-m','fast','-w','-t','30','stop']);
  }
  const lock=path.join(data,'runtime.lock');
  if(fs.existsSync(lock)){const meta=readJson(lock);if(meta.ownerId!==record.ownerId||!Number.isInteger(meta.pid))throw new Error('Invalid staging lock');let alive=true;try{process.kill(meta.pid,0);}catch(e){if(e.code==='ESRCH')alive=false;}if(alive)throw new Error('Staging process still active');fs.unlinkSync(lock);}
  const state=path.join(data,'runtime.json');if(fs.existsSync(state)){const meta=readJson(state);if(meta.ownerId!==record.ownerId)throw new Error('Invalid staging state');fs.unlinkSync(state);}
  await stopOwned(cfg);
}
async function recoverUpdate(app){
  const record=validateRecord(app),p=record.paths;
  if(fs.existsSync(p.oldProgram))assureOldProgram(record);
  if(fs.existsSync(p.oldData)){
    if(!sameManifest(treeManifest(p.oldData),record.dataFingerprint))throw new Error('Original database backup verification failed');
    if(fs.existsSync(record.dataDir)){const cfg=ownerConfig(record.dataDir,app,record.ownerId);await stopOwned(cfg);if(fs.existsSync(p.failedData))throw new Error('Recovery quarantine already exists');fs.renameSync(record.dataDir,p.failedData);}
    fs.renameSync(p.oldData,record.dataDir);
  }
  if(fs.existsSync(p.clone)){
    const file=path.join(p.clone,'instance.json');
    if(['preparing','program-saved'].includes(record.phase)){for(const item of ['runtime.lock','runtime.json',path.join('postgres','postmaster.pid')])if(fs.existsSync(path.join(p.clone,item)))throw new Error('Cannot recover active unverified staging database');}
    else if(fs.existsSync(file)){const cfg=readJson(file);if(cfg.ownerId!==record.ownerId)throw new Error('Unrecognized staging database');await stopVerifiedClone(record,{...cfg,dataDir:p.clone});}
    else {for(const item of ['runtime.lock','runtime.json',path.join('postgres','postmaster.pid')])if(fs.existsSync(path.join(p.clone,item)))throw new Error('Cannot recover active unverified staging database');}
    if(!fs.existsSync(p.failedData))fs.renameSync(p.clone,p.failedData);
  }
  if(fs.existsSync(p.oldProgram)){
    if(fs.existsSync(app)){if(fs.existsSync(path.join(app,MARKER))){const mark=readJson(path.join(app,MARKER));if(mark.ownerId!==record.ownerId)throw new Error('Unexpected candidate owner');}if(fs.existsSync(p.failedProgram))throw new Error('Recovery quarantine already exists');fs.renameSync(app,p.failedProgram);}
    fs.renameSync(p.oldProgram,app);
  }
  const restored=readConfig(app);if(!restored||restored.ownerId!==record.ownerId||manifest(path.join(app,'payload.json')).version!==record.currentVersion||!sameManifest(treeManifest(record.dataDir),record.dataFingerprint)||!sameManifest(treeManifest(app),record.programFingerprint))throw new Error('Recovered installation does not match original verification');
  save(record,'rolled-back');preserveJournal(record,'rolled-back');return {restored:true,version:record.currentVersion};
}
async function main(args){const command=args.shift(),options={};while(args.length){const key=args.shift(),value=args.shift();if(!['--program-dir','--data-dir','--candidate','--registered-dir','--program-bytes','--data-bytes','--result-file'].includes(key)||value===undefined||options[key]!==undefined)throw new Error('Invalid update options');options[key]=value;}const app=options['--program-dir'];if(!app)throw new Error('Program directory required');let result;
  if(command==='--detect'||command==='--prepare'){
    const input={programDir:app,dataDir:options['--data-dir']||undefined,candidateFile:options['--candidate'],registeredDir:options['--registered-dir']||undefined,programBytes:Number(options['--program-bytes']),dataBytes:Number(options['--data-bytes'])};
    if(command==='--detect'){result=determineMode(input);if(options['--result-file'])fs.writeFileSync(options['--result-file'],[result.mode,result.appDir,result.dataDir||'',result.currentVersion||'',result.newVersion||''].join('\r\n')+'\r\n','utf8');}
    else result=await prepareUpdate(input);
  }else if(command==='--finish')result=await finishUpdate(app);else if(command==='--commit')result=commitUpdate(app);else if(command==='--recover')result=await recoverUpdate(app);else throw new Error('Invalid update command');
  console.log(JSON.stringify(result));
}
module.exports={compareVersions,determineMode,treeManifest,sameManifest,updatePaths,prepareUpdate,finishUpdate,commitUpdate,recoverUpdate};
if(require.main===module)main(process.argv.slice(2)).catch(error=>{console.error(error.message);process.exitCode=1;});
