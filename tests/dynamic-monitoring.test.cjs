// V7.2 independent decision-support and source-composition checks; Node built-ins only.
// MONITORING_REPORT=validation/v7.2/scientific-results.json node --test tests/dynamic-monitoring.test.cjs
const { test, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const block = (text, id) =>
  text.match(
    new RegExp(`<script[^>]*id="${id}"[^>]*>([\\s\\S]*?)<\\/script>`),
  )[1];
const code = block(html, "workerCode");
const prefixEnd = code.indexOf("// V7.2 shared decision-support arithmetic");
assert.ok(prefixEnd > 0, "V7.2 worker marker missing");
const baselineCode = code.slice(0, prefixEnd);
const bytes = fs.readFileSync(path.join(root, "avery_spatial_data.json"));
const spatial = JSON.parse(bytes),
  areas = spatial.geometry.face_areas,
  count = spatial.metadata.face_count;
const totalArea = areas.reduce((sum, a) => sum + a, 0);
const hash = (value) => crypto.createHash("sha256").update(value).digest("hex");
const climates = Object.fromEntries(
  Object.entries(JSON.parse(block(html, "climateData"))).map(
    ([key, packed]) => {
      const b = Buffer.from(packed, "base64");
      return [
        key,
        new Float64Array(
          b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength),
        ),
      ];
    },
  ),
);
const metrics = ["mean", "persistence", "longest", "peak"],
  dimensions = ["E", "C", "P", "S"];
const presets = {
  Balanced: [25, 25, 25, 25],
  Exposure: [70, 10, 10, 10],
  Climate: [10, 70, 10, 10],
  Calibration: [10, 10, 70, 10],
  Solar: [10, 10, 10, 70],
};
const base = {
  type: "monitoring",
  scenario: "ssp585",
  referenceStart: 2022,
  futureStart: 2042,
  model: "ACCESS-CM2",
  year: 2026,
  method: 1,
  metric: "persistence",
};
const near = (a, b, tolerance = 1e-10) =>
  assert.ok(Math.abs(a - b) <= tolerance, `${a} vs ${b} (${tolerance})`);
const report = {
  base: "5f439fab76129433a1671da1a9c491a56e5991e0",
  faces: count,
  totalArea,
  configuration: base,
  definitions: {
    normalization:
      "Original-area positive-distribution ascending midrank; exact zeros remain zero; exact ties grouped.",
    classification:
      "Descending original-total-area midrank of positive exact-score tie groups; boundaries belong to upper class; zeros separate.",
    components:
      "E reference ensemble mean; C population SD of three model changes; P nine-cell factorial range; S absolute seasonal minus annual representative-year baseline.",
  },
  metrics: {},
  validations: [],
};

