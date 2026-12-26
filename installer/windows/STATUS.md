# Windows installer - current verification status

## 2026-12-26 - reduced runtime payload: native evidence

- Exact candidate: 200,797,627 bytes; SHA-256 `20145342da0dda934cd813bd4905dda5582910535e8fd4d7e9158592a8b69d70`. The previously accepted full 0.2.1 executable remains preserved separately. This candidate has the same application and upgrade logic.
- Payload: 12,582 files / 612,117,105 bytes, versus 31,375 / 914,004,897. The new staging helper reproduced the candidate exactly by complete tree SHA, file count and byte count. It retains the Next standalone trace, dynamic runtime dependency closure, native assets, licenses, schemas and migrations; excludes Node package-management tools and PostgreSQL compile-only `.lib` files.
- Native fresh install (isolated physical Windows with VC++ already installed): **63,946 ms (1m04s)** versus 322,708 ms (5m23s), 80% faster in these runs. All 39 migrations, restart, uninstall/data retention, malformed verification rejection, 120 wizard states and 12 two-company/three-format checkpoints passed, no page errors.
- Actual 0.2.0 -> 0.2.1 update: **254,253 ms (4m14s)** versus 439,614 ms (7m20s); 42% faster in these runs. Rollback after intentionally invalid SQL restored verified original program/data; successful update preserved all 13 compared table snapshots, hashes, login, 39 migrations. No data-directory or application dependencies from the checkout were accessible through ancestor `node_modules`.
- Additional installed-product checks: five authenticated GET endpoints (banks, rules, trial balance, import history and backup); PDF analysis and import of 54 invented movements in March 2025; CSV import of one invented movement; report CSV/print with integrity hash; encrypted portable backup. Ten functional probes passed. The fixture's analysis response did not report an explicit statement period; the imported movement dates were checked directly in PostgreSQL. No actual mail or paid AI service was used.
- 43 installer/helper tests passed. Same-version: notice, expected exit 7, exact program/data tree hashes unchanged. Restart and uninstallation retained synthetic data, including the original cold backup. Only publication approval and the full CI of this revision remain pending.

## 2026-12-26 16:48 EST - 0.2.1 local native acceptance PASS

- Exact executable: 271,491,265 bytes; SHA-256 `8f776d0f10f40b81f1ce7b4b78ac094c01da11cdb8116a0c179a2e3a231684d0`. Production compilation passed. Source changes not yet published; the current update requires its final GitHub CI independently of the historical results below.
- Native fresh install in an isolated physical Windows host (VC++ already present): 322708 ms (5m23s), 39 migrations, bootstrap, malformed verification rejection, restart, uninstall and synthetic data retention all passed. Previous package tested on this host in the same session took about 5m44s; earlier 3m30s was a distinct benchmark. No claim of a fixed install duration on every PC.
- Browser: 120 wizard states, 0 failures; 12 accounting/date checkpoints, two companies and all three formats, 0 page errors. Synthetic email authorization; no new real-mail delivery test (prior real-mail acceptance is retained as historical evidence).
- Actual upgrade from 0.2.0: 439614 ms (7m20s), including verified cold copy and validation, 39 migrations, all protected rows/hashes and login preserved; intentional SQL failure rolled back exactly. Same-version execution displayed notice and changed no program/data bytes; uninstall retained data. See [safe upgrade](../../docs/windows-safe-upgrade.md).
- 41 targeted installer helper tests, 246 sorting regression tests, all date-format directed tests passed. Latest full CI pending. No operative database or Sistema1 was modified by the acceptance laboratories.

The older entries are candidate-specific evidence, not certification of 0.2.1 in a guest without VC++.

## 2026-12-25 15:42 EST - final CI and actual mail acceptance passed

