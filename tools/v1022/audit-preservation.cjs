#!/usr/bin/env node
'use strict';
// Read-only source audit against merged PR #19. No simulation or array builder is
// executed. The sole generated file is validation/v10.2.2/review.json.
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const ROOT = path.resolve(__dirname, '../..');
const BASE = '7420b22417d532d440cff830d9944829e67e380d';
const OUT = path.join(ROOT, 'validation/v10.2.2/review.json');
const ALLOWED = new Set([
  'explorer-v102.css',
  'explorer-research-panel.css',
  'explorer-research-panel.js',
  'explorer-ui-v102.js',
  'index.html',
  'tools/v102/explorer-bridge.js',
]);
// Filled only after the independent final diff review. Exact current digests
// make that review reproducible; subsequent source changes require a new review.
const REVIEWED_SHA256 = Object.freeze({
  'explorer-research-panel.css': 'bd5c59982618f967487d42d14ab3579f9a08e42bece408fcfce232161cd53493',
  'explorer-research-panel.js': 'e327a70b0572ec7f20f54b250dbd8d2654efba24ea08f878702dcfd356bf849e',
  'explorer-ui-v102.js': '16d2d75dfa2d3884650e2daf1732adc1d72552143f7c8afa8ebca00bd041d98c',
  'explorer-v102.css': 'f60e38c4b323d02a7905580c88a552cd55b20d1de08a16c6e5cb99a0884bf227',
  'index.html': '4473b28271eafd50c79b538362cb824bbea438df0fbe48cc59b84370aa72eaa1',
  'tools/v102/explorer-bridge.js': 'bea071b56e57c5ee12a60b05452d8dd450f5f5acac152db152703601c47b7eda',
});
const NEW_PREFIXES = ['outputs/V10.2.2/', 'validation/v10.2.2/', 'tools/v1022/', 'tests/v1022'];
const sha = (b, algorithm = 'sha256') => crypto.createHash(algorithm).update(b).digest('hex');
const blob = b => sha(Buffer.concat([Buffer.from('blob ' + b.length + '\0'), b]), 'sha1');
const git = args => cp.execFileSync('git', args, {cwd: ROOT, maxBuffer: 32 * 1048576});
const historical = file => git(['show', BASE + ':' + file]);
const bytes = file => fs.readFileSync(path.join(ROOT, file));
const source = file => bytes(file).toString();

function cut(text, start, end) {
  const from = text.indexOf(start), to = text.indexOf(end, from + start.length);
  assert.ok(from >= 0 && to > from, 'Required protected boundaries: ' + start + ' / ' + end);
  assert.equal(text.indexOf(start, from + start.length), -1, 'Protected start marker must be unique: ' + start);
  return text.slice(from, to);
}
function mask(text, ranges) {
  for (const [start, end] of ranges) text = text.replace(cut(text, start, end), start + '\n/* independently reviewed presentation region */\n');
  return text;
}
function exact(label, oldText, newText, details = {}) {
  return {label, ...details, baselineSha256: sha(oldText), currentSha256: sha(newText), identical: oldText === newText};
}
function codeCheck(file, label, select) {
  return exact(label, select(historical(file).toString()), select(source(file)), {file});
}