function makeWorker(source = code, monitoring = true) {
  let sequence = 0,
    progress = [],
    hook = null,
    last = null,
    transferred = 0;
  const pending = new Map();
  const postMessage = (message, buffers) => {
    if (message.progress) {
      progress.push({ ...message });
      if (hook) hook(message);
      return;
    }
    // Exercise genuine transferable detachment, not a no-op postMessage stub.
    const output = buffers?.length
      ? structuredClone(message, { transfer: buffers })
      : structuredClone(message);
    if (buffers?.length) transferred += buffers.length;
    last = output;
    const resolve = pending.get(message.id);
    if (resolve) {
      pending.delete(message.id);
      resolve(output);
    }
  };
  const exports = monitoring
    ? `monitoringNormalize, monitoringWeights, monitoringClassify, monitoringCompose, monitoringSummary, monitoringCacheStatus:()=>({ensemble:monitoringSourceCache.ensemble?.signature||null,parameter:monitoringSourceCache.parameter?.signature||null,baselines:monitoringSourceCache.baselines.size,bytes:monitoringCacheBytes()}),`
    : "";
  const scope = new Function(
    "postMessage",
    `let onmessage;\n${source}\nreturn {dispatch:q=>onmessage({data:q}), simulate, calculateEnsemble, calculateSensitivity, ${exports}
    cacheStatus:()=>({summaries:cache.size,histories:[...cache.values()].filter(v=>v.history).length})};`,
  )(postMessage);
  const init = () =>
    scope.dispatch({ type: "init", face: spatial.face_data, areas, climates });
  init();
  return {
    ...scope,
    init,
    raw(q) {
      return new Promise((resolve) => {
        const request = { ...q, id: ++sequence };
        pending.set(request.id, resolve);
        scope.dispatch(request);
      });
    },
    async send(q) {
      const r = await this.raw(q);
      assert.equal(r.error, undefined, r.error);
      assert.equal(r.cancelled, undefined);
      return r;
    },
    progress: () => progress,
    resetProgress: () => {
      progress = [];
    },
    hook: (callback) => {
      hook = callback;
    },
    transfers: () => transferred,
    last: () => last,
  };
}
const worker = makeWorker();
const oracle = makeWorker(baselineCode, false);
let result, sources;
const memory = () => {
  const m = process.memoryUsage();
  return {
    rss: m.rss,
    heapUsed: m.heapUsed,
    external: m.external,
    arrayBuffers: m.arrayBuffers,
  };
};
async function fixture() {
  if (result) return result;
  worker.resetProgress();
  const before = memory(),
    started = performance.now();
  result = await worker.send(base);
  report.benchmark = {
    environment: {
      node: process.version,
      platform: process.platform,
      arch: process.arch,
    },
    elapsedMs: performance.now() - started,
    performance: result.performance,
    memoryBefore: before,
    memoryAfter: memory(),
    progress: worker.progress(),
    note: "Exact source in native lexical scope; genuine structured-clone transfers. Node process samples include test/source/data and exclude browser/GPU.",
  };
  return result;
}
async function sourceFixture(q = base) {
  const key = q.model + "|" + q.scenario;
  const ensemble = await oracle.calculateEnsemble(
    {
      id: 800,
      scenario: q.scenario,
      referenceStart: q.referenceStart,
      futureStart: q.futureStart,
      method: q.method,
      a: 0.15,
      b: 0.2,
      th: 0.4,
    },
    0,
  );
  const parameter = await oracle.calculateSensitivity(
    { id: 801, key, year: q.year, method: q.method },
    0,
  );
  const opposite = oracle.simulate(
    key,
    q.year,
    1 - q.method,
    0.15,
    0.2,
    0.4,
    false,
  );
  return { ensemble, parameter, opposite };
}
function independentRank(values, weights) {
  const grouped = new Map();
  let positiveArea = 0;
  values.forEach((value, i) => {
    if (value > 0) {
      grouped.set(value, (grouped.get(value) || 0) + weights[i]);
      positiveArea += weights[i];
    }
  });
  let below = 0;
  const rank = new Map();
  for (const value of [...grouped.keys()].sort((a, b) => a - b)) {
    const area = grouped.get(value);
    rank.set(value, (below + area / 2) / positiveArea);
    below += area;
  }
  return Float64Array.from(values, (value) =>
    value === 0 ? 0 : rank.get(value),
  );
}
function independentSummary(values, weights = areas) {
  const total = weights.reduce((sum, a) => sum + a, 0);
  let sum = 0,
    min = Infinity,
    max = -Infinity,
    zero = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i] * weights[i];
    min = Math.min(min, values[i]);
    max = Math.max(max, values[i]);
    if (values[i] === 0) zero += weights[i];
  }
  return { mean: sum / total, min, max, zeroAreaPercent: (zero / total) * 100 };
}
function independentDistribution(values, weights = areas) {
  const total = weights.reduce((sum, area) => sum + area, 0);
  const bins = new Float64Array(10),
    grouped = new Map();
  for (let i = 0; i < values.length; i++) {
    const score = values[i];
    assert.ok(Number.isFinite(score) && score >= 0 && score <= 1);
    bins[Math.min(9, Math.floor(score * 10))] += weights[i];
    grouped.set(score, (grouped.get(score) || 0) + weights[i]);
  }
  const sorted = [...grouped.keys()].sort((a, b) => a - b);
  const quantiles = {};
  for (const [name, fraction] of [
    ["Q10", 0.1],
    ["Q50", 0.5],
    ["Q90", 0.9],
  ]) {
    let cumulative = 0;
    for (const score of sorted) {
      cumulative += grouped.get(score);
      if (cumulative >= fraction * total) {
        quantiles[name] = score;
        break;
      }
    }
    assert.ok(Number.isFinite(quantiles[name]));
  }
  return {
    histogram: Array.from(bins, (area, index) => ({
      lower: index / 10,
      upper: (index + 1) / 10,
      upperInclusive: index === 9,
      areaPercent: (area / total) * 100,
    })),
    quantiles,
    methodology:
      "Ten fixed score bins [0,.1),...,[.9,1], weighted by all original face areas. Qp is the minimum score whose ascending cumulative original area reaches p; exact ties remain whole, zero scores included, no interpolation.",
  };
}
function independentClasses(scores, weights, top = 10, next = 20) {
  const total = weights.reduce((sum, a) => sum + a, 0),
    groups = new Map();
  scores.forEach((score, i) => {
    if (score > 0) groups.set(score, (groups.get(score) || 0) + weights[i]);
  });
  let higher = 0;
  const code = new Map([[0, 0]]);
  for (const score of [...groups.keys()].sort((a, b) => b - a)) {
    const area = groups.get(score),
      rank = ((higher + area / 2) / total) * 100;
    code.set(score, rank <= top ? 3 : rank <= top + next ? 2 : 1);
    higher += area;
  }
  const classes = Uint8Array.from(scores, (score) => code.get(score)),
    mass = [0, 0, 0, 0];
  classes.forEach((c, i) => (mass[c] += weights[i]));
  return {
    classes,
    shares: {
      highest: (mass[3] / total) * 100,
      elevated: (mass[2] / total) * 100,
      lower: (mass[1] / total) * 100,
      zero: (mass[0] / total) * 100,
      remaining: ((mass[0] + mass[1]) / total) * 100,
    },
  };
}

