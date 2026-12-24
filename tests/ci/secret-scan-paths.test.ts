import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const config = readFileSync('.gitleaks.toml', 'utf8');
const paths = config.match(/paths = \[([\s\S]*?)\n\]/)![1];
const exclusions = [...paths.matchAll(/'''([^']+)'''/g)].map(match => new RegExp(match[1]));
const excluded = (file: string) => exclusions.some(pattern => pattern.test(file));

describe('secret-scan path scope', () => {
  it.each(['.next/dev/lock', '.next\\dev\\lock', 'node_modules/pkg/index.js', 'node_modules\\pkg\\index.js'])('retains the existing generated-directory exclusion for %s', (file) => {
    expect(excluded(file)).toBe(true);
  });
  it.each(['src/lib/config.ts', '.env.recovered', '.env.clean_identity', '.nextish/config.js', 'node_modules-backup/key.txt'])('does not hide source or unclassified backup %s', (file) => {
    expect(excluded(file)).toBe(false);
  });
});

describe('secret-scan literal scope', () => {
  const declared = config.match(/regexes = \[([\s\S]*?)\n\]/)![1];
  const patterns = [...declared.matchAll(/'''([^']+)'''/g)].map(match => match[1]);

  it.each(['C:\\project\\src\\config.ts', 'D:/project/.env', 'Z:\\project\\secrets.txt'])('does not exempt absolute path %s', (file) => {
    expect(excluded(file)).toBe(false);
  });

  it('allows only exact dummy values, never arbitrary prefixed or suffixed credentials', () => {
    expect(config).not.toMatch(/^\s*stopwords\s*=/m);
    expect(patterns.length).toBeGreaterThan(0);
    for (const pattern of patterns) {
      expect(pattern.startsWith('^')).toBe(true);
      expect(pattern.endsWith('$')).toBe(true);
      const literal = pattern.slice(1, -1).replace(/\\(.)/g, '$1');
      const regex = new RegExp(pattern);
      expect(regex.test(literal)).toBe(true);
      expect(regex.test('prefix_' + literal)).toBe(false);
      expect(regex.test(literal + '_suffix')).toBe(false);
    }
  });
});