function run() {
  const startedUtc = new Date().toISOString();
  const tree = git(['ls-tree', '-r', '-z', BASE]).toString().split('\0').filter(Boolean).map(line => {
    const m = line.match(/^(\d+) blob ([a-f0-9]{40})\t([\s\S]+)$/);
    assert.ok(m, 'Baseline regular file expected');
    return {mode: m[1], baselineBlob: m[2], path: m[3]};
  });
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
    codeCheck('explorer-playback.js', 'Entire playback engine and control DOM: frame order, asynchronous lifecycle, cache, preload, durations, tour, speed, loop, accessibility and reduced motion', t => t),
    codeCheck('explorer-research.js', 'Entire map resolver, scales, categories, experiment/sequence planning, frame commit and scientific context synchronization', t => t),
    codeCheck('v102-data.js', 'Entire data loading and frame computation module', t => t),
    codeCheck('explorer-research-panel.js', 'Scientific preparation, response interpretation, weighted/category helpers and classification transitions; INTRO display copy is excluded explicitly', t => cut(t, ' const SOURCES=', ' function create(options={}){')),
    codeCheck('explorer-research-panel.js', 'Persistent presentation reconciliation, numeric formatting, bars, annual chart, parameter matrix and current scientific summary', t => cut(t, '  function patchNode(', '  function renderPersistence(')),
    codeCheck('explorer-research-panel.js', 'Selected-face scientific values and local-evidence callbacks', t => cut(t, '  function renderSelection(', '  function update(')),
    codeCheck('explorer-research-panel.js', 'Whole panel outside INTRO copy, three narrative render functions and heading markup; lifecycle, committed-frame status and update synchronization remain exact', t => mask(t, [
      [' const INTRO=', ' const SOURCES='],
      ['  function renderPersistence(', '  function renderSelection('],
      ['   const nextHeading=', '   const targets='],
    ])),
    codeCheck('explorer-research-panel.js', 'Pooled comparison values, period labels and bar scale', t => cut(t, '  function renderPersistence(v){', '   if(pooled)')),
    codeCheck('explorer-research-panel.js', 'Uncertainty response-row values, parameter/scenario labels and primary chart selection', t => cut(t, '   const rows=v.responses.map(', "   if(v.source==='models')")),
    codeCheck('explorer-ui-v102.js', 'Entire integration, scientific scope, selected-location evidence, monitoring-plan edits and exports outside subtitle and numbered tab markup', t => mask(t, [
      ['  const subtitle =', '  heading.classList'],
      ["      ['persistence','uncertainty','monitoring'].map(", "    el('div', {class:'explorer-view-actions'}"],
    ])),
    codeCheck('tools/v102/explorer-bridge.js', 'Renderer, color transition, after-render synchronization and candidate visibility outside camera framing', t => mask(t, [[" // The V10.2 header and player have their own layout rows.", ' function referenceGroupVisible()']])),
    codeCheck('index.html', 'Whole original document, simulation, geometry, analytical integration and Advanced Simulation outside duplicated V10.2 camera framing', t => mask(t, [[" // The V10.2 header and player have their own layout rows.", ' function referenceGroupVisible()']])),
  ];
  const blocks = text => Object.fromEntries([...text.matchAll(/<script\b[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/script>/g)].map(m => [m[1], m[2]]));
  const baseBlocks = blocks(historical('index.html').toString()), currentBlocks = blocks(source('index.html'));
  const scientificBlocks = ['geomData', 'climateData', 'workerCode'].map(id => {
    assert.equal(typeof baseBlocks[id], 'string', 'Baseline embedded source ' + id);
    assert.equal(typeof currentBlocks[id], 'string', 'Current embedded source ' + id);
    return {...exact('Embedded ' + id, baseBlocks[id], currentBlocks[id]), id, bytes: Buffer.byteLength(currentBlocks[id])};
  });
  const bridge = source('tools/v102/explorer-bridge.js').trim();
  const embeddedBridge = cut(source('index.html'), '/* V102_EXPLORER_BRIDGE_START */', '/* V102_EXPLORER_BRIDGE_END */') + '/* V102_EXPLORER_BRIDGE_END */';
  const bridgeSynchronization = {file: 'tools/v102/explorer-bridge.js', embeddedIn: 'index.html', identical: bridge === embeddedBridge.trim()};
  const spatial = JSON.parse(bytes('avery_spatial_data.json')), ids = new Set(spatial.geometry.triangle_face_ids), areas = spatial.geometry.face_areas;
  const regions = JSON.parse(bytes('outputs/V10.0/monitoring-regions.json')).regions, plan = JSON.parse(bytes('outputs/V10.0/monitoring-plan.json'));
  const manifest = JSON.parse(bytes('outputs/V10.2/animation-frame-manifest.json'));
  const originalFacts = {
    faceCount: spatial.metadata.face_count, distinctOriginalFaceIds: ids.size, minimumFaceId: Math.min(...ids), maximumFaceId: Math.max(...ids), originalAreaCount: areas.length,
    climateDatasets: Object.keys(JSON.parse(currentBlocks.climateData)).length, regions: regions.length, eligibleRegions: regions.filter(r => r.eligible).length,
    candidateFaces: plan.candidates.map(c => c.faceId), referenceCandidateCount: plan.candidates.length, annualFrames: manifest.annualSeries.length, scientificFrameDescriptors: Object.keys(manifest.frames).length,
    configurationAndFrameManifestExact: records.find(r => r.path === 'outputs/V10.2/animation-frame-manifest.json').status === 'identical',
  };
  const baselinePaths = new Set(tree.map(r => r.path));
  const currentPaths = git(['ls-files', '--cached', '--others', '--exclude-standard', '-z']).toString().split('\0').filter(Boolean);
  const newPaths = [...new Set(currentPaths.filter(p => !baselinePaths.has(p)))].filter(p => p !== 'validation/v10.2.2/review.json');
  const unexpectedNewPaths = newPaths.filter(p => !NEW_PREFIXES.some(prefix => p.startsWith(prefix)));
  const reviewedPresentationFiles = changed.filter(r => ALLOWED.has(r.path)).map(r => ({path: r.path, currentSha256: r.currentSha256, reviewedSha256: REVIEWED_SHA256[r.path] || null, reviewed: REVIEWED_SHA256[r.path] === r.currentSha256}));
  const frozen = process.env.V1022_AUDIT_FINAL === '1';
  const report = {
    schemaVersion: 'avery-v10.2.2-presentation-preservation/1.0', baselineCommit: BASE, baselineDescription: 'Merged PR #19 / V10.2.1 main', startedUtc, finalized: frozen,
    scope: 'Every baseline tracked Git blob and file mode is compared. Only reviewed presentation files may differ. All existing data, exports, scientific content, prior evidence and tests remain exact; unchanged engines are verified statically without running simulations.',
    baselineFiles: records.length, identicalFiles: records.filter(r => r.status === 'identical').length, changedFiles: changed.map(r => r.path), allowedPresentationPaths: [...ALLOWED],
    missingFiles: missing.map(r => r.path), unexpectedChanges: unexpected.map(r => r.path), protectedRoots, protectedCode, scientificBlocks, bridgeSynchronization, originalFacts,
    newPaths, unexpectedNewPaths, reviewedPresentationFiles, files: records,
  };
  report.presentationReview = {
    sourceReview: 'All six changed baseline files reviewed; their complete source digests are pinned above.',
    panel: 'INTRO adds string-only display metadata and concise copy. Heading markup adds the three-step sequence. Existing scientific charts, numbers, scopes and interactions are retained in primary or secondary disclosures. Monitoring allocations read the existing purposeCounts codes 1/2/3/4 as 2/2/1/1; no allocation is recalculated.',
    integration: 'Only the masthead subtitle and numbered research-tab markup change. Existing selection, scientific scope, configuration, plan edits, exports and callbacks remain exact.',
    camera: 'Only display framing reads the floating dock bounds to reserve its lower inset. Geometry, registration, orientation, scene scale, render synchronization, interpolation and scientific values remain unchanged.',
    css: 'The full-width player grid row becomes an absolute bounded floating card. Fixed row slots preserve dock dimensions during playback. Narrative, findings and legend spacing are presentation changes.',
    validationBoundary: 'This source audit does not execute a simulation and makes no claim about browser geometry or playback test outcomes. Those are separate native-browser evidence.',
  };
  report.passed = missing.length === 0 && unexpected.length === 0 && unexpectedNewPaths.length === 0 && protectedRoots.every(r => r.passed) && protectedCode.every(r => r.identical) && scientificBlocks.every(r => r.identical) && bridgeSynchronization.identical &&
    originalFacts.faceCount === 29468 && ids.size === 29468 && Math.min(...ids) === 0 && Math.max(...ids) === 29467 && areas.length === 29468 && originalFacts.climateDatasets === 6 && regions.length === 1136 && originalFacts.eligibleRegions === 626 && plan.candidates.length === 6 && manifest.annualSeries.length === 21 && Object.keys(manifest.frames).length === 83 && (!frozen || reviewedPresentationFiles.every(r => r.reviewed));
  report.finishedUtc = new Date().toISOString();
  fs.mkdirSync(path.dirname(OUT), {recursive: true});
  fs.writeFileSync(OUT, JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({baselineFiles: report.baselineFiles, identicalFiles: report.identicalFiles, changedFiles: report.changedFiles, unexpectedChanges: report.unexpectedChanges, unexpectedNewPaths, protectedCode: protectedCode.map(r => ({label: r.label, identical: r.identical})), finalized: frozen, passed: report.passed}));
  assert.ok(report.passed, 'V10.2.2 preservation failed; inspect validation/v10.2.2/review.json');
  return report;
}
if (require.main === module) run();
module.exports = {run};
