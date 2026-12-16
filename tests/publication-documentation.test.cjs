'use strict';
// V9.3 publication metadata/doc checks; no scientific computation is rerun here.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process');
const ROOT=path.resolve(__dirname,'..');
const BASE='b2e123fb7c304b10b96fc7951e32d4ca862b93a4';
// The V9.3 privacy report is an immutable, dated snapshot. Authorized later
// presentation changes are audited separately; its frozen hashes retain their
// original meaning instead of being rewritten to describe a different UI.
const V93_SNAPSHOT='7943a73700e87d51904a4f82434d35511f1186d8';
const LATER_PRESENTATION_FILES=new Set(['index.html','publication.css','publication.js','findings.html','methodology.html','README.md']);
const read=p=>fs.readFileSync(path.join(ROOT,p));
const json=p=>JSON.parse(read(p));
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const catalog=json('publication/resources.json'),inventory=json('publication/project-inventory.json');
const original=json('research/findings-data.json');
const assertion=id=>original.assertions.find(a=>a.id===id);
const README=read('README.md').toString();

test('final project identity is exact and all three existing entry sections are retained',()=>{
 assert.equal(catalog.project.title,'Avery Hall Climate Memory');
 assert.equal(catalog.project.subtitle,'Climate-driven modeling of masonry moisture response and conservation priorities');
 assert.equal(catalog.project.author,'Qizhen Chen');assert.equal(catalog.project.affiliation,'Columbia GSAPP');
 assert.deepEqual(inventory.primarySections.map(s=>s.path),['index.html','methodology.html','findings.html']);
 assert.equal(inventory.primarySections[0].mainEntry,true);assert.equal(inventory.primarySections[1].chapters,13);
 for(const phrase of [catalog.project.title,catalog.project.subtitle,'Qizhen Chen at Columbia GSAPP'])assert.ok(README.includes(phrase));
});

test('all primary resource links retain actual immutable bytes, sizes and SHA256',()=>{
 const ids=[];
 for(const group of catalog.groups)for(const r of group.resources){ids.push(r.id);if(r.path){const b=read(r.path);assert.equal(r.bytes,b.length,r.path);assert.equal(r.sha256,hash(b),r.path);assert.equal(r.largeDownload,b.length>=5*1048576);assert.ok(r.sizeLabel);}else{assert.ok(r.url.startsWith('https://'));assert.equal(r.bytes,null);assert.equal(r.sha256,null);}}
 assert.equal(new Set(ids).size,ids.length);assert.ok(ids.length>=30);
 assert.deepEqual(catalog.groups.map(g=>g.id),['methodology','research','data','figures','validation','repository']);
});

test('existing traceability and research archives remain exact baseline blobs',()=>{
 for(const p of ['methodology/avery-v9.1-traceability.zip','research/avery-v9.2-research.zip'])assert.deepEqual(read(p),cp.execFileSync('git',['show',BASE+':'+p],{cwd:ROOT,maxBuffer:60*1024*1024}));
});

test('the scientific inventory retains all original figure objects and paired file formats',()=>{
 const collection=catalog.collections.figures;assert.equal(collection.count,44);assert.equal(collection.chartCount,17);assert.equal(collection.mapCount,27);
 assert.equal(collection.items.length,44);assert.equal(new Set(collection.items.map(f=>f.id)).size,44);
 for(const f of collection.items)for(const kind of ['svg','png']){const r=f[kind];assert.equal(r.format,kind.toUpperCase());assert.equal(hash(read(r.path)),r.sha256,r.path);assert.equal(read(r.path).length,r.bytes);}
});

test('all46 separate face bundles keep their existing manifest identity and are not copied',()=>{
 const source=json('research/results/legacy/summary.json').files;const entries=catalog.collections.faceVectors.items;
 assert.equal(entries.length,46);assert.equal(catalog.collections.faceVectors.count,46);
 let bytes=0;for(const r of entries){const old=source.find(f=>f.path===r.path);assert.ok(old,r.path);assert.equal(r.sha256,old.sha256);assert.equal(r.sha256,hash(read(r.path)));bytes+=r.bytes;}
 assert.equal(bytes,catalog.collections.faceVectors.totalBytes);
});

test('original face, dataset, registry and unresolved-source counts are source-backed',()=>{
 const s=inventory.scientificInventory;assert.equal(s.originalFaces,29468);assert.equal(s.originalSites,7);assert.equal(s.cmip6Experiments.length,6);
 assert.deepEqual(s.registryCounts,{formulas:json('methodology/formulas.json').formulas.length,parameters:json('methodology/parameters.json').parameters.length,dataSources:json('methodology/data-sources.json').sources.length,references:json('methodology/references.json').references.length,implementationAnchors:json('methodology/implementation-map.json').implementations.length,unresolvedSources:json('methodology/unresolved-sources.json').issues.length});
 assert.equal(s.registryCounts.unresolvedSources,7);
 assert.deepEqual(read('methodology/unresolved-sources.json'),cp.execFileSync('git',['show',BASE+':methodology/unresolved-sources.json'],{cwd:ROOT}));
});