test("V7.2 preserves all original data, faces, areas and the complete V7.1 scientific worker", () => {
  assert.equal(
    hash(bytes),
    "c6579a0e9a38ee9a709a7eec04e297066eca7f8faaf43822afe1d3fd00a9f7ad",
  );
  assert.equal(
    hash(block(html, "geomData")),
    "7ab418a2ce228bc2fff3f5e326df7f322ab69130d02fdd4bbe43e5176da2d267",
  );
  assert.equal(
    hash(block(html, "climateData")),
    "22c1ac1b5a6a57de0a107cf53e090b4b00cf127f57bd1a41e6b4754f0865f8d8",
  );
  assert.equal(
    hash(baselineCode),
    "63d69950ae00fe5a1686d0fcd35cac9a5d1387488d8f469b6a069954c0d87e87",
  );
  assert.ok(code.startsWith(baselineCode));
  assert.equal(count, 29468);
  assert.equal(areas.length, count);
  assert.equal(new Set(spatial.geometry.triangle_face_ids).size, count);
  assert.deepEqual(
    spatial.monitoring_sites.map((s) => s.face_id),
    [27916, 10650, 15665, 2750, 15238, 9693, 13450],
  );
  report.validations.push(
    "Original data bytes, complete V7.1 scientific prefix, all29,468 IDs/areas and seven sites unchanged.",
  );
});

test("positive-area weighted normalization groups exact ties, zero and constant distributions correctly", () => {
  const raw = [0, 1, 1, 3],
    a = [5, 1, 3, 2],
    expected = [0, 1 / 3, 1 / 3, 5 / 6];
  const actual = worker.monitoringNormalize(raw, a, "E");
  actual.forEach((v, i) => near(v, expected[i], 1e-15));
  assert.deepEqual(
    Array.from(worker.monitoringNormalize([2, 2], [1, 9])),
    [0.5, 0.5],
  );
  assert.deepEqual(
    Array.from(worker.monitoringNormalize([0, 0], [1, 9])),
    [0, 0],
  );
  assert.deepEqual(
    Array.from(worker.monitoringNormalize([0, 2, 2], [90, 1, 9])),
    [0, 0.5, 0.5],
  );
  const distinct = worker.monitoringNormalize([1, 1 + Number.EPSILON], [1, 1]);
  assert.ok(distinct[0] < distinct[1]);
  for (const values of [
    null,
    undefined,
    [1, NaN],
    [1, Infinity],
    [1, -0.1],
    [1, undefined],
  ])
    assert.throws(() => worker.monitoringNormalize(values, [1, 1]));
  for (const weights of [[1, 0], [1, -1], [1, Infinity], [1, NaN], []])
    assert.throws(() => worker.monitoringNormalize([1, 2], weights));
  report.validations.push(
    "Independent weighted midranks, exact ties/near-ties, zeros, neutral constant positive distributions and missing/invalid values checked.",
  );
});

test("weights normalize safely, reject invalid configurations and preserve exact one-hot behavior", () => {
  for (const raw of Object.values(presets)) {
    const w = worker.monitoringWeights(raw);
    near(
      w.reduce((s, v) => s + v, 0),
      1,
      1e-15,
    );
    assert.ok(w.every((v) => v >= 0 && v <= 1));
  }
  const huge = worker.monitoringWeights([1e308, 1e308, 1e308, 1e308]);
  assert.deepEqual(Array.from(huge), [0.25, 0.25, 0.25, 0.25]);
  for (const invalid of [
    [0, 0, 0, 0],
    [-1, 1, 1, 1],
    [NaN, 1, 1, 1],
    [Infinity, 1, 1, 1],
    [1, 2, 3],
    null,
  ])
    assert.throws(() => worker.monitoringWeights(invalid));
  const normalized = {
    E: Float64Array.from([0, 0.2, 1]),
    C: Float64Array.from([0.1, 0.8, 0.3]),
    P: Float64Array.from([0.4, 0.5, 0.6]),
    S: Float64Array.from([0.9, 0.4, 0.2]),
  };
  for (let d = 0; d < 4; d++) {
    const w = [0, 0, 0, 0];
    w[d] = 1;
    const r = worker.monitoringCompose(normalized, [1, 3, 2], w, 10, 20);
    assert.deepEqual(
      Array.from(r.priority),
      Array.from(normalized[dimensions[d]]),
    );
  }
  report.validations.push(
    "Nonnegative normalized weights, overflow-safe finite inputs, invalid/all-zero rejection and exact one-hot component reproduction.",
  );
});

