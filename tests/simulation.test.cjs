// No build step or third-party dependency: node --test tests/simulation.test.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const spatialBytes = fs.readFileSync(path.join(root, 'avery_spatial_data.json'));
const spatial = JSON.parse(spatialBytes);
const block = (id) =>
  html.match(new RegExp(`<script[^>]*id="${id}"[^>]*>([\\s\\S]*?)<\\/script>`))[1];
const climates = Object.fromEntries(
  Object.entries(JSON.parse(block('climateData'))).map(([key, data]) => {
    const bytes = Buffer.from(data, 'base64');
    return [
      key,
      new Float64Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)),
    ];
  }),
);
let answer;
const worker = vm.createContext({
  postMessage: (m) => {
    if (!m.progress) answer = m;
  },
});
vm.runInContext(block('workerCode'), worker);
function send(q) {
  answer = null;
  worker.request = q;
  vm.runInContext('onmessage({data:request})', worker);
  assert.ok(answer);
  assert.equal(answer.error, undefined);
  return answer;
}
worker.request = { type: 'init', face: spatial.face_data, climates };
vm.runInContext('onmessage({data:request})', worker);
const reference = {
  id: 1,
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
const mean = (v, areas) =>
  v.reduce((s, x, i) => s + x * (areas ? areas[i] : 1), 0) /
  (areas ? areas.reduce((s, x) => s + x, 0) : v.length);
const near = (actual, expected, tolerance = 0.0000005) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} vs ${expected}`);
// Independent single-face, double-precision reference including the prior warm-up year.
function faceReference(q, face) {
  const dayms = 86400000,
    start = Date.UTC(2021, 0, 1),
    idx = (y) => Math.round((Date.UTC(y, 0, 1) - start) / dayms),
    raw = climates[q.key],
    f = spatial.face_data;
  let rainMean = 0,
    solarMean = 0,
    vpdMean = 0;
  const vpd = (j) => {
    const p = j * 5,
      t = raw[p + 3];
    return 0.6108 * Math.exp((17.27 * t) / (t + 237.3)) * (1 - raw[p + 4] / 100);
  };
  for (let j = 0; j < 4017; j++) {
    rainMean += (raw[j * 5] * raw[j * 5 + 1]) / 4017;
    solarMean += raw[j * 5 + 2] / 4017;
    vpdMean += vpd(j) / 4017;
  }
  const wm = Math.max(...f.wdr_base),
    sm = Math.max(...f.sr_base),
    km = Math.max(...f.k_annual),
    series = [];
  let m = 0,
    sum = 0,
    peak = 0,
    wetDays = 0,
    longest = 0,
    run = 0,
    events = 0,
    previous = false;
  for (let j = idx(q.year - 1); j < idx(q.year + 1); j++) {
    const month = new Date(start + j * dayms).getUTCMonth() + 1,
      season =
        month >= 3 && month <= 5
          ? 'spring'
          : month >= 6 && month <= 8
            ? 'summer'
            : month >= 9 && month <= 11
              ? 'autumn'
              : 'winter',
      k = q.method ? f['k_' + season][face] / km : f.sr_base[face] / sm;
    const wetting =
      1 -
      (1 - m) *
        Math.exp((((-q.a * raw[j * 5] * raw[j * 5 + 1]) / rainMean) * f.wdr_base[face]) / wm);
    m =
      wetting *
      Math.exp(
        -(0.03 + (0.5 * q.b * vpd(j)) / vpdMean + ((0.5 * q.b * raw[j * 5 + 2]) / solarMean) * k),
      );
    if (j < idx(q.year)) continue;
    series.push(m);
    sum += m;
    peak = Math.max(peak, m);
    const wet = m >= q.th;
    if (wet) {
      wetDays++;
      longest = Math.max(longest, ++run);
      if (series.length > 1 && !previous) events++;
    } else run = 0;
    previous = wet;
  }
  return { series, mean: sum / series.length, peak, wetDays, longest, events };
}
test('V4 spatial export, all face IDs and six climate datasets remain intact', () => {
  assert.equal(
    crypto.createHash('sha256').update(spatialBytes).digest('hex'),
    'c6579a0e9a38ee9a709a7eec04e297066eca7f8faaf43822afe1d3fd00a9f7ad',
  );
  assert.equal(spatial.metadata.face_count, 29468);
  assert.equal(new Set(spatial.geometry.triangle_face_ids).size, 29468);
  assert.equal(Object.keys(climates).length, 6);
  assert.equal(
    crypto.createHash('sha256').update(block('geomData')).digest('hex'),
    '7ab418a2ce228bc2fff3f5e326df7f322ab69130d02fdd4bbe43e5176da2d267',
  );
  assert.equal(
    crypto.createHash('sha256').update(block('climateData')).digest('hex'),
    '22c1ac1b5a6a57de0a107cf53e090b4b00cf127f57bd1a41e6b4754f0865f8d8',
  );
  for (const data of Object.values(climates)) {
    assert.equal(data.length, 11322 * 5);
    assert.ok(data.every(Number.isFinite));
  }
  assert.ok(
    html.includes('angleDeg:0.831664, translationFt:[-6.97125225,0.00972549,0.083333333333]'),
  );
});
test('Grasshopper reference agrees at all six-decimal targets', () => {
  const v = send(reference).values;
  near(mean(v, spatial.geometry.face_areas), 0.276188);
  near(mean(v), 0.25836);
  near(Math.min(...v), 0);
  near(Math.max(...v), 0.466406);
  near(v[23308], 0.344047);
  near(v[3359], 0.344929);
  assert.equal(v[21876], 0);
  assert.equal(v[28342], 0);
  near(mean(spatial.face_data.monitoring_priority, spatial.geometry.face_areas), 37.511798);
});
test('selected-face history uses actual cached daily values and original summaries', () => {
  for (const face of [
    23308,
    3359,
    21876,
    28342,
    ...spatial.monitoring_sites.map((s) => s.face_id),
  ]) {
    const q = { ...reference, type: 'history', face },
      h = send(q),
      r = faceReference(q, face);
    assert.equal(h.days, 365);
    for (let d = 0; d < h.days; d++) near(h.series[d], r.series[d], 3e-8);
    for (const field of ['mean', 'peak']) near(h[field], r[field], 1e-12);
    for (const field of ['wetDays', 'longest', 'events']) assert.equal(h[field], r[field]);
    for (const day of [1, 59, 60, 276, 365])
      assert.equal(send({ ...reference, day }).values[face], h.series[day - 1]);
  }
});
test('leap year has 366 continuous days including February 29 and December 31', () => {
  const q = { ...reference, year: 2028, type: 'history', face: 23308 },
    h = send(q),
    r = faceReference(q, q.face);
  assert.equal(h.days, 366);
  for (let d = 0; d < 366; d++) near(h.series[d], r.series[d], 3e-8);
  for (const day of [59, 60, 61, 366])
    assert.equal(send({ ...q, type: 'run', mode: '0', day }).values[q.face], h.series[day - 1]);
});
test('model, scenario, annual transfer and edited parameters use the correct recurrence', () => {
  const q = {
      ...reference,
      key: 'MRI-ESM2-0|ssp245',
      year: 2032,
      method: 0,
      a: 0.21,
      b: 0.27,
      th: 0.35,
      type: 'history',
      face: 23308,
    },
    h = send(q),
    r = faceReference(q, q.face);
  for (let d = 0; d < h.days; d++) near(h.series[d], r.series[d], 3e-8);
  for (const field of ['mean', 'peak']) near(h[field], r[field], 1e-12);
  for (const field of ['wetDays', 'longest', 'events']) assert.equal(h[field], r[field]);
});
test('all original worker visualization modes return finite values; daily difference is seasonal minus annual', () => {
  for (const mode of [
    '0',
    '1',
    '2',
    '3',
    '4',
    '5',
    '6',
    '8',
    '9',
    '10',
    'abs',
    'signed',
    'spread',
    'robust',
  ]) {
    const v = send({ ...reference, mode }).values;
    assert.equal(v.length, 29468);
    assert.ok(v.every(Number.isFinite), mode);
    if (mode === '8') {
      const seasonal = faceReference(reference, 23308).series[275],
        annual = faceReference({ ...reference, method: 0 }, 23308).series[275];
      near(v[23308], seasonal - annual, 6e-8);
    }
  }
});
test('history cache stays bounded during edits and transfers are independent copies', () => {
  const a = send({ ...reference, type: 'history', face: 23308 }),
    first = a.series[275];
  a.series[275] = -999;
  const b = send({ ...reference, type: 'history', face: 23308 });
  assert.equal(b.series[275], first);
  const stats = vm.runInContext(
    '({entries:cache.size,histories:[...cache.values()].filter(v=>v.history).length})',
    worker,
  );
  assert.ok(stats.entries <= 6);
  assert.ok(stats.histories <= 2);
});
