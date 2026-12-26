'use strict';
const fs = require('node:fs');
const path = require('node:path');
const PUBLIC_FILES = ['favicon.ico', 'favicon.svg', 'hero-dashboard.png', 'logo.svg', 'robots.txt'];
function safeFile(file) {
  const parts = file.split(/[\\/]/);
  return !parts.some(part => /^\.env(?:\.|$)/i.test(part) || ['.git', '.data', '.cache', '.checks', '.operator', '.credentials', 'backups', 'test.db'].includes(part)) && !/(?:^|[\\/])public[\\/]uploads(?:[\\/]|$)/i.test(file);
}
function copy(source, destination, skipModules = false, include = () => true) {
  if (!fs.existsSync(source)) return;
  const base = path.resolve(source);
  fs.cpSync(source, destination, { recursive: true, dereference: true, filter: file => {
    const relative = path.relative(base, file);
    return safeFile(relative) && !(skipModules && relative.split(/[\\/]/).includes('node_modules')) && include(relative, file);
  } });
}
// Type declarations and source maps are build/debug artifacts, not executable dependencies.
// Keep original dependencies and build artifacts intact, and retain licenses and runtime assets.
function runtimeDependencyFile(relative) {
  return !/\.(?:d\.(?:ts|mts|cts)(?:\.map)?|(?:js|mjs|cjs|jsx|css)\.map)$/i.test(relative);
}
function copyProductionModules(source, destination) {
  copy(source, destination, false, (relative, file) => runtimeDependencyFile(relative) || fs.statSync(file).isDirectory());
}
function copyPostgres(source, destination) {
  // The EDB archive also contains pgAdmin/Python and StackBuilder, not app prerequisites.
  const names = ['bin', 'lib', 'share', 'server_license.txt', 'commandlinetools_3rd_party_licenses.txt'];
  for (const name of names) if (!fs.existsSync(path.join(source, name))) throw new Error('PostgreSQL runtime or license is missing: ' + name);
  for (const name of names) copy(path.join(source, name), path.join(destination, name));
}
function prepare(source, destination, standaloneRelative = '') {
  source = path.resolve(source); destination = path.resolve(destination);
  if (fs.existsSync(destination)) throw new Error('Payload destination already exists');
  const standalone = path.join(source, '.next', 'standalone');
  const app = path.join(standalone, standaloneRelative);
  if (!fs.existsSync(path.join(app, 'server.js'))) throw new Error('Production standalone server.js is missing');
  fs.mkdirSync(destination, { recursive: false });
  // Next Windows junctions may point at the full development node_modules tree.
  // Production dependencies are copied explicitly by build.cjs, never via that junction.
  copy(app, destination, true);
  copy(path.join(source, '.next', 'static'), path.join(destination, '.next', 'static'));
  for (const name of PUBLIC_FILES) copy(path.join(source, 'public', name), path.join(destination, 'public', name));
  copy(path.join(source, 'rules'), path.join(destination, 'rules'));
  copy(path.join(source, 'prisma', 'migrations'), path.join(destination, 'prisma', 'migrations'));
  copy(path.join(source, 'prisma', 'schema.prisma'), path.join(destination, 'prisma', 'schema.prisma'));
  copy(path.join(source, 'prisma.config.ts'), path.join(destination, 'prisma.config.ts'));
  return destination;
}
// The server trace contains the files the standalone compilation actually needs.
// These roots also execute outside that trace (CLI, PDF worker, native engines, mail).
const DYNAMIC_RUNTIME_PACKAGES = Object.freeze(['prisma','@prisma/client','@prisma/adapter-pg','pdfjs-dist','sharp','bcryptjs','nodemailer']);
function copyReducedPayload(full, traced, destination) {
  full = path.resolve(full); traced = path.resolve(traced); destination = path.resolve(destination);
  if (fs.existsSync(destination)) throw new Error('Reduced payload destination already exists');
  // Never dereference the development node_modules junction at the nested standalone app.
  function assertTree(dir) {
    const stat=fs.lstatSync(dir); if(!stat.isDirectory()||stat.isSymbolicLink())throw new Error('Standalone trace must be a real directory');
    for(const e of fs.readdirSync(dir,{withFileTypes:true})){
      const q=path.join(dir,e.name),st=fs.lstatSync(q);
      if(st.isSymbolicLink()||(!st.isFile()&&!st.isDirectory()))throw new Error('Standalone trace contains links or special files');
      if(st.isDirectory())assertTree(q);
    }
  }
  assertTree(traced);
  const validName=n=>/^(?:@[\w.-]+\/)?[\w.-]+$/.test(n)&&!n.split('/').some(p=>p==='.'||p==='..');
  const sourceModules=path.join(full,'node_modules'), modules=path.join(destination,'node_modules');
  const seen=new Set(),missing=new Set();
  function collect(name,optional=false) {
    if(!validName(name))throw new Error('Invalid runtime dependency name');
    if(seen.has(name)){if(!optional&&missing.has(name))throw new Error('Missing required runtime dependency: '+name);return;}
    seen.add(name);const pkgFile=path.join(sourceModules,name,'package.json');
    if(!fs.existsSync(pkgFile)){if(!optional)throw new Error('Missing required runtime dependency: '+name);missing.add(name);return;}
    const pkg=JSON.parse(fs.readFileSync(pkgFile,'utf8'));
    for(const child of Object.keys(pkg.dependencies||{}))collect(child,false);
    for(const child of Object.keys(pkg.optionalDependencies||{}))collect(child,true);
  }
  for(const name of DYNAMIC_RUNTIME_PACKAGES)collect(name);
  for(const name of ['.prisma/client','@napi-rs','@img'])if(!fs.existsSync(path.join(sourceModules,name)))throw new Error('Missing runtime asset package: '+name);
  copy(full,destination,true,(relative,file)=>{
    const parts=relative.split(/[\\/]/);
    // The installed program invokes node.exe directly, not the npm toolchain.
    if(parts[0]==='runtime'&&parts[1]==='node'&&parts.length>2&&!['node.exe','LICENSE','README.md','CHANGELOG.md'].includes(parts[2]))return false;
    // Import/static link libraries are compilation inputs, not PostgreSQL DLLs.
    if(parts[0]==='runtime'&&parts[1]==='postgres'&&/\.lib$/i.test(relative)&&fs.statSync(file).isFile())return false;
    return true;
  });
  copyProductionModules(traced,modules);
  for(const name of seen)if(!missing.has(name))copyProductionModules(path.join(sourceModules,name),path.join(modules,name));
  for(const name of ['.prisma/client','@napi-rs','@img'])copyProductionModules(path.join(sourceModules,name),path.join(modules,name));
  // Retain license/notices from the complete dependency for every included package.
  function licensePackage(rel){const src=path.join(sourceModules,rel),out=path.join(modules,rel);if(!fs.existsSync(src))return;for(const name of fs.readdirSync(src)){if(/^(LICENSE|LICENCE|NOTICE|COPYING|PATENTS|THIRD[-_ ]?PARTY)(?:[._ -]|$)/i.test(name)){const from=path.join(src,name);if(fs.statSync(from).isFile())fs.copyFileSync(from,path.join(out,name));}}}
  for(const entry of fs.readdirSync(modules,{withFileTypes:true})){if(!entry.isDirectory())continue;if(entry.name.startsWith('@')){for(const child of fs.readdirSync(path.join(modules,entry.name),{withFileTypes:true}))if(child.isDirectory())licensePackage(path.join(entry.name,child.name));}else licensePackage(entry.name);}
  return destination;
}
function main(args) {
  if (args.length === 1 && args[0] === '--help') {
    console.log('node payload.cjs --source <isolated-build-source> --destination <new-directory>\nCopies standalone production files, static assets and immutable rules; excludes credentials and customer uploads.'); return;
  }
  if (args.length !== 4 || args[0] !== '--source' || args[2] !== '--destination') { console.error('Invalid options; use --help.'); process.exitCode = 2; return; }
  try { console.log(JSON.stringify({ ok: true, destination: prepare(args[1], args[3]) })); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
module.exports = { prepare, copy, copyProductionModules, runtimeDependencyFile, copyPostgres, copyReducedPayload, DYNAMIC_RUNTIME_PACKAGES, safeFile, PUBLIC_FILES };
if (require.main === module) main(process.argv.slice(2));
