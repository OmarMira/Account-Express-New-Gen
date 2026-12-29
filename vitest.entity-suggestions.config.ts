import { defineConfig } from 'vitest/config';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// These suites mock persistence and providers; never run db-push/seed or load .env.
export default defineConfig({
  envDir: false,
  cacheDir: path.join(tmpdir(), 'sistema1-entity-suggestions-vite'),
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      'server-only': path.resolve(__dirname, './node_modules/next/dist/compiled/server-only/empty'),
    },
  },
  test: {
    globals: true,
    setupFiles: [],
    globalSetup: [],
    fileParallelism: false,
    include: [
      'tests/api/subaccount-creation.test.ts',
      'tests/api/public-business.test.ts',
      'tests/ci/safe-fetch-redirect-privacy.test.ts',
      'tests/api/reduced-account-actions.test.ts',
      'tests/api/bank-account-rule-create.test.ts',
      'tests/api/bank-rules-reviewed-activate.test.ts',
      'tests/components/BankRulesPage.test.tsx',
      'src/lib/rule-engine/__tests__/conditions/dispatch.test.ts',
      'tests/api/suggest-role-refresh.test.ts',
      'tests/api/smart-classify-pending.test.ts',
      'tests/components/EntityOnboardingModal.test.tsx',
      'tests/components/batch-otro-classification.test.tsx',
    ],
    testTimeout: 15000,
  },
});
