// V7.1 independent parameter-sensitivity validation; Node built-ins only.
// SENSITIVITY_REPORT=validation/v7.1/scientific-results.json node --test tests/parameter-sensitivity.test.cjs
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
const hash = (value) => crypto.createHash('sha256').update(value).digest('hex');
const climates = Object.fromEntries(
  Object.entries(JSON.parse(block('climateData'))).map(([key, text]) => {
    const bytes = Buffer.from(text, 'base64');
    return [
      key,
      new Float64Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)),
    ];
  }),
);
const metrics = ['mean', 'persistence', 'longest', 'peak'];
const fields = [
  'baseline',
  'alphaLower',
  'alphaUpper',
  'betaLower',
  'betaUpper',
  'minimum',
  'maximum',
  'range',
  'interaction',
  'thresholdLower',
  'thresholdUpper',
];
const alphas = [0.1, 0.15, 0.2],
  betas = [0.15, 0.2, 0.25],
  thresholds = [0.3, 0.4, 0.5];
const experiments = alphas.flatMap((a) => betas.map((b) => ({ a, b, th: 0.4 })));
experiments.push({ a: 0.15, b: 0.2, th: 0.3 }, { a: 0.15, b: 0.2, th: 0.5 });
const base = {
  type: 'sensitivity',
  key: 'ACCESS-CM2|ssp585',
  year: 2046,
  method: 1,
};
const near = (a, b, t = 1e-10) => assert.ok(Math.abs(a - b) <= t, `${a} vs ${b}; tolerance ${t}`);
const report = {
  base: '477d2605cf9a1ac58ed1042fb33a9f01417b48f4',
  faces: count,
  totalArea,
  settings: base,
  definitions: {
    response: 'varied metric minus fixed baseline',
    interaction: 'f(alpha+,beta+) - f(alpha+,beta-) - f(alpha-,beta+) + f(alpha-,beta-)',
    threshold: 'Threshold changes only classification; recurrence, mean and peak remain unchanged',
    units:
      'mean/peak index; persistence means percent and differences percentage points; longest days',
  },
  experiments,
  metrics: {},
  validations: [],
};
const nativeWorker = (postMessage) =>
  new Function(
    'postMessage',
    `let onmessage;\n${code}\nreturn { dispatch:q=>onmessage({data:q}), simulate, climate, diff, aggregateSensitivity, cacheStatus:()=>({summaries:cache.size,histories:[...cache.values()].filter(v=>v.history).length}) };`,
  )(postMessage);
let sequence = 100,
  result,
  transferBuffers,
  progress = [],
  progressHook,
  peak;
