#!/usr/bin/env node
'use strict';
// Static read-only scientific preservation review against merged PR #20.
// No simulation, array builder, engine, browser, or exporter is executed.
// The sole generated file is validation/v10.2.3/review.json.
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const ROOT = path.resolve(__dirname, '../..');
const BASE = 'cc592b59b9396748103f32af51a4f9918a9d813a';
const OUT = path.join(ROOT, 'validation/v10.2.3/review.json');
const ALLOWED = new Set(['index.html', 'tools/v102/build-site.cjs', 'tools/v102/explorer-bridge.js']);
const NEW_RUNTIME = new Set(['explorer-context.js', 'explorer-help.js', 'explorer-help.css']);
const NEW_PREFIXES = ['outputs/V10.2.3/', 'validation/v10.2.3/', 'tools/v1023/', 'tests/v1023'];
// Populated only after the final independent source review. Any later runtime
// change invalidates the final audit and requires the source to be reviewed again.
const REVIEWED_SHA256 = Object.freeze({
  'explorer-context.js': 'b0e634ae54580303fd686093bae0a8f789e3b5b76a180193bcfd589ef6f8ee5d',
  'explorer-help.css': '24e497c22dccbb86062b3d37cbbb83bce7f7083f73c4af2a5873a7466cd55f8d',
  'explorer-help.js': '11e608cfa25e6710b7468858689a07a5d2081aa97390ae774885b6b5904f41fb',
  'index.html': '73bcefc521177ba2f1bea0e3cfe521df12ccd5f9dbbba9655cab7d22df8139c8',
  'tools/v102/build-site.cjs': '8344406c43976e38732610c871236186fe3ea6112d2a84f0c2c76af7fbb9c98b',
  'tools/v102/explorer-bridge.js': 'cc5ff97d2cbe8514ff9c6a7c785d961214ba62e4c73a06fe42510f52b9bc124b',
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
function originalBridge(text) {
  const baseline = historical('tools/v102/explorer-bridge.js').toString();
  assert.ok(text.startsWith(baseline), 'Every original bridge byte must remain an exact prefix');
  const added = text.slice(baseline.length);
  if (added) {
    assert.ok(added.includes('/* V1023_SURROUNDING_CONTEXT_START */'), 'Marked display-only bridge addition');
    assert.ok(added.includes('/* V1023_SURROUNDING_CONTEXT_END */'), 'Closed display-only bridge addition');
  }
  return text.slice(0, baseline.length);
}
function withoutAssetTags(text) {
  for (const tag of [
    '<link rel="stylesheet" href="explorer-help.css">',
    '<script src="explorer-context.js"></script>',
    '<script src="explorer-help.js"></script>',
  ]) if (text.includes(tag)) text = removeOnce(text, tag, tag);
  return text;
}
function documentOutsidePresentation(text) {
  const oldBridge = historical('tools/v102/explorer-bridge.js').toString().trim();
  const currentBridge = source('tools/v102/explorer-bridge.js').trim();
  const embedded = text.includes(currentBridge) ? currentBridge : oldBridge;
  return withoutAssetTags(removeOnce(text, embedded, 'complete embedded bridge'));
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
  assert.equal(tree.length, 4797, 'Complete merged PR #20 tree');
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
    codeCheck('explorer-playback.js', 'Entire playback engine, frame lifecycle, ordering, cache, preload, timing, tour, speed, loop, accessibility and reduced motion'),
    codeCheck('explorer-research.js', 'Entire map resolver, scales, classifications, experiment and sequence planning, committed frames and scientific synchronization'),
    codeCheck('v102-data.js', 'Entire scientific data loading, validation, frame computation, rank and annual-array module'),
    codeCheck('explorer-research-panel.js', 'Entire research interpretation, chart values and callbacks, scientific facts, evidence formatting, selected-face values and category logic'),
    codeCheck('explorer-ui-v102.js', 'Entire UI integration, scientific scope, selected-location evidence, monitoring-plan editing, exports and Advanced Simulation transitions'),
    codeCheck('tools/v102/explorer-bridge.js', 'Every original rendering, color interpolation, synchronization, camera fit, geometry registration and lifecycle byte', originalBridge),
    codeCheck('tools/v102/build-site.cjs', 'Entire reproducible static builder outside three exact new display-module asset tags', withoutAssetTags),
    codeCheck('index.html', 'Entire original document, scientific application and Advanced Simulation outside exact new asset tags and separately verified embedded bridge', documentOutsidePresentation),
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
    climateDatasets: Object.keys(JSON.parse(currentBlocks.climateData)).length, regions: regions.length, eligibleRegions: regions.filter(r => r.eligible).length,
    candidateFaces: plan.candidates.map(c => c.faceId), referenceCandidateCount: plan.candidates.length, purposeQuotas: plan.purposeQuotas,
    annualFrames: manifest.annualSeries.length, scientificFrameDescriptors: Object.keys(manifest.frames).length, rankPolicy: manifest.rankPolicy,
    configurationAndFrameManifestExact: records.find(r => r.path === 'outputs/V10.2/animation-frame-manifest.json').status === 'identical',
    classificationRules: categoryManifest.categories.map(({code,label,rule}) => ({code,label,rule})),
  };
  const baselinePaths = new Set(tree.map(r => r.path));
  const currentPaths = git(['ls-files', '--cached', '--others', '--exclude-standard', '-z']).toString().split('\0').filter(Boolean);
  const newPaths = [...new Set(currentPaths.filter(p => !baselinePaths.has(p)))].filter(p => p !== 'validation/v10.2.3/review.json');
  const unexpectedNewPaths = newPaths.filter(p => !NEW_RUNTIME.has(p) && !NEW_PREFIXES.some(prefix => p.startsWith(prefix)));
  const runtimePaths = [...new Set([...changed.filter(r => ALLOWED.has(r.path)).map(r => r.path), ...newPaths.filter(p => NEW_RUNTIME.has(p))])].sort();
  const reviewedSources = runtimePaths.map(file => ({path: file, currentSha256: sha(bytes(file)), reviewedSha256: REVIEWED_SHA256[file] || null, reviewed: REVIEWED_SHA256[file] === sha(bytes(file))}));
  const requiredRuntimePresent = [...NEW_RUNTIME].every(file => fs.existsSync(path.join(ROOT, file)));
  const helpCatalog = fs.existsSync(path.join(ROOT, 'explorer-help.js'))
    ? [...source('explorer-help.js').matchAll(/^  (\w+):\{title:'([^']+)'/gm)].map(m => ({key: m[1], title: m[2]})) : [];
  const frozen = process.env.V1023_AUDIT_FINAL === '1';
  const report = {
    schemaVersion: 'avery-v10.2.3-clarity-preservation/1.0', baselineCommit: BASE, baselineDescription: 'Merged PR #20 / V10.2.2 main', startedUtc, finalized: frozen,
    scope: 'Every baseline tracked Git blob and file mode is compared. Only the document, three display asset tags in the reproducible static builder, and an appended bridge adapter may differ; all original bridge bytes remain exact. New display modules are separately reviewed and pinned. Scientific engines are verified statically without executing simulations.',
    baselineFiles: records.length, identicalFiles: records.filter(r => r.status === 'identical').length, changedFiles: changed.map(r => r.path), allowedPresentationPaths: [...ALLOWED],
    missingFiles: missing.map(r => r.path), unexpectedChanges: unexpected.map(r => r.path), protectedRoots, protectedCode, scientificBlocks, bridgeSynchronization, originalFacts,
    newPaths, unexpectedNewPaths, requiredRuntimePresent, reviewedSources, helpCatalogCount: helpCatalog.length, helpCatalog, files: records,
    presentationReview: {
      sourceReview: frozen ? 'All six changed or new runtime/build sources independently reviewed; exact complete-source digests are pinned in the audit.' : 'Provisional independent source review completed; final source freeze and digest pins are pending.',
      help: 'The help module creates its own fixed body-level annotation layer. It reads existing DOM values, labels and bounds to place markers; it does not write scientific state, call research or simulation methods, or replace chart/control nodes. The visibility predicate requires both Range and actual element bounds, rejects hidden or non-displayed ancestors, and excludes closed-details descendants except those within the direct summary, preventing orphan markers from stale Chrome Range bounds. Popover content is plain text and hidden by default; marker hover, focus and click reveal it, and leave, blur, Escape or outside pointer dismiss it. Placement penalizes overlap with controls, charts, the monitoring decision diagram and parameter matrix. The layer is hidden outside Explore. The CSS is scoped to the new annotation classes.',
      context: 'The new module receives only the existing THREE surroundings and ground plus workspace/compatibility predicates. It reuses the original context mesh, edges and transforms, changes only their presentation material, draw order, visibility and raycast behavior, and restores saved material/order/raycast properties outside Explore. It receives no Avery mesh, face values, analytical arrays or scientific configuration.',
      bridge: 'The entire original bridge is an exact prefix. An independently marked appended IIFE calls the original layer updater before synchronizing display context, listens for layer/workspace changes, exposes only a context diagnostic snapshot, and cleans up on pagehide. Existing context/ground objects are constructed once before the IIFE and are not replaced by later spatial loads.',
      assets: 'The reproducible builder adds exactly one help stylesheet and two new script tags. The generated document embeds the entire matching bridge including its appended adapter. Original static builder logic, module order, analytical application and Advanced Simulation remain byte-exact after removing these exact additions.',
      scientificCopyReview: 'All 45 help entries reviewed. Persistence/Absolute identify an uncalibrated dimensionless modeled wet-day indicator rather than measured moisture or deterioration probability. Cross-model/scenario entries retain own-experiment normalization and scenario variability without causal emissions claims. Rank explains original-area weighting, ties and separate zero. Nominal per-face direction classes are explained separately from the mixed-direction area-share statistic. The archived 2046 nine-condition mean-face-range finding is correctly distinguished as the original-area-weighted mean of per-face maximum-minus-minimum ranges, not a range of building-wide means or a confidence interval. Monitoring purposes distinguish high/stable, high/unstable, low/unstable and low/stable positive-exposure evidence; zero-wetting preserves the zero original wind-driven-rain OR every-supported-mean-zero rule. Categories and candidate quota, eligibility and spacing statements do not assert probabilities, safety, physical validation or optimization.',
      validationBoundary: 'This source audit does not execute a simulation and makes no claim about browser geometry, accessible interactions or playback outcomes. Those are separate native-browser evidence.',
    },
  };
  report.passed = missing.length === 0 && unexpected.length === 0 && unexpectedNewPaths.length === 0 && protectedRoots.every(r => r.passed) && protectedCode.every(r => r.identical) && scientificBlocks.every(r => r.identical) && bridgeSynchronization.identical &&
    originalFacts.faceCount === 29468 && ids.size === 29468 && Math.min(...ids) === 0 && Math.max(...ids) === 29467 && areas.length === 29468 && originalFacts.climateDatasets === 6 && regions.length === 1136 && originalFacts.eligibleRegions === 626 &&
    JSON.stringify(originalFacts.candidateFaces) === JSON.stringify([14474,14907,23094,14936,22904,20119]) && manifest.annualSeries.length === 21 && Object.keys(manifest.frames).length === 83 && (!frozen || requiredRuntimePresent && reviewedSources.every(r => r.reviewed));
  report.finishedUtc = new Date().toISOString();
  fs.mkdirSync(path.dirname(OUT), {recursive: true});
  fs.writeFileSync(OUT, JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({baselineFiles: report.baselineFiles, identicalFiles: report.identicalFiles, changedFiles: report.changedFiles, unexpectedChanges: report.unexpectedChanges, unexpectedNewPaths, protectedCode: protectedCode.map(r => ({label: r.label, identical: r.identical})), finalized: frozen, passed: report.passed}));
  assert.ok(report.passed, 'V10.2.3 preservation failed; inspect validation/v10.2.3/review.json');
  return report;
}
if (require.main === module) run();
module.exports = {run};
