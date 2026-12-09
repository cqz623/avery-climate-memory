// V6.3 scientific regression tests; Node built-ins only.
// ENSEMBLE_REPORT=validation/v6.3/scientific-results.json node --test tests/ensemble-comparison.test.cjs
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const spatialBytes = fs.readFileSync(path.join(root, 'avery_spatial_data.json'));
const spatial = JSON.parse(spatialBytes),
  areas = spatial.geometry.face_areas;
const count = spatial.metadata.face_count,
  totalArea = areas.reduce((s, a) => s + a, 0);
const block = (id) =>
  html.match(new RegExp(`<script[^>]*id="${id}"[^>]*>([\\s\\S]*?)<\\/script>`))[1];
const code = block('workerCode');
const hash = (v) => crypto.createHash('sha256').update(v).digest('hex');
const climates = Object.fromEntries(
  Object.entries(JSON.parse(block('climateData'))).map(([key, text]) => {
    const bytes = Buffer.from(text, 'base64');
    return [
      key,
      new Float64Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)),
    ];
  }),
);
const models = ['ACCESS-CM2', 'MRI-ESM2-0', 'MIROC6'];
const metrics = ['mean', 'persistence', 'longest', 'peak'];
const modes = { mean: '1', persistence: '2', longest: '3', peak: '5' };
const near = (a, b, tolerance = 1e-10) =>
  assert.ok(Math.abs(a - b) <= tolerance, `${a} vs ${b}; tolerance ${tolerance}`);
const report = {
  base: '68fc732badbb6fd0f871786119110dafe16a04bd',
  faces: count,
  totalArea,
  completeness: {},
  normalization: {},
  metrics: {},
  validations: [],
};
const base = {
  type: 'ensemble',
  referenceStart: 2022,
  futureStart: 2042,
  scenario: 'ssp585',
  method: 1,
  a: 0.15,
  b: 0.2,
  th: 0.4,
};
let sequence = 100,
  last,
  transfers,
  benchmarkPeak,
  progress = [],
  progressHook;
