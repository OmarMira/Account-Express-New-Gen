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
  assert.match(prepare, /if not ValidateDestinations\(\) then begin[\s\S]*?if not ValidateMail\(\) then begin/);
  const post = setup.split('procedure CurStepChanged')[1].split('procedure DeinitializeSetup')[0];
  assert.match(post, /if not WizardSilent\(\) then begin[\s\S]*?SaveStringToFile[\s\S]*?if not ValidateRelayFile\(RelayTemp\)[\s\S]*?--relay-code-file[\s\S]*?finally[\s\S]*?DeleteFile\(RelayTemp\)/);
  const invalid = invoke('acceptance.cjs', ['--installer', 'not-a-real-installer.exe', '--silent', '--authorization-file', __filename]);
  assert.equal(invalid.status, 1); assert.match(invalid.stderr, /Invalid or expired mail authorization/);
  const missing = invoke('acceptance.cjs', ['--installer', 'not-a-real-installer.exe', '--silent']);
  assert.equal(missing.status, 2);
});
