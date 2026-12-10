'use strict';
/* Documentation artifact checks. No scientific model is reimplemented here. */
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {execFileSync} = require('node:child_process');
const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root,p));
const json = p => JSON.parse(read(p));
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const html = read('methodology.html').toString();
const manifest = json('methodology/package-manifest.json');

test('all declared package members match committed size and SHA-256',()=>{
 assert.equal(manifest.schemaVersion,'avery-methodology-package/1.0');
 assert.equal(new Set(manifest.files.map(f=>f.path)).size,manifest.files.length);
 assert.ok(manifest.files.length>=30);
 for(const f of manifest.files){const bytes=read(f.path);assert.equal(bytes.length,f.bytes,f.path);assert.equal(sha(bytes),f.sha256,f.path);}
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

test('generator deterministically reproduces committed static HTML',()=>{
 const before=read('methodology.html');
 execFileSync(process.execPath,['tools/build-methodology.cjs'],{cwd:root,stdio:'pipe'});
 assert.deepEqual(read('methodology.html'),before);
});

test('package regeneration is deterministic and does not require a backend or API',()=>{
 const before = ['methodology/methodology.txt','methodology/package-manifest.json','methodology/avery-v9.1-traceability.zip'].map(read);
 execFileSync('python3',['tools/package-methodology.py'],{cwd:root,stdio:'pipe'});
 ['methodology/methodology.txt','methodology/package-manifest.json','methodology/avery-v9.1-traceability.zip'].forEach((p,i)=>assert.deepEqual(read(p),before[i],p));
 assert.ok(!read('methodology.js').toString().includes('fetch('));
});

test('all shipped local methodology hrefs and images resolve in repository subpath',()=>{
 for(const match of html.matchAll(/(?:href|src)="([^"]+)"/g)){
  const href=match[1].replace(/&amp;/g,'&');
  if(href.startsWith('https://')||href.startsWith('#'))continue;
  assert.ok(!href.startsWith('/'),'Repository-subpath links must be relative: '+href);
  assert.ok(fs.existsSync(path.join(root,href.split('#')[0])),href);
 }
});
