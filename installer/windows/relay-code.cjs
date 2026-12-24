'use strict';
const fs = require('node:fs');
function readCode(file) {
  try {
    const stat = fs.lstatSync(file);
    if (!stat.isFile() || stat.isSymbolicLink() || stat.size > 5500) throw Error();
    const code = fs.readFileSync(file,'utf8').trim();
    if (!/^AE1\.[A-Za-z0-9_-]{20,5467}$/.test(code)) throw Error();
    const encoded = code.slice(4);
    const raw = Buffer.from(encoded, 'base64url');
    if (raw.toString('base64url') !== encoded || raw.length > 4096) throw Error();
    const v = JSON.parse(raw.toString('utf8'));
    if (!v || Object.keys(v).sort().join(',') !== 'expiresAt,installationId,relayUrl,token,version' ||
      v.version !== 1 || typeof v.installationId !== 'string' || !/^[A-Za-z0-9_-]{8,80}$/.test(v.installationId) ||
      typeof v.expiresAt !== 'string' || !Number.isFinite(Date.parse(v.expiresAt)) || Date.parse(v.expiresAt) <= Date.now() ||
      typeof v.token !== 'string' || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{43}$/.test(v.token) || v.token.length > 2048 ||
      typeof v.relayUrl !== 'string') throw Error();
    const url = new URL(v.relayUrl);
    if (url.protocol !== 'https:' || url.hostname !== 'script.google.com' || url.port || url.username || url.password || url.hash || url.search || !/^\/macros\/s\/[A-Za-z0-9_-]{10,256}\/exec$/.test(url.pathname)) throw Error();
    const claims = JSON.parse(Buffer.from(v.token.split('.')[0], 'base64url').toString('utf8'));
    if (claims.id !== v.installationId || !Number.isSafeInteger(claims.exp) || claims.exp * 1000 !== Date.parse(v.expiresAt)) throw Error();
    return v;
  } catch { throw new Error('Invalid or expired mail authorization'); }
}
async function checkService(config, fetcher = globalThis.fetch) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    let url = config.relayUrl;
    const body = JSON.stringify({ version: 1, token: config.token, requestId: require('node:crypto').randomUUID(), language: 'es', message: { type: 'readiness' } });
    for (let hop = 0; hop <= 2; hop++) {
      const response = await fetcher(url, { method: hop === 0 ? 'POST' : 'GET', ...(hop === 0 ? { headers: { 'Content-Type': 'application/json' }, body } : {}), redirect: 'manual', signal: controller.signal });
      if (response.status === 200 && response.body) {
        const reader = response.body.getReader();
        let size = 0; const chunks = [];
        try {
          for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            size += value.byteLength;
            if (size > 8192) { await reader.cancel(); return { ok: false, code: 'unavailable' }; }
            chunks.push(value);
          }
        } finally { reader.releaseLock(); }
        const result = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        if (result?.ok === true && result.code === 'ready') return { ok: true, code: 'ready' };
        if (result?.ok === false && ['unauthorized','not_configured','busy','rate_limited','quota_exhausted','unavailable'].includes(result.code)) return { ok: false, code: result.code };
        return { ok: false, code: 'unavailable' };
      }
      if (![302,303].includes(response.status) || hop === 2) break;
      const location = response.headers.get('location'); if (!location) break;
      const target = new URL(location, url);
      if (target.protocol !== 'https:' || target.hostname !== 'script.googleusercontent.com' || target.username || target.password || target.port || target.hash || target.pathname !== '/macros/echo') break;
      await response.body?.cancel();
      url = target.href;
    }
    return { ok: false, code: 'unavailable' };
  } catch { return { ok: false, code: 'unavailable' }; }
  finally { clearTimeout(timer); }
}
module.exports = { readCode, checkService };
if (require.main === module) {
  (async () => {
    try {
      if (process.argv.length === 3) { readCode(process.argv[2]); return; }
      if (process.argv.length !== 4 || process.argv[3] !== '--check-service') throw Error();
      const result = await checkService(readCode(process.argv[2]));
      console.log(JSON.stringify(result));
      if (!result.ok) process.exitCode = 2;
    } catch { process.exitCode = 1; }
  })();
}
