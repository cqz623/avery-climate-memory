// V9.1 documentation integrity. No alternative moisture model is introduced here.
// Run: node --test tests/methodology.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const json = (p) => JSON.parse(read('methodology/' + p + '.json'));
const sha = (x) => crypto.createHash('sha256').update(x).digest('hex');
const base = 'fe5a1a5c8668db312d4b1e10f6c203716954c61a';
const registry = {
  formulas: json('formulas'),
  parameters: json('parameters'),
  'implementation-map': json('implementation-map'),
  'unresolved-sources': json('unresolved-sources'),
  references: json('references'),
  'data-sources': json('data-sources'),
};
const formulas = registry.formulas.formulas;
const parameters = registry.parameters.parameters;
const map = registry['implementation-map'];
const implementations = map.implementations;
const unresolved = registry['unresolved-sources'].issues;
const references = registry.references.references;
const sources = registry['data-sources'].sources;
const sections = new Set([
  'objective', 'geometry', 'climate-data', 'wind-driven-rain', 'solar-radiation',
  'climate-memory', 'temporal-simulation', 'normalization', 'sensitivity',
  'monitoring', 'verification', 'limitations', 'references',
]);
const ids = (items) => new Set(items.map((x) => x.id));
const requireString = (x, label) => assert.ok(typeof x === 'string' && x.trim(), label);
const script = (id) => {
  const match = read('index.html').match(new RegExp('<script\\b[^>]*\\bid="' + id + '"[^>]*>([\\s\\S]*?)</script>'));
  assert.ok(match, id);
  return match[1];
};

test('six machine-readable registries identify V9.1 schemas and the pinned merged V8.1 baseline', () => {
  for (const [name, value] of Object.entries(registry)) {
    assert.equal(value.schemaVersion, 'avery-methodology-' + name + '/1.0', name);
    assert.equal(value.baselineCommit || value.baseCommit, base, name);
  }
});

test('formula, parameter, implementation, reference, source and unresolved identifiers are unique', () => {
  for (const items of [formulas, parameters, implementations, references, sources, unresolved]) {
    assert.equal(ids(items).size, items.length);
    items.forEach((x) => requireString(x.id, 'ID'));
  }
});

test('every formula includes section, exact expression, variable units, inputs, outputs and assumptions', () => {
  assert.ok(formulas.length >= 30);
  for (const f of formulas) {
    assert.ok(sections.has(f.sectionId), f.id);
    requireString(f.title, f.id + ' title');
    requireString(f.expression, f.id + ' expression');
    for (const key of ['variables', 'inputs', 'outputs', 'assumptions']) assert.ok(f[key].length, f.id + ' ' + key);
    for (const v of f.variables) for (const key of ['symbol', 'definition', 'unit']) requireString(v[key], f.id + ' ' + key);
    for (const key of ['inputs', 'outputs', 'assumptions']) f[key].forEach((x) => requireString(x, f.id));
  }
});

test('all formulas explicitly distinguish literature, project adaptation and computational implementation', () => {
  for (const f of formulas) {
    for (const key of ['literature', 'projectAdaptation', 'computationalImplementation']) requireString(f.provenance[key], f.id);
    assert.ok(f.implementationIds.length, f.id + ' must have code evidence');
  }
});

test('formula reference, unresolved-source and implementation cross-references resolve', () => {
  const r = ids(references), u = ids(unresolved), i = ids(implementations);
  for (const f of formulas) {
    f.referenceIds.forEach((id) => assert.ok(r.has(id), f.id + ' reference ' + id));
    f.unresolvedIds.forEach((id) => assert.ok(u.has(id), f.id + ' unresolved ' + id));
    f.implementationIds.forEach((id) => assert.ok(i.has(id), f.id + ' implementation ' + id));
  }
  for (const p of parameters) p.implementationIds.forEach((id) => assert.ok(i.has(id), p.id + ' implementation ' + id));
});

