'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { copyPostgres, copyProductionModules } = require('../../installer/windows/payload.cjs');
const base = path.resolve('installer/windows/.checks');
fs.mkdirSync(base, { recursive: true });
const invoke = (file, args, cwd) => spawnSync(process.execPath, [path.resolve('installer/windows', file), ...args], { cwd, encoding: 'utf8', timeout: 15000 });
test('packaging rejects unknown options without reporting a successful build', () => {
  const r = invoke('build.cjs', ['--invented']);
  assert.equal(r.status, 2); assert.equal(r.stdout, ''); assert.match(r.stderr, /Invalid options/);
});
test('packaging rejects missing or unverified VC++ redistributable', () => {
  const { verifyVCRedist } = require('../../installer/windows/build.cjs');
  assert.throws(() => verifyVCRedist(), /Redistributable is required/);
  assert.throws(() => verifyVCRedist(__filename), /checksum mismatch/);
});
test('PostgreSQL staging retains runtime and notices without pgAdmin or auxiliary installers', () => {
  const scratch=fs.mkdtempSync(path.join(base,'postgres-package-'));
  try {
    const source=path.join(scratch,'pgsql'),destination=path.join(scratch,'runtime');
    for(const name of ['bin/postgres.exe','lib/pgcrypto.dll','share/extension/pgcrypto.control','server_license.txt','commandlinetools_3rd_party_licenses.txt','pgAdmin 4/web/unneeded.py','StackBuilder/setup.exe','include/server/unneeded.h']) {
      const file=path.join(source,name);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,name);
    }
    copyPostgres(source,destination);
    for(const name of ['bin/postgres.exe','lib/pgcrypto.dll','share/extension/pgcrypto.control','server_license.txt','commandlinetools_3rd_party_licenses.txt']) assert.equal(fs.readFileSync(path.join(destination,name),'utf8'),name);
    for(const name of ['pgAdmin 4','StackBuilder','include']) assert.equal(fs.existsSync(path.join(destination,name)),false);
  } finally {fs.rmSync(scratch,{recursive:true,force:true});}
});
test('payload CLI copies production output and assets, excludes all credentials and developer data', () => {
  const scratch = fs.mkdtempSync(path.join(base, 'package-test-'));
  try {
    const source = path.join(scratch, 'source'), destination = path.join(scratch, 'payload');
    fs.mkdirSync(path.join(source, '.next/standalone'), { recursive: true });
    fs.writeFileSync(path.join(source, '.next/standalone/server.js'), '/* fixture */');
    fs.writeFileSync(path.join(source, '.next/standalone/.env'), 'DO_NOT_SHIP=secret');
    for (const name of ['.credentials/provider.json', '.data/postgres/PG_VERSION', 'backups/company.json']) {
      const file = path.join(source, '.next/standalone', name);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, 'synthetic private fixture');
    }
    const modules = path.join(source, '.next/standalone/node_modules');
    fs.mkdirSync(path.join(modules, '.cache/old'), { recursive: true });
    fs.symlinkSync(modules, path.join(modules, '.cache/old/node_modules'), 'junction');
    fs.mkdirSync(path.join(source, '.next/static'), { recursive: true });
    fs.writeFileSync(path.join(source, '.next/static/a.js'), 'static');
    fs.mkdirSync(path.join(source, 'public/uploads/logos'), { recursive: true });
    fs.writeFileSync(path.join(source, 'public/uploads/logos/private.png'), 'private');
    fs.writeFileSync(path.join(source, 'public/hero-dashboard.png'), 'background');
    fs.mkdirSync(path.join(source, 'rules/defaults'), { recursive: true });
    fs.writeFileSync(path.join(source, 'rules/defaults/company-config.default.json'), '{}');
    const r = invoke('payload.cjs', ['--source', source, '--destination', destination]);
    assert.equal(r.status, 0, r.stderr); assert.equal(r.stderr, '');
    assert.equal(fs.readFileSync(path.join(destination, 'server.js'), 'utf8'), '/* fixture */');
    assert.equal(fs.readFileSync(path.join(destination, '.next/static/a.js'), 'utf8'), 'static');
    assert.equal(fs.readFileSync(path.join(destination, 'public/hero-dashboard.png'), 'utf8'), 'background');
    for (const name of ['.env', '.credentials', '.data', 'backups']) {
      assert.equal(fs.existsSync(path.join(destination, name)), false);
    }
    assert.equal(fs.existsSync(path.join(destination, 'node_modules')), false);
    assert.equal(fs.existsSync(path.join(destination, 'public/uploads')), false);
    const before = fs.readFileSync(path.join(destination, 'server.js'));
    const rejected = invoke('payload.cjs', ['--source', source, '--destination', destination]);
    assert.equal(rejected.status, 1); assert.equal(rejected.stdout, '');
    assert.deepEqual(fs.readFileSync(path.join(destination, 'server.js')), before);
  } finally { fs.rmSync(scratch, { recursive: true, force: true }); }
});