test("classification uses original-total-area midranks and whole tied groups, with zeros separate", () => {
  const score = [0.9, 0.8, 0.8, 0.1, 0],
    a = [5, 10, 15, 50, 20],
    r = worker.monitoringClassify(score, a, 10, 20);
  assert.deepEqual(Array.from(r.classes), [3, 2, 2, 1, 0]);
  assert.deepEqual(r.targets, { highest: 10, elevated: 20, remaining: 70 });
  for (const [key, value] of Object.entries({
    highest: 5,
    elevated: 25,
    lower: 50,
    zero: 20,
    remaining: 70,
  }))
    near(r.shares[key], value);
  assert.deepEqual(
    Array.from(worker.monitoringClassify([0.5, 0.5], [1, 9], 10, 20).classes),
    [1, 1],
  );
  assert.deepEqual(
    Array.from(worker.monitoringClassify([0, 0], [1, 9], 10, 20).classes),
    [0, 0],
  );
  assert.deepEqual(
    Array.from(worker.monitoringClassify([0.9, 0.1], [20, 80], 10, 20).classes),
    [3, 1],
  );
  for (const [top, next] of [
    [-1, 20],
    [10, -1],
    [90, 20],
    [NaN, 20],
    [10, Infinity],
  ])
    assert.throws(() => worker.monitoringClassify(score, a, top, next));
  for (const invalid of [[NaN, 0.1], [-0.1, 0.1], [1.1, 0.2], null])
    assert.throws(() => worker.monitoringClassify(invalid, [1, 1], 10, 20));
  report.classificationDiagnostic = {
    scores: score,
    areas: a,
    targets: r.targets,
    actualShares: r.shares,
    classes: Array.from(r.classes),
    policy: r.policy,
  };
});

test("cold monitoring computation reports bounded source arrays and true completed simulation counts", async () => {
  const r = await fixture();
  assert.equal(r.faceCount, count);
  for (const metric of metrics) {
    assert.ok(r.metrics[metric]);
    for (const d of dimensions) {
      assert.equal(r.metrics[metric].raw[d].length, count);
      assert.equal(r.metrics[metric].normalized[d].length, count);
    }
  }
  assert.equal(r.performance.simulationCalls, 72);
  assert.equal(r.performance.recurrenceRuns, 72);
  assert.equal(r.performance.annualCacheHits, 0);
  assert.deepEqual(r.performance.stageCalls, {
    ensemble: 60,
    parameter: 11,
    solar: 1,
  });
  assert.equal(r.performance.cacheEntries, 6);
  assert.equal(r.performance.historyEntries, 0);
  assert.ok(r.performance.resultBytes < 40 * 1048576);
  assert.ok(r.performance.sourceCacheBytes < 40 * 1048576);
  assert.ok(worker.transfers() > 0);
  report.validations.push(
    "Cold source computation72calls, separate recurrence/cache counts, stage progress and bounded compact buffers; genuine result transfer used.",
  );
});