test('README numerical overview traces only completed V9.2 assertions and keeps metric distinctions',()=>{
 const normalized=README.replace(/−/g,'-');
 const checks=[['E1-mean',[0,1],6],['E2-ensemble',[0,1],6],['E3-transfer-range',[0,1],6],['E4-rank-robustness',[0,1],6],['E6-nearest-distance',[0,1,2,3],6]];
 for(const[id,positions,digits]of checks){const a=assertion(id);assert.ok(a&&README.includes(id));for(const i of positions){const value=a.evidence[i].value;assert.ok(normalized.includes(value.toFixed(digits)),id+' numerical value');}}
 assert.ok(README.includes('E5-max-rain'));assert.ok(normalized.includes('72.86'));assert.ok(normalized.includes('0.166147'));assert.ok(normalized.includes('0.664486'));
 assert.match(README,/face-level sensitivity ranges[\s\S]*not[\s\S]*directly comparable climate-change effect size/i);
 assert.match(README,/building-wide means[\s\S]*localized face histories|Building-wide means[\s\S]*localized face histories/i);
});

test('inventory records exact protected-resource hashes without introducing a new scientific output',()=>{
 assert.equal(inventory.baselineCommit,BASE);assert.equal(inventory.baselineTrackedFileCount,inventory.baselineFileInventory.length);assert.equal(inventory.baselineTrackedFileCount,1293);
 assert.ok(inventory.protectedResourceFiles.length>=200);
 for(const r of inventory.protectedResourceFiles){assert.equal(hash(read(r.path)),r.sha256,r.path);assert.equal(read(r.path).length,r.bytes);}
});

test('new publication documentation exposes no local-user path or credential-pattern content',()=>{
 const docs=['README.md','publication/resources.json','publication/project-inventory.json','publication/project-inventory.txt','publication/V9.3-release-notes.txt','publication/publication-readiness.txt','publication/privacy-and-licensing-audit.json','publication/privacy-and-licensing-audit.txt'];
 const local=/(?:\/Users\/|\/home\/)[^\s"'<>\[\]{},)]+|[A-Z]:\\Users\\/;
 const credential=/\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,}|sk-(?:proj-)?[A-Za-z0-9_-]{24,})\b|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/;
 for(const p of docs){const t=read(p).toString();assert.ok(!local.test(t),p);assert.ok(!credential.test(t),p);}
});

test('privacy audit honestly retains historical traces and makes no new licensing grant',()=>{
 const audit=json('publication/privacy-and-licensing-audit.json');assert.equal(audit.reviewConclusions.credentialPatternFindings,0);assert.equal(audit.reviewConclusions.primaryHtmlLocalUserPaths,0);assert.equal(audit.reviewConclusions.redactionPerformed,false);
 assert.equal(audit.reviewConclusions.historicalEnvironmentTraceOccurrences,63);assert.equal(audit.findings.length,23);assert.equal(audit.scannedTextUnits,900);
 assert.match(README,/No new open-source license, data-redistribution permission or institutional endorsement is asserted/);
 assert.deepEqual(audit.licensingReview.repositoryLevelLicenseFilesFound,[]);
 assert.equal(audit.newCandidateDiagnostics.redactionPerformed,true);assert.equal(audit.newCandidateDiagnostics.originalHistoricalFilesAltered,false);
 assert.equal(audit.newCandidateDiagnostics.files.length,2);
 const candidate=audit.finalCandidateScreening;assert.ok(candidate.scannedTextUnits>=85);assert.deepEqual(candidate.matchCounts,{});assert.deepEqual(candidate.findings,[]);
 for(const [p,expected]of Object.entries(candidate.frozenPresentationSha256)){
  const bytes=LATER_PRESENTATION_FILES.has(p)?cp.execFileSync('git',['show',V93_SNAPSHOT+':'+p],{cwd:ROOT,maxBuffer:20*1024*1024}):read(p);
  assert.equal(hash(bytes),expected,p);
 }
 for(const p of audit.newCandidateDiagnostics.files)assert.ok(!read(p).toString().includes('/'+'Users/'),p);
});

test('final publication remains conditional on review/deployment and does not claim physical validation',()=>{
 for(const p of ['README.md','publication/V9.3-release-notes.txt','publication/publication-readiness.txt']){
  const t=read(p).toString();assert.match(t,/review/i);assert.match(t,/deployment/i);assert.match(t,/physically uncalibrated/i);assert.match(t,/No (?:final GitHub release|GitHub release|release)/i);
 }
 assert.match(README,/No field measurements, physical calibration or independent physical validation were performed/i);
});
