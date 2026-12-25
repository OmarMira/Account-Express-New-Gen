import { execSync } from 'child_process';
import { migrationTestEnvironment } from './test-database-guard.mjs';

let env;
try {
  env = migrationTestEnvironment(process.env, process.argv);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

console.log('Ejecutando prisma migrate reset en base de TEST...');
execSync('prisma migrate reset --force', { stdio: 'inherit', env });