test("E C P S exactly match original V6.3/V7.1 and independent representative solar simulations", async () => {
  const r = await fixture();
  sources = await sourceFixture();
  assert.equal(r.sources.ensemble.config.scenario, base.scenario);
  assert.equal(r.sources.ensemble.config.referenceStart, base.referenceStart);
  assert.equal(r.sources.ensemble.config.futureStart, base.futureStart);
  assert.equal(r.sources.ensemble.config.method, base.method);
  assert.equal(
    r.sources.parameter.config.key,
    base.model + "|" + base.scenario,
  );
  assert.equal(r.sources.parameter.config.year, base.year);
  assert.equal(r.sources.parameter.config.method, base.method);
  assert.deepEqual(r.sources.solar.config, {
    key: base.model + "|" + base.scenario,
    year: base.year,
    methods: [0, 1],
    a: 0.15,
    b: 0.2,
    th: 0.4,
  });
  for (const metric of metrics) {
    const actual = r.metrics[metric],
      en = sources.ensemble.metrics[metric],
      pa = sources.parameter.metrics[metric],
      annual = sources.parameter.annual[metric];
    const baseline = annual.subarray(4 * count, 5 * count),
      other = sources.opposite[metric];
    let thresholdWouldChange = 0;
    for (let face = 0; face < count; face++) {
      assert.equal(
        actual.raw.E[face],
        en.reference[face],
        metric + " E " + face,
      );
      assert.equal(actual.raw.C[face], en.spread[face], metric + " C " + face);
      assert.equal(actual.raw.P[face], pa.range[face], metric + " P " + face);
      assert.equal(
        actual.raw.S[face],
        Math.abs(baseline[face] - other[face]),
        metric + " S " + face,
      );
      assert.equal(actual.context.futureExposure[face], en.comparison[face]);
      assert.equal(
        actual.context.referenceVariability[face],
        en.referenceVariability[face],
      );
      assert.equal(
        actual.context.futureVariability[face],
        en.comparisonVariability[face],
      );
      for (const key of [
        "alphaLower",
        "alphaUpper",
        "betaLower",
        "betaUpper",
        "interaction",
      ])
        assert.equal(actual.context[key][face], pa[key][face]);
      assert.equal(actual.context.parameterBaseline[face], baseline[face]);
      assert.equal(
        actual.context.thresholdLowValue[face],
        annual[9 * count + face],
      );
      assert.equal(
        actual.context.thresholdHighValue[face],
        annual[10 * count + face],
      );
      assert.equal(
        actual.context.solarSeasonal[face],
        base.method ? baseline[face] : other[face],
      );
      assert.equal(
        actual.context.solarAnnual[face],
        base.method ? other[face] : baseline[face],
      );
      let low = Infinity,
        high = -Infinity;
      for (let slot = 0; slot < 9; slot++) {
        low = Math.min(low, annual[slot * count + face]);
        high = Math.max(high, annual[slot * count + face]);
      }
      assert.equal(actual.raw.P[face], high - low);
      const fullLow = Math.min(
          low,
          annual[9 * count + face],
          annual[10 * count + face],
        ),
        fullHigh = Math.max(
          high,
          annual[9 * count + face],
          annual[10 * count + face],
        );
      if (fullHigh - fullLow !== high - low) thresholdWouldChange++;
    }
    for (const [field, slot] of [
      ["lower", 9],
      ["baseline", 4],
      ["upper", 10],
    ])
      for (let face = 0; face < count; face++)
        assert.equal(
          r.thresholdEvents[field][face],
          sources.parameter.events[slot * count + face],
        );
    report.metrics[metric] = {
      rawStatistics: actual.stats.raw,
      normalizedStatistics: actual.stats.normalized,
      thresholdWouldChangeParameterRangeFaces: thresholdWouldChange,
      presets: {},
      faces: {},
    };
  }
  report.validations.push(
    "Every face/four metrics matches original reference E, model-change spread C, nine-cell-only P, and independent method-only S; original contextual arrays/events exact.",
  );
});

test("all component percentile scores and original-area summaries agree with independent calculations", async () => {
  const r = await fixture();
  for (const metric of metrics)
    for (const d of dimensions) {
      const m = r.metrics[metric],
        expected = independentRank(m.raw[d], areas);
      for (let i = 0; i < count; i++) {
        near(m.normalized[d][i], expected[i], 1e-13);
        assert.ok(m.normalized[d][i] >= 0 && m.normalized[d][i] <= 1);
        if (m.raw[d][i] === 0) assert.equal(m.normalized[d][i], 0);
      }
      for (const kind of ["raw", "normalized"])
        for (const [key, value] of Object.entries(
          independentSummary(m[kind][d]),
        ))
          near(m.stats[kind][d][key], value, 1e-11);
    }
  report.validations.push(
    "All four dimensions/all metrics independently normalized with original areas; complete raw/normalized statistics verified.",
  );
});

test("all five presets satisfy contribution identity, bounds, independent classes and original-area distributions", async () => {
  const r = await fixture();
  const diagnostic = independentDistribution([0, 0.2, 0.2, 0.9], [5, 1, 3, 1]);
  assert.deepEqual(diagnostic.quantiles, { Q10: 0, Q50: 0, Q90: 0.2 });
  assert.equal(diagnostic.histogram[0].areaPercent, 50);
  assert.equal(diagnostic.histogram[2].areaPercent, 40);
  assert.equal(diagnostic.histogram[9].areaPercent, 10);
  for (const metric of metrics)
    for (const [name, weights] of Object.entries(presets)) {
      const m = r.metrics[metric],
        composition = worker.monitoringCompose(
          m.normalized,
          areas,
          weights,
          10,
          20,
        ),
        expected = independentClasses(composition.priority, areas);
      for (let i = 0; i < count; i++) {
        let total = 0;
        for (let d = 0; d < 4; d++) {
          const key = dimensions[d],
            value = composition.weights[d] * m.normalized[key][i];
          assert.equal(composition.contributions[key][i], value);
          total += value;
        }
        near(composition.priority[i], total, 1e-15);
        assert.ok(composition.priority[i] >= 0 && composition.priority[i] <= 1);
        assert.equal(composition.classes[i], expected.classes[i]);
      }
      for (const [key, value] of Object.entries(expected.shares))
        near(composition.classification.shares[key], value, 1e-10);
      const stats = independentSummary(composition.priority);
      for (const key of ["mean", "min", "max"])
        near(composition.stats[key], stats[key]);
      near(
        Object.values(composition.classification.shares)
          .slice(0, 4)
          .reduce((a, b) => a + b, 0),
        100,
        1e-9,
      );
      const distribution = independentDistribution(composition.priority);
      near(
        distribution.histogram.reduce((sum, bin) => sum + bin.areaPercent, 0),
        100,
        1e-9,
      );
      assert.ok(distribution.histogram.every((bin) => bin.areaPercent >= 0));
      const { Q10, Q50, Q90 } = distribution.quantiles;
      assert.ok(0 <= Q10 && Q10 <= Q50 && Q50 <= Q90 && Q90 <= 1);
      report.metrics[metric] ||= { presets: {} };
      report.metrics[metric].presets[name] = {
        weights: composition.weights,
        statistics: composition.stats,
        targets: composition.classification.targets,
        actualShares: composition.classification.shares,
        distribution,
      };
    }
  report.validations.push(
    "Five presets/all metrics: weighted contributions reproduce priority, bounds/one-hot identity, tie classes, actual-vs-target original-area distributions, ten-bin original-area histograms and noninterpolated area quantiles including zeros.",
  );
});

