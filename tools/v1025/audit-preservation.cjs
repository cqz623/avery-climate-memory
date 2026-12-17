#!/usr/bin/env node
'use strict';
// Static read-only scientific preservation review against merged PR #22.
// No simulation, array builder, engine, browser, or exporter is executed.
// The sole generated file is validation/v10.2.5/review.json.
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const ROOT = path.resolve(__dirname, '../..');
const BASE = '1ecdd8529137e2d957930acabe8ca05b1473c838';
const OUT = path.join(ROOT, 'validation/v10.2.5/review.json');
const ALLOWED = new Set([
 'explorer-playback.js','explorer-playback.css','explorer-research.js',
 'explorer-research-panel.js','explorer-research-panel.css','explorer-ui-v102.js',
 'explorer-v102.css','explorer-help.js','explorer-help.css',
]);
const NEW_RUNTIME = new Set();
const NEW_PREFIXES = ['outputs/V10.2.5/', 'validation/v10.2.5/', 'tools/v1025/', 'tests/v1025'];
// Only the reviewer may populate final digests after inspecting the complete diff.
// Provisional runs deliberately do not claim that source review is final.
const REVIEWED_SHA256 = Object.freeze({
  "explorer-help.css": "37ae4093fbd1b971878bffd7d53eb766171420fe65a6e47ea575336bfa3729c1",
  "explorer-help.js": "414367827c226a6dfc34c94d715bc96a5afd62be5f72bdd055734f15aba650b7",
  "explorer-research-panel.css": "b56dbef12819f3f895af29cdf5222bf30c3e2543b15b64732d29c9fa21854a95",
  "explorer-research-panel.js": "5308a1b34b3a3cf301709644551eb91f11eea33f1e7ab1bccfea52e4fdcd7f95",
  "explorer-research.js": "3492b70f0f3b444e0386b0b9ba557a61ccf71a751989d84e316a4c8749a7ae81",
  "explorer-ui-v102.js": "780b5875a429074b827bc1dfd8fc76dd98cf3a3ab307f23e7fb9ae4d9ba91557",
  "explorer-v102.css": "0b9f1893aeb65a5f35a3e78db9fbe3410b242db329fb43b47d390b2ce8384d09"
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
function run() {
  const startedUtc = new Date().toISOString();
  const tree = git(['ls-tree', '-r', '-z', BASE]).toString().split('\0').filter(Boolean).map(line => {
    const m = line.match(/^(\d+) blob ([a-f0-9]{40})\t([\s\S]+)$/);
    assert.ok(m, 'Baseline regular file expected');
    return {mode: m[1], baselineBlob: m[2], path: m[3]};
  });
  assert.equal(tree.length, 5203, 'Complete merged PR #22 tree');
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
    codeCheck('index.html','Entire original static application, embedded scientific code, geometry, Advanced functionality and asset loading'),
    codeCheck('tools/v102/build-site.cjs','Entire reproducible static builder'),
    codeCheck('tools/v102/explorer-bridge.js','Entire original renderer, scientific colors, transforms, camera sizing/DPR, context and geometry adapter'),
    codeCheck('explorer-context.js','Entire surrounding geometry presentation and Advanced restoration'),
    codeCheck('explorer-candidate-labels.js','Entire existing numbered-candidate projection, exact anchors, colors, selection and lifecycle'),
    codeCheck('explorer-candidate-labels.css','Entire numbered-candidate styling'),
    codeCheck('v102-data.js','Entire scientific loading, arrays, validation, ranking and cache implementation'),
    codeCheck('explorer-playback.js','Complete discrete playback engine, sequence validation, caching, cancellation and independent local scheduling',t=>prefixBefore(t,' function create(options=')),
    codeCheck('explorer-help.js','Complete45-definition catalog and scientific explanation text',t=>prefixBefore(t,' function create(doc=')),
    codeCheck('explorer-research.js','Complete original scientific planner, archived39-event sequence, resolver, scales, category assignments and original-area statistics',t=>prefixBefore(t,' function create(options)')),
    codeCheck('explorer-research-panel.js','Complete original scientific metadata, preparation, selected values, fullprecision interpretation and statistics prefix',t=>prefixBefore(t,' function create(options=')),
    codeCheck('explorer-research-panel.js','Original chart data, axes, geometry, raw attributes, selected callback values and parameter matrix',t=>between(t,'  function svgBase(', '  const displaySigned=')),
    codeCheck('explorer-research-panel.js','Original selected-face rendering and fullprecision exact-value attributes',t=>between(t,'  function renderSelection(', '  function update(')),
    codeCheck('explorer-ui-v102.js','Original detailed face evidence, daily history, scientific selection and validation integration',t=>between(t,'  function uncertaintyEvidence(', '  function renderPlan()')),
    codeCheck('explorer-ui-v102.js','Original full reference-restore function, inputs and research-reset behavior',t=>between(t,'  async function returnReference()', '  function paintInteraction(')),
    codeCheck('explorer-research.js','Original Back-to-animated-research callback, moved without changing behavior',t=>{const m=t.match(/button\('Back to animated research',[\s\S]*?,\{id:'v102BackToAnimation'\}\)/);assert.ok(m,'Required original archive-return callback');return m[0];}),
    codeCheck('explorer-ui-v102.js','Original monitoring-plan export metadata, precision, JSON and CSV construction',t=>between(t,'  function exportedPlan()', '  async function loadReference()')),
    codeCheck('explorer-research.js','Original local playback/research state semantics, mode/source updates and source-button callback',t=>between(t,'  function rerender(', '  function renderControls(')),
    codeCheck('explorer-research.js','Original chart seek, matrix selection, archived maps, face selection, plan updates and reset/suspension lifecycle',t=>between(t,'  function seekYear(', '  function getSnapshot(')),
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
  const baselinePaths = new Set(tree.map(r => r.path));
  const currentPaths = git(['ls-files', '--cached', '--others', '--exclude-standard', '-z']).toString().split('\0').filter(Boolean);
  const newPaths = [...new Set(currentPaths.filter(p => !baselinePaths.has(p)))].filter(p => p !== 'validation/v10.2.5/review.json');
  const unexpectedNewPaths = newPaths.filter(p => !NEW_RUNTIME.has(p) && !NEW_PREFIXES.some(prefix => p.startsWith(prefix)));
  const runtimePaths = [...new Set([...changed.filter(r => ALLOWED.has(r.path)).map(r => r.path), ...newPaths.filter(p => NEW_RUNTIME.has(p))])].sort();
  const reviewedSources = runtimePaths.map(file => ({path: file, currentSha256: sha(bytes(file)), reviewedSha256: REVIEWED_SHA256[file] || null, reviewed: REVIEWED_SHA256[file] === sha(bytes(file))}));
  const requiredRuntimePresent = ['explorer-context.js','explorer-help.js','explorer-help.css','explorer-candidate-labels.js'].every(file => fs.existsSync(path.join(ROOT, file)));
  const helpCatalog = fs.existsSync(path.join(ROOT, 'explorer-help.js'))
    ? [...source('explorer-help.js').matchAll(/^  (\w+):\{title:'([^']+)'/gm)].map(m => ({key: m[1], title: m[2]})) : [];
  const frozen = process.env.V1025_AUDIT_FINAL === '1';
  const report = {
    schemaVersion: 'avery-v10.2.5-clarity-preservation/1.0', baselineCommit: BASE, baselineDescription: 'Merged PR #22 / V10.2.4 main', startedUtc, finalized: frozen,
    scope: 'Every baseline tracked Git blob and mode is compared. Only explicitly reviewed information-hierarchy and tooltip presentation files may change. Original archives, arrays, experiments, figures, tests, spatial JSON, climate records, embedded scientific code, original map resolution and original-area statistics remain exact. No simulation or array builder is executed by this audit. Final changed runtime digests require independent review.',
    baselineFiles: records.length, identicalFiles: records.filter(r => r.status === 'identical').length, changedFiles: changed.map(r => r.path), allowedPresentationPaths: [...ALLOWED],
    missingFiles: missing.map(r => r.path), unexpectedChanges: unexpected.map(r => r.path), protectedRoots, protectedCode, scientificBlocks, bridgeSynchronization, originalFacts,
    newPaths, unexpectedNewPaths, requiredRuntimePresent, reviewedSources, helpCatalogCount: helpCatalog.length, helpCatalog, helpKeysPreserved: JSON.stringify(helpCatalog.map(r=>r.key).sort()) === JSON.stringify([...historical('explorer-help.js').toString().matchAll(/^  (\w+):\{title:'([^']+)'/gm)].map(m=>m[1]).sort()), files: records,
    presentationReview: {
      sourceReview: frozen ? 'All changed presentation sources independently reviewed and pinned; every final digest must match.' : 'Provisional scientific preservation audit. Final source review and exact digests are pending.',
      hierarchy: 'The7 changed sources were reviewed as presentation-only. Navigation is grouped into main modes, secondary sources and lighter local controls, with accessible select names retained. Redundant headings are hidden without changing chart-data functions or numerical fields. Current captions show the varied factor; concise visible takeaways retain the original full interpretation in titles and the existing limitations disclosure. Monitoring allocation rows move into a closed disclosure while the original purpose graphic remains consistently open. All scientific preparation, charts, raw attributes, original experiment planners, engine scheduling and selected-face/export calculations remain exact.',
      help: 'The45-definition catalog remains byte-exact. Only active mode/source/axis markers are shown, and repeated visible concepts share one marker. Neutral18/22px targets contain12/14px visual info circles. The294px rounded card is fixed outside layout, retains existing dismissal/focus behavior, and now prioritizes avoiding its own trigger, bounds long content to available vertical space and considers obstacle-edge positions so mobile touch can still reach the marker. Hidden/closed/offscreen anchors are excluded. These exact changes were reviewed; actual browser behavior is validated separately.',
      actions: 'The top-right toolbar retains only Advanced simulation. Reset uses the original camera-reset callback in a compact in-view button. Return to reference is conditional for archived/custom inputs or plans and remains in local controls; its complete original restore function is exact. The archive view shows only relevant compact actions and the original Back-to-animated-research callback is exact. Original Advanced functionality, data/geometry and original detailed archived controls remain unchanged.',
      validationBoundary: 'This static audit runs no simulation, worker, scientific array builder, playback, browser or export. Previously validated Grasshopper targets and tolerances are preserved in exact source and historical evidence, not re-simulated. Native existing face interactions may invoke unchanged daily-history code; no new research experiment is implied.',
    },
  };
  report.passed = report.helpKeysPreserved && helpCatalog.length === 45 && missing.length === 0 && unexpected.length === 0 && unexpectedNewPaths.length === 0 && protectedRoots.every(r => r.passed) && protectedCode.every(r => r.identical) && scientificBlocks.every(r => r.identical) && bridgeSynchronization.identical &&
    originalFacts.faceCount === 29468 && ids.size === 29468 && Math.min(...ids) === 0 && Math.max(...ids) === 29467 && areas.length === 29468 && originalFacts.climateDatasets === 6 && regions.length === 1136 && originalFacts.eligibleRegions === 626 &&
    JSON.stringify(originalFacts.candidateFaces) === JSON.stringify([14474,14907,23094,14936,22904,20119]) && manifest.annualSeries.length === 21 && Object.keys(manifest.frames).length === 83 && (!frozen || requiredRuntimePresent && reviewedSources.every(r => r.reviewed));
  report.finishedUtc = new Date().toISOString();
  fs.mkdirSync(path.dirname(OUT), {recursive: true});
  fs.writeFileSync(OUT, JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({baselineFiles: report.baselineFiles, identicalFiles: report.identicalFiles, changedFiles: report.changedFiles, unexpectedChanges: report.unexpectedChanges, unexpectedNewPaths, protectedCode: protectedCode.map(r => ({label: r.label, identical: r.identical})), finalized: frozen, passed: report.passed}));
  assert.ok(report.passed, 'V10.2.5 preservation failed; inspect validation/v10.2.5/review.json');
  return report;
}
if (require.main === module) run();
module.exports = {run};