test('production dependency copy omits only type declarations and source maps, preserves runtime and license files', () => {
  const scratch = fs.mkdtempSync(path.join(base, 'runtime-dependency-test-'));
  try {
    const source = path.join(scratch, 'source'), destination = path.join(scratch, 'runtime');
    const excluded = ['index.d.ts', 'index.d.mts', 'index.d.cts', 'index.d.ts.map', 'index.js.map', 'nested/worker.mjs.map', 'style.css.map'];
    const retained = ['index.js', 'worker.mjs', 'dynamic.ts', 'native.node', 'engine.wasm', 'package.json', 'LICENSE', 'NOTICE', 'data.map', 'mapping.d.ts/index.js'];
    for (const name of [...excluded, ...retained, '.env', '.credentials/key.json']) {
      const file = path.join(source, name); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, name);
    }
    copyProductionModules(source, destination);
    for (const name of [...excluded, '.env', '.credentials/key.json']) assert.equal(fs.existsSync(path.join(destination, name)), false, name);
    for (const name of retained) assert.equal(fs.readFileSync(path.join(destination, name), 'utf8'), name);
    for (const name of excluded) assert.equal(fs.readFileSync(path.join(source, name), 'utf8'), name);
  } finally { fs.rmSync(scratch, { recursive: true, force: true }); }
});

