// V6.2 scientific checks; Node built-ins only:
//   SCENARIO_REPORT=<optional JSON path> node --test tests/scenario-comparison.test.cjs
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const bytes = fs.readFileSync(path.join(root, 'avery_spatial_data.json'));
const spatial = JSON.parse(bytes),
  areas = spatial.geometry.face_areas;
const count = spatial.metadata.face_count,
  totalArea = areas.reduce((s, a) => s + a, 0);
const block = (id) =>
  html.match(new RegExp(`<script[^>]*id="${id}"[^>]*>([\\s\\S]*?)<\\/script>`))[1];
const code = block('workerCode');
const hash = (x) => crypto.createHash('sha256').update(x).digest('hex');
const climates = Object.fromEntries(
  Object.entries(JSON.parse(block('climateData'))).map(([key, text]) => {
    const b = Buffer.from(text, 'base64');
    return [key, new Float64Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))];
  }),
);
let answer, transfers;
const context = vm.createContext({
  postMessage: (m, buffers) => {
    if (!m.progress) {
      answer = m;
      transfers = buffers;
    }
  },
});
vm.runInContext(code, context);
context.request = { type: 'init', face: spatial.face_data, areas, climates };
vm.runInContext('onmessage({data:request})', context);
function rawSend(q) {
  answer = transfers = undefined;
  context.request = q;
  vm.runInContext('onmessage({data:request})', context);
  assert.ok(answer, `No worker response for ${q.type}`);
  return answer;
}
function send(q) {
  const r = rawSend(q);
  assert.equal(r.error, undefined, r.error);
  return r;
}
const base = {
  id: 100,
  type: 'compare',
  comparisonMode: 'scenario',
  key: 'ACCESS-CM2|ssp245',
  comparisonKey: 'ACCESS-CM2|ssp585',
  referenceYear: 2046,
  comparisonYear: 2046,
  method: 1,
  a: 0.15,
  b: 0.2,
  th: 0.4,
  metric: 'mean',
};
const modes = { mean: '1', persistence: '2', longest: '3', peak: '5' };
const report = {
  base: 'ac3db24ddf78577c60bdd9f91bf5315e08920e82',
  faces: count,
  totalArea,
  experiments: Object.keys(climates),
  normalization: {},
  comparisons: {},
  editedCases: [],
  validations: [],
};
const near = (a, b, t = 1e-10) => assert.ok(Math.abs(a - b) <= t, `${a} vs ${b}, tolerance ${t}`);
function annual(q, key, year = q.referenceYear) {
  return send({ ...q, id: 200, type: 'run', key, year, day: 1, mode: modes[q.metric] }).values;
}
function independentStats(a, b) {
  let r = 0,
    c = 0,
    s = 0,
    abs = 0,
    inc = 0,
    dec = 0,
    eq = 0,
    min = Infinity,
    max = -Infinity;
  for (let i = 0; i < count; i++) {
    const d = b[i] - a[i],
      area = areas[i];
    r += a[i] * area;
    c += b[i] * area;
    s += d * area;
    abs += Math.abs(d) * area;
    if (d > 0) inc += area;
    else if (d < 0) dec += area;
    else eq += area;
    min = Math.min(min, d);
    max = Math.max(max, d);
  }
  return {
    referenceMean: r / totalArea,
    comparisonMean: c / totalArea,
    signedMean: s / totalArea,
    absoluteMean: abs / totalArea,
    increasingPercent: (100 * inc) / totalArea,
    decreasingPercent: (100 * dec) / totalArea,
    unchangedPercent: (100 * eq) / totalArea,
    minDifference: min,
    maxDifference: max,
  };
}
function check(r, a, b) {
  assert.equal(r.type, 'compare');
  for (const k of ['reference', 'comparison', 'difference']) {
    assert.equal(r[k].length, count);
    assert.equal(r[k].BYTES_PER_ELEMENT, 8);
    assert.ok(r[k].every(Number.isFinite));
  }
  for (let i = 0; i < count; i++) {
    assert.equal(r.reference[i], a[i], `reference face ${i}`);
    assert.equal(r.comparison[i], b[i], `comparison face ${i}`);
    assert.equal(r.difference[i], b[i] - a[i], `difference face ${i}`);
  }
  for (const [k, v] of Object.entries(independentStats(a, b))) near(r.stats[k], v);
  near(r.stats.increasingPercent + r.stats.decreasingPercent + r.stats.unchangedPercent, 100, 1e-9);
  near(r.stats.signedMean, r.stats.comparisonMean - r.stats.referenceMean, 1e-12);
}

test('V6.2 preserves immutable data, all original face IDs, normalization and recurrence', () => {
  assert.equal(hash(bytes), 'c6579a0e9a38ee9a709a7eec04e297066eca7f8faaf43822afe1d3fd00a9f7ad');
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
  assert.equal(Object.keys(climates).length, 6);
  const ids = new Set(spatial.geometry.triangle_face_ids);
  assert.equal(ids.size, count);
  for (let i = 0; i < count; i++) assert.ok(ids.has(i));
  report.validations.push(
    'unchanged spatial/geometry/climate bytes, 29,468 original IDs, normalization and recurrence source',
  );
});

