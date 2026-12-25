import { readFileSync, mkdtempSync, writeFileSync, unlinkSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { migrationTestEnvironment, requireTestDatabase } from '../../scripts/test-database-guard.mjs';

const target = 'postgresql://fixture@127.0.0.1:1/accountexpress_test';
const bootstrap = 'postgresql://fixture@localhost:1/accountexpress_bootstraptest?schema=public';
const env = (database: string) => ({ NODE_ENV: 'test', DATABASE_URL: database });

describe('destructive maintenance target', () => {
  it.each([target, bootstrap])('accepts the two established disposable databases at an explicit loopback port', (url) => {
    expect(requireTestDatabase(env(url))).toBe(url);
  });

  it.each([
    '', 'synthetic_test', 'postgresql://test@127.0.0.1:1/customer',
    'postgresql://fixture@127.0.0.1:1/accountexpress_test_backup',
    'postgresql://fixture@127.0.0.1:1/customer?schema=test',
    'postgresql://fixture@db.example.invalid:1/accountexpress_test',
    'postgresql://fixture@localhost/accountexpress_test',
    'postgresql://fixture@localhost:1/accountexpress_test?host=other',
    'postgresql://fixture@localhost:1/accountexpress_test?schema=public&schema=other',
    'postgresql://fixture@localhost:1/accountexpress_test#other',
    'postgresql://fixture@localhost:1/accountexpress_test?options=anything',
  ])('rejects a missing, non-disposable or ambiguous target: %s', (url) => {
    expect(() => requireTestDatabase(env(url))).toThrow('ABORTADO');
  });

  it('requires explicit test mode and refuses the obsolete force bypass', () => {
    expect(() => requireTestDatabase({ DATABASE_URL: target })).toThrow('ABORTADO');
    expect(() => requireTestDatabase({ ...env(target), NODE_ENV: 'production' })).toThrow('ABORTADO');
    expect(() => requireTestDatabase(env(target), ['--force'])).toThrow('ABORTADO');
  });

  it('passes one validated destination to Prisma 7 and refuses a conflicting migration URL', () => {
    expect(migrationTestEnvironment(env(target))).toMatchObject({ DATABASE_URL: target, SISTEMA1_MIGRATION_DATABASE_URL: target });
    expect(migrationTestEnvironment({ ...env(target), SISTEMA1_MIGRATION_DATABASE_URL: target })).toMatchObject({ SISTEMA1_MIGRATION_DATABASE_URL: target });
    expect(() => migrationTestEnvironment({ ...env(target), SISTEMA1_MIGRATION_DATABASE_URL: bootstrap })).toThrow('ABORTADO');
    expect(() => migrationTestEnvironment({ ...env(target), SISTEMA1_MIGRATION_DATABASE_URL: 'postgresql://fixture@localhost:1/customer' })).toThrow('ABORTADO');
  });
});

// Never launch Prisma or use a database: replace destructive boundaries before
// exercising the actual script entry points in a disposable directory.
function runMocked(file: string, vars: Record<string, string>, args: string[] = []) {
  const helper = new URL('../../scripts/test-database-guard.mjs', import.meta.url).href;
  const source = readFileSync(path.join('scripts', file), 'utf8')
    .replace("'./test-database-guard.mjs'", JSON.stringify(helper))
    .replace("import { execSync } from 'child_process';", "const execSync = (_command, options) => console.log(JSON.stringify({ DATABASE_URL: options.env.DATABASE_URL, SISTEMA1_MIGRATION_DATABASE_URL: options.env.SISTEMA1_MIGRATION_DATABASE_URL }));")
    .replace("import { PrismaPg } from '@prisma/adapter-pg';", "class PrismaPg { constructor() { throw Error('UNEXPECTED_ADAPTER'); } }")
    .replace("import { PrismaClient } from '@prisma/client';", "class PrismaClient { constructor() { throw Error('UNEXPECTED_CLIENT'); } }")
    .replace("import { createMaintenanceGate, runtimeDirectory } from '../src/lib/backup-maintenance.mjs';", "const createMaintenanceGate = () => { throw Error('UNEXPECTED_GATE'); }; const runtimeDirectory = () => '';");

  const folder = mkdtempSync(path.join(tmpdir(), 'ae-maintenance-guard-'));
  const copy = path.join(folder, 'mocked.mjs');
  try {
    writeFileSync(copy, source);
    return spawnSync(process.execPath, [copy, ...args], { env: vars, encoding: 'utf8', input: 'NO\n', timeout: 3000 });
  } finally {
    unlinkSync(copy);
    rmdirSync(folder);
  }
}

describe('maintenance entry points (no database connection)', () => {
  it.each(['db-reset-safe.mjs', 'delete-company.mjs', 'clear-ai-config.mjs'])('%s aborts before destructive effects or confirmation', (file) => {
    const invalid = 'postgresql://testuser@127.0.0.1:1/customer';
    for (const args of [[], ['--force']]) {
      const result = runMocked(file, env(invalid), args);
      expect(result.status).toBe(1);
      expect(result.stdout).toBe('');
      expect(result.stderr).toContain('ABORTADO');
      expect(result.stderr).not.toContain(invalid);
      expect(result.stderr).not.toContain('UNEXPECTED_');
    }
  });
  it('reset passes the same test database to the mocked Prisma command', () => {
    const result = runMocked('db-reset-safe.mjs', env(target));
    expect(result.status).toBe(0);
    expect(result.stderr).toBe('');
    expect(result.stdout).toContain(JSON.stringify({ DATABASE_URL: target, SISTEMA1_MIGRATION_DATABASE_URL: target }));
  });
  it('reset never invokes the command for a conflicting migration destination', () => {
    const result = runMocked('db-reset-safe.mjs', { ...env(target), SISTEMA1_MIGRATION_DATABASE_URL: bootstrap });
    expect(result.status).toBe(1);
    expect(result.stdout).toBe('');
    expect(result.stderr).toContain('ABORTADO');
  });
});
