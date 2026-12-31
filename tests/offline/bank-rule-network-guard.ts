import {beforeEach} from 'vitest';
// A provider or public lookup in this offline audit must be deliberately mocked.
const denied:typeof fetch=async()=>{throw Error('Offline banking audit: external fetch is not permitted');};
globalThis.fetch=denied;
beforeEach(()=>{globalThis.fetch=denied;});
