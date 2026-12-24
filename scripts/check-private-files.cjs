'use strict';
const { execFileSync } = require('node:child_process');
const sha = /^[a-f0-9]{40}$/i;
const initialPush = /^0{40}$/;

function privateFileCategory(path) {
  const normalized = path.toLowerCase();
  const name = normalized.split('/').at(-1);
  if (normalized !== '.env.example' && /^\.env(?:$|[._-]|rc$)/.test(name)) return 'environment configuration';
  if (/^(?:\.data|\.checks|\.credentials|db\/backups|upload|public\/uploads|preservation|gate-a2d-evidence)(?:\/|$)/.test(normalized)) return 'private runtime or upload directory';
  if (/\.(?:db|sqlite|sqlite3)$/.test(name)) return 'local database';
  if (/^tests\/fixtures\/boa-statements\/.*\.pdf$/.test(normalized)) return 'private bank statement fixture';
  if (/\.(?:pem|key|pfx|p12|dump|bak|log)$/.test(name)) return 'key, backup or log';
  return null;
}

function checkPrivateFiles(base, head, cwd = process.cwd()) {
  if (!sha.test(base ?? '') || !sha.test(head ?? '') || initialPush.test(head)) throw new Error('Expected two full Git commit IDs.');
  // An all-zero before SHA denotes creation of the initial/default branch. Scan every reachable commit including root.
  const range = initialPush.test(base) ? head : base + '..' + head;
  const output = execFileSync('git', [
    'log', '--format=', '--diff-merges=first-parent', '--no-renames', '--diff-filter=ACMRT',
    '--name-only', '-z', '--root', range, '--',
  ], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 16 * 1024 * 1024 });
  return [...new Set(output.split('\0').map(privateFileCategory).filter(Boolean))].sort();
}

if (require.main === module) {
  try {
    const categories = checkPrivateFiles(process.argv[2], process.argv[3]);
    if (categories.length) {
      console.error('Private-file check failed: ' + categories.join(', '));
      process.exitCode = 1;
    } else console.log('Private-file check passed for incoming commits.');
  } catch {
    console.error('Private-file check could not inspect the full commit range.');
    process.exitCode = 1;
  }
}
module.exports = { checkPrivateFiles, privateFileCategory };