const pending = new Map();
const memory = () => {
  const m = process.memoryUsage();
  return { rss: m.rss, heapUsed: m.heapUsed, external: m.external, arrayBuffers: m.arrayBuffers };
};
const sampleMemory = () => {
  const m = memory();
  if (benchmarkPeak)
    for (const k of Object.keys(m)) benchmarkPeak[k] = Math.max(benchmarkPeak[k], m[k]);
};
// Execute the exact worker bytes in an independent native scope. Contextified VM
// globals make billions of Math.exp lookups an unrepresentative timing proxy.
function nativeWorker(postMessage) {
  return new Function(
    'postMessage',
    `let onmessage;\n${code}\nreturn {
    dispatch: q => onmessage({data:q}), simulate, climate, aggregateEnsemble
  };`,
  )(postMessage);
}
const worker = nativeWorker((m, buffers) => {
  sampleMemory();
  if (m.progress) {
    progress.push({
      completed: m.completed,
      total: m.total,
      aggregatedPeriods: m.aggregatedPeriods,
    });
    if (progressHook) progressHook(m);
    return;
  }
  last = m;
  transfers = buffers;
  if (pending.has(m.id)) {
    pending.get(m.id)(m);
    pending.delete(m.id);
  }
});
worker.dispatch({ type: 'init', face: spatial.face_data, areas, climates });
function sendRaw(q) {
  return new Promise((resolve) => {
    const request = { ...q, id: ++sequence };
    pending.set(request.id, resolve);
    worker.dispatch(request);
  });
}
async function send(q) {
  const r = await sendRaw(q);
  assert.equal(r.error, undefined, r.error);
  assert.equal(r.cancelled, undefined);
  return r;
}
function legacy(q) {
  last = undefined;
  worker.dispatch({ ...q, id: ++sequence });
  assert.ok(last, 'Missing legacy worker answer');
  assert.equal(last.error, undefined, last.error);
  return last;
}
let result;
function independentFace(annual, face) {
  const refs = [],
    futures = [],
    changes = [],
    refSDs = [],
    futureSDs = [];
  for (let m = 0; m < 3; m++) {
    const values = [0, 1].map((p) =>
      Array.from({ length: 10 }, (_, y) => annual[(m * 20 + p * 10 + y) * count + face]),
    );
    const means = values.map((v) => v.reduce((s, x) => s + x, 0) / 10);
    const sds = values.map((v, p) =>
      Math.sqrt(v.reduce((s, x) => s + (x - means[p]) ** 2, 0) / 10),
    );
    refs.push(means[0]);
    futures.push(means[1]);
    changes.push(means[1] - means[0]);
    refSDs.push(sds[0]);
    futureSDs.push(sds[1]);
  }
  const mean = (v) => v.reduce((s, x) => s + x, 0) / 3;
  const difference = mean(changes),
    increasing = changes.filter((v) => v > 0).length,
    decreasing = changes.filter((v) => v < 0).length,
    unchanged = changes.filter((v) => v === 0).length;
  return {
    reference: mean(refs),
    comparison: mean(futures),
    difference,
    spread: Math.sqrt(changes.reduce((s, x) => s + (x - difference) ** 2, 0) / 3),
    referenceVariability: mean(refSDs),
    comparisonVariability: mean(futureSDs),
    minimum: Math.min(...changes),
    maximum: Math.max(...changes),
    increasing,
    decreasing,
    unchanged,
    agreement: Math.max(increasing, decreasing, unchanged),
    modelReference: refs,
    modelComparison: futures,
    modelDifference: changes,
    modelReferenceVariability: refSDs,
    modelComparisonVariability: futureSDs,
  };
}
function independentStats(metric) {
  const weighted = (name) => metric[name].reduce((s, v, i) => s + v * areas[i], 0) / totalArea;
  let abs = 0,
    inc = 0,
    dec = 0,
    same = 0;
  for (let i = 0; i < count; i++) {
    const v = metric.difference[i],
      area = areas[i];
    abs += Math.abs(v) * area;
    if (v > 0) inc += area;
    else if (v < 0) dec += area;
    else same += area;
  }
  return {
    referenceMean: weighted('reference'),
    comparisonMean: weighted('comparison'),
    signedMean: weighted('difference'),
    absoluteMean: abs / totalArea,
    increasingPercent: (inc / totalArea) * 100,
    decreasingPercent: (dec / totalArea) * 100,
    unchangedPercent: (same / totalArea) * 100,
    minDifference: metric.difference.reduce((a, b) => Math.min(a, b), Infinity),
    maxDifference: metric.difference.reduce((a, b) => Math.max(a, b), -Infinity),
    spreadMean: weighted('spread'),
    referenceVariabilityMean: weighted('referenceVariability'),
    comparisonVariabilityMean: weighted('comparisonVariability'),
    minimumMean: weighted('minimum'),
    maximumMean: weighted('maximum'),
    agreementMean: weighted('agreement'),
  };
}

test('V6.3 preserves original spatial, climate, geometry, face IDs, areas and recurrence bytes', () => {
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
    hash(code.slice(code.indexOf('function climate'), code.indexOf('function simulate'))),
    '06f18b121e23cd88362227009d48388ee0f2e269efe99f4c8d4d58ec536a8461',
  );
  assert.equal(
    hash(code.slice(code.indexOf('function simulate'), code.indexOf('function diff'))),
    '7c2c0a4053d85ecfa47360697122e342f7e6ff13588a7300c791184832c4b216',
  );
  assert.equal(count, 29468);
  assert.equal(areas.length, count);
  assert.ok(areas.every((v) => Number.isFinite(v) && v > 0));
  const ids = new Set(spatial.geometry.triangle_face_ids);
  assert.equal(ids.size, count);
  for (let i = 0; i < count; i++) assert.ok(ids.has(i));
  near(totalArea, 46502.70309410289, 1e-9);
  report.validations.push(
    'Original spatial/geometry/climate bytes, all 29,468 original face IDs and areas, climate normalization and simulate recurrence unchanged.',
  );
});

