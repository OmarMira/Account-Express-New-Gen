# Isolated Windows production build

Use `node installer/windows/build.cjs --build` on Windows x64. It creates an owned `.checks/build-*` source snapshot, leaves the running development `.next` intact and uses only disposable environment values with an unreachable loopback database during compilation. No `.env`, production account or existing database is imported.


The build stages a complete production payload temporarily, then generates the final reduced "payload" directory from the actual standalone trace and explicit dynamic runtime closures. Only that reduced directory is compiled. Missing required packages or linked trace directories fail closed; review the exact candidate SHA and native acceptance in [STATUS.md](STATUS.md).
`latest-build.json` names the actual generated payload. Compile it using `build.cjs --compile <payload>`, then run `acceptance.cjs --installer <actual-exe> --interactive --browser`. Enter a separate individual laboratory authorization in the wizard; do not alter the proposed paths or start the app at the end. The acceptance command owns new program/data directories, initializes a private native PostgreSQL cluster, deploys the real migration history and tests actual startup/restart/uninstall/data retention. It never substitutes `db push` or a fabricated completion flag.

Build, compiler, installation, browser geometry and live inbox proof are separate outcomes. A source or unit-test pass proves none of the later stages. The browser's code-form receipt is deliberately mocked for geometry only; actual missing-mail behavior is checked through the installed server.

## Unattended acceptance

For repeatable native Windows tests, run the same compiled installer through
`node installer/windows/acceptance.cjs --installer <actual-exe> --silent --authorization-file <individual-lab-code-file>`.
The explicit local code **file** is required; its contents must be a valid, unexpired individual authorization. Only the file path is passed on the command line. The installer validates and snapshots it before installation, validates the snapshot again at configuration, and removes the installer temporary copy. The original authorization file is unchanged. Missing or invalid codes and invalid destinations still fail closed; silent mode requires the supported VC++ runtime to already be installed. The interactive wizard is unchanged. This does not validate actual mail delivery or remove the separate license/signature checks.
