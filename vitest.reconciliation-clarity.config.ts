import { defineConfig } from 'vitest/config';
import path from 'node:path';

// Presentation checks use mocked HTTP only; never load .env or database setup.
export default defineConfig({
  envDir: false,
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  test: {
    include: [
      'tests/components/reconciliation-clarity.test.tsx',
      'tests/components/WorkflowPanel.test.tsx',
      'tests/components/CompanyStructureView.test.tsx',
      'tests/components/select-company-load-error.test.tsx',
      'tests/components/admin-user-deletion.test.tsx',
      'tests/components/assistant-reviewed-company-context.test.tsx',
      'tests/components/chat-view-link-navigation.test.tsx',
      'tests/components/ContextualHelp.test.tsx',
      'tests/components/AccountsClient.test.tsx',
      'tests/components/MovementSummaryPage.test.tsx',
      'tests/components/settings-diagnostics-visibility.test.tsx',
      'tests/components/company-date-format-setting.test.tsx',
      'tests/components/settings-knowledge-engine.test.tsx',
      'tests/components/FiscalPeriodsTab.test.tsx',
      'tests/components/EntityManagementPage.test.tsx',
      'tests/components/AiConfigTab.test.tsx',
      'tests/components/report-export-modal-default-range.test.tsx',
      'tests/components/bank-movement-understanding.test.tsx',
      'tests/components/dashboard-chart-config-i18n.test.tsx',
      'tests/components/dashboard-flow-error-state.test.tsx',
      'tests/components/FinancialAssistantPanel.test.tsx',
      'tests/components/BankRulesPage.test.tsx',
      'tests/components/app-shell-company-switch-hint.test.tsx',
      'tests/components/BankStatementAnalysisPanel.assigned.test.tsx',
      'tests/api/workflow-status-coverage.test.ts',
      'tests/api/bank-draft-visibility.test.ts',
      'tests/components/JournalPage.batch.test.tsx',
      'tests/api/reconciliation-book-balance.test.ts',
    ],
    environment: 'jsdom',
    setupFiles: [],
    globalSetup: [],
    fileParallelism: false,
  },
});