test("all zero-WDR faces and seven original monitoring sites retain exact alignment and inspectable context", async () => {
  const r = await fixture(),
    ids = [23308, ...spatial.monitoring_sites.map((s) => s.face_id)];
  let zero = 0,
    zeroArea = 0;
  for (const metric of metrics) {
    const m = r.metrics[metric],
      c = worker.monitoringCompose(
        m.normalized,
        areas,
        presets.Balanced,
        10,
        20,
      );
    for (let i = 0; i < count; i++)
      if (spatial.face_data.wdr_base[i] === 0) {
        if (metric === "mean") {
          zero++;
          zeroArea += areas[i];
        }
        for (const d of dimensions) {
          assert.equal(m.raw[d][i], 0);
          assert.equal(m.normalized[d][i], 0);
        }
        assert.equal(c.priority[i], 0);
        assert.equal(c.classes[i], 0);
      }
    for (const face of ids)
      report.metrics[metric].faces[face] = {
        label:
          spatial.monitoring_sites.find((s) => s.face_id === face)?.label ||
          "Reference face",
        area: areas[face],
        orientation: spatial.face_data.orientation_ids[face],
        raw: Object.fromEntries(dimensions.map((d) => [d, m.raw[d][face]])),
        normalized: Object.fromEntries(
          dimensions.map((d) => [d, m.normalized[d][face]]),
        ),
        weights: c.weights,
        contributions: Object.fromEntries(
          dimensions.map((d) => [d, c.contributions[d][face]]),
        ),
        priority: c.priority[face],
        class: c.classes[face],
        context: Object.fromEntries(
          Object.entries(m.context).map(([key, value]) => [key, value[face]]),
        ),
        thresholdEvents: Object.fromEntries(
          Object.entries(r.thresholdEvents).map(([key, value]) => [
            key,
            value[face],
          ]),
        ),
        importedFixedPriority: spatial.face_data.monitoring_priority[face],
      };
  }
  report.zeroWDR = { faces: zero, areaPercent: (zeroArea / totalArea) * 100 };
  report.importedFixedPriority = {
    mean: independentSummary(spatial.face_data.monitoring_priority).mean,
    unit: "original fixed score0..100; not directly comparable in physical magnitude to dynamic0..1 priority",
  };
  assert.equal(zero, 4400);
  near(report.importedFixedPriority.mean, 37.51179757032604, 1e-10);
  report.validations.push(
    "All4400 zero-WDR faces remain zero; all seven original site IDs/areas/positions preserved and full raw/normalized/contribution/context records retained.",
  );
});

test("compatible repeated source reuse survives real transfers; metric/weight changes require no simulations", async () => {
  const first = await fixture(),
    second = await worker.send({ ...base, metric: "mean" });
  assert.equal(second.performance.simulationCalls, 0);
  assert.equal(second.performance.recurrenceRuns, 0);
  assert.deepEqual(second.performance.sourceReuse, {
    ensemble: true,
    parameter: true,
    solar: true,
  });
  for (const metric of metrics)
    for (const kind of ["raw", "normalized"])
      for (const d of dimensions)
        assert.deepEqual(
          second.metrics[metric][kind][d],
          first.metrics[metric][kind][d],
        );
  const before = worker.progress().length;
  for (const weights of Object.values(presets))
    worker.monitoringCompose(
      second.metrics.persistence.normalized,
      areas,
      weights,
      10,
      20,
    );
  assert.equal(worker.progress().length, before);
  const expected = second.metrics.mean.raw.E[23308];
  second.metrics.mean.raw.E[23308] = -999;
  const third = await worker.send(base);
  assert.equal(third.performance.simulationCalls, 0);
  assert.equal(third.metrics.mean.raw.E[23308], expected);
  report.reuse = {
    sameConfiguration: third.performance,
    realTransferredBufferCount: worker.transfers(),
  };
  report.validations.push(
    "Compatible compact sources reused across real buffer transfers; response mutation cannot corrupt caches; metric/preset composition requires no simulations.",
  );
});