const pending = new Map();
const memory = () => {
  const m = process.memoryUsage();
  return {
    rss: m.rss,
    heapUsed: m.heapUsed,
    external: m.external,
    arrayBuffers: m.arrayBuffers,
  };
};
const worker = nativeWorker((m, buffers) => {
  if (peak) {
    const current = memory();
    for (const k of Object.keys(current)) peak[k] = Math.max(peak[k], current[k]);
  }
  if (m.progress) {
    progress.push({ completed: m.completed, total: m.total });
    if (progressHook) progressHook(m);
    return;
  }
  transferBuffers = buffers;
  const resolve = pending.get(m.id);
  if (resolve) {
    pending.delete(m.id);
    resolve(m);
  }
});
const init = { type: 'init', face: spatial.face_data, areas, climates };
worker.dispatch(init);
const oracle = nativeWorker(() => {});
oracle.dispatch(init);
function rawSend(q) {
  return new Promise((resolve) => {
    const request = { ...q, id: ++sequence };
    pending.set(request.id, resolve);
    worker.dispatch(request);
  });
}
async function send(q) {
  const r = await rawSend(q);
  assert.equal(r.error, undefined, r.error);
  assert.equal(r.cancelled, undefined);
  return r;
}
async function fixture() {
  if (result) return result;
  progress = [];
  const before = memory();
  peak = { ...before };
  const started = performance.now();
  result = await send(base);
  report.benchmark = {
    environment: {
      node: process.version,
      platform: process.platform,
      arch: process.arch,
    },
    elapsedMs: performance.now() - started,
    worker: result.performance,
    memoryBefore: before,
    memoryAfter: memory(),
    progressSamplePeak: { ...peak },
    progressEvents: progress.length,
    note: 'Exact worker source executed in a native lexical scope, not an OS worker thread. Node process samples include test/source/geometry allocations and exclude browser/GPU memory; samples need not capture instantaneous peaks.',
  };
  peak = null;
  return result;
}
const weighted = (values) => values.reduce((s, v, i) => s + v * areas[i], 0) / totalArea;
function independentFields(annual, face) {
  const values = Array.from({ length: 11 }, (_, slot) => annual[slot * count + face]);
  const baseline = values[4],
    factorial = values.slice(0, 9);
  const minimum = Math.min(...factorial),
    maximum = Math.max(...factorial);
  return {
    baseline,
    alphaLower: values[1] - baseline,
    alphaUpper: values[7] - baseline,
    betaLower: values[3] - baseline,
    betaUpper: values[5] - baseline,
    minimum,
    maximum,
    range: maximum - minimum,
    interaction: values[8] - values[6] - values[2] + values[0],
    thresholdLower: values[9] - baseline,
    thresholdUpper: values[10] - baseline,
  };
}
function checkDerived(r) {
  for (const metric of metrics) {
    const sums = Object.fromEntries(fields.map((k) => [k, 0]));
    assert.equal(r.annual[metric].length, 11 * count);
    for (let face = 0; face < count; face++) {
      const expected = independentFields(r.annual[metric], face);
      assert.ok(expected.alphaLower <= 0 && expected.alphaUpper >= 0, 'wetting response sign');
      assert.ok(expected.betaLower >= 0 && expected.betaUpper <= 0, 'drying response sign');
      for (const field of fields) {
        assert.equal(r.metrics[metric][field].length, count);
        if (field === 'interaction') near(r.metrics[metric][field][face], expected[field], 1e-12);
        else
          assert.equal(
            r.metrics[metric][field][face],
            expected[field],
            `${metric}/${field}/face${face}`,
          );
        sums[field] += expected[field] * areas[face];
      }
    }
    for (const field of fields)
      near(r.metrics[metric].stats[field + 'Mean'], sums[field] / totalArea, 1e-11);
  }
}

test('V7.1 preserves original data, face IDs, areas, normalization, recurrence and the complete V6.3 worker prefix', () => {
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
  const marker = code.indexOf('// V7.1');
  assert.ok(marker > 0);
  assert.equal(
    hash(code.slice(0, marker).trimEnd()),
    'c6929b153e0ae8175be7006db1a2324764ac48619e88f35033a652fb8adac0df',
  );
  assert.equal(count, 29468);
  assert.equal(areas.length, count);
  assert.ok(areas.every((a) => a > 0));
  const ids = new Set(spatial.geometry.triangle_face_ids);
  assert.equal(ids.size, count);
  for (let i = 0; i < count; i++) assert.ok(ids.has(i));
  assert.equal(Object.keys(climates).length, 6);
  report.validations.push(
    'Immutable source hashes, original 29,468 IDs/areas, exact normalization/recurrence and preserved V6.3 worker prefix.',
  );
});

test('one cold experiment produces all four metrics with eleven unique original annual simulations and bounded memory', async () => {
  const r = await fixture();
  assert.equal(r.type, 'sensitivity');
  assert.equal(r.faceCount, count);
  assert.equal(r.baselineSlot, 4);
  assert.deepEqual(Array.from(r.alphas), alphas);
  assert.deepEqual(Array.from(r.betas), betas);
  assert.deepEqual(Array.from(r.thresholds), thresholds);
  if (Array.isArray(r.experiments))
    for (let slot = 0; slot < 11; slot++) {
      const e = r.experiments[slot];
      assert.equal(e.a, experiments[slot].a);
      assert.equal(e.b, experiments[slot].b);
      assert.equal(e.th, experiments[slot].th);
    }
  assert.equal(r.performance.simulationCalls, 11);
  assert.equal(r.performance.historyEntries, 0);
  assert.ok(r.performance.cacheEntries <= 6);
  assert.equal(r.events.length, 11 * count);
  assert.equal(r.events.BYTES_PER_ELEMENT, 2);
  assert.equal(progress.length, 11);
  progress.forEach((p, i) => {
    assert.equal(p.completed, i + 1);
    assert.equal(p.total, 11);
  });
  for (const metric of metrics) {
    assert.equal(r.annual[metric].length, 11 * count);
    assert.equal(r.annual[metric].BYTES_PER_ELEMENT, 8);
    assert.ok(r.annual[metric].every(Number.isFinite));
  }
  report.validations.push(
    'Cold eleven-run single-year experiment, all four metrics per recurrence, exact shared climate/normalization/warm-up settings, eleven progress states, unchanged six-summary cache and no daily histories.',
  );
});

