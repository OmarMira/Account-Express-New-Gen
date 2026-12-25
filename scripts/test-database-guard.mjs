// Destructive developer tools must never target the installed/customer database.
// Names are the two disposable databases already defined by the test harnesses.
const TEST_DATABASES = new Set(['/accountexpress_test', '/accountexpress_bootstraptest']);
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);
const REFUSED = 'ABORTADO: esta herramienta requiere NODE_ENV=test y una base de pruebas local explícita. No admite --force ni bases reales.';

export function requireTestDatabase(env, argv = []) {
  // Never include URLs, usernames or passwords in rejection messages.
  if (env.NODE_ENV !== 'test' || argv.includes('--force')) throw new Error(REFUSED);
  let url;
  try {
    url = new URL(env.DATABASE_URL ?? '');
  } catch {
    throw new Error(REFUSED);
  }
  if (!['postgresql:', 'postgres:'].includes(url.protocol) ||
      !LOCAL_HOSTS.has(url.hostname) || !url.port || !url.username ||
      !TEST_DATABASES.has(url.pathname) || url.hash ||
      (url.search !== '' && url.search !== '?schema=public')) {
    throw new Error(REFUSED);
  }
  return url.href;
}

export function migrationTestEnvironment(env, argv = []) {
  const target = requireTestDatabase(env, argv);
  // Prisma 7 reads this variable, not DATABASE_URL, in prisma.config.ts.
  if (env.SISTEMA1_MIGRATION_DATABASE_URL &&
      requireTestDatabase({ ...env, DATABASE_URL: env.SISTEMA1_MIGRATION_DATABASE_URL }, argv) !== target) {
    throw new Error(REFUSED);
  }
  return { ...env, DATABASE_URL: target, SISTEMA1_MIGRATION_DATABASE_URL: target };
}
