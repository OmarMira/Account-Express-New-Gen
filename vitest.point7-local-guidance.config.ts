import {defineConfig} from 'vitest/config';
import path from 'node:path';
process.env.DATABASE_URL='postgresql://blocked:blocked@127.0.0.1:1/accountexpress_test';
export default defineConfig({envDir:false,resolve:{alias:{'@':path.resolve(__dirname,'src'),'server-only':path.resolve(__dirname,'node_modules/next/dist/compiled/server-only/empty')}},test:{include:['tests/services/assistant-capability-guidance.test.ts','tests/components/ContextualHelp.test.tsx'],globalSetup:[],setupFiles:[],fileParallelism:false}});