test('pinned source anchors still match exact current function-line excerpts after navigation-only HTML additions', () => {
  for (const a of implementations) {
    assert.equal(a.commit, base);
    assert.equal(a.lineEnd - a.lineStart + 1, a.lineCount);
    assert.equal(a.url, `https://github.com/cqz623/avery-climate-memory/blob/${base}/${a.path}#L${a.lineStart}`);
    const lines = read(a.path).split(/\r?\n/);
    const start = lines.findIndex((line) => line.includes(a.symbol));
    assert.ok(start >= 0, a.id);
    const excerpt = lines.slice(start, start + a.lineCount).join('\n') + '\n';
    assert.equal(sha(excerpt), a.excerptSha256, a.id);
  }
});

test('all preserved scientific engine, selection, original data and complete inline blocks remain byte-identical', () => {
  assert.equal(map.preservedSources.length, 29);
  for (const record of map.preservedSources) {
    const content = record.kind === 'script-text' ? Buffer.from(script(record.selector)) : fs.readFileSync(path.join(root, record.path));
    assert.equal(content.length, record.bytes, record.path + ' byte length');
    assert.equal(sha(content), record.sha256, record.path + ' sha256');
  }
});

test('all 29,468 original face fields, triangle ownership, supplied centers and seven original sites remain aligned', () => {
  const s = JSON.parse(read('avery_spatial_data.json'));
  assert.equal(s.metadata.face_count, 29468);
  assert.equal(s.metadata.mesh_id, 'f2725034ffdfb62b6094e287871243c3b61a14016ec83ee6c8d1d603e77a644c');
  assert.equal(s.metadata.model_units, 'Feet');
  assert.equal(s.geometry.face_areas.length, 29468);
  assert.equal(s.geometry.face_centers.length, 3 * 29468);
  Object.values(s.face_data).forEach((a) => assert.equal(a.length, 29468));
  const seen = new Set(s.geometry.triangle_face_ids);
  assert.equal(seen.size, 29468);
  for (const id of seen) assert.ok(Number.isInteger(id) && id >= 0 && id < 29468);
  assert.deepEqual(s.monitoring_sites.map((x) => x.face_id), [27916, 10650, 15665, 2750, 15238, 9693, 13450]);
  assert.ok(Math.abs(s.geometry.face_areas.reduce((a, b) => a + b, 0) - 46502.70309410289) < 1e-9);
});

test('six packed climate experiments retain exact daily five-variable and reference-window documentation', () => {
  const c = JSON.parse(script('climateData'));
  assert.equal(Object.keys(c).length, 6);
  for (const model of ['ACCESS-CM2', 'MRI-ESM2-0', 'MIROC6']) for (const scenario of ['ssp245', 'ssp585']) {
    const key = model + '|' + scenario;
    const bytes = Buffer.from(c[key], 'base64');
    assert.equal(bytes.length, 11322 * 5 * 8, key);
    const source = sources.find((s) => s.experimentKey === key);
    assert.ok(source, key + ' source registry');
    assert.equal(source.coverage.records, 11322);
    assert.equal(source.coverage.start, '2021-01-01');
    assert.equal(source.coverage.end, '2051-12-31');
  }
  const normal = formulas.find((f) => f.id === 'F-NORMALIZATION');
  assert.match(normal.assumptions.join(' '), /4,017/);
  assert.match(normal.assumptions.join(' '), /2021–2031/);
  assert.equal(parameters.find((p) => p.id === 'P-NORMALIZATION').default, 4017);
});

test('documented defaults and legacy slider domains match the actual preserved simulation controls', () => {
  const html = read('index.html');
  for (const [id, key, min, max, value] of [['P-ALPHA', 'alpha', 0, .5, .15], ['P-BETA', 'beta', 0, .5, .20], ['P-THRESHOLD', 'threshold', .05, .95, .40]]) {
    const p = parameters.find((x) => x.id === id);
    const tag = html.match(new RegExp('<input\\b[^>]*id="' + key + '"[^>]*>'))[0];
    assert.equal(+tag.match(/\bvalue="([^"]+)"/)[1], p.default);
    assert.equal(p.default, value);
    assert.equal(+tag.match(/\bmin="([^"]+)"/)[1], min);
    assert.equal(+tag.match(/\bmax="([^"]+)"/)[1], max);
    assert.equal(p.domain.legacySliderMin, min);
    assert.equal(p.domain.legacySliderMax, max);
  }
});