test('every experiment metric and wetting-event count matches an independent original simulation at every face', async () => {
  const r = await fixture();
  report.experimentAreaMeans = [];
  for (let slot = 0; slot < experiments.length; slot++) {
    const e = experiments[slot],
      expected = oracle.simulate(base.key, base.year, base.method, e.a, e.b, e.th, false);
    const means = {};
    for (const metric of metrics) {
      for (let face = 0; face < count; face++)
        assert.equal(
          r.annual[metric][slot * count + face],
          expected[metric][face],
          `${slot}/${metric}/face${face}`,
        );
      means[metric] = weighted(expected[metric]);
    }
    for (let face = 0; face < count; face++)
      assert.equal(
        r.events[slot * count + face],
        expected.events[face],
        `event slot${slot}/face${face}`,
      );
    report.experimentAreaMeans.push({
      slot,
      ...e,
      ...means,
      events: weighted(expected.events),
    });
  }
  report.validations.push(
    'Every raw annual result for all eleven settings, all four metrics and event counts exactly equals a separate original simulate() at every original face.',
  );
});

test('signed alpha/beta responses, factorial extrema/range and corner interaction agree with independent all-face aggregation and original areas', async () => {
  const r = await fixture();
  checkDerived(r);
  const faces = [
    ...new Set([
      0,
      3359,
      23308,
      21876,
      28342,
      ...spatial.monitoring_sites.map((s) => s.face_id),
      count - 1,
    ]),
  ];
  for (const metric of metrics)
    report.metrics[metric] = {
      unit:
        metric === 'persistence'
          ? 'means %, signed responses/range/interaction pp'
          : metric === 'longest'
            ? 'days'
            : 'index',
      statistics: r.metrics[metric].stats,
      selectedFaces: Object.fromEntries(
        faces.map((face) => [
          face,
          {
            ...independentFields(r.annual[metric], face),
            factorial: Array.from(
              { length: 9 },
              (_, slot) => r.annual[metric][slot * count + face],
            ),
            thresholdValues: [9, 4, 10].map((slot) => r.annual[metric][slot * count + face]),
            thresholdEvents: [9, 4, 10].map((slot) => r.events[slot * count + face]),
          },
        ]),
      ),
    };
  report.validations.push(
    'All-face lower/upper alpha and beta responses use varied minus baseline, factorial min/max/range and unnormalized corner interaction match independent aggregation, and all map means use original areas.',
  );
});

test('baseline agrees exactly with the original annual simulation and identical-parameter responses are exact zero', async () => {
  const r = await fixture(),
    expected = oracle.simulate(base.key, base.year, base.method, 0.15, 0.2, 0.4, false);
  for (const metric of metrics) {
    const zero = worker.diff(r.metrics[metric].baseline, r.metrics[metric].baseline);
    for (let face = 0; face < count; face++) {
      assert.equal(r.metrics[metric].baseline[face], expected[metric][face]);
      assert.equal(r.annual[metric][4 * count + face] - r.metrics[metric].baseline[face], 0);
      assert.equal(zero[face], 0);
    }
  }
  report.validations.push(
    'The central factorial result is the original baseline at every face; baseline-minus-identical-baseline is exact zero, not a tolerance-based classification.',
  );
});