test('unattended installation retains authorization and destination gates without exposing code in arguments', () => {
  const setup = fs.readFileSync(path.resolve('installer/windows/setup.iss'), 'latin1');
  const validation = setup.split('function ValidateMail(): Boolean;')[1].split('function NextButtonClick')[0];
  assert.match(validation, /if WizardSilent\(\) then begin[\s\S]*?param:MAILCODEFILE\|[\s\S]*?if not ValidateRelayFile\(CodeFile\) then Exit;[\s\S]*?CopyFile\(CodeFile, RelayTemp, True\)[\s\S]*?Result := ValidateRelayFile\(RelayTemp\)/);
  const prepare = setup.split('function PrepareToInstall')[1].split('procedure CurStepChanged')[0];
  assert.match(prepare, /if not ValidateDestinations\(\) then begin[\s\S]*?if InstallMode = 'same' then begin[^\n]*Exit; end;[\s\S]*?if InstallMode = 'fresh' then begin\s*if not ValidateMail\(\) then begin/);
  assert.match(prepare, /if InstallMode = 'upgrade' then begin\s*UpgradePrepared := UpgradeCommand\('--prepare'/);
  const post = setup.split('procedure CurStepChanged')[1].split('procedure DeinitializeSetup')[0];
  assert.match(post, /if not WizardSilent\(\) then begin[\s\S]*?SaveStringToFile[\s\S]*?if not ValidateRelayFile\(RelayTemp\)[\s\S]*?--relay-code-file[\s\S]*?finally[\s\S]*?DeleteFile\(RelayTemp\)/);
  const invalid = invoke('acceptance.cjs', ['--installer', 'not-a-real-installer.exe', '--silent', '--authorization-file', __filename]);
  assert.equal(invalid.status, 1); assert.match(invalid.stderr, /Invalid or expired mail authorization/);
  const missing = invoke('acceptance.cjs', ['--installer', 'not-a-real-installer.exe', '--silent']);
  assert.equal(missing.status, 2);
});

const { copyReducedPayload, DYNAMIC_RUNTIME_PACKAGES } = require('../../installer/windows/payload.cjs');
function reducedFixture() {
  const scratch=fs.mkdtempSync(path.join(base,'reduced-package-test-'));const full=path.join(scratch,'full'),trace=path.join(scratch,'trace'),dest=path.join(scratch,'reduced');
  const write=(root,rel,value=rel)=>{const file=path.join(root,rel);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,value);};
  for(const name of DYNAMIC_RUNTIME_PACKAGES){write(full,'node_modules/'+name+'/package.json',JSON.stringify({name,dependencies:name==='prisma'?{driver:'1'}:{},optionalDependencies:{'foreign-os':'1'}}));write(full,'node_modules/'+name+'/index.js');}
  write(full,'node_modules/driver/package.json','{"name":"driver"}');write(full,'node_modules/driver/worker.js');write(full,'node_modules/bundled-ui/unused.js');write(full,'node_modules/framework/LICENSE');write(full,'node_modules/framework/unused-dev.js');
  for(const rel of ['server.js','runtime/node/node.exe','runtime/node/LICENSE','runtime/node/npm.cmd','runtime/node/node_modules/npm/index.js','runtime/postgres/bin/postgres.exe','runtime/postgres/lib/pgcrypto.dll','runtime/postgres/lib/link-only.lib','runtime/postgres/server_license.txt','prisma/schema.prisma','node_modules/.prisma/client/index.js','node_modules/@napi-rs/canvas/native.node','node_modules/@img/sharp-win32-x64/sharp.node','.env'])write(full,rel);
  write(trace,'framework/index.js');write(trace,'framework/package.json','{}');write(trace,'framework/index.js.map');return {scratch,full,trace,dest,write};
}
test('reduced payload keeps only traced modules plus explicit runtime closure, runtime binaries and licenses',()=>{const f=reducedFixture();try{copyReducedPayload(f.full,f.trace,f.dest);for(const name of ['server.js','runtime/node/node.exe','runtime/node/LICENSE','runtime/postgres/bin/postgres.exe','runtime/postgres/lib/pgcrypto.dll','runtime/postgres/server_license.txt','node_modules/framework/index.js','node_modules/framework/LICENSE','node_modules/prisma/index.js','node_modules/driver/worker.js','node_modules/.prisma/client/index.js','node_modules/@napi-rs/canvas/native.node','node_modules/@img/sharp-win32-x64/sharp.node'])assert.ok(fs.existsSync(path.join(f.dest,name)),name);for(const name of ['runtime/node/npm.cmd','runtime/node/node_modules/npm/index.js','runtime/postgres/lib/link-only.lib','node_modules/bundled-ui/unused.js','node_modules/framework/unused-dev.js','node_modules/framework/index.js.map','.env']){assert.equal(fs.existsSync(path.join(f.dest,name)),false,name);if(!name.endsWith('.map'))assert.ok(fs.existsSync(path.join(f.full,name)),name);}assert.throws(()=>copyReducedPayload(f.full,f.trace,f.dest),/destination already exists/);}finally{const real=fs.realpathSync.native(f.scratch);assert.equal(path.dirname(real),fs.realpathSync.native(base));assert.match(path.basename(real),/^reduced-package-test-/);fs.rmSync(real,{recursive:true,force:true});}});
test('missing required closure or linked standalone trace blocks before writing a reduced payload',()=>{const f=reducedFixture();try{fs.unlinkSync(path.join(f.full,'node_modules/driver/package.json'));assert.throws(()=>copyReducedPayload(f.full,f.trace,f.dest),/Missing required runtime dependency: driver/);assert.equal(fs.existsSync(f.dest),false);f.write(f.full,'node_modules/driver/package.json','{}');const link=path.join(f.trace,'linked');fs.symlinkSync(f.full,link,process.platform==='win32'?'junction':'dir');assert.throws(()=>copyReducedPayload(f.full,f.trace,f.dest),/trace contains links/);assert.equal(fs.existsSync(f.dest),false);}finally{const real=fs.realpathSync.native(f.scratch);assert.equal(path.dirname(real),fs.realpathSync.native(base));assert.match(path.basename(real),/^reduced-package-test-/);fs.rmSync(real,{recursive:true,force:true});}});