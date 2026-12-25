import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import readline from 'readline';

import { requireTestDatabase } from './test-database-guard.mjs';

let url;
try {
  url = requireTestDatabase(process.env, process.argv);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

// Confirm before deleting
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const answer = await new Promise((resolve) => {
  rl.question('⚠️  ¿Borrar TODA la configuración del sistema? (escribe "SI" para confirmar): ', resolve);
});
rl.close();

if (answer !== 'SI') {
  console.log('Cancelado.');
  process.exit(0);
}

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
try {
  const r = await db.systemConfig.deleteMany();
  console.log('Deleted:', r.count);
} catch (e) {
  console.error(e);
} finally {
  await db.$disconnect();
}
