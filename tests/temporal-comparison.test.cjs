// V6.1 scientific checks, no external dependency:
//   node --test tests/temporal-comparison.test.cjs
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const spatialBytes = fs.readFileSync(path.join(root, 'avery_spatial_data.json'));
const spatial = JSON.parse(spatialBytes);
const areas = spatial.geometry.face_areas;
const count = spatial.metadata.face_count;
const totalArea = areas.reduce((s, a) => s + a, 0);
const block = (id) =>
  html.match(new RegExp(`<script[^>]*id="${id}"[^>]*>([\\s\\S]*?)<\\/script>`))[1];
const workerCode = block('workerCode');
const hash = (x) => crypto.createHash('sha256').update(x).digest('hex');
const climates = Object.fromEntries(
  Object.entries(JSON.parse(block('climateData'))).map(([key, data]) => {
    const bytes = Buffer.from(data, 'base64');
    return [
      key,
      new Float64Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)),
    ];
  }),
);
let answer, transferred;
const worker = vm.createContext({
  postMessage: (m, buffers) => {
    if (!m.progress) {
      answer = m;
      transferred = buffers;
    }
  },
});
vm.runInContext(workerCode, worker);
worker.request = { type: 'init', face: spatial.face_data, areas, climates };
vm.runInContext('onmessage({data:request})', worker);
function send(q) {
  answer = undefined;
  transferred = undefined;
  worker.request = q;
  vm.runInContext('onmessage({data:request})', worker);
  assert.ok(answer, `No response to ${q.type}`);
  assert.equal(answer.error, undefined, answer.error);
  return answer;
}
const base = {
  id: 100,
  type: 'compare',
  key: 'ACCESS-CM2|ssp585',
  referenceYear: 2026,
  comparisonYear: 2046,
  method: 1,
  a: 0.15,
  b: 0.2,
  th: 0.4,
  metric: 'mean',
};
const mode = { mean: '1', persistence: '2', longest: '3', peak: '5' };
const report = {
  base: '4530a3fd8ee1ea33b9ae4830568cb852be244ad8',
  datasets: Object.keys(climates),
  faces: count,
  totalArea,
  comparisons: {},
  validations: [],
};
const near = (a, b, tolerance = 1e-10) =>
  assert.ok(Math.abs(a - b) <= tolerance, `${a} != ${b} (tolerance ${tolerance})`);
function annual(q, year) {
  return send({ ...q, id: 200, type: 'run', year, day: 1, mode: mode[q.metric] }).values;
}
function independentStats(a, b) {
  let referenceMean = 0,
    comparisonMean = 0,
    signedMean = 0,
    absoluteMean = 0,
    increasing = 0,
    decreasing = 0,
    unchanged = 0,
    minDifference = Infinity,
    maxDifference = -Infinity;
  for (let i = 0; i < count; i++) {
    const delta = b[i] - a[i],
      area = areas[i];
    referenceMean += a[i] * area;
    comparisonMean += b[i] * area;
    signedMean += delta * area;
    absoluteMean += Math.abs(delta) * area;
    if (delta > 0) increasing += area;
    else if (delta < 0) decreasing += area;
    else unchanged += area;
    minDifference = Math.min(minDifference, delta);
    maxDifference = Math.max(maxDifference, delta);
  }
  return {
    referenceMean: referenceMean / totalArea,
    comparisonMean: comparisonMean / totalArea,
    signedMean: signedMean / totalArea,
    absoluteMean: absoluteMean / totalArea,
    increasingPercent: (increasing / totalArea) * 100,
    decreasingPercent: (decreasing / totalArea) * 100,
    unchangedPercent: (unchanged / totalArea) * 100,
    minDifference,
    maxDifference,
  };
}
function checkArrays(r, a, b) {
  for (const key of ['reference', 'comparison', 'difference']) {
    assert.equal(r[key].length, count, key);
    assert.equal(r[key].BYTES_PER_ELEMENT, 8, key + ' must retain Float64 annual precision');
    assert.ok(r[key].every(Number.isFinite), key);
  }
  for (let i = 0; i < count; i++) {
    assert.equal(r.reference[i], a[i], 'reference face ' + i);
    assert.equal(r.comparison[i], b[i], 'comparison face ' + i);
    assert.equal(r.difference[i], b[i] - a[i], 'difference face ' + i);
  }
  const expected = independentStats(a, b);
  for (const [key, value] of Object.entries(expected)) near(r.stats[key], value);
  near(r.stats.increasingPercent + r.stats.decreasingPercent + r.stats.unchangedPercent, 100, 1e-9);
  near(r.stats.signedMean, r.stats.comparisonMean - r.stats.referenceMean, 1e-12);
}

