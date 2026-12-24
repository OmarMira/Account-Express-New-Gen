'use strict';
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { checkPrivateFiles, privateFileCategory } = require('./check-private-files.cjs');

test('allows source and the public template, not local configurations or backups', () => {
  assert.equal(privateFileCategory('.env.example'), null);
  assert.equal(privateFileCategory('src/account.ts'), null);
  assert.equal(privateFileCategory('prisma/migrations/example/migration.sql'), null);
  assert.equal(privateFileCategory('.env.bak.dev'), 'environment configuration');
  assert.equal(privateFileCategory('examples/.env.local'), 'environment configuration');
  assert.equal(privateFileCategory('upload/sample.png'), 'private runtime or upload directory');
  assert.equal(privateFileCategory('db/backups/example.json'), 'private runtime or upload directory');
  assert.equal(privateFileCategory('prisma/test.db'), 'local database');
  assert.equal(privateFileCategory('tests/fixtures/boa-statements/eStmt-example.pdf'), 'private bank statement fixture');
  assert.equal(privateFileCategory('tests/fixtures/boa-statements/README.md'), null);
  assert.equal(privateFileCategory('.checks/report.png'), 'private runtime or upload directory');
});

test('blocks a path added and removed in the same incoming range', () => {
  const tmp = fs.realpathSync(os.tmpdir());
  const folder = fs.mkdtempSync(path.join(tmp, 's1-private-paths-'));
  const git = (...args) => execFileSync('git', [
    '-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid',
    '-c', 'commit.gpgsign=false', '-c', 'core.autocrlf=false', '-c', 'core.hooksPath=.git/no-hooks',
    ...args,
  ], { cwd: folder, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  try {
    git('init', '--quiet');
    git('commit', '--allow-empty', '-m', 'Baseline');
    const base = git('rev-parse', 'HEAD');
    fs.writeFileSync(path.join(folder, '.env.example'), 'KEY=placeholder\n');
    git('add', '-f', '.env.example');
    git('commit', '-m', 'Public template');
    const safe = git('rev-parse', 'HEAD');
    assert.deepEqual(checkPrivateFiles(base, safe, folder), []);
    assert.deepEqual(checkPrivateFiles('0'.repeat(40), safe, folder), []);
    fs.writeFileSync(path.join(folder, '.env'), 'KEY=synthetic-value-only\n');
    git('add', '-f', '.env');
    git('commit', '-m', 'Add synthetic private path');
    git('rm', '.env');
    git('commit', '-m', 'Remove synthetic private path');
    const head = git('rev-parse', 'HEAD');
    assert.deepEqual(checkPrivateFiles(safe, head, folder), ['environment configuration']);
    assert.deepEqual(checkPrivateFiles('0'.repeat(40), head, folder), ['environment configuration']);
    assert.throws(() => checkPrivateFiles('0'.repeat(40), '0'.repeat(40), folder));
    assert.throws(() => checkPrivateFiles('invalid', head, folder));
  } finally {
    if (path.dirname(folder) === tmp && path.basename(folder).startsWith('s1-private-paths-')) {
      fs.rmSync(folder, { recursive: true, force: true });
    }
  }
});

test('first push scans private files introduced in the root commit', () => {
  const tmp = fs.realpathSync(os.tmpdir());
  const folder = fs.mkdtempSync(path.join(tmp, 'ae-root-private-'));
  const git = (...args) => execFileSync('git', ['-c','user.name=Fixture','-c','user.email=fixture@example.invalid','-c','commit.gpgsign=false',...args], {cwd:folder, encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
  try {
    git('init','--quiet');
    fs.writeFileSync(path.join(folder,'.env'),'KEY=example-only\n');
    git('add','-f','.env');
    git('commit','-m','Private root fixture');
    assert.deepEqual(checkPrivateFiles('0'.repeat(40),git('rev-parse','HEAD'),folder),['environment configuration']);
  } finally {
    if(path.dirname(folder)===tmp && path.basename(folder).startsWith('ae-root-private-')) fs.rmSync(folder,{recursive:true,force:true});
  }
});