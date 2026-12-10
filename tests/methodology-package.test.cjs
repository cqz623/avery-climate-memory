'use strict';
/* Documentation artifact checks. No scientific model is reimplemented here. */
const {test,after} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const {execFileSync} = require('node:child_process');
const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root,p));
const json = p => JSON.parse(read(p));
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const html = read('methodology.html').toString();
const manifest = json('methodology/package-manifest.json');
// V9.3 preserves the published V9.1 ZIP/manifest as an immutable snapshot while
// consolidating the current website presentation. Run archived generators only
// inside its exact extracted tree, never overwriting current pages or archives.
const snapshotRoot = fs.mkdtempSync(path.join(os.tmpdir(),'avery-v91-snapshot-'));
const archivePath = path.join(root,'methodology/avery-v9.1-traceability.zip');
execFileSync('python3',['-c',`import zipfile,sys,pathlib
z=zipfile.ZipFile(sys.argv[1])
for n in z.namelist():
 p=pathlib.PurePosixPath(n);assert not p.is_absolute() and '..' not in p.parts
z.extractall(sys.argv[2])`,archivePath,snapshotRoot]);
fs.copyFileSync(archivePath,path.join(snapshotRoot,'methodology/avery-v9.1-traceability.zip'));
const snapshotRead = p => fs.readFileSync(path.join(snapshotRoot,p));
after(()=>fs.rmSync(snapshotRoot,{recursive:true,force:true}));


test('all declared V9.1 snapshot members match archived size and SHA-256',()=>{
 assert.equal(manifest.schemaVersion,'avery-methodology-package/1.0');
 assert.equal(new Set(manifest.files.map(f=>f.path)).size,manifest.files.length);
 assert.ok(manifest.files.length>=30);
 for(const f of manifest.files){const bytes=snapshotRead(f.path);assert.equal(bytes.length,f.bytes,f.path);assert.equal(sha(bytes),f.sha256,f.path);}
});

test('ZIP central entries and uncompressed bytes exactly match package manifest',()=>{
 const script = `import zipfile,json,hashlib,sys\np=sys.argv[1]\nm=json.load(open(p+'/methodology/package-manifest.json'))\nz=zipfile.ZipFile(p+'/methodology/avery-v9.1-traceability.zip')\nexpected={x['path'] for x in m['files']}|{'methodology/package-manifest.json'}\nassert set(z.namelist())==expected\nassert z.testzip() is None\nfor x in m['files']:\n b=z.read(x['path']);assert len(b)==x['bytes'];assert hashlib.sha256(b).hexdigest()==x['sha256']\nassert z.read('methodology/package-manifest.json')==open(p+'/methodology/package-manifest.json','rb').read()\nprint(len(expected))`;
 assert.equal(Number(execFileSync('python3',['-c',script,root],{encoding:'utf8'}).trim()),manifest.files.length+1);
});

test('independent TXT includes every formula, provenance distinction and limitation',()=>{
 const txt=read('methodology/methodology.txt').toString();
 for(const f of json('methodology/formulas.json').formulas){assert.ok(txt.includes(f.id),f.id);assert.ok(txt.includes(f.expression),f.id+' exact expression');}
 for(const term of ['A · Literature-based method','B · Project-specific adaptation','C · Computational implementation','uncalibrated','unresolved','No direct masonry moisture measurements','V8.2–V8.4'])assert.ok(txt.includes(term),term);
 assert.ok(txt.includes('https://www.fao.org/4/x0490e/x0490e07.htm'));
});

test('standalone static HTML retains full registry evidence without JavaScript execution',()=>{
 for(const f of json('methodology/formulas.json').formulas)assert.ok(html.includes(`id="formula-${f.id}"`),f.id);
 for(const r of json('methodology/references.json').references)assert.ok(html.includes(`id="ref-${r.id}"`),r.id);
 for(const r of json('methodology/unresolved-sources.json').issues)assert.ok(html.includes(`id="unresolved-${r.id}"`),r.id);
 for(const r of json('methodology/verification.json').records)assert.ok(html.includes(r.title),r.id);
 assert.equal((html.match(/<math /g)||[]).length,3);
 assert.ok(!html.includes('<canvas'));
});

test('archived generator deterministically reproduces the V9.1 snapshot HTML in isolation',()=>{
 const before=snapshotRead('methodology.html');
 execFileSync(process.execPath,['tools/build-methodology.cjs'],{cwd:snapshotRoot,stdio:'pipe'});
 assert.deepEqual(snapshotRead('methodology.html'),before);
});

test('archived package regeneration is deterministic and needs no backend or API',()=>{
 const before = ['methodology/methodology.txt','methodology/package-manifest.json','methodology/avery-v9.1-traceability.zip'].map(snapshotRead);
 execFileSync('python3',['tools/package-methodology.py'],{cwd:snapshotRoot,stdio:'pipe'});
 ['methodology/methodology.txt','methodology/package-manifest.json','methodology/avery-v9.1-traceability.zip'].forEach((p,i)=>assert.deepEqual(snapshotRead(p),before[i],p));
 assert.ok(!snapshotRead('methodology.js').toString().includes('fetch('));
});

test('all shipped local methodology hrefs and images resolve in repository subpath',()=>{
 for(const match of html.matchAll(/(?:href|src)="([^"]+)"/g)){
  const href=match[1].replace(/&amp;/g,'&');
  if(href.startsWith('https://')||href.startsWith('#'))continue;
  assert.ok(!href.startsWith('/'),'Repository-subpath links must be relative: '+href);
  assert.ok(fs.existsSync(path.join(root,href.split('#')[0])),href);
 }
});