test('every experiment retains its own 2021–2031 rain-wind, solar and VPD normalization statistics', () => {
  for (const [key, raw] of Object.entries(climates)) {
    let rainWind = 0,
      solar = 0,
      vpd = 0;
    for (let i = 0; i < 4017; i++) {
      const p = i * 5,
        t = raw[p + 3];
      rainWind += raw[p] * raw[p + 1];
      solar += raw[p + 2];
      vpd += 0.6108 * Math.exp((17.27 * t) / (t + 237.3)) * (1 - raw[p + 4] / 100);
    }
    const expected = { rainWind: rainWind / 4017, solar: solar / 4017, vpd: vpd / 4017 };
    context.climateKey = key;
    const c = vm.runInContext('climate(climateKey)', context);
    near(c.rr, expected.rainWind, 1e-12);
    near(c.sr, expected.solar, 1e-12);
    near(c.vr, expected.vpd, 1e-12);
    report.normalization[key] = expected;
  }
  report.validations.push(
    'each of the six experiments uses its own unchanged reference climate statistics; no shared or physical-unit reinterpretation',
  );
});

test('all four scenario metrics match legacy single-experiment outputs for every original face and area statistic', () => {
  for (const metric of Object.keys(modes)) {
    const q = { ...base, metric },
      r = send(q),
      a = annual(q, q.key),
      b = annual(q, q.comparisonKey);
    check(r, a, b);
    assert.equal(r.days.reference, 365);
    assert.equal(r.days.comparison, 365);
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
    'four metrics match original annual modes on all 29,468 face indices; independent original-area statistics and shares sum to 100%',
  );
});

test('identical scenarios produce exact zero differences for every metric under either scenario', () => {
  for (const key of ['ACCESS-CM2|ssp245', 'ACCESS-CM2|ssp585'])
    for (const metric of Object.keys(modes)) {
      const r = send({ ...base, key, comparisonKey: key, metric });
      for (let i = 0; i < count; i++) assert.equal(r.difference[i], 0, `face ${i}`);
      for (const k of [
        'signedMean',
        'absoluteMean',
        'minDifference',
        'maxDifference',
        'increasingPercent',
        'decreasingPercent',
      ])
        assert.equal(r.stats[k], 0, k);
      near(r.stats.unchangedPercent, 100, 1e-9);
    }
  report.validations.push(
    'identical scenarios: exact zero arrays for both scenarios/all metrics; 100% unchanged original area',
  );
});

test('reversing scenarios negates every difference and swaps sign-area statistics', () => {
  for (const metric of Object.keys(modes)) {
    const a = send({ ...base, metric }),
      b = send({ ...base, metric, key: base.comparisonKey, comparisonKey: base.key });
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
    'all-face exact scenario reversal, signed/absolute aggregates, extrema and increasing/decreasing/unchanged area',
  );
});

test('all three models and edited shared transfer/parameters use the correct paired scenario outputs', () => {
  for (const q of [
    base,
    {
      ...base,
      key: 'MRI-ESM2-0|ssp245',
      comparisonKey: 'MRI-ESM2-0|ssp585',
      referenceYear: 2032,
      comparisonYear: 2032,
      method: 0,
      a: 0.21,
      b: 0.27,
      th: 0.35,
      metric: 'persistence',
    },
    {
      ...base,
      key: 'MIROC6|ssp245',
      comparisonKey: 'MIROC6|ssp585',
      referenceYear: 2030,
      comparisonYear: 2030,
      method: 1,
      a: 0.17,
      b: 0.22,
      th: 0.45,
      metric: 'peak',
    },
  ]) {
    const r = send(q);
    check(r, annual(q, q.key), annual(q, q.comparisonKey));
    report.editedCases.push({ settings: q, stats: { ...r.stats } });
  }
  report.validations.push(
    'ACCESS-CM2, MRI-ESM2-0 and MIROC6; shared edited annual/seasonal methods and parameters, persistence difference in percentage points',
  );
});