test('threshold changes leave recurrence-dependent mean and peak exactly unchanged and alter only threshold-classified summaries', async () => {
  const r = await fixture();
  for (const metric of ['mean', 'peak'])
    for (let face = 0; face < count; face++) {
      const baseline = r.annual[metric][4 * count + face];
      assert.equal(r.annual[metric][9 * count + face], baseline);
      assert.equal(r.annual[metric][10 * count + face], baseline);
      assert.equal(r.metrics[metric].thresholdLower[face], 0);
      assert.equal(r.metrics[metric].thresholdUpper[face], 0);
    }
  for (const metric of ['persistence', 'longest'])
    for (let face = 0; face < count; face++) {
      assert.ok(r.annual[metric][9 * count + face] >= r.annual[metric][4 * count + face]);
      assert.ok(r.annual[metric][4 * count + face] >= r.annual[metric][10 * count + face]);
    }
  // Validation-only histories: the deployed sensitivity experiment requests none.
  // Copy the original Float32 baseline before another threshold can evict it.
  const baselineHistory = oracle
    .simulate(base.key, base.year, base.method, 0.15, 0.2, 0.4, true)
    .history.slice();
  const baselineBytes = Buffer.from(
    baselineHistory.buffer,
    baselineHistory.byteOffset,
    baselineHistory.byteLength,
  );
  const compared = [];
  for (const th of [0.3, 0.5]) {
    const history = oracle.simulate(base.key, base.year, base.method, 0.15, 0.2, th, true).history;
    assert.equal(history.length, baselineHistory.length);
    assert.ok(
      baselineBytes.equals(Buffer.from(history.buffer, history.byteOffset, history.byteLength)),
      'all-face daily states must be threshold invariant',
    );
    compared.push({ threshold: th, exactFloat32StateEquality: true });
  }
  // This numerical unit diagnostic is not climate data or an application result.
  const below = 0.3 - 1e-9,
    rounded = Math.fround(below);
  assert.ok(below < 0.3 && rounded >= 0.3);
  report.thresholdStateInvariance = {
    originalHistoryPrecision: 'Float32',
    statesComparedPerThreshold: baselineHistory.length,
    comparedToBaselineThreshold: 0.4,
    compared,
    precisionDiagnostic: {
      kind: 'IEEE-754 unit diagnostic only; not simulated climate data',
      doubleState: below,
      float32State: rounded,
      threshold: 0.3,
      exactClassification: below >= 0.3,
      float32Classification: rounded >= 0.3,
    },
    note: 'The full original cached daily histories are identical at their Float32 storage precision across all thresholds. Mean/peak are independently exact at Float64 precision. Product sensitivity stores no daily histories and uses original Float64 classifications through separate original simulate() runs.',
  };
  report.validations.push(
    'All threshold means/peaks are bit-for-bit identical, both threshold response maps exact zero, and all-face original Float32 daily histories are byte-identical across thresholds. An explicit IEEE-754 diagnostic proves rounded-history reclassification can change a threshold result. Lower thresholds cannot reduce wetness persistence/longest wet periods; no monotonic wetting-event assumption is imposed.',
  );
});

function independentFaceHistory(key, year, method, face) {
  const raw = climates[key],
    f = spatial.face_data;
  const wmax = Math.max(...f.wdr_base),
    smax = Math.max(...f.sr_base),
    kmax = Math.max(...f.k_annual);
  let rr = 0,
    sr = 0,
    vr = 0;
  for (let j = 0; j < 4017; j++) {
    const p = j * 5,
      t = raw[p + 3];
    rr += raw[p] * raw[p + 1];
    sr += raw[p + 2];
    vr += 0.6108 * Math.exp((17.27 * t) / (t + 237.3)) * (1 - raw[p + 4] / 100);
  }
  rr /= 4017;
  sr /= 4017;
  vr /= 4017;
  const start = Date.UTC(2021, 0, 1),
    day = 86400000,
    idx = (y) => Math.round((Date.UTC(y, 0, 1) - start) / day);
  const first = idx(year),
    end = idx(year + 1),
    states = [];
  let m = 0;
  for (let j = idx(year - 1); j < end; j++) {
    const p = j * 5,
      t = raw[p + 3],
      vpd = 0.6108 * Math.exp((17.27 * t) / (t + 237.3)) * (1 - raw[p + 4] / 100);
    const month = new Date(start + j * day).getUTCMonth(),
      season =
        month >= 2 && month <= 4
          ? 'k_spring'
          : month >= 5 && month <= 7
            ? 'k_summer'
            : month >= 8 && month <= 10
              ? 'k_autumn'
              : 'k_winter';
    const k = method ? f[season][face] / kmax : f.sr_base[face] / smax;
    const r = (0.15 * (raw[p] * raw[p + 1])) / rr,
      solar = (0.5 * 0.2 * raw[p + 2]) / sr,
      drying = 0.03 + (0.5 * 0.2 * vpd) / vr;
    m = (1 - (1 - m) * Math.exp(-r * (f.wdr_base[face] / wmax))) * Math.exp(-(drying + solar * k));
    if (j >= first) states.push(m);
  }
  return states;
}
function classify(states, threshold) {
  let wetDays = 0,
    run = 0,
    longest = 0,
    events = 0,
    previousWet = false;
  for (let d = 0; d < states.length; d++) {
    const wet = states[d] >= threshold;
    if (wet) {
      wetDays++;
      run++;
      longest = Math.max(longest, run);
      if (d > 0 && !previousWet) events++;
    } else run = 0;
    previousWet = wet;
  }
  return {
    persistence: (wetDays / states.length) * 100,
    longest,
    events,
    firstDayWet: states[0] >= threshold,
  };
}

