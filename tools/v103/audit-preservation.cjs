#!/usr/bin/env node
'use strict';
// Static read-only scientific preservation review against merged PR #23.
// No simulation, array builder, engine, browser, or exporter is executed.
// The sole generated file is validation/v10.3/review.json.
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const ROOT = path.resolve(__dirname, '../..');
const BASE = 'd49c139d61aba6e660a94a9035d3d10a8b92a08c';
const OUT = path.join(ROOT, 'validation/v10.3/review.json');
const ALLOWED = new Set([
 'index.html','findings.html','methodology.html','tools/publication/build.cjs',
 'explorer-playback.js','explorer-context.js','explorer-research.js','explorer-research-panel.js',
 'explorer-ui-v102.js','explorer-spatial.js','explorer-temporal.js','tools/v101/explorer-bridge.js','tools/v102/explorer-bridge.js',
]);
const NEW_RUNTIME = new Set(['scientific-palettes.js','research-instrument.css','tools/v103/build-site.cjs']);
const NEW_PREFIXES = ['outputs/V10.3/', 'validation/v10.3/', 'tools/v103/', 'tests/v103'];
// Final source hashes are independently reviewed and pinned only after freeze.
const REVIEWED_SHA256 = Object.freeze({
  "explorer-context.js": "b114d0cd9c7cc9182b2be3c55c478427d46ff893909230bd1a922f926f990f0d",
  "explorer-playback.js": "05e07c6b1befe5319553ff9c103a83835e3d6808dfe51a9a51bc6c0bfa92c605",
  "explorer-research-panel.js": "c402e2cd142faeafbfa63c0e1adcd5db02e11a63d00f4e0b671569525507bf02",
  "explorer-research.js": "05d4b1515fa9f16063d8fb5e1b0b808055a5a0f6fc6af48e22dcbe211177009a",
  "explorer-spatial.js": "f1dc7f5a6175a8ae3259ae2b6d717651dcf110df29c1efcb546c9f29ae2670b2",
  "explorer-temporal.js": "c1df6d5e341c57d812abb3dc8bbb3c951d6f26613b685f060a86cd6db32e1ca7",
  "explorer-ui-v102.js": "f4187cc055c8254d4cbc712fae0770125d9df2558663c4c5e834658f2141f919",
  "findings.html": "74383ec9610f753a135dd3f83cfde14678d13bc0358a127fd20395c10045fbb5",
  "index.html": "9feec6cd5e6edae2ac5bc8df1ffe4a96d719695129350998097973fbd76f61e0",
  "methodology.html": "5ed237d75cb0939dce3373c7d5e6bc78deaa3eb36eab36151157f8f6578e4e5c",
  "research-instrument.css": "ed187713abdcdf3e54c9a4834ddc55f904597229db19e165dc55bb68ac9bbe37",
  "scientific-palettes.js": "60808a9bbe6e8459eced3fedec6413d84c1d15b0835bb6a8364b440366f4ba35",
  "tools/publication/build.cjs": "2abc89ab30d44a8053e9137286a0106dd569a9863beff888b3d062fcbda1fa29",
  "tools/v101/explorer-bridge.js": "497bae0d335be2caa0f558a209a80219d8758215b383105c3352eebf2f60ac85",
  "tools/v102/explorer-bridge.js": "2eeb9946e3c8f8aa9e1ea3950f9a7db82fab6314f16993b352ade2b07e7a2414",
  "tools/v103/build-site.cjs": "71b50da6844a427721a50e470002e9cf309b6194631db321acab49fcb2f835cb"
});
const sha = (b, algorithm = 'sha256') => crypto.createHash(algorithm).update(b).digest('hex');
const blob = b => sha(Buffer.concat([Buffer.from('blob ' + b.length + '\0'), b]), 'sha1');
const git = args => cp.execFileSync('git', args, {cwd: ROOT, maxBuffer: 32 * 1048576});
const historical = file => git(['show', BASE + ':' + file]);
const bytes = file => fs.readFileSync(path.join(ROOT, file));
const source = file => bytes(file).toString();
function exact(label, oldText, newText, details = {}) {
  return {label, ...details, baselineSha256: sha(oldText), currentSha256: sha(newText), identical: oldText === newText};
}
function codeCheck(file, label, select = t => t) {
  return exact(label, select(historical(file).toString()), select(source(file)), {file});
}
function removeOnce(text, addition, label) {
  assert.ok(text.includes(addition), 'Required reviewed addition: ' + label);
  assert.equal(text.indexOf(addition, text.indexOf(addition) + addition.length), -1, 'Unique reviewed addition: ' + label);
  return text.replace(addition, '');
}
function prefixBefore(text, marker) {
  const at = text.indexOf(marker); assert.ok(at >= 0, 'Required source boundary ' + marker);
  return text.slice(0, at);
}
function between(text, start, end) {
  const a = text.indexOf(start), b = text.indexOf(end, a + start.length);
  assert.ok(a >= 0 && b > a, 'Required source boundaries ' + start + ' / ' + end);
  return text.slice(a, b);
}
function embeddedBlocks(text) {
  return Object.fromEntries([...text.matchAll(/<script\b[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/script>/g)].map(m => [m[1], m[2]]));
}
function normalizePage(text,file) {
  text=text.replace('<script src="scientific-palettes.js"></script>','').replace('<link rel="stylesheet" href="research-instrument.css">','').replace(' data-visual-edition="V10.3"','');
  if(file==='index.html')for(const bridge of ['tools/v101/explorer-bridge.js','tools/v102/explorer-bridge.js']){const current=source(bridge).trim(),old=historical(bridge).toString().trim();if(text.includes(current))text=text.replace(current,old);}
  return text;
}
function pageCheck(file){return exact('Entire original '+file+' content except exact asset injections and reviewed bridge copies',historical(file).toString(),normalizePage(source(file),file),{file});}
function run() {
  const startedUtc = new Date().toISOString();
  const tree = git(['ls-tree', '-r', '-z', BASE]).toString().split('\0').filter(Boolean).map(line => {
    const m = line.match(/^(\d+) blob ([a-f0-9]{40})\t([\s\S]+)$/);
    assert.ok(m, 'Baseline regular file expected');
    return {mode: m[1], baselineBlob: m[2], path: m[3]};
  });
  assert.equal(tree.length, 5615, 'Complete merged PR #23 tree');
  const records = tree.map(entry => {
    const file = path.join(ROOT, entry.path), present = fs.existsSync(file) && fs.lstatSync(file).isFile();
    const b = present ? bytes(entry.path) : null;
    const currentMode = present ? (fs.statSync(file).mode & 0o111 ? '100755' : '100644') : null;
    const currentBlob = b ? blob(b) : null;
    const status = !present ? 'missing' : currentBlob === entry.baselineBlob && currentMode === entry.mode ? 'identical' : 'changed';
    return {...entry, currentMode, currentBlob, currentSha256: b ? sha(b) : null, currentBytes: b?.length ?? null, status, allowedPresentationPath: ALLOWED.has(entry.path)};
  });
  const changed = records.filter(r => r.status === 'changed'), missing = records.filter(r => r.status === 'missing');
  const unexpected = changed.filter(r => !ALLOWED.has(r.path));
  const protectedRoots = ['outputs/', 'validation/', 'data/', 'research/', 'methodology/', 'tests/'].map(prefix => {
    const rows = records.filter(r => r.path.startsWith(prefix));
    return {prefix, files: rows.length, identical: rows.filter(r => r.status === 'identical').length, passed: rows.every(r => r.status === 'identical')};
  });
  const protectedCode = [
    ...['index.html','findings.html','methodology.html'].map(pageCheck),
    codeCheck('tools/publication/build.cjs','Original static publication builder except exact presentation adapter import and HTML write call',t=>t.replace("const V103=require('../v103/build-site.cjs');\n",'').replace("p.endsWith('.html')?V103.adaptPage(s,p):s",'s')),
    codeCheck('explorer-context.js','Original context geometry/material lifecycle except reviewed neutral display material colors',t=>t.replace('globalThis.AveryScientificPalettes.states.contextEdge',"'#d3d0c6'").replace('globalThis.AveryScientificPalettes.states.context',"'#e8e6df'").replace("const groundRecord=remember(ground);\n      groundRecord.presentationMaterial=new THREE.MeshBasicMaterial({color:globalThis.AveryScientificPalettes.states.background,side:THREE.DoubleSide,depthWrite:false,toneMapped:false});\n      ground.material=groundRecord.presentationMaterial;",'remember(ground);')),
    codeCheck('explorer-temporal.js','Complete original selected-face daily/annual algorithms, chart data/geometry, recurrence-history validation and forcing legend except exact response color word',t=>t.replace('Cyan curve is the actual modeled index.','Blue curve is the actual modeled index.')),
    codeCheck('explorer-data.js','Complete reference archive loader and calculations'),
    codeCheck('v101-data.js','Complete interactive archive loader and calculations'),
    codeCheck('v102-data.js','Complete annual archive loading, ranking, validation and cache'),
    codeCheck('explorer-help.js','Entire45-definition help catalog, dismiss/focus lifecycle and position algorithm'),
    codeCheck('explorer-candidate-labels.js','Entire numbered candidate anchors, original-face identity and projection'),
    codeCheck('explorer-candidate-labels.css','Entire candidate numbering stylesheet'),
    codeCheck('explorer-playback.js','Complete original discrete playback engine, timing, cache, cancellation and scheduling',t=>prefixBefore(t,' function create(options=')),
    codeCheck('explorer-research.js','Complete original scientific planner, archived39-event sequence, resolver, original fixed scales, category assignments and area statistics',t=>prefixBefore(t,' function create(options)')),
    codeCheck('explorer-spatial.js','Complete archived scientific map computation, signed domains, enhanced0–50 domain, clipping, zeros and classification',t=>prefixBefore(t,' function create(options)')),
    codeCheck('explorer-research-panel.js','Complete original scientific metadata, selected-value preparation, fullprecision interpretations and statistics',t=>prefixBefore(t,' function create(options=')),
    codeCheck('explorer-research-panel.js','Original chart data, axes, geometry, exact raw attributes, selected callback values and parameter matrix',t=>between(t,'  function svgBase(', '  const displaySigned=')),
    codeCheck('explorer-research-panel.js','Original selected-face rendering and fullprecision exact-value attributes',t=>between(t,'  function renderSelection(', '  function update(')),
    codeCheck('explorer-ui-v102.js','Original selected-face scientific evidence, daily histories and validation integration',t=>between(t,'  function uncertaintyEvidence(', '  function renderPlan()')),
    codeCheck('explorer-ui-v102.js','Original full reference-restore function, inputs and research-reset behavior',t=>between(t,'  async function returnReference()', '  function paintInteraction(')),
    codeCheck('explorer-ui-v102.js','Original monitoring-plan JSON/CSV export construction and precision',t=>between(t,'  function exportedPlan()', '  async function loadReference()')),
    codeCheck('explorer-research.js','Original independent research state semantics, mode/source updates and callbacks',t=>between(t,'  function rerender(', '  function renderControls(')),
    codeCheck('explorer-research.js','Original chart seek, matrix selection, archived maps, face selection, plan update and reset/suspension lifecycle',t=>between(t,'  function seekYear(', '  function getSnapshot(')),
    codeCheck('tools/v101/explorer-bridge.js','Original bridge except two exact reviewed display-only RGB replacements',t=>t.replace("color:i?globalThis.AveryScientificPalettes.states.detail:globalThis.AveryScientificPalettes.states.nonAnalytical","color:i?'#b8b9b4':'#e0e0da'").replace('new THREE.Color(globalThis.AveryScientificPalettes.states.structural)',"new THREE.Color('#c4c5c0')")),
    codeCheck('tools/v102/explorer-bridge.js','Original renderer, camera, sizing/DPR, geometry/registration and context prefix',t=>t.split('\n/* V103_DISPLAY_BACKGROUND_START */')[0].trimEnd()),
  ];
  const oldBlocks = embeddedBlocks(historical('index.html').toString()), currentBlocks = embeddedBlocks(source('index.html'));
  const scientificBlocks = ['geomData', 'climateData', 'workerCode'].map(id => {
    assert.equal(typeof oldBlocks[id], 'string', 'Baseline embedded source ' + id);
    assert.equal(typeof currentBlocks[id], 'string', 'Current embedded source ' + id);
    return {...exact('Embedded ' + id, oldBlocks[id], currentBlocks[id]), id, bytes: Buffer.byteLength(currentBlocks[id])};
  });
  const bridge = source('tools/v102/explorer-bridge.js').trim();
  const bridgeSynchronization = {file: 'tools/v102/explorer-bridge.js', embeddedIn: 'index.html', identical: source('index.html').includes(bridge)};
  const spatial = JSON.parse(bytes('avery_spatial_data.json')), ids = new Set(spatial.geometry.triangle_face_ids), areas = spatial.geometry.face_areas;
  const regions = JSON.parse(bytes('outputs/V10.0/monitoring-regions.json')).regions, plan = JSON.parse(bytes('outputs/V10.0/monitoring-plan.json'));
  const manifest = JSON.parse(bytes('outputs/V10.2/animation-frame-manifest.json'));
  const categoryManifest = JSON.parse(bytes('outputs/V10.0/explorer-manifest.json'));
  const originalFacts = {
    faceCount: spatial.metadata.face_count, distinctOriginalFaceIds: ids.size, minimumFaceId: Math.min(...ids), maximumFaceId: Math.max(...ids), originalAreaCount: areas.length,
    originalInputs: Object.fromEntries(Object.entries(spatial.face_data).map(([key,values])=>[key,{length:values.length,sha256:sha(JSON.stringify(values))}])), originalMonitoringSites: spatial.monitoring_sites.length,
    climateDatasets: Object.keys(JSON.parse(currentBlocks.climateData)).length, regions: regions.length, eligibleRegions: regions.filter(r => r.eligible).length,
    candidateFaces: plan.candidates.map(c => c.faceId), referenceCandidateCount: plan.candidates.length, purposeQuotas: plan.purposeQuotas,
    annualFrames: manifest.annualSeries.length, scientificFrameDescriptors: Object.keys(manifest.frames).length, rankPolicy: manifest.rankPolicy,
    configurationAndFrameManifestExact: records.find(r => r.path === 'outputs/V10.2/animation-frame-manifest.json').status === 'identical',
    classificationRules: categoryManifest.categories.map(({code,label,rule}) => ({code,label,rule})),
  };
  const archivedGH=JSON.parse(bytes('outputs/V10.0/engine-reproduction.json')).grasshopper;
  const originalArea=areas.reduce((sum,a)=>sum+a,0),priorityMean=areas.reduce((sum,a,i)=>sum+a*spatial.face_data.monitoring_priority[i],0)/originalArea;
  const grasshopper={scope:'Read-only comparison of preserved archived values and original imported priority values; scientific worker was not re-run.',source:'outputs/V10.0/engine-reproduction.json',configuration:archivedGH.configuration,rows:Object.keys(archivedGH.expected).map(key=>({quantity:key,expected:archivedGH.expected[key],actual:archivedGH.actual[key],absoluteResidual:Math.abs(archivedGH.actual[key]-archivedGH.expected[key])})),tolerance:5e-7,maximumAbsoluteResidual:archivedGH.maximumAbsoluteResidual,sourceFileExact:records.find(r=>r.path==='outputs/V10.0/engine-reproduction.json').status==='identical',originalArea,importedPriorityMean:priorityMean,passed:archivedGH.passed&&archivedGH.maximumAbsoluteResidual<=5e-7&&priorityMean===archivedGH.actual.importedPriorityMean};
  const domainsFile=path.join(ROOT,'validation/v10.3/domains.json'),domainAudit=fs.existsSync(domainsFile)?JSON.parse(fs.readFileSync(domainsFile)):null;
  const baselinePaths = new Set(tree.map(r => r.path));
  const currentPaths = git(['ls-files', '--cached', '--others', '--exclude-standard', '-z']).toString().split('\0').filter(Boolean);
  const newPaths = [...new Set(currentPaths.filter(p => !baselinePaths.has(p)))].filter(p => p !== 'validation/v10.3/review.json');
  const unexpectedNewPaths = newPaths.filter(p => !NEW_RUNTIME.has(p) && !NEW_PREFIXES.some(prefix => p.startsWith(prefix)));
  const runtimePaths = [...new Set([...changed.filter(r => ALLOWED.has(r.path)).map(r => r.path), ...newPaths.filter(p => NEW_RUNTIME.has(p))])].sort();
  const reviewedSources = runtimePaths.map(file => ({path: file, currentSha256: sha(bytes(file)), reviewedSha256: REVIEWED_SHA256[file] || null, reviewed: REVIEWED_SHA256[file] === sha(bytes(file))}));
  const requiredRuntimePresent = ['explorer-context.js','explorer-help.js','explorer-help.css','explorer-candidate-labels.js'].every(file => fs.existsSync(path.join(ROOT, file)));
  const helpCatalog = fs.existsSync(path.join(ROOT, 'explorer-help.js'))
    ? [...source('explorer-help.js').matchAll(/^  (\w+):\{title:'([^']+)'/gm)].map(m => ({key: m[1], title: m[2]})) : [];
  const frozen = process.env.V103_AUDIT_FINAL === '1';
  const report = {
    schemaVersion: 'avery-v10.3-instrument-preservation/1.0', baselineCommit: BASE, baselineDescription: 'Merged PR #23 / V10.2.5 main', startedUtc, finalized: frozen,
    scope: 'Every baseline tracked Git blob and mode is compared. Only reviewed display, palette-adapter and static-injection files may change. Original data/outputs, figures, experiments, tests, spatial JSON, six climate records, scientific code, domains, classification and original-area statistics remain exact. Palette RGB presentation legitimately changes. No simulation, array builder or export is executed. Final changed runtime digests require independent review.',
    baselineFiles: records.length, identicalFiles: records.filter(r => r.status === 'identical').length, changedFiles: changed.map(r => r.path), allowedPresentationPaths: [...ALLOWED],
    missingFiles: missing.map(r => r.path), unexpectedChanges: unexpected.map(r => r.path), protectedRoots, protectedCode, scientificBlocks, bridgeSynchronization, originalFacts, grasshopper, domainAudit:domainAudit?{path:'validation/v10.3/domains.json',sha256:sha(fs.readFileSync(domainsFile)),passed:domainAudit.passed,scientificFramesCompared:domainAudit.scientificFramesCompared,protectedCycleFrames:domainAudit.protectedCycleFrames,totalValueComparisons:domainAudit.totalValueComparisons}:null,
    newPaths, unexpectedNewPaths, requiredRuntimePresent, reviewedSources, helpCatalogCount: helpCatalog.length, helpCatalog, helpKeysPreserved: JSON.stringify(helpCatalog.map(r=>r.key).sort()) === JSON.stringify([...historical('explorer-help.js').toString().matchAll(/^  (\w+):\{title:'([^']+)'/gm)].map(m=>m[1]).sort()), files: records,
    presentationReview: {
      sourceReview: frozen ? 'Changed presentation sources independently reviewed and pinned; final digests match.' : 'Provisional audit. Final runtime source hashes and actual visual/accessibility review pending.',
      paletteBoundary: 'Original pure numerical resolvers remain exact. Explicit applyResult display adapters clone only map config and legend colors; vector/sourceVector/stats retain original values. Domain audit independently compares actual adapted maps to baseline on archived arrays, including all64 original cycles and enhanced/signed archive domains.',
      preservationBoundary: 'All historical outputs, arrays, figures, old tests, geometry, original face IDs, site/candidate anchors and areas remain exact. New CSS and cloned palettes are presentation only. Native tests measure actual rendering separately.',
      validationBoundary: 'This audit runs no simulation, worker, scientific array builder, playback, browser or export. Grasshopper targets and historical validation evidence are preserved without launching a new scientific campaign. Native selected-face interaction may call unchanged daily-history code.',
    },
  };
  report.passed = grasshopper.passed && domainAudit?.passed && domainAudit.protectedCycleFrames===64 && report.helpKeysPreserved && helpCatalog.length === 45 && missing.length === 0 && unexpected.length === 0 && unexpectedNewPaths.length === 0 && protectedRoots.every(r => r.passed) && protectedCode.every(r => r.identical) && scientificBlocks.every(r => r.identical) && bridgeSynchronization.identical &&
    originalFacts.faceCount === 29468 && ids.size === 29468 && Math.min(...ids) === 0 && Math.max(...ids) === 29467 && areas.length === 29468 && originalFacts.climateDatasets === 6 && regions.length === 1136 && originalFacts.eligibleRegions === 626 &&
    JSON.stringify(originalFacts.candidateFaces) === JSON.stringify([14474,14907,23094,14936,22904,20119]) && manifest.annualSeries.length === 21 && Object.keys(manifest.frames).length === 83 && (!frozen || requiredRuntimePresent && reviewedSources.every(r => r.reviewed));
  report.finishedUtc = new Date().toISOString();
  fs.mkdirSync(path.dirname(OUT), {recursive: true});
  fs.writeFileSync(OUT, JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({baselineFiles: report.baselineFiles, identicalFiles: report.identicalFiles, changedFiles: report.changedFiles, unexpectedChanges: report.unexpectedChanges, unexpectedNewPaths, protectedCode: protectedCode.map(r => ({label: r.label, identical: r.identical})), finalized: frozen, passed: report.passed}));
  assert.ok(report.passed, 'V10.3 preservation failed; inspect validation/v10.3/review.json');
  return report;
}
if (require.main === module) run();
module.exports = {run};
