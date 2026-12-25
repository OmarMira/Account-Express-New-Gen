import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
function sources(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const full = join(directory, entry.name);
    if (entry.isDirectory()) return sources(full);
    return /\.tsx?$/.test(entry.name) ? [full] : [];
  });
}
describe('new audit writes must use the chained writer', () => {
  it('keeps only the canonical writer, its timestamp adapters, and restore-protocol exceptions', () => {
    const allowed: Record<string, number> = {
      'src/lib/audit.ts': 1,
      'src/memory/economic-delivered.ts': 1,
      'src/memory/economic-presented.ts': 1,
      // Restore has its own evidence and history-preservation contract.
      'src/lib/backup-restore.ts': 1,
      'src/lib/backup.ts': 3,
    };
    const actual: Record<string, number> = {};
    for (const file of sources(join(root, 'src'))) {
      const code = readFileSync(file, 'utf8');
      const hits = [...code.matchAll(/\bauditLog\s*\.\s*create\s*\(/g)].length;
      if (hits) actual[relative(root, file).replace(/\\/g, '/')] = hits;
    }
    expect(actual).toEqual(allowed);
  });
});