test('selected face and both monitoring sites retain actual Float64 threshold classification and original event-count convention', async () => {
  const r = await fixture(),
    faces = [23308, ...spatial.monitoring_sites.map((s) => s.face_id)];
  report.thresholdExamples = [];
  for (const face of faces) {
    const states = independentFaceHistory(base.key, base.year, base.method, face);
    const rows = thresholds.map((th, index) => {
      const slot = [9, 4, 10][index],
        c = classify(states, th);
      near(r.annual.persistence[slot * count + face], c.persistence, 0);
      assert.equal(r.annual.longest[slot * count + face], c.longest);
      assert.equal(r.events[slot * count + face], c.events);
      return { threshold: th, ...c };
    });
    report.thresholdExamples.push({
      face,
      days: states.length,
      firstDayMoisture: states[0],
      results: rows,
    });
  }
  assert.deepEqual(classify([0.6, 0.5, 0.1, 0.7], 0.5), {
    persistence: 75,
    longest: 2,
    events: 1,
    firstDayWet: true,
  });
  report.validations.push(
    'Independent selected-face Float64 streaming recurrence verifies threshold >= classification, wet days/longest/events at all three thresholds for both monitoring sites; Jan1 initially wet does not count as a new event.',
  );
});

test('all zero-WDR faces retain exact zero states, annual metrics, event counts and sensitivity responses', async () => {
  const r = await fixture(),
    zero = spatial.face_data.wdr_base.map((v, i) => (v === 0 ? i : -1)).filter((i) => i >= 0);
  assert.ok(zero.length > 0);
  for (const face of zero) {
    for (let slot = 0; slot < 11; slot++) {
      for (const metric of metrics) assert.equal(r.annual[metric][slot * count + face], 0);
      assert.equal(r.events[slot * count + face], 0);
    }
    for (const metric of metrics)
      for (const field of fields) assert.equal(r.metrics[metric][field][face], 0);
  }
  report.zeroWDR = {
    faces: zero.length,
    areaPercent: (zero.reduce((s, i) => s + areas[i], 0) / totalArea) * 100,
  };
  report.validations.push(
    'Every original zero-WDR face remains zero for all experiment metrics, events, ranges/interactions and signed sensitivity responses.',
  );
});

test('edited models/scenario/year/solar settings retain shared climate inputs and independent original simulation outputs', async () => {
  report.editedCases = [];
  for (const q of [
    { ...base, key: 'MRI-ESM2-0|ssp245', year: 2032, method: 0 },
    { ...base, key: 'MIROC6|ssp585', year: 2030, method: 1 },
  ]) {
    const r = await send(q);
    checkDerived(r);
    for (let slot = 0; slot < 11; slot++) {
      const e = experiments[slot],
        expected = oracle.simulate(q.key, q.year, q.method, e.a, e.b, e.th, false);
      for (const metric of metrics)
        for (let face = 0; face < count; face++)
          assert.equal(r.annual[metric][slot * count + face], expected[metric][face]);
      for (let face = 0; face < count; face++)
        assert.equal(r.events[slot * count + face], expected.events[face]);
    }
    report.editedCases.push({
      settings: q,
      days: q.year === 2032 ? 366 : 365,
      performance: r.performance,
      statistics: Object.fromEntries(metrics.map((m) => [m, r.metrics[m].stats])),
    });
  }
  report.validations.push(
    'All three models, both scenarios, Annual V1/Seasonal V2.1 and leap/common years retain exact all-face original outputs under the fixed experiment settings.',
  );
});