test('all six daily records cover both ten-year periods and every annual warm-up year', () => {
  const start = Date.UTC(2021, 0, 1),
    end = Date.UTC(2052, 0, 1),
    day = 86400000;
  const expectedDays = (end - start) / day;
  assert.equal(expectedDays, 11322);
  assert.equal(Object.keys(climates).length, 6);
  for (const [key, raw] of Object.entries(climates)) {
    assert.equal(raw.length, expectedDays * 5, key);
    assert.ok(raw.every(Number.isFinite), key);
    const years = {};
    for (let year = 2021; year <= 2051; year++) {
      const first = (Date.UTC(year, 0, 1) - start) / day;
      const next = (Date.UTC(year + 1, 0, 1) - start) / day;
      assert.ok(first >= 0 && next <= expectedDays, key + ' ' + year);
      assert.equal(raw.subarray(first * 5, next * 5).length, (next - first) * 5);
      years[year] = next - first;
    }
    assert.equal(years[2024], 366);
    assert.equal(years[2028], 366);
    assert.equal(years[2044], 366);
    assert.equal(years[2048], 366);
    assert.equal(years[2051], 365);
    report.completeness[key] = {
      records: raw.length / 5,
      firstDate: '2021-01-01',
      lastDate: '2051-12-31',
      finite: true,
      reference: [2022, 2031],
      future: [2042, 2051],
      requiredWarmUpYears: [
        ...new Set([
          ...Array.from({ length: 10 }, (_, i) => 2021 + i),
          ...Array.from({ length: 10 }, (_, i) => 2041 + i),
        ]),
      ],
      calendarYearDays: years,
    };
  }
  report.validations.push(
    'Each of six experiments contains 11,322 finite five-field daily records on the existing indexed 2021–2051 calendar; default periods and all preceding annual warm-ups are covered. Packed records have no independent date column to audit upstream CSV chronology.',
  );
});

test('cold ensemble computes four metrics from 60 original annual runs with bounded memory and progress', async () => {
  const before = memory(),
    started = performance.now();
  benchmarkPeak = { ...before };
  progress = [];
  result = await send(base);
  const elapsedMs = performance.now() - started,
    after = memory(),
    peak = { ...benchmarkPeak };
  benchmarkPeak = null;
  assert.equal(result.type, 'ensemble');
  assert.equal(result.faceCount, count);
  assert.deepEqual(Array.from(result.models), models);
  assert.deepEqual(Array.from(result.years), [
    ...Array.from({ length: 10 }, (_, i) => 2022 + i),
    ...Array.from({ length: 10 }, (_, i) => 2042 + i),
  ]);
  assert.ok(result.years.every((y) => y <= 2031 || y >= 2042));
  for (const metric of metrics) {
    assert.equal(result.annual[metric].length, 60 * count);
    assert.equal(result.annual[metric].BYTES_PER_ELEMENT, 8);
    assert.ok(result.annual[metric].every(Number.isFinite));
    for (const field of [
      'reference',
      'comparison',
      'difference',
      'spread',
      'referenceVariability',
      'comparisonVariability',
      'agreement',
      'minimum',
      'maximum',
      'increasing',
      'decreasing',
      'unchanged',
    ]) {
      assert.equal(result.metrics[metric][field].length, count, metric + ' ' + field);
      assert.ok(result.metrics[metric][field].every(Number.isFinite), metric + ' ' + field);
    }
    for (const field of [
      'modelReference',
      'modelComparison',
      'modelDifference',
      'modelReferenceVariability',
      'modelComparisonVariability',
    ])
      assert.equal(result.metrics[metric][field].length, 3 * count);
  }
  assert.equal(result.performance.simulationCalls, 60);
  assert.equal(result.performance.aggregatedPeriods, 6);
  assert.equal(result.performance.annualBytes, 4 * 60 * count * 8);
  assert.ok(result.performance.cacheEntries <= 6);
  assert.equal(result.performance.historyEntries, 0);
  assert.ok(progress.length >= 60);
  assert.ok(progress.some((m) => m.completed === 60 && m.total === 60));
  assert.ok(
    progress.every(
      (m, i) =>
        m.total === 60 &&
        m.completed >= 0 &&
        m.completed <= 60 &&
        m.aggregatedPeriods === Math.floor(m.completed / 10) &&
        (!i || m.completed >= progress[i - 1].completed),
    ),
  );
  report.benchmark = {
    environment: { node: process.version, platform: process.platform, arch: process.arch },
    request: base,
    elapsedMs,
    worker: { ...result.performance },
    memoryBefore: before,
    memoryAfter: after,
    progressSamplePeak: peak,
    progressEvents: progress.length,
    aggregatedPeriodProgress: progress.filter((m) => m.completed % 10 === 0),
    note: 'Cold native Node worker-scope algorithm, all 60 real annual computations; this harness does not create a separate OS worker thread. Process memory includes Node/test/source/geometry and no GPU; checkpoints sample memory after progress messages rather than claiming exact peak allocation. The ensemble retains annual metrics, not full daily histories. V8 collection timing can affect RSS.',
  };
  report.validations.push(
    'Cold asynchronous ensemble returns all four Float64 annual metrics from 60 simulate calls, monotone 60-step progress and incremental aggregation after each of six completed model-period blocks, at most six cached annual summaries, zero cached daily histories, and measured time/process-memory samples.',
  );
});

