import {defineConfig} from '@playwright/test';
const url=new URL(process.env.DATABASE_URL??'');
if(url.hostname!=='127.0.0.1'||url.pathname!=='/accountexpress_test_point7'||!url.port||['5432','55481'].includes(url.port)||process.env.AE_E5_LAB!=='1')throw Error('Refusing non-disposable DB or nonlocal AI');
const port=Number(process.env.AE_POINT7_BROWSER_PORT);
if(!Number.isInteger(port)||port<3100||port>65535)throw Error('Missing dedicated browser port');
const baseURL='http://127.0.0.1:'+port;
export default defineConfig({
 testDir:'tests/e2e',testMatch:'point7-local-rule.spec.ts',timeout:180000,workers:1,retries:0,fullyParallel:false,reporter:'list',
 use:{baseURL,trace:'retain-on-failure'},
 webServer:{command:'node node_modules/next/dist/bin/next start -p '+port+' -H 127.0.0.1',url:baseURL,reuseExistingServer:false,timeout:180000,stdout:'pipe',stderr:'pipe'}
});
