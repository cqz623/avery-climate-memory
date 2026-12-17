#!/usr/bin/env node
'use strict';
// Static read-only scientific preservation review against merged PR #21.
// No simulation, array builder, engine, browser, or exporter is executed.
// The sole generated file is validation/v10.2.4/review.json.
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const ROOT = path.resolve(__dirname, '../..');
const BASE = 'c54ae1476b7d8b4c22225571a0dda9d2467c21ed';
const OUT = path.join(ROOT, 'validation/v10.2.4/review.json');
const ALLOWED = new Set([
  'index.html', 'tools/v102/explorer-bridge.js', 'tools/v102/build-site.cjs',
  'explorer-playback.js', 'explorer-playback.css', 'explorer-research.js',
  'explorer-research-panel.js', 'explorer-research-panel.css', 'explorer-ui-v102.js',
  'explorer-v102.css', 'explorer-context.js', 'explorer-help.js', 'explorer-help.css',
]);
const NEW_RUNTIME = new Set(['explorer-candidate-labels.js','explorer-candidate-labels.css']);
const NEW_PREFIXES = ['outputs/V10.2.4/', 'validation/v10.2.4/', 'tools/v1024/', 'tests/v1024'];
// Only the reviewer may populate final digests after inspecting the complete diff.
// Provisional runs deliberately do not claim that source review is final.
const REVIEWED_SHA256 = Object.freeze({
  'explorer-candidate-labels.css': '566c96e386b4b23dbf30e8651b84a3139009e8c3bd1f3f1ab81330f3c8fd1578',
  'explorer-candidate-labels.js': '9be52322058e75611b1ea1d73ca8c77af1948fead3f1241b52d1a2fd2f51e131',
  'explorer-context.js': '63f7c0b3783868e4a4d6efcca5c541a3c6bce1c46bc654048fb4a08e39682dd1',
  'explorer-help.js': 'd1de2f754bef622d4b17750721ead266829d7619398ed308741a11fa7c0d6a70',
  'explorer-playback.js': 'e82e32750efdff56c3f37f6c9ba2d9327e3e438d472155b626d11ca783b60366',
  'explorer-research-panel.css': '8434c7e6ad6d6e35caffb71a12165de2f8d4962cfbae34a098a6edca57c94686',
  'explorer-research-panel.js': 'f1f351ce79d697c746bbf5bbca6029c4930e7e9156e0c12cee3abd5351954d65',
  'explorer-research.js': 'd967d96c490a61b8892f12771c77ed4c7cb00257b4442bdce39619c71f22c478',
  'explorer-ui-v102.js': '1fa3b5ca2f8b4d6ebd4fc2d3da40faef6e66c3b581b4b27f360f6bfd44e14d47',
  'explorer-v102.css': '1a898ab176225738e47db7358d566808bf05b74b661f68bd9ef512b49354c0aa',
  'index.html': '019b889081fc9f938589d7aeed5990aae89b481e64c456d6103b5c8ec3306761',
  'tools/v102/build-site.cjs': '1058e23dda3e75aee4b1616fd79341346455100a77dcaaf5f72d9eafe1f8b06f',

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
function withoutNewTags(text) {
  for (const tag of ['<link rel="stylesheet" href="explorer-candidate-labels.css">','<script src="explorer-candidate-labels.js"></script>']) {
    if (text.includes(tag)) text = removeOnce(text, tag, tag);
  }
  return text;
}
function documentOutsidePresentation(text) {
  const oldBridge = historical('tools/v102/explorer-bridge.js').toString().trim();
  const currentBridge = source('tools/v102/explorer-bridge.js').trim();
  return withoutNewTags(removeOnce(text, text.includes(currentBridge) ? currentBridge : oldBridge, 'complete embedded bridge'));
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
  assert.equal(tree.length, 4967, 'Complete merged PR #21 tree');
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
    codeCheck('explorer-context.js', 'Complete existing surroundings presentation, geometry reuse and Advanced restoration outside two neutral material colors', t => t.replace("color: '#d3d0c6'", "color: '#cbc8bf'").replace("color: '#e8e6df'", "color: '#dfddd6'")),
    codeCheck('tools/v102/build-site.cjs', 'Original static site builder outside two new candidate-label asset tags', withoutNewTags),
    codeCheck('tools/v102/explorer-bridge.js', 'Complete original scientific/renderer/viewport/context bridge'),
    codeCheck('v102-data.js', 'Complete original archive loading, array validation, rank, cache and scientific data module'),
    codeCheck('explorer-help.js', 'Complete original catalog of45 concise contextual definitions', t => prefixBefore(t, ' function create(doc=')),
    codeCheck('explorer-research.js', 'Complete original sequence planner including archived39-event tour, map resolver, scales, assignments and original-area statistics', t => prefixBefore(t, ' function create(options)')),
    codeCheck('explorer-research-panel.js', 'Complete original research metadata, scientific preparation, full-precision interpretation and statistics prefix', t => prefixBefore(t, ' function create(options=')),
    codeCheck('explorer-research-panel.js', 'Original selected-face lookup, exact values, categories and valid/wet-day evidence', t => between(t, ' function selectedValue(', ' function prepare(')),
    codeCheck('explorer-research-panel.js', 'Original response preparation uses existing descriptors, data, statistics and classifications', t => between(t, ' function prepare(', ' function scientificCategoryPercent(')),
    codeCheck('explorer-research-panel.js', 'Original scientific category-area aggregation', t => between(t, ' function scientificCategoryPercent(', ' function responseAnnotation(')),
    codeCheck('explorer-research-panel.js', 'Original monitoring transition statistics', t => between(t, ' function monitoringTransitions(', ' function currentInterpretation(')),
    codeCheck('explorer-research-panel.js', 'Original full-precision interpretation and caveat helpers', t => between(t, ' function responseAnnotation(', ' function create(options=')),
    codeCheck('explorer-ui-v102.js', 'Original detailed face evidence, history, selection and field-verification integration outside one label-highlight reset', t => between(t, '  function uncertaintyEvidence(', '  function renderPlan()').replace('    candidateLabels.update({selectedFace:null});\n', '')),
    codeCheck('tools/v102/explorer-bridge.js', 'Original scientific frame painting, transitions, camera fitting and geometry display registration', t => between(t, ' function stableDomain(', ' function setCandidateVisibility(')),
    codeCheck('explorer-ui-v102.js', 'Original monitoring-plan export metadata, precision, JSON and CSV construction', t => between(t, '  function exportedPlan()', '  async function loadReference()')),
    codeCheck('index.html', 'Complete original document, original scientific application, geometry registration, Advanced, findings and methodology outside mirrored display bridge', documentOutsidePresentation),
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
  const newPaths = [...new Set(currentPaths.filter(p => !baselinePaths.has(p)))].filter(p => p !== 'validation/v10.2.4/review.json');
  const unexpectedNewPaths = newPaths.filter(p => !NEW_RUNTIME.has(p) && !NEW_PREFIXES.some(prefix => p.startsWith(prefix)));
  const runtimePaths = [...new Set([...changed.filter(r => ALLOWED.has(r.path)).map(r => r.path), ...newPaths.filter(p => NEW_RUNTIME.has(p))])].sort();
  const reviewedSources = runtimePaths.map(file => ({path: file, currentSha256: sha(bytes(file)), reviewedSha256: REVIEWED_SHA256[file] || null, reviewed: REVIEWED_SHA256[file] === sha(bytes(file))}));
  const requiredRuntimePresent = ['explorer-context.js','explorer-help.js','explorer-help.css'].every(file => fs.existsSync(path.join(ROOT, file)));
  const helpCatalog = fs.existsSync(path.join(ROOT, 'explorer-help.js'))
    ? [...source('explorer-help.js').matchAll(/^  (\w+):\{title:'([^']+)'/gm)].map(m => ({key: m[1], title: m[2]})) : [];
  const frozen = process.env.V1024_AUDIT_FINAL === '1';
  const report = {
    schemaVersion: 'avery-v10.2.4-clarity-preservation/1.0', baselineCommit: BASE, baselineDescription: 'Merged PR #21 / V10.2.3 main', startedUtc, finalized: frozen,
    scope: 'Every baseline tracked Git blob and mode is compared. Only explicitly reviewed visual, narrative and playback integration files may change. Original archives, arrays, experiments, figures, tests, spatial JSON, climate records, embedded scientific code, original map resolution and original-area statistics remain exact. No simulation or array builder is executed by this audit. Final changed runtime digests require independent review.',
    baselineFiles: records.length, identicalFiles: records.filter(r => r.status === 'identical').length, changedFiles: changed.map(r => r.path), allowedPresentationPaths: [...ALLOWED],
    missingFiles: missing.map(r => r.path), unexpectedChanges: unexpected.map(r => r.path), protectedRoots, protectedCode, scientificBlocks, bridgeSynchronization, originalFacts,
    newPaths, unexpectedNewPaths, requiredRuntimePresent, reviewedSources, helpCatalogCount: helpCatalog.length, helpCatalog, helpKeysPreserved: JSON.stringify(helpCatalog.map(r=>r.key).sort()) === JSON.stringify([...historical('explorer-help.js').toString().matchAll(/^  (\w+):\{title:'([^']+)'/gm)].map(m=>m[1]).sort()), files: records,
    presentationReview: {
      sourceReview: frozen ? 'All changed visual/playback sources and both new candidate-label assets independently reviewed and pinned; every final digest must match.' : 'Scientific boundaries and current visual/playback source diffs reviewed; final source freeze and digest pins are pending.',
      playback: 'The engine adds explicit repeatable autoplay after the first valid commit while retaining reduced-motion guards, request tokens, cache abort/eviction and local finish/loop/restart/seek behavior. Primary controller entry and source/axis selection use only the unchanged individual source planner; global tour actions are omitted from the primary DOM. Archived tour planning and engine APIs remain available for original evidence compatibility.',
      presentation: 'Questions and short explanations use the committed frame context. A consistent purpose graphic across all five decision stages and preservation of both open and explicitly closed disclosure states prevent automatic stage-induced expansion. Primary numbers are rounded only at rendering, with full raw values retained in attributes, titles, existing detailed face evidence and unchanged exports. Absolute/rank/change and comparison scales, palettes, categorical assignments, statistics and scientific helpers remain unchanged. Time2036 uses its existing annual absolute response, with no fabricated pooled comparison. The manual parameter matrix remains a single paused actual cell instead of a competing nine-frame primary sequence.',
      context: 'Only two neutral display material color literals change. Existing positions, indices, edges, transforms, draw order, depth policy, picking exclusion and Advanced restoration are otherwise byte-exact. No environment or Avery geometry is invented, scaled or moved.',
      candidateLabels: 'A new bounded DOM/SVG annotation layer projects existing original face anchors through the existing bridge, uses existing category colors and original candidate ordering, and applies only screen-space label offsets and leaders. It never receives or mutates scientific vectors or geometry. Partial updates retain the existing plan/visibility; removed nodes, animation frames and lifecycle listeners are cleaned up. Original WebGL candidate locations are unchanged; their display colors now follow the original purpose categories.',
      help: 'All45 original explanation definitions and interaction/placement behavior remain unchanged. Only wetting/drying help anchors follow the two visible axis tabs.',
      assets: 'Generated index and reproducible static builder differ only by one candidate-label stylesheet tag and one script tag. The entire original bridge, original HTML scientific application, embedded data and worker are unchanged.',
      validationBoundary: 'This static source audit executes no simulation or playback and makes no claim about browser geometry, accessibility, visual readability or runtime results. Native browser evidence is separate. Previously recorded Grasshopper checks and their tolerance code are preserved, not re-simulated for this presentation refinement.',
    },
  };
  report.passed = report.helpKeysPreserved && helpCatalog.length === 45 && missing.length === 0 && unexpected.length === 0 && unexpectedNewPaths.length === 0 && protectedRoots.every(r => r.passed) && protectedCode.every(r => r.identical) && scientificBlocks.every(r => r.identical) && bridgeSynchronization.identical &&
    originalFacts.faceCount === 29468 && ids.size === 29468 && Math.min(...ids) === 0 && Math.max(...ids) === 29467 && areas.length === 29468 && originalFacts.climateDatasets === 6 && regions.length === 1136 && originalFacts.eligibleRegions === 626 &&
    JSON.stringify(originalFacts.candidateFaces) === JSON.stringify([14474,14907,23094,14936,22904,20119]) && manifest.annualSeries.length === 21 && Object.keys(manifest.frames).length === 83 && (!frozen || requiredRuntimePresent && reviewedSources.every(r => r.reviewed));
  report.finishedUtc = new Date().toISOString();
  fs.mkdirSync(path.dirname(OUT), {recursive: true});
  fs.writeFileSync(OUT, JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({baselineFiles: report.baselineFiles, identicalFiles: report.identicalFiles, changedFiles: report.changedFiles, unexpectedChanges: report.unexpectedChanges, unexpectedNewPaths, protectedCode: protectedCode.map(r => ({label: r.label, identical: r.identical})), finalized: frozen, passed: report.passed}));
  assert.ok(report.passed, 'V10.2.4 preservation failed; inspect validation/v10.2.4/review.json');
  return report;
}
if (require.main === module) run();
module.exports = {run};
