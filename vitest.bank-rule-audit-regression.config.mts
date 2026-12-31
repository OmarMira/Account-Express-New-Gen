import {defineConfig} from 'vitest/config';
import path from 'node:path';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
// The following genuine database-dependent suites are run with the standard
// config against a freshly provisioned disposable accountexpress_test database.
// They are deliberately not counted as failures of an offline harness.
const databaseSuites=new Set([
 'tests/api/bank-rules-apply.test.ts',
 'tests/api/learning-rules-cross-tenant.test.ts',
 'tests/services/rule-engine-v2-shadow-import.test.ts',
 'tests/services/rule-engine-adapter/import-integration.test.ts',
 'tests/unit/apply-all-engine-characterization.test.ts',
]);
const files:string[]=[];
const relevant=/(bank-rule|apply-all|rule-engine|rule-precedence|rule-matching|entity-classif|entity-enrich|learning-rule|assistant-conversation-memory)/i;
function walk(dir:string){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const full=path.join(dir,e.name);if(e.isDirectory())walk(full);else if(/\.test\.(?:ts|tsx)$/.test(e.name)){const relative=path.relative(root,full).split(path.sep).join('/');if(relevant.test(relative)&&!databaseSuites.has(relative))files.push(relative);}}}
for(const dir of ['tests/api','tests/services','tests/unit'])walk(path.join(root,dir));
files.push('tests/services/e5-lab-preview.test.ts','tests/rule-engine-legacy-tiebreak.test.ts','tests/components/BankRulesPage.test.tsx','tests/components/EntityOnboardingModal.test.tsx');
process.env.DATABASE_URL='postgresql://blocked:blocked@127.0.0.1:1/accountexpress_test';
export default defineConfig({root,envDir:false,resolve:{alias:{'@':path.join(root,'src'),'server-only':path.join(root,'node_modules/next/dist/compiled/server-only/empty')}},test:{include:files,globals:true,setupFiles:['tests/offline/bank-rule-network-guard.ts'],globalSetup:[],fileParallelism:false,testTimeout:15000,env:{DATABASE_URL:process.env.DATABASE_URL}}});
