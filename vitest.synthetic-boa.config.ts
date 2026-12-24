import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  envDir: false,
  resolve: { alias: { '@': path.resolve(__dirname, 'src'), 'server-only': path.resolve(__dirname, 'node_modules/next/dist/compiled/server-only/empty') } },
  test: { include: ['tests/services/pdf-known-profile-regression.test.ts', 'tests/services/active-rule-integrity.test.ts'], globalSetup: [], setupFiles: [], fileParallelism: false },
});