test('all 60 annual outputs for all four metrics exactly match the original independent annual simulations', () => {
  assert.ok(result);
  const original = nativeWorker(() => {});
  original.dispatch({ type: 'init', face: spatial.face_data, areas, climates });
  for (let mi = 0; mi < 3; mi++) {
    for (let yi = 0; yi < 20; yi++) {
      const q = { ...base, key: models[mi] + '|' + base.scenario, year: result.years[yi] };
      const annual = original.simulate(q.key, q.year, q.method, q.a, q.b, q.th, false);
      assert.equal(annual.history, null);
      assert.equal(
        annual.days,
        (Date.UTC(result.years[yi] + 1, 0, 1) - Date.UTC(result.years[yi], 0, 1)) / 86400000,
      );
      for (const metric of metrics) {
        const offset = (mi * 20 + yi) * count;
        for (let face = 0; face < count; face++)
          assert.equal(
            result.annual[metric][offset + face],
            annual[metric][face],
            `${models[mi]} ${result.years[yi]} ${metric} face ${face}`,
          );
      }
    }
  }
  report.validations.push(
    'All 60 ×29,468 ×4 annual values exactly equal an independent native scope running the byte-preserved original simulate() with a separate warm-up year for each target year. Years in the gap are not calculated or plotted.',
  );
});

test('independent equal-year and equal-model aggregation agrees on every face and all original-area statistics', () => {
  assert.ok(result);
  for (const metric of metrics) {
    const values = result.metrics[metric];
    let distinctVariability = false;
    for (let face = 0; face < count; face++) {
      const expected = independentFace(result.annual[metric], face);
      for (const [field, value] of Object.entries(expected)) {
        if (Array.isArray(value))
          value.forEach((v, mi) => near(values[field][mi * count + face], v));
        else near(values[field][face], value);
      }
      assert.equal(values.increasing[face] + values.decreasing[face] + values.unchanged[face], 3);
      assert.ok(values.agreement[face] >= 1 && values.agreement[face] <= 3);
      if (Math.abs(values.spread[face] - values.referenceVariability[face]) > 1e-5)
        distinctVariability = true;
    }
    assert.ok(
      distinctVariability,
      'Interannual and inter-model variability should be separate quantities',
    );
    const expectedStats = independentStats(values);
    for (const [field, value] of Object.entries(expectedStats))
      near(values.stats[field], value, 1e-9);
    near(
      values.stats.increasingPercent +
        values.stats.decreasingPercent +
        values.stats.unchangedPercent,
      100,
      1e-9,
    );
    report.metrics[metric] = {
      settings: base,
      unit:
        metric === 'persistence'
          ? '% for means; percentage points for changes and SD'
          : metric === 'longest'
            ? 'days; period means of annual maxima'
            : metric === 'peak'
              ? 'index; period means of annual maxima'
              : 'index',
      statistics: { ...values.stats },
      selectedFaces: Object.fromEntries(
        [0, 3359, 21876, 23308, 28342, ...spatial.monitoring_sites.map((s) => s.face_id)].map(
          (face) => [
            face,
            {
              ...independentFace(result.annual[metric], face),
              annual: models.map((model, mi) => ({
                model,
                years: Array.from(result.years),
                values: Array.from(
                  { length: 20 },
                  (_, yi) => result.annual[metric][(mi * 20 + yi) * count + face],
                ),
              })),
            },
          ],
        ),
      ),
    };
  }
  report.validations.push(
    'Independent two-pass annual and model aggregation agrees across all faces/four metrics; equal ten-year and three-model weights, population SD, average of within-model SDs kept separate from SD of model changes, original face-area building statistics and counts summing to three.',
  );
});