test('V6.1 retains original spatial data, all face IDs, six datasets and recurrence', () => {
  assert.equal(
    hash(spatialBytes),
    'c6579a0e9a38ee9a709a7eec04e297066eca7f8faaf43822afe1d3fd00a9f7ad',
  );
  assert.equal(
    hash(block('geomData')),
    '7ab418a2ce228bc2fff3f5e326df7f322ab69130d02fdd4bbe43e5176da2d267',
  );
  assert.equal(
    hash(block('climateData')),
    '22c1ac1b5a6a57de0a107cf53e090b4b00cf127f57bd1a41e6b4754f0865f8d8',
  );
  assert.equal(
    hash(
      workerCode.slice(
        workerCode.indexOf('function climate'),
        workerCode.indexOf('function simulate'),
      ),
    ),
    '06f18b121e23cd88362227009d48388ee0f2e269efe99f4c8d4d58ec536a8461',
  );
  assert.equal(
    hash(
      workerCode.slice(
        workerCode.indexOf('function simulate'),
        workerCode.indexOf('function diff'),
      ),
    ),
    '7c2c0a4053d85ecfa47360697122e342f7e6ff13588a7300c791184832c4b216',
  );
  assert.equal(count, 29468);
  const ids = new Set(spatial.geometry.triangle_face_ids);
  assert.equal(ids.size, count);
  for (let i = 0; i < count; i++) assert.ok(ids.has(i));
  assert.equal(Object.keys(climates).length, 6);
  report.validations.push(
    'immutable data, 29,468 original face IDs and unchanged climate normalization/recurrence',
  );
});

test('all four temporal metrics align every original face with original annual outputs and original-area statistics', () => {
  for (const metric of Object.keys(mode)) {
    const q = { ...base, metric },
      r = send(q),
      a = annual(q, q.referenceYear),
      b = annual(q, q.comparisonYear);
    assert.equal(r.type, 'compare');
    checkArrays(r, a, b);
    report.comparisons[metric] = {
      settings: q,
      stats: { ...r.stats },
      sampledFaces: Object.fromEntries(
        [0, 3359, 21876, 23308, 28342, 29467].map((i) => [
          i,
          { reference: r.reference[i], comparison: r.comparison[i], difference: r.difference[i] },
        ]),
      ),
    };
  }
  report.validations.push(
    'all four metrics, every face, independent original-area weighting and percentages sum to 100%',
  );
});

test('existing Grasshopper daily reference and imported priority remain unchanged', () => {
  const values = send({ ...base, type: 'run', year: 2046, day: 276, mode: '0' }).values;
  const weighted = values.reduce((sum, v, i) => sum + v * areas[i], 0) / totalArea;
  const faceMean = values.reduce((sum, v) => sum + v, 0) / count;
  const priority =
    spatial.face_data.monitoring_priority.reduce((sum, v, i) => sum + v * areas[i], 0) / totalArea;
  const result = {
    weighted,
    faceMean,
    minimum: Math.min(...values),
    maximum: Math.max(...values),
    face23308: values[23308],
    face3359: values[3359],
    face21876: values[21876],
    face28342: values[28342],
    priority,
  };
  for (const [field, target] of Object.entries({
    weighted: 0.276188,
    faceMean: 0.25836,
    minimum: 0,
    maximum: 0.466406,
    face23308: 0.344047,
    face3359: 0.344929,
    face21876: 0,
    face28342: 0,
    priority: 37.511798,
  }))
    near(result[field], target, 0.0000005);
  report.grasshopper = result;
  report.validations.push(
    'all supplied Grasshopper reference targets and imported priority area mean retain six-decimal agreement',
  );
});

test('identical years produce zero differences, zero absolute mean, and 100% unchanged area for all metrics', () => {
  for (const metric of Object.keys(mode)) {
    const r = send({ ...base, metric, comparisonYear: base.referenceYear });
    for (let i = 0; i < count; i++) assert.equal(r.difference[i], 0, 'face ' + i);
    assert.equal(r.stats.signedMean, 0);
    assert.equal(r.stats.absoluteMean, 0);
    assert.equal(r.stats.minDifference, 0);
    assert.equal(r.stats.maxDifference, 0);
    assert.equal(r.stats.increasingPercent, 0);
    assert.equal(r.stats.decreasingPercent, 0);
    near(r.stats.unchangedPercent, 100, 1e-9);
  }
  report.validations.push('identical-year zero difference for all metrics');
});