- [CI 51832689075](https://github.com/OmarMira/Account-Express-New-Gen/actions/runs/51832689075), commit `12a8ee59bd3748855713abac8a020820d354345b`: security, Prisma, typecheck, lint, 7,330 passed / 0 failed / 29 skipped and production build passed.
- The optimized 271,082,490-byte executable passed native isolated acceptance in 209.503 seconds. Actual relay v2 readiness, registration mail/code/session, recovery mail/reset/new login and consumed-token rejection all passed. Only a fictitious account was used; laboratory stopped.
- Physical Windows host had VC++; clean Windows guest installation remains unverified. See [current verification](../../docs/ci-verification.md).

The entries below preserve historic candidate-specific observations.

## 2026-12-25 13:54 EST - native unattended acceptance passed (isolated Windows host)

- Installer: 271,082,490 bytes; SHA-256 948d7762d210fa963ba370735fc38c41ec912cb35e98f178abc655155435c4ab. Compiled in 96 seconds from the verified reduced production payload; independently rehashed and promoted to the local .checks/output candidate. Executable not published.
- 44/44 local installer helper tests passed. Native negative checks without code and with invalid code both failed closed, without creating program/data directories. Explicit local authorization file is validated before installation and revalidated before configuration. Interactive mode retains the existing validation.
- Actual native installer completed in 209.503 seconds (3m 30s) in owned, separate folders on the physical Windows host, which already had the required VC++ runtime. The installed PostgreSQL applied all 38 migrations; fresh bootstrap, HTTP home/image, malformed verification rejection, restart, original instance configuration and sentinel retention all passed. Native uninstaller removed the program and preserved the synthetic data. Runtime stopped and uninstall registration removed. No operative installation or private financial data was touched.
- Reference CI 51819982304 for the optimized packaging baseline passed security, Prisma, TypeScript, ESLint, full tests and build. The unattended-install change requires its separate final CI; no pending result is represented as passed.
- This is native Windows host acceptance using a synthetic authorization and a preinstalled VC++ runtime, not certification in a fresh VM. Real authorized registration/recovery inbox delivery and commercial signing/redistribution clearance remain unverified.


## 2026-12-25 - reduced production payload candidate (local)

- Reference CI for the unchanged application source: 51729206575, 7,330 passed / 0 failed / 29 optional skipped; documentation-only CI 51749269863 also passed. The packaging change below requires its own CI result.
- The first native VM attempt reached 100% extraction but did not finish the wizard; the guest clock and I/O stopped progressing. Recovery was limited to the VM. This is a blocked native acceptance, not evidence of a completed installation or an installer defect.
- Production dependency staging now excludes type declarations and JS/CSS source maps only. Runtime JS/TS, native binaries, WASM, assets, licenses, notices, application output, schema and migrations are retained. Source dependencies and build/debug artifacts stay unchanged.
- Measured candidate derived from the verified build: 31,374 files / 912,574,705 bytes, versus 56,097 / 1,184,056,013. Removed 24,723 files (44.1%) and 271,481,308 bytes (22.9%). This is a size measurement, not a time benchmark of the installation.
- An isolated Windows payload smoke test passed: 38 PostgreSQL migrations, startup, HTTP home/image, invalid verification rejection, mail failure closed without user creation, restart and data retention, owned stop. No native wizard, actual inbox delivery or commercial signature is claimed by this test.
- All 43 local installer Node tests passed, including ACL separation and the new packaging regression. Windows PowerShell's native module path was supplied for the test process only; no permissions were relaxed.
- Pending before release: native Windows wizard completion/uninstall and real authorized registration/recovery mail; signature and redistribution clearance. No executable or private data is published.


## 2026-12-24 - blocks 2-5 candidate (local, not released)

- Production Next.js build completed in an isolated snapshot, including TypeScript and 119 static pages. Payload inventory: 56,096 files, 1,184,062,554 bytes; 38 migrations; no identified forbidden private paths or symlinks.
- Node 24.22.2 official SHA-256 matched; PostgreSQL 16.15 EDB archive digest was checked locally (not an independently published vendor checksum). Microsoft VC++ x64 14.52.37025 signature and pinned SHA-256 matched.
- Packaging helpers: 42 Node tests; final rerun of the seven documented Node files: 33/33 passed; targeted Vitest suites of 26 and 34 tests (overlap, not additive). 56 separate PostgreSQL tests for accounting, reporting, backup and restore passed using disposable synthetic data.
- Inno compilation succeeded at 22:05 EST on 24 December after an interrupted attempt; generated candidate: `.checks/output/AccountExpress-Setup.exe` (322,599,857 bytes). SHA-256: `3d873ae34441f577de7df992152bd6fe46e410df54256fb97163763900b5f1fc`. Manifest and independent rehash matched. Authenticode: NotSigned. Not copied to dist or published.
- Native acceptance: `.checks/installed-proof-03dZkB/install.log` confirms the installer rejects the missing individual mail authorization before installation. The silent harness cannot supply the mandatory code through the interactive wizard and remained at the error dialog until closed at 22:27 EST. Acceptance exited 1; installation/start/restart/browser/uninstall were NOT verified for this executable. This is an observed blocked acceptance, not a passing installation test.
- Additional isolated payload proof (23:03 EST): initial smoke assertion was stale (freshInstallation/retainedAudit were added to the bootstrap response). Corrected the harness; embedded PostgreSQL started, all 38 migrations confirmed in _prisma_migrations, home and image HTTP 200, invalid verification rejected, missing relay failed closed without creating a user, restart preserved synthetic data/config, and owned runtime stopped. This is not native installer acceptance. The native harness now requires explicit interactive mode and never attempts to send fictitious mail through an authorized relay.
- Pending: an authorized individual lab mail code, interactive clean Windows VM acceptance (VM locked), actual registration and password-recovery inbox delivery, and code signing/commercial redistribution clearance. Do not bypass the authorization or use a real company's data. Full remote CI for blocks 2-4 had not run when the owner authorized the source-code backup on 24 December at 23:02 EST; it is still pending at preparation time. No executable distribution is authorized or claimed.

## 23:39 EST - subsequent source correction

The candidate above predates the regression correction after CI 51721801810. The focused application 130/130 and portable 118/118 tests passed with disposable PostgreSQL; both resources removed. A new executable must be rebuilt from the corrected source. The earlier executable remains historical local evidence, not an accepted release of the new source. Real installation and mail acceptance remain pending.

## 2026-12-25 00:05 EST - CI verification update

CI 51726564159 passed the security and static checks plus 170 dedicated tests, but one application fixture failed (7,159 passed, 29 skipped). The fixture now represents two distinct transactions and verifies their amounts and identities; 15 focused tests passed in disposable PostgreSQL. Application source is unchanged by this fixture correction. Build remains unverified on the remote runner; rebuild the installer after the full CI succeeds. The previous local executable is not the new release.

## Historical evidence (previous artifact; not certification of the candidate)
# Windows installer — verified local artifact

**Delivery:** `installer/windows/dist/AccountExpress-Setup.exe` (288,273,293 bytes).
**SHA256:** `1ca776bcb51347f87fe70e984cd581445a67a125c979a930a73c41f606c66676`.

## Observed results

- Windows x64 production compilation/types/routes and standalone payload: job5 exit0.
- Node24.22.2 official SHA256 matched; PostgreSQL16.15/EDB revision1 freshly downloaded from its official HTTPS distributor, local archive SHA matched prior bytes. Do not describe the latter as an independently published vendor checksum.
- Final source/helper tests:27 Node +19 setup/relay Vitest +28 durable-root/logo Vitest =74 passed. Runtime ACL regression observed RED then GREEN.
- Real bundled payload startup/shutdown: job11 exit0. Browser job12:120 states,0 failures.
- Actual Inno compilation: job18 exit0. Optional pgAdmin/Python/StackBuilder were excluded after their deep source paths broke earlier attempts; required PostgreSQL bin/lib/share/licenses retained.
- Actual executable acceptance job19: exit0 after12m3s, owned `.checks/installed-proof-qq6zgl`. Fresh install/configure, real migrations/start/bootstrap, browser120 states/0 failures, malformed verification rejected, missing-mail failure with no fictitious account, restart/config retention, actual uninstall/server removal/data retention all passed.
- Accepted exe and `dist` copy were both rehashed; SHA matched exactly. No global runtime/service or registry registration was created by the installer.

## Explicit limits

- These are tests on the current Windows host in isolated owned directories, **not a fresh Windows VM**.
- Browser code-form geometry uses a mocked mail receipt. No actual inbox, verified first administrator, completed real onboarding or Google deployment is claimed. Those require owner Google authorization.
- Independent verifier reviewed source and the bounded ACL correction only; it executed no functional tests because its role requires external system-temp scratch without a session grant. Parent tests are not represented as independent execution.
- RDD is on; native assessment remains unassessable on undeclared ambient untracked scope and supplied no reviewDue/start route. No native approval/receipt is claimed.
- Artifact is unsigned. Installed Inno6.7.3 identifies its compiler license as non-commercial; no commercial-distribution licensing clearance, publication or paid license purchase is claimed.

Task/commit record: `odd/tasks/windows-single-pc-installer.md`. Prior staged cache/STATUS entries and unrelated human source/design changes remain outside owned work-unit commits.