test('reversing periods reverses all changes while preserving spread and swapping interannual variability', () => {
  const reversed = {};
  for (const metric of metrics) {
    const source = result.annual[metric],
      target = new Float64Array(60 * count);
    for (let mi = 0; mi < 3; mi++)
      for (let period = 0; period < 2; period++) {
        const from = (mi * 20 + (1 - period) * 10) * count;
        target.set(source.subarray(from, from + 10 * count), (mi * 20 + period * 10) * count);
      }
    reversed[metric] = target;
  }
  const reverse = worker.aggregateEnsemble(reversed, {
    ...base,
    referenceStart: 2042,
    futureStart: 2022,
  });
  for (const metric of metrics) {
    const a = result.metrics[metric],
      b = reverse.metrics[metric];
    for (let face = 0; face < count; face++) {
      assert.equal(a.difference[face] + b.difference[face], 0);
      near(a.spread[face], b.spread[face]);
      assert.equal(a.reference[face], b.comparison[face]);
      assert.equal(a.comparison[face], b.reference[face]);
      near(a.referenceVariability[face], b.comparisonVariability[face]);
      near(a.comparisonVariability[face], b.referenceVariability[face]);
      assert.equal(a.increasing[face], b.decreasing[face]);
      assert.equal(a.decreasing[face], b.increasing[face]);
      assert.equal(a.unchanged[face], b.unchanged[face]);
      assert.equal(a.agreement[face], b.agreement[face]);
      near(a.minimum[face], -b.maximum[face]);
      near(a.maximum[face], -b.minimum[face]);
    }
    near(a.stats.signedMean, -b.stats.signedMean);
    near(a.stats.absoluteMean, b.stats.absoluteMean);
    near(a.stats.spreadMean, b.stats.spreadMean);
    near(a.stats.increasingPercent, b.stats.decreasingPercent);
  }
  report.validations.push(
    'Real default annual output arrays reordered through the production aggregation function for reversed periods: every change negates, every model-area sign class swaps, spread unchanged, and within-period variability swaps. No recurrence is replaced.',
  );
});

test('identical periods produce exact zero changes and spread, with three unchanged models at every face', () => {
  const same = {};
  for (const metric of metrics) {
    const source = result.annual[metric],
      target = new Float64Array(60 * count);
    for (let mi = 0; mi < 3; mi++)
      for (let period = 0; period < 2; period++) {
        const from = mi * 20 * count;
        target.set(source.subarray(from, from + 10 * count), (mi * 20 + period * 10) * count);
      }
    same[metric] = target;
  }
  const identical = worker.aggregateEnsemble(same, {
    ...base,
    referenceStart: 2022,
    futureStart: 2022,
  });
  for (const metric of metrics) {
    const a = identical.metrics[metric];
    for (let face = 0; face < count; face++) {
      assert.equal(a.difference[face], 0);
      assert.equal(a.spread[face], 0);
      assert.equal(a.increasing[face], 0);
      assert.equal(a.decreasing[face], 0);
      assert.equal(a.unchanged[face], 3);
      assert.equal(a.agreement[face], 3);
      assert.equal(a.reference[face], a.comparison[face]);
      assert.equal(a.referenceVariability[face], a.comparisonVariability[face]);
    }
    near(a.stats.unchangedPercent, 100, 1e-9);
    assert.equal(a.stats.signedMean, 0);
    assert.equal(a.stats.absoluteMean, 0);
    assert.equal(a.stats.spreadMean, 0);
  }
  report.validations.push(
    'Real annual reference-period values used for both endpoints through the production aggregation function yield exact-zero differences/spread, identical period means/variability, and three unchanged models everywhere.',
  );
});