test('reversing years reverses every face difference and swaps increasing/decreasing area', () => {
  for (const metric of Object.keys(mode)) {
    const a = send({ ...base, metric });
    const b = send({
      ...base,
      metric,
      referenceYear: base.comparisonYear,
      comparisonYear: base.referenceYear,
    });
    for (let i = 0; i < count; i++) near(b.difference[i], -a.difference[i], 0);
    near(b.stats.referenceMean, a.stats.comparisonMean);
    near(b.stats.comparisonMean, a.stats.referenceMean);
    near(b.stats.signedMean, -a.stats.signedMean);
    near(b.stats.absoluteMean, a.stats.absoluteMean);
    near(b.stats.increasingPercent, a.stats.decreasingPercent);
    near(b.stats.decreasingPercent, a.stats.increasingPercent);
    near(b.stats.unchangedPercent, a.stats.unchangedPercent);
    near(b.stats.minDifference, -a.stats.maxDifference);
    near(b.stats.maxDifference, -a.stats.minDifference);
  }
  report.validations.push(
    'year reversal negates all 29,468 signed differences and reverses sign-area statistics',
  );
});

test('comparison parameters and solar method apply identically to both years; wetness differences are percentage points', () => {
  const q = {
    ...base,
    key: 'MRI-ESM2-0|ssp245',
    referenceYear: 2030,
    comparisonYear: 2032,
    method: 0,
    a: 0.21,
    b: 0.27,
    th: 0.35,
    metric: 'persistence',
  };
  const r = send(q),
    a = annual(q, q.referenceYear),
    b = annual(q, q.comparisonYear);
  checkArrays(r, a, b);
  assert.ok(a.every((v) => v >= 0 && v <= 100));
  assert.ok(b.every((v) => v >= 0 && v <= 100));
  for (let i = 0; i < count; i++) assert.equal(r.difference[i], b[i] - a[i]);
  report.editedParameters = { settings: q, stats: { ...r.stats } };
  report.validations.push(
    'shared edited parameters, selected annual transfer/model/scenario and percentage-point persistence difference',
  );
});

test('comparison histories are actual continuous simulated values and preserve leap-day lengths', () => {
  for (const face of [23308, ...spatial.monitoring_sites.map((site) => site.face_id)]) {
    const q = { ...base, type: 'compareHistory', referenceYear: 2028, comparisonYear: 2029, face };
    const r = send(q);
    assert.equal(r.type, 'compareHistory');
    assert.equal(r.face, q.face);
    assert.equal(r.referenceDays, 366);
    assert.equal(r.comparisonDays, 365);
    assert.equal(r.reference.length, 366);
    assert.equal(r.comparison.length, 365);
    for (const [field, year] of [
      ['reference', q.referenceYear],
      ['comparison', q.comparisonYear],
    ]) {
      const h = send({ ...q, type: 'history', year });
      assert.equal(r[field].BYTES_PER_ELEMENT, 4);
      for (let i = 0; i < h.days; i++)
        assert.equal(r[field][i], h.series[i], `${year} day ${i + 1}`);
      for (const day of [1, 59, 60, 61, h.days]) {
        const m = send({ ...q, type: 'run', year, day, mode: '0' }).values;
        assert.equal(r[field][day - 1], m[q.face]);
      }
    }
    if (face === 23308)
      report.leapHistory = {
        face: q.face,
        referenceYear: 2028,
        comparisonYear: 2029,
        referenceDays: r.referenceDays,
        comparisonDays: r.comparisonDays,
        referenceFeb29: r.reference[59],
        comparisonMarch1: r.comparison[59],
      };
  }
  report.validations.push(
    'actual cached histories for a reference face and both monitoring sites, leap-year 366 days vs common-year 365 days, February boundary and original daily-map agreement',
  );
});

test('comparison response transfers independent arrays without detaching or mutating cached simulation summaries', () => {
  const q = { ...base, metric: 'mean' },
    r = send(q),
    expected = r.reference[23308];
  assert.notEqual(r.reference.buffer, r.comparison.buffer);
  assert.notEqual(r.reference.buffer, r.difference.buffer);
  assert.notEqual(r.comparison.buffer, r.difference.buffer);
  assert.ok(transferred?.includes(r.reference.buffer));
  assert.ok(transferred?.includes(r.comparison.buffer));
  assert.ok(transferred?.includes(r.difference.buffer));
  r.reference[23308] = -999;
  assert.equal(annual(q, q.referenceYear)[23308], expected);
  const r2 = send(q);
  assert.equal(r2.reference[23308], expected);
  report.validations.push('independent transferred result buffers and intact cached summaries');
});

after(() => {
  if (process.env.TEMPORAL_REPORT)
    fs.writeFileSync(process.env.TEMPORAL_REPORT, JSON.stringify(report, null, 2));
});