test("additional representative model/year reuses compatible climate source and matches original parameter/solar values", async () => {
  const q = { ...base, model: "MIROC6", year: 2030 },
    r = await worker.send(q),
    key = q.model + "|" + q.scenario;
  assert.equal(r.performance.sourceReuse.ensemble, true);
  assert.equal(r.performance.stageCalls.ensemble, 0);
  const p = await oracle.calculateSensitivity(
      { id: 900, key, year: q.year, method: q.method },
      0,
    ),
    opposite = oracle.simulate(key, q.year, 0, 0.15, 0.2, 0.4, false);
  for (const metric of metrics)
    for (let i = 0; i < count; i++) {
      assert.equal(r.metrics[metric].raw.E[i], result.metrics[metric].raw.E[i]);
      assert.equal(r.metrics[metric].raw.C[i], result.metrics[metric].raw.C[i]);
      assert.equal(r.metrics[metric].raw.P[i], p.metrics[metric].range[i]);
      assert.equal(
        r.metrics[metric].raw.S[i],
        Math.abs(p.metrics[metric].baseline[i] - opposite[metric][i]),
      );
    }
  report.additionalRepresentative = {
    configuration: q,
    performance: r.performance,
  };
});

test("unsupported and unavailable source configurations fail explicitly without fabricated zero results", async () => {
  for (const update of [
    { scenario: "ssp126" },
    { model: "unknown" },
    { year: 2025 },
    { year: 2047 },
    { year: 2026.5 },
    { referenceStart: 2021 },
    { futureStart: 2043 },
    { method: 2 },
    { metric: "events" },
    { a: 0.2 },
    { b: 0.1 },
    { th: 0.3 },
  ]) {
    const r = await worker.raw({ ...base, ...update });
    assert.ok(r.error, JSON.stringify(update));
    assert.equal(r.metrics, undefined);
  }
  assert.throws(() =>
    worker.monitoringCompose(
      { E: [0], C: [0], P: [0] },
      [1],
      [1, 1, 1, 1],
      10,
      20,
    ),
  );
  assert.throws(() =>
    worker.monitoringCompose(
      { E: [0], C: [0], P: [0], S: [NaN] },
      [1],
      [1, 1, 1, 1],
      10,
      20,
    ),
  );
  report.validations.push(
    "Invalid source settings and missing/nonfinite normalized inputs fail explicitly; no zero substitution.",
  );
});

test("cancellation rejects incomplete results and a subsequent valid job cannot reuse partial source analyses", async () => {
  const isolated = makeWorker();
  let cancelledAt;
  isolated.hook((m) => {
    if (cancelledAt === undefined) {
      cancelledAt = m.completedSimulations ?? m.completed ?? 0;
      isolated.dispatch({ type: "monitoringCancel", id: m.id });
    }
  });
  const cancelled = await isolated.raw(base);
  assert.equal(cancelled.cancelled, true);
  assert.equal(cancelled.metrics, undefined);
  isolated.hook(null);
  const fresh = await isolated.send(base);
  assert.equal(fresh.performance.sourceReuse.ensemble, false);
  assert.ok(fresh.performance.simulationCalls > 0);
  assert.equal(fresh.faceCount, count);
  report.cancellation = {
    cancelledAt,
    cancelled: true,
    retry: fresh.performance,
  };
  report.validations.push(
    "Actual cancellation stops incomplete work; no partial source bundle reused on the subsequent valid job.",
  );
});

test("additional scenario, annual transfer and leap-year provenance match all original component sources", async () => {
  await fixture();
  const q = {
      ...base,
      scenario: "ssp245",
      method: 0,
      model: "MRI-ESM2-0",
      year: 2032,
    },
    r = await worker.send(q),
    o = await sourceFixture(q);
  assert.deepEqual(r.performance.sourceReuse, {
    ensemble: false,
    parameter: false,
    solar: false,
  });
  assert.equal(r.sources.ensemble.config.scenario, q.scenario);
  assert.equal(r.sources.ensemble.config.method, 0);
  assert.equal(r.sources.parameter.config.key, q.model + "|" + q.scenario);
  assert.equal(r.sources.parameter.config.year, 2032);
  for (const metric of metrics)
    for (let i = 0; i < count; i++) {
      const actual = r.metrics[metric],
        en = o.ensemble.metrics[metric],
        pa = o.parameter.metrics[metric];
      assert.equal(actual.raw.E[i], en.reference[i]);
      assert.equal(actual.raw.C[i], en.spread[i]);
      assert.equal(actual.raw.P[i], pa.range[i]);
      assert.equal(
        actual.raw.S[i],
        Math.abs(pa.baseline[i] - o.opposite[metric][i]),
      );
      assert.equal(actual.context.solarAnnual[i], pa.baseline[i]);
      assert.equal(actual.context.solarSeasonal[i], o.opposite[metric][i]);
    }
  report.additionalScenario = {
    configuration: q,
    performance: r.performance,
    rawStatistics: Object.fromEntries(
      metrics.map((metric) => [metric, r.metrics[metric].stats.raw]),
    ),
  };
  report.validations.push(
    "Additional SSP2-4.5/MRI-ESM2-0/leap2032/AnnualV1 case: all faces/four raw components agree with independent original sources and exact provenance.",
  );
});