test('actual reversed-period worker request reverses every face change and preserves all model spread', async () => {
  // Keep this check independently runnable with --test-name-pattern.
  if (!result) result = await send(base);
  const q = { ...base, referenceStart: 2042, futureStart: 2022 };
  const reverse = await send(q);
  assert.deepEqual(Array.from(reverse.years), [
    ...Array.from({ length: 10 }, (_, i) => 2042 + i),
    ...Array.from({ length: 10 }, (_, i) => 2022 + i),
  ]);
  assert.equal(reverse.performance.simulationCalls, 60);
  assert.equal(reverse.performance.aggregatedPeriods, 6);
  for (const metric of metrics) {
    const a = result.metrics[metric],
      b = reverse.metrics[metric];
    for (let face = 0; face < count; face++) {
      assert.equal(a.difference[face] + b.difference[face], 0);
      assert.equal(a.spread[face], b.spread[face]);
      assert.equal(a.reference[face], b.comparison[face]);
      assert.equal(a.comparison[face], b.reference[face]);
      assert.equal(a.referenceVariability[face], b.comparisonVariability[face]);
      assert.equal(a.comparisonVariability[face], b.referenceVariability[face]);
      assert.equal(a.increasing[face], b.decreasing[face]);
      assert.equal(a.decreasing[face], b.increasing[face]);
      assert.equal(a.unchanged[face], b.unchanged[face]);
      assert.equal(a.agreement[face], b.agreement[face]);
      for (let model = 0; model < 3; model++) {
        const i = model * count + face;
        assert.equal(a.modelDifference[i] + b.modelDifference[i], 0);
        assert.equal(a.modelReference[i], b.modelComparison[i]);
        assert.equal(a.modelComparison[i], b.modelReference[i]);
      }
    }
    near(a.stats.signedMean, -b.stats.signedMean);
    near(a.stats.absoluteMean, b.stats.absoluteMean);
    near(a.stats.spreadMean, b.stats.spreadMean);
    near(a.stats.increasingPercent, b.stats.decreasingPercent);
    near(a.stats.decreasingPercent, b.stats.increasingPercent);
    near(a.stats.unchangedPercent, b.stats.unchangedPercent);
    near(a.stats.referenceMean, b.stats.comparisonMean);
    near(a.stats.comparisonMean, b.stats.referenceMean);
  }
  report.actualReversal = {
    settings: q,
    performance: { ...reverse.performance },
    exactAllFaceSignReversal: true,
    exactAllFaceSpreadPreservation: true,
  };
  report.validations.push(
    'Actual worker request computes all 60 reversed-period annual slots: all four metrics reverse every original face/model change exactly, preserve inter-model spread exactly, swap period means/interannual SD and model signs, and preserve/swap original-area statistics as appropriate.',
  );
});

test('actual identical-period request, edited transfer/parameters and the other scenario retain original annual behavior', async () => {
  const q = {
    ...base,
    referenceStart: 2030,
    futureStart: 2030,
    scenario: 'ssp245',
    method: 0,
    a: 0.19,
    b: 0.11,
    th: 0.55,
  };
  const r = await send(q);
  assert.equal(
    r.performance.simulationCalls,
    30,
    'Overlapping years should reuse all four annual values',
  );
  assert.equal(r.performance.historyEntries, 0);
  for (const metric of metrics) {
    const m = r.metrics[metric];
    for (let face = 0; face < count; face++) {
      assert.equal(m.difference[face], 0);
      assert.equal(m.spread[face], 0);
      assert.equal(m.reference[face], m.comparison[face]);
      assert.equal(m.unchanged[face], 3);
    }
    near(m.stats.unchangedPercent, 100, 1e-9);
  }
  for (let mi = 0; mi < 3; mi++) {
    for (const metric of metrics) {
      const single = legacy({
        ...q,
        type: 'run',
        key: models[mi] + '|ssp245',
        year: 2030,
        day: 1,
        mode: modes[metric],
      }).values;
      for (let face = 0; face < count; face++)
        assert.equal(r.annual[metric][mi * 20 * count + face], single[face]);
    }
  }
  report.editedIdentical = {
    settings: q,
    performance: { ...r.performance },
    exactZeroAllMetrics: true,
  };
  report.validations.push(
    'Actual worker request using SSP2-4.5, edited Annual V1 and 0.19/0.11/0.55 parameters, identical 2030–2039 periods: all metrics exact zero, all three models unchanged; 30 unique annual simulations reused for duplicate slots; annual values match existing single-simulation modes.',
  );
});