test('selected-face scenario histories match the original recurrence for both sites and leap/common years', () => {
  for (const year of [2028, 2029])
    for (const face of year === 2028
      ? [23308, ...spatial.monitoring_sites.map((s) => s.face_id)]
      : [23308]) {
      const q = {
          ...base,
          type: 'compareHistory',
          referenceYear: year,
          comparisonYear: year,
          face,
        },
        r = send(q),
        days = year === 2028 ? 366 : 365;
      assert.equal(r.type, 'compareHistory');
      assert.equal(r.face, face);
      assert.equal(r.referenceDays, days);
      assert.equal(r.comparisonDays, days);
      for (const [field, key] of [
        ['reference', q.key],
        ['comparison', q.comparisonKey],
      ]) {
        assert.equal(r[field].length, days);
        assert.equal(r[field].BYTES_PER_ELEMENT, 4);
        const h = send({ ...q, type: 'history', key, year });
        for (let d = 0; d < days; d++)
          assert.equal(r[field][d], h.series[d], `${key}, ${year}, face ${face}, day ${d + 1}`);
        for (const day of [1, 59, 60, 61, days])
          assert.equal(
            r[field][day - 1],
            send({ ...q, type: 'run', key, year, day, mode: '0' }).values[face],
          );
      }
      if (face === 23308)
        report['history' + year] = {
          face,
          year,
          days,
          referenceFebruaryBoundary: Array.from(r.reference.slice(58, 61)),
          comparisonFebruaryBoundary: Array.from(r.comparison.slice(58, 61)),
        };
    }
  report.validations.push(
    'actual 366/365-day scenario histories for reference face and both sites; complete daily-series and sampled daily-map equivalence',
  );
});

test('V6.1 legacy and explicit temporal comparisons remain identical to original annual outputs', () => {
  const legacy = {
    id: 300,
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
  const a = send(legacy),
    b = send({ ...legacy, comparisonMode: 'temporal', comparisonKey: legacy.key });
  check(a, annual(legacy, legacy.key, 2026), annual(legacy, legacy.key, 2046));
  for (const k of ['reference', 'comparison', 'difference'])
    for (let i = 0; i < count; i++) assert.equal(a[k][i], b[k][i]);
  near(a.stats.referenceMean, 0.2524214917915507, 1e-12);
  near(a.stats.comparisonMean, 0.24692502809488137, 1e-12);
  report.temporalRegression = { settings: legacy, stats: { ...a.stats } };
  report.validations.push(
    'legacy V6.1 contract and explicit Temporal Comparison retain exact face arrays and original 2026→2046 means',
  );
});

test('Grasshopper daily reference and imported monitoring priority remain unchanged', () => {
  const values = send({
    ...base,
    type: 'run',
    key: 'ACCESS-CM2|ssp585',
    year: 2046,
    day: 276,
    mode: '0',
  }).values;
  const result = {
    weighted: values.reduce((s, v, i) => s + v * areas[i], 0) / totalArea,
    faceMean: values.reduce((s, v) => s + v, 0) / count,
    minimum: Math.min(...values),
    maximum: Math.max(...values),
    face23308: values[23308],
    face3359: values[3359],
    face21876: values[21876],
    face28342: values[28342],
    priority:
      spatial.face_data.monitoring_priority.reduce((s, v, i) => s + v * areas[i], 0) / totalArea,
  };
  for (const [k, target] of Object.entries({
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
    near(result[k], target, 0.0000005);
  report.grasshopper = result;
  report.validations.push(
    'all supplied Grasshopper reference targets and imported priority retain six-decimal agreement',
  );
});

test('scenario buffers are independent cache-safe copies and annual caches remain bounded', () => {
  const q = { ...base, metric: 'mean' },
    r = send(q),
    value = r.reference[23308];
  assert.notEqual(r.reference.buffer, r.comparison.buffer);
  assert.notEqual(r.reference.buffer, r.difference.buffer);
  assert.notEqual(r.comparison.buffer, r.difference.buffer);
  for (const k of ['reference', 'comparison', 'difference'])
    assert.ok(transfers.includes(r[k].buffer));
  r.reference[23308] = -999;
  assert.equal(annual(q, q.key)[23308], value);
  assert.equal(send(q).reference[23308], value);
  const h = send({ ...q, type: 'compareHistory', comparisonKey: q.key, face: 23308 });
  assert.notEqual(h.reference.buffer, h.comparison.buffer);
  const daily = h.comparison[0];
  h.reference[0] = -999;
  assert.equal(h.comparison[0], daily);
  const bounds = vm.runInContext(
    '({summaries:cache.size,histories:[...cache.values()].filter(x=>x.history).length})',
    context,
  );
  assert.ok(bounds.summaries <= 6);
  assert.ok(bounds.histories <= 2);
  report.cacheBounds = { summaries: bounds.summaries, histories: bounds.histories };
  report.validations.push(
    'independent transferable summaries/histories and retained six-summary/two-history cache bounds',
  );
});

test('scenario mode rejects mixed years/models, unsupported experiment keys and future model comparison', () => {
  for (const q of [
    { ...base, comparisonYear: 2045 },
    { ...base, comparisonKey: 'MRI-ESM2-0|ssp585' },
    { ...base, comparisonKey: 'ACCESS-CM2|ssp126' },
    { ...base, comparisonMode: 'model' },
  ])
    assert.equal(typeof rawSend(q).error, 'string');
  report.validations.push(
    'invalid mixed-year/model/unsupported scenario requests rejected; future Model Comparison is not implemented',
  );
});

after(() => {
  if (process.env.SCENARIO_REPORT)
    fs.writeFileSync(process.env.SCENARIO_REPORT, JSON.stringify(report, null, 2));
});