test('transferred sensitivity matrices/maps are independent of the original bounded annual cache', async () => {
  const r = await fixture();
  assert.ok(transferBuffers?.length > 0);
  const status = worker.cacheStatus();
  assert.ok(status.summaries <= 6);
  assert.ok(status.histories <= 2);
  const before = r.annual.mean[4 * count + 23308];
  const expected = oracle.simulate(base.key, base.year, base.method, 0.15, 0.2, 0.4, false)
    .mean[23308];
  assert.equal(before, expected);
  const baseline = worker.simulate(base.key, base.year, base.method, 0.15, 0.2, 0.4, false);
  r.annual.mean[4 * count + 23308] = -123;
  assert.equal(baseline.mean[23308], expected);
  r.annual.mean[4 * count + 23308] = before;
  report.validations.push(
    'Response matrices/maps are copied before transfer and do not detach or mutate the original six-summary/two-history cache.',
  );
});

test('invalid shared simulation settings are rejected without running a sensitivity experiment', async () => {
  for (const q of [
    { ...base, key: 'ACCESS-CM2|ssp370' },
    { ...base, key: '__proto__' },
    { ...base, year: 2021 },
    { ...base, year: 2047 },
    { ...base, year: 2030.5 },
    { ...base, method: 2 },
    { ...base, method: NaN },
    { ...base, a: 0.15 },
    { ...base, b: 0.2 },
    { ...base, th: 0.4 },
    { ...base, alphas },
    { ...base, betas },
    { ...base, thresholds },
    { ...base, experiments },
  ]) {
    const r = await rawSend(q);
    assert.ok(r.error, JSON.stringify(q));
    assert.equal(r.annual, undefined);
  }
  report.validations.push(
    'Unsupported/prototype experiment keys, unavailable/fractional years and unsupported/nonfinite solar methods are rejected.',
  );
});

test('in-flight sensitivity calculation yields for cancellation and does not return stale experiment data', async () => {
  let cancelled = false;
  progress = [];
  progressHook = (m) => {
    if (!cancelled) {
      cancelled = true;
      setTimeout(() => worker.dispatch({ type: 'sensitivityCancel', id: m.id }), 0);
    }
  };
  const r = await rawSend({ ...base, key: 'ACCESS-CM2|ssp245' });
  progressHook = null;
  assert.equal(r.cancelled, true);
  assert.ok(progress.length > 0 && progress.length < 11);
  assert.equal(r.annual, undefined);
  assert.equal(r.metrics, undefined);
  report.cancellation = {
    completedBeforeCancel: progress.length,
    total: 11,
    cancelled: true,
  };
  report.validations.push(
    'Worker cancellation is accepted between annual simulations, stops before eleven outputs and returns no obsolete bundle.',
  );
});

test('Grasshopper daily reference and imported monitoring priority remain unchanged after sensitivity analysis', () => {
  const r = oracle.simulate('ACCESS-CM2|ssp585', 2046, 1, 0.15, 0.2, 0.4, true);
  const day = r.history.subarray(275 * count, 276 * count);
  const actual = {
    weighted: weighted(day),
    faceMean: day.reduce((s, x) => s + x, 0) / count,
    minimum: Math.min(...day),
    maximum: Math.max(...day),
    face23308: day[23308],
    face3359: day[3359],
    face21876: day[21876],
    face28342: day[28342],
    priority: weighted(spatial.face_data.monitoring_priority),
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
    discrepancies: Object.fromEntries(Object.entries(targets).map(([k, v]) => [k, actual[k] - v])),
  };
  report.validations.push(
    'All supplied Grasshopper daily/face/min/max and imported-priority references agree at the available six-decimal precision; no formulas adjusted.',
  );
});

after(() => {
  if (process.env.SENSITIVITY_REPORT) {
    fs.mkdirSync(path.dirname(process.env.SENSITIVITY_REPORT), {
      recursive: true,
    });
    fs.writeFileSync(process.env.SENSITIVITY_REPORT, JSON.stringify(report, null, 2));
  }
});