test('ensemble worker rejects unsupported scenarios, missing warm-up and periods beyond available climate', async () => {
  for (const q of [
    { ...base, scenario: 'pooled' },
    { ...base, referenceStart: 2021 },
    { ...base, futureStart: 2043 },
    { ...base, referenceStart: 2022.5 },
    { ...base, method: 2 },
    { ...base, a: NaN },
  ]) {
    const r = await sendRaw(q);
    assert.ok(r.error, JSON.stringify(q));
  }
  report.validations.push(
    'Unsupported/pooled scenario, earliest year without warm-up, period exceeding 2051, fractional start, invalid transfer and non-finite parameter requests are rejected.',
  );
});

test('in-flight worker computation yields and cancels before completing all annual simulations', async () => {
  let cancelled = false;
  progressHook = (m) => {
    if (cancelled) return;
    cancelled = true;
    setTimeout(() => {
      worker.dispatch({ type: 'ensembleCancel', id: m.id });
    }, 0);
  };
  progress = [];
  const r = await sendRaw({ ...base, scenario: 'ssp245' });
  progressHook = null;
  assert.equal(r.cancelled, true);
  assert.equal(r.type, 'ensemble');
  assert.ok(progress.length >= 1 && progress.length < 60);
  assert.equal(r.annual, undefined);
  assert.equal(r.metrics, undefined);
  report.cancellation = { completedBeforeCancel: progress.length, total: 60, cancelled: true };
  report.validations.push(
    'Actual background request yields between annual runs and accepts cancellation; cancelled work returns no annual matrices or maps and stops before 60 runs.',
  );
});

test('Grasshopper reference daily values and fixed imported priority remain unchanged after ensemble analysis', () => {
  const q = {
    type: 'run',
    key: 'ACCESS-CM2|ssp585',
    year: 2046,
    day: 276,
    method: 1,
    a: 0.15,
    b: 0.2,
    th: 0.4,
    mode: '0',
  };
  const v = legacy(q).values;
  const weighted = v.reduce((s, value, i) => s + value * areas[i], 0) / totalArea;
  const faceMean = v.reduce((s, value) => s + value, 0) / count;
  const minimum = v.reduce((a, b) => Math.min(a, b), Infinity),
    maximum = v.reduce((a, b) => Math.max(a, b), -Infinity);
  const priority =
    spatial.face_data.monitoring_priority.reduce((s, value, i) => s + value * areas[i], 0) /
    totalArea;
  const actual = {
    weighted,
    faceMean,
    minimum,
    maximum,
    face23308: v[23308],
    face3359: v[3359],
    face21876: v[21876],
    face28342: v[28342],
    priority,
  };
  const targets = {
    weighted: 0.276188,
    faceMean: 0.25836,
    minimum: 0,
    maximum: 0.466406,
    face23308: 0.344047,
    face3359: 0.344929,
    face21876: 0,
    face28342: 0,
    priority: 37.511798,
  };
  for (const [key, target] of Object.entries(targets)) near(actual[key], target, 0.5e-6);
  report.grasshopper = {
    actual,
    suppliedTargets: targets,
    discrepancies: Object.fromEntries(
      Object.entries(targets).map(([key, target]) => [key, actual[key] - target]),
    ),
  };
  report.validations.push(
    'All previously supplied Grasshopper daily/face/min/max references and area-weighted imported monitoring priority agree at six-decimal precision after ensemble calculation.',
  );
});

after(() => {
  if (process.env.ENSEMBLE_REPORT) {
    fs.mkdirSync(path.dirname(process.env.ENSEMBLE_REPORT), { recursive: true });
    fs.writeFileSync(process.env.ENSEMBLE_REPORT, JSON.stringify(report, null, 2));
  }
});