test("prior standalone completed analyses are harvested before real transfers and init clears every compact source", async () => {
  const isolated = makeWorker(),
    eq = {
      type: "ensemble",
      scenario: base.scenario,
      referenceStart: base.referenceStart,
      futureStart: base.futureStart,
      method: 1,
      a: 0.15,
      b: 0.2,
      th: 0.4,
    };
  const en = await isolated.send(eq),
    pa = await isolated.send({
      type: "sensitivity",
      key: base.model + "|" + base.scenario,
      year: base.year,
      method: 1,
    });
  const cached = isolated.monitoringCacheStatus();
  assert.ok(cached.ensemble && cached.parameter);
  assert.ok(cached.baselines > 0);
  const r = await isolated.send(base);
  assert.deepEqual(r.performance.sourceReuse, {
    ensemble: true,
    parameter: true,
    solar: false,
  });
  assert.deepEqual(r.performance.stageCalls, {
    ensemble: 0,
    parameter: 0,
    solar: 1,
  });
  assert.equal(r.performance.simulationCalls, 1);
  for (const metric of metrics)
    for (let i = 0; i < count; i++) {
      assert.equal(r.metrics[metric].raw.E[i], en.metrics[metric].reference[i]);
      assert.equal(r.metrics[metric].raw.C[i], en.metrics[metric].spread[i]);
      assert.equal(r.metrics[metric].raw.P[i], pa.metrics[metric].range[i]);
    }
  assert.ok(isolated.transfers() > 0);
  isolated.init();
  assert.deepEqual(isolated.monitoringCacheStatus(), {
    ensemble: null,
    parameter: null,
    baselines: 0,
    bytes: 0,
  });
  assert.deepEqual(isolated.cacheStatus(), { summaries: 0, histories: 0 });
  report.standaloneReuse = {
    performance: r.performance,
    sourceSignatures: r.sources,
    transferredBuffers: isolated.transfers(),
    initCleared: true,
  };
  report.validations.push(
    "Actual prior V6.3/V7.1 jobs seed compact compatible sources before transfers; monitoring needs only one opposite-method run; worker init clears all source/annual caches.",
  );
});

test("overlapping requests reject stale work without corrupting the replacement job stage accounting", async () => {
  const isolated = makeWorker(),
    q = { ...base, model: "MIROC6", year: 2030 };
  let launched = false,
    replacement;
  isolated.hook((m) => {
    if (!launched) {
      launched = true;
      replacement = isolated.raw(q);
    }
  });
  const stale = await isolated.raw(base);
  assert.equal(stale.cancelled, true);
  assert.ok(replacement);
  const current = await replacement;
  assert.equal(current.error, undefined, current.error);
  assert.equal(current.cancelled, undefined);
  isolated.hook(null);
  assert.equal(current.sources.parameter.config.key, "MIROC6|ssp585");
  assert.equal(current.sources.parameter.config.year, 2030);
  assert.equal(current.performance.stageCalls.ensemble, 60);
  assert.equal(current.performance.stageCalls.parameter, 11);
  assert.equal(current.performance.stageCalls.solar, 1);
  assert.equal(
    current.performance.recurrenceRuns + current.performance.annualCacheHits,
    current.performance.simulationCalls,
  );
  const expected = await fixture();
  for (const metric of metrics)
    assert.deepEqual(
      current.metrics[metric].raw.E,
      expected.metrics[metric].raw.E,
    );
  report.overlappingStaleRequests = {
    staleCancelled: true,
    replacementConfiguration: q,
    performance: current.performance,
  };
  report.validations.push(
    "Overlapping raw worker requests cancel stale work, retain the replacement stage/provenance and complete consistent actual-call/cache accounting.",
  );
});

after(() => {
  if (process.env.MONITORING_REPORT) {
    const file = path.resolve(process.env.MONITORING_REPORT);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(report, null, 2) + "\n");
  }
});