test('recurrence constants, annual/seasonal transfer difference and threshold conventions have explicit code-backed entries', () => {
  const byId = Object.fromEntries(formulas.map((x) => [x.id, x]));
  assert.match(byId['F-VPD'].expression, /0\.6108.*17\.27.*237\.3/);
  assert.match(byId['F-COEFFICIENTS'].expression, /0\.5.*0\.03.*0\.5/);
  assert.match(byId['F-MEMORY'].expression, /exp\(−r_t W_i\).*exp/);
  assert.match(byId['F-SOLAR'].assumptions.join(' '), /not K_annual/);
  assert.match(byId['F-ANNUAL'].expression, /≥ θ/);
  assert.match(byId['F-ANNUAL'].assumptions.join(' '), /first analyzed day is not a new event/);
  assert.match(byId['F-ANNUAL'].assumptions.join(' '), /Float32.*Float64/);
  assert.equal(parameters.find((p) => p.id === 'P-BACKGROUND').default, .03);
  assert.equal(parameters.find((p) => p.id === 'P-DRYING-SPLIT').default, .5);
});

test('all major V6/V7/V8 methods and four monitoring selection methods have formula-registry coverage', () => {
  const f = ids(formulas);
  for (const id of ['F-AREA','F-REGISTRATION','F-WDR','F-SOLAR','F-VPD','F-NORMALIZATION','F-COEFFICIENTS','F-MEMORY','F-WARMUP','F-ANNUAL','F-INITIAL-SPREAD','F-COMPARISON','F-MODE10','F-FIXED-SIX','F-ENSEMBLE-PERIOD','F-ENSEMBLE','F-SENSITIVITY','F-MONITORING-COMPONENTS','F-MONITORING-RANK','F-MONITORING-PRIORITY','F-MONITORING-CLASS','F-SITE-A','F-SITE-B','F-SITE-C','F-SITE-D','F-SITE-RESPONSE','F-SITE-DIAGNOSTICS','F-SITE-CONTROL','F-SITE-SUMMARY','F-PREPROCESS','F-PREPROCESS-DIRECTION']) assert.ok(f.has(id), id);
});

test('original missing GH/Python sources and uncalibrated assumptions are explicit rather than invented', () => {
  assert.equal(unresolved.length, 7);
  for (const issue of unresolved) {
    assert.match(issue.status, /unresolved/);
    assert.ok(issue.availableEvidence.length && issue.missingEvidence.length);
    requireString(issue.interpretationUntilResolved, issue.id);
  }
  const wdr = formulas.find((x) => x.id === 'F-WDR');
  assert.deepEqual(wdr.referenceIds, []);
  assert.ok(wdr.unresolvedIds.includes('U-GH-WDR'));
  assert.ok(formulas.find((x) => x.id === 'F-MEMORY').unresolvedIds.includes('U-PYTHON-MEMORY'));
  assert.match(read('methodology/source-audit.txt'), /Pasted user requests are implementation specifications/);
});

test('verified references retain actual authority URLs and clearly bounded support for project adaptations', () => {
  for (const r of references) {
    assert.equal(new URL(r.url).protocol, 'https:');
    for (const key of ['supports', 'doesNotEstablish', 'verificationExtent']) requireString(r[key], r.id);
  }
  const vpd = formulas.find((x) => x.id === 'F-VPD');
  assert.deepEqual(vpd.referenceIds, ['FAO56-1998']);
  assert.match(vpd.provenance.projectAdaptation, /daily mean/);
  const design = formulas.find((x) => x.id === 'F-SITE-C');
  assert.deepEqual(design.referenceIds, ['NIST-D-OPTIMAL']);
  assert.match(design.assumptions.join(' '), /no calibrated observation/);
});

test('data registry references and unresolved provenance resolve without relabeling gridded products as on-site measurements', () => {
  const r = ids(references), u = ids(unresolved);
  for (const source of sources) {
    for (const id of source.referenceIds || []) assert.ok(r.has(id), source.id + ' ' + id);
    for (const id of source.unresolvedIds || []) assert.ok(u.has(id), source.id + ' ' + id);
  }
  assert.match(read('data/observed-weather/WEATHER-SCHEMA.txt'), /not a direct station\/Avery observation/);
  assert.match(read('methodology/source-audit.txt'), /no.*physical validation|independent physical validation/i);
});
