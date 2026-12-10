// V8.1 independent mathematical fixtures and actual unchanged CMIP6 parity/data demonstrations.
const { test, after } = require("node:test");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto");
const E = require("../observed-weather.js"),
  root = path.join(__dirname, ".."),
  out =
    process.env.OBSERVED_REPORT ||
    path.join(root, "validation/v8.1/scientific-results.json");
const report = {
  version: "V8.1",
  base: "51ea7863653b762cb442719aa5407593ce58df0b",
  definitions: {
    dailyState:
      "End of declared daily interval; analysis-boundary wet runs truncated; first wet analysis day not an event",
    normalization:
      "Fixed immutable explicit reference profile, never recalculated per analysis window",
    precision:
      "Float64 recurrence/metrics/exported site histories; original daily cache Float32 parity checked by exact rounding",
  },
  syntheticFixtures: [],
  parity: [],
  actualWeather: null,
  worker: [],
};
const near = (a, b, t = 1e-12) =>
  assert.ok(Math.abs(a - b) <= t, `${a} versus ${b}, tolerance ${t}`);
function metadata(start = "2016-02-27", end = "2016-03-03") {
  return {
    dataset_id: "synthetic-mathematical-fixture",
    schema_version: E.SCHEMA,
    source_type: "synthetic_test_fixture",
    source_name: "Explicit software fixture, not observations",
    station_or_grid_id: "TEST_ONLY",
    latitude: 0,
    longitude: 0,
    timezone_or_day_boundary: "UTC",
    coverage_start: start,
    coverage_end: end,
    variable_provenance: Object.fromEntries(
      E.VARIABLES.map((k) => [k, "Synthetic test input for " + k]),
    ),
    units: { ...E.UNITS },
    aggregation_method:
      "Already daily synthetic software input; no measured data",
    quality_control_policy: {
      accepted_flags: ["", "valid"],
      rejected_flags: ["bad", "invalid"],
    },
  };
}
function fixture(start = "2016-02-27", end = "2016-03-03") {
  const m = metadata(start, end);
  return E.validateDataset({
    metadata: m,
    records: E.dateRange(start, end).map((date, i) => ({
      date,
      precipitation_mm: [0, 4, 12, 0, 0, 2][i % 6],
      wind_speed_m_s: 2 + (i % 3),
      ghi_kwh_m2_day: 1 + (i % 5),
      air_temperature_c: 8 + (i % 20),
      relative_humidity_pct: 45 + (i % 6),
      quality_flag: "valid",
    })),
  });
}
function spatialFixture() {
  return E.prepareSpatial({
    metadata: {
      face_count: 3,
      mesh_id: "SYNTHETIC_GEOMETRY_ONLY",
      coordinate_system: "Rhino Z-up",
      model_units: "Feet",
    },
    geometry: {
      face_areas: [1, 2, 5],
      face_centers: [0, 0, 0, 1, 0, 1, 2, 0, 2],
    },
    face_data: {
      wdr_base: [0, 1, 2],
      sr_base: [0, 2, 4],
      k_annual: [0, 2, 4],
      k_spring: [0, 1, 3],
      k_summer: [0, 3, 5],
      k_autumn: [0, 2, 3],
      k_winter: [0, 0.5, 1],
      orientation_ids: [0, 1, 2],
    },
    monitoring_sites: [
      { face_id: 0, label: "Synthetic0", position: [0, 0, 0] },
      { face_id: 1, label: "Synthetic1", position: [1, 0, 1] },
    ],
  });
}
function config(overrides = {}) {
  return {
    analysisStart: "2016-02-29",
    analysisEnd: "2016-03-03",
    warmupPolicy: "custom",
    warmupStart: "2016-02-27",
    initialState: 0.2,
    method: 1,
    a: 0.15,
    b: 0.2,
    th: 0.4,
    ...overrides,
  };
}
function profile(d = fixture()) {
  return E.createProfile(d, {
    start: d.metadata.coverage_start,
    end: d.metadata.coverage_end,
    profile_id: "synthetic-profile",
    created_at: "2000-01-01T00:00:00Z",
  });
}
function independent(rows, s, p, c, face, initial = c.initialState) {
  let M = initial;
  return rows.map((r) => {
    const month = +r.date.slice(5, 7),
      season =
        month >= 3 && month <= 5
          ? 1
          : month >= 6 && month <= 8
            ? 2
            : month >= 9 && month <= 11
              ? 3
              : 4,
      k = c.method ? s.K[season][face] : s.S[face],
      V =
        0.6108 *
        Math.exp(
          (17.27 * r.air_temperature_c) / (r.air_temperature_c + 237.3),
        ) *
        (1 - r.relative_humidity_pct / 100),
      R = r.precipitation_mm * r.wind_speed_m_s;
    M =
      (1 -
        (1 - M) *
          Math.exp(-((c.a * R) / p.denominators.rain_wind) * s.W[face])) *
      Math.exp(
        -(
          0.03 +
          (0.5 * c.b * V) / p.denominators.vpd +
          ((0.5 * c.b * r.ghi_kwh_m2_day) / p.denominators.solar) * k
        ),
      );
    return M;
  });
}
function metrics(series, th) {
  let sum = 0,
    peak = 0,
    wet = 0,
    longest = 0,
    run = 0,
    events = 0,
    previous = false;
  series.forEach((m, i) => {
    sum += m;
    peak = Math.max(peak, m);
    const w = m >= th;
    if (w) {
      wet++;
      run++;
      longest = Math.max(longest, run);
      if (i > 0 && !previous) events++;
    } else run = 0;
    previous = w;
  });
  return {
    mean: sum / series.length,
    peak,
    wetDays: wet,
    persistence: (wet / series.length) * 100,
    longest,
    events,
  };
}
const hash = (x) => crypto.createHash("sha256").update(x).digest("hex");
test("Synthetic math: pure SHA256 matches independent Node implementation for UTF8 and bytes", () => {
  for (const x of [
    "",
    "abc",
    "schema\nwith😀",
    new Uint8Array([0, 1, 255, 50]),
  ])
    assert.equal(E.sha256(x), hash(x));
  assert.equal(E.checksum({ b: 2, a: 1 }), E.checksum({ a: 1, b: 2 }));
});
test("Synthetic import: JSON and canonical CSV preserve explicit source category, quality and true zero", () => {
  const d = fixture(),
    j = E.importJSON(
      JSON.stringify({ metadata: d.metadata, records: d.records }),
    ),
    cols = ["date", ...E.VARIABLES, "quality_flag"],
    csv = [
      cols.join(","),
      ...d.records.map((r) => cols.map((k) => r[k]).join(",")),
    ].join("\r\n"),
    c = E.importCSV(csv, d.metadata);
  assert.equal(j.metadata.source_type, "synthetic_test_fixture");
  assert.equal(c.validRecords[0].precipitation_mm, 0);
  assert.equal(c.quality.valid, 6);
  assert.equal(c.originalSource.text, csv);
  assert.equal(c.originalSource.checksum, hash(csv));
  assert.equal(j.checksum, c.checksum);
});
test("Synthetic import: CSV quoted commas/newlines/escaped quotes are parsed rather than split", () => {
  const d = fixture("2010-01-01", "2010-01-01"),
    r = d.records[0],
    cols = ["date", ...E.VARIABLES, "notes"],
    csv =
      cols.join(",") +
      "\n" +
      [r.date, ...E.VARIABLES.map((k) => r[k]), '"One, ""quoted""\nline"'].join(
        ",",
      ) +
      "\n";
  assert.equal(
    E.importCSV(csv, d.metadata).records[0].notes,
    'One, "quoted"\nline',
  );
  assert.throws(() => E.parseCSV('date,"bad'), /Unterminated/);
});
test("Synthetic import: empty templates contain no invented weather or station metadata", () => {
  const t = E.metadataTemplate();
  for (const k of [
    "dataset_id",
    "source_type",
    "source_name",
    "station_or_grid_id",
    "timezone_or_day_boundary",
    "coverage_start",
    "coverage_end",
  ])
    assert.equal(t[k], "");
  assert.equal(t.latitude, null);
  assert.equal(t.longitude, null);
  assert.equal(E.weatherTemplate().trim().split(/\r?\n/).length, 1);
});
test("Synthetic import: required metadata, provenance and strict canonical units reject", () => {
  const d = fixture();
  for (const key of ["dataset_id", "source_type", "quality_control_policy"]) {
    const m = structuredClone(d.metadata);
    delete m[key];
    assert.throws(
      () => E.validateDataset({ metadata: m, records: d.records }),
      /metadata/,
    );
  }
  for (const key of ["dataset_id", "source_name", "station_or_grid_id"])
    for (const value of [42, "   "]) {
      const m = structuredClone(d.metadata);
      m[key] = value;
      assert.throws(
        () => E.validateDataset({ metadata: m, records: d.records }),
        /nonempty string/,
      );
    }
  for (const value of [42, {}, [], "   "]) {
    const m = structuredClone(d.metadata);
    m.aggregation_method = value;
    assert.throws(
      () => E.validateDataset({ metadata: m, records: d.records }),
      /aggregation_method/,
    );
  }
  const m = structuredClone(d.metadata);
  m.units.wind_speed_m_s = "mph";
  assert.throws(
    () => E.validateDataset({ metadata: m, records: d.records }),
    /unit/,
  );
  for (const x of ["", {}]) {
    const m = structuredClone(d.metadata);
    m.variable_provenance.precipitation_mm = x;
    assert.throws(
      () => E.validateDataset({ metadata: m, records: d.records }),
      /provenance/,
    );
  }
});
test("Synthetic import: filenames never assign observation status and unknown categories reject", () => {
  const d = fixture(),
    m = { ...d.metadata, source_type: "observed-because-file-is-called-NOAA" };
  assert.throws(
    () => E.validateDataset({ metadata: m, records: d.records }),
    /source_type/,
  );
  for (const source_type of E.SOURCES)
    assert.equal(
      E.validateDataset({
        metadata: { ...d.metadata, source_type },
        records: d.records,
      }).metadata.source_type,
      source_type,
    );
});
test("Synthetic QC: missing/nonfinite/negative precipitation wind solar, bad RH and invalid VPD temperature reject rows", () => {
  for (const [key, value] of [
    ["precipitation_mm", null],
    ["precipitation_mm", NaN],
    ["precipitation_mm", -1],
    ["wind_speed_m_s", -1],
    ["ghi_kwh_m2_day", -1],
    ["relative_humidity_pct", 101],
    ["air_temperature_c", -237.3],
  ]) {
    const d = fixture();
    d.records[2][key] = value;
    const x = E.validateDataset(d);
    assert.equal(x.quality.rejected, 1, key);
    assert.equal(x.quality.missingDates[0], "2016-02-29");
    assert.throws(
      () => E.completeRecords(x, "2016-02-27", "2016-03-03"),
      /gap/,
    );
  }
});
test("Synthetic QC: rejected and unknown flags remain identifiable, never replaced by zero", () => {
  for (const flag of ["bad", "unlisted"]) {
    const d = fixture();
    d.records[2].quality_flag = flag;
    const x = E.validateDataset(d);
    assert.equal(x.quality.rejected, 1);
    assert.equal(x.records[2].quality_flag, flag);
    assert.ok(x.records[2].precipitation_mm > 0);
    assert.equal(
      x.validRecords.some((r) => r.date === "2016-02-29"),
      false,
    );
  }
});
test("Synthetic dates: invalid calendar dates, duplicate and unsorted daily records report explicit errors", () => {
  assert.throws(() => E.dateNumber("2023-02-29"), /Invalid/);
  assert.throws(() => E.dateNumber("2024-2-29"), /Expected/);
  const d = fixture();
  d.records[1].date = d.records[0].date;
  let q = E.validateDataset(d);
  assert.match(q.quality.fatalErrors.join(";"), /Duplicate/);
  assert.throws(
    () => E.completeRecords(q, "2016-03-01", "2016-03-03"),
    /Duplicate/,
  );
  const r = fixture();
  [r.records[0], r.records[1]] = [r.records[1], r.records[0]];
  assert.match(
    E.validateDataset(r).quality.fatalErrors.join(";"),
    /chronological/,
  );
});
test("Synthetic gaps: complete contiguous intervals remain selectable without filling unresolved rainfall gaps", () => {
  const d = fixture();
  d.records.splice(2, 1);
  const q = E.validateDataset(d);
  assert.deepEqual(q.quality.missingDates, ["2016-02-29"]);
  assert.deepEqual(
    q.quality.contiguousPeriods.map((x) => [x.start, x.end]),
    [
      ["2016-02-27", "2016-02-28"],
      ["2016-03-01", "2016-03-03"],
    ],
  );
  assert.equal(E.completeRecords(q, "2016-03-01", "2016-03-03").length, 3);
  assert.equal(q.quality.noGapFilling, true);
});
test("Synthetic leap/timezone: genuine2016/2024leap dates and arbitrary historical coverage supported", () => {
  assert.equal(E.dateRange("2024-01-01", "2024-12-31").length, 366);
  assert.equal(E.dateRange("1900-02-28", "1900-03-01").length, 2);
  assert.equal(E.dateRange("2000-02-28", "2000-03-01").length, 3);
  assert.equal(E.dateRange("2016-02-28", "2016-03-01")[1], "2016-02-29");
});
test("Synthetic boundary: NewYork23/25hour intervals and UTC days are never silently interchanged", () => {
  for (const [date, hours] of [
    ["2024-03-10", 23],
    ["2024-11-03", 25],
    ["2024-02-29", 24],
  ]) {
    const x = E.timezoneInterval(date, "America/New_York");
    assert.equal(
      (Date.parse(x.interval_end) - Date.parse(x.interval_start)) / 3600000,
      hours,
    );
    assert.equal(x.interval_start.slice(0, 10), date);
  }
  assert.equal(
    E.timezoneInterval("2024-03-10", "UTC").interval_start,
    "2024-03-10T00:00:00.000Z",
  );
});
test("Synthetic VPD: independent actual legacy equation, zero RH deficit and invalid inputs", () => {
  const t = 21,
    rh = 62,
    expected = 0.6108 * Math.exp((17.27 * t) / (t + 237.3)) * (1 - rh / 100);
  assert.equal(E.vpd(t, rh), expected);
  assert.equal(E.vpd(t, 100), 0);
  assert.throws(() => E.vpd(-237.3, 50), /VPD/);
  assert.throws(() => E.vpd(20, -1), /VPD/);
});
test("Synthetic profile: means use complete reference days and P×dailymeanwind with exact immutable checksums", () => {
  const d = fixture(),
    p = profile(d),
    R =
      d.records.reduce((s, r) => s + r.precipitation_mm * r.wind_speed_m_s, 0) /
      6,
    S = d.records.reduce((s, r) => s + r.ghi_kwh_m2_day, 0) / 6,
    V =
      d.records.reduce(
        (s, r) => s + E.vpd(r.air_temperature_c, r.relative_humidity_pct),
        0,
      ) / 6;
  assert.equal(p.denominators.rain_wind, R);
  assert.equal(p.denominators.solar, S);
  assert.equal(p.denominators.vpd, V);
  assert.equal(p.source_dataset_checksum, d.checksum);
  assert.ok(Object.isFrozen(p) && Object.isFrozen(p.denominators));
  assert.deepEqual(E.validateProfile(JSON.stringify(p)), p);
});
test("Synthetic profile: analysis window or selected Face ID cannot alter frozen denominators", async () => {
  const d = fixture(),
    p = profile(d),
    before = JSON.stringify(p);
  await E.simulate(spatialFixture(), d, p, config());
  await E.simulate(
    spatialFixture(),
    d,
    p,
    config({ analysisStart: "2016-03-01" }),
  );
  assert.equal(JSON.stringify(p), before);
});
test("Synthetic profile: zero/nonfinite denominators, unit reinterpretation and checksum tampering reject", () => {
  const d = fixture();
  for (const key of ["rain_wind", "solar", "vpd"])
    for (const v of [0, -1, Infinity]) {
      const p = structuredClone(profile(d));
      p.denominators[key] = v;
      delete p.checksum;
      p.checksum = E.checksum(p);
      assert.throws(() => E.validateProfile(p), /denominator/);
    }
  for (const key of ["profile_id", "reference_dataset_id"])
    for (const value of [42, "   "]) {
      const p = structuredClone(profile(d));
      p[key] = value;
      delete p.checksum;
      p.checksum = E.checksum(p);
      assert.throws(() => E.validateProfile(p), /nonempty string/);
    }
  const p = structuredClone(profile(d));
  p.units.solar = "W/m²";
  delete p.checksum;
  p.checksum = E.checksum(p);
  assert.throws(() => E.validateProfile(p), /units/);
  const x = structuredClone(profile(d));
  x.denominators.solar++;
  assert.throws(() => E.validateProfile(x), /checksum/);
  const z = fixture();
  z.records.forEach((r) => (r.precipitation_mm = 0));
  assert.throws(() => profile(E.validateDataset(z)), /denominator/);
});
test("Synthetic normalization: genuine normalized forcing extremes exceed one without clamping", () => {
  const d = fixture(),
    p = profile(d),
    r = {
      ...d.records[0],
      precipitation_mm: 100,
      wind_speed_m_s: 30,
      ghi_kwh_m2_day: 20,
      air_temperature_c: 40,
      relative_humidity_pct: 1,
    },
    w = E.forcing(r, p);
  assert.ok(
    w.normalized_rain_wind > 1 &&
      w.normalized_solar > 1 &&
      w.normalized_vpd > 1,
  );
  const tiny = structuredClone(p);
  tiny.denominators.rain_wind = 1e-320;
  delete tiny.checksum;
  tiny.checksum = E.checksum(tiny);
  assert.throws(
    () => E.forcing(r, E.validateProfile(tiny)),
    /finite numeric range/,
  );
});
test("Synthetic source integrity: edited weather after validation fails checksum and cannot use stale cache identity", () => {
  const d = fixture();
  d.records[1].precipitation_mm++;
  assert.throws(
    () =>
      E.completeRecords(d, d.metadata.coverage_start, d.metadata.coverage_end),
    /checksum/,
  );
});
test("Synthetic spatial: W/sr annual and seasonal/annualKmax match original preparation separately", () => {
  const s = spatialFixture();
  assert.deepEqual([...s.W], [0, 0.5, 1]);
  assert.deepEqual([...s.S], [0, 0.5, 1]);
  assert.deepEqual([...s.K[1]], [0, 0.25, 0.75]);
  assert.deepEqual([...s.K[2]], [0, 0.75, 1.25]);
  assert.ok(s.K[2][2] > 1);
});
test("Synthetic seasonal boundaries: MarchJuneSeptemberDecember are original UTCmonth groups", () => {
  for (const [d, s] of [
    ["2016-02-29", 4],
    ["2016-03-01", 1],
    ["2016-05-31", 1],
    ["2016-06-01", 2],
    ["2016-08-31", 2],
    ["2016-09-01", 3],
    ["2016-11-30", 3],
    ["2016-12-01", 4],
  ])
    assert.equal(E.season(d), s);
});
test("Synthetic recurrence: arbitrary-period Float64 daily states independently match exact formula for annual and seasonal", async () => {
  for (const method of [0, 1]) {
    const s = spatialFixture(),
      d = fixture(),
      p = profile(d),
      c = config({ method }),
      r = await E.simulate(s, d, p, c);
    for (let face = 0; face < s.n; face++) {
      const oracle = independent(d.records, s, p, c, face),
        h = E.historyForFace(r, face);
      for (let j = 0; j < h.series.length; j++)
        near(h.series[j], oracle[j + 2], 1e-15);
      for (let day = 0; day < r.dates.length; day++)
        near(E.mapAt(r, r.dates[day])[face], h.series[day], 1e-15);
    }
  }
});
test("Synthetic period metrics: original threshold>=, warmup excluded, first-day events omitted and boundary runs truncated", async () => {
  const s = spatialFixture(),
    d = fixture(),
    p = profile(d),
    c = config({ th: 0.1 }),
    r = await E.simulate(s, d, p, c);
  for (let face = 0; face < s.n; face++) {
    const h = E.historyForFace(r, face),
      oracle = metrics([...h.series], c.th);
    for (const k of Object.keys(oracle)) near(r.metrics[k][face], oracle[k]);
  }
  assert.equal(r.config.warmupDays, 2);
  assert.equal(r.metrics.mean.length, 3);
});
test("Synthetic initialization: actual0/.5/1daily trajectories and original-area spread independent of analysis metrics", async () => {
  const s = spatialFixture(),
    d = fixture(),
    p = profile(d),
    c = config(),
    r = await E.simulate(s, d, p, c);
  for (let j = 0; j < d.records.length; j++) {
    let spread = 0;
    for (let i = 0; i < s.n; i++) {
      const lo = independent(d.records, s, p, c, i, 0)[j],
        hi = independent(d.records, s, p, c, i, 1)[j];
      spread += (hi - lo) * s.areas[i];
      near(E.historyForFace(r, i).initializationSeries[0][j], lo);
      near(E.historyForFace(r, i).initializationSeries[2][j], hi);
    }
    near(r.initialization.areaWeightedSpread[j], spread / s.totalArea);
  }
  assert.equal(
    r.initialization.endWarmupSpread,
    r.initialization.areaWeightedSpread[1],
  );
  assert.equal(
    r.initialization.endAnalysisSpread,
    r.initialization.areaWeightedSpread.at(-1),
  );
});
test("Synthetic initialization: explicit no-warmup/custom/precedingyear policies and missingcoverage checks", async () => {
  const d = fixture(),
    p = profile(d);
  assert.throws(
    () => E.validateConfig(d, p, config({ warmupPolicy: "" })),
    /policy/,
  );
  assert.throws(
    () => E.validateConfig(d, p, config({ warmupPolicy: "preceding_year" })),
    /January/,
  );
  const x = await E.simulate(
    spatialFixture(),
    d,
    p,
    config({ warmupPolicy: "none", initialState: 0.7 }),
  );
  assert.equal(x.warmupDates.length, 0);
  assert.equal(x.initialization.endWarmupSpread, 1);
  assert.ok(x.initialization.warning);
  assert.throws(
    () => E.validateConfig(d, p, config({ warmupStart: "2016-02-01" })),
    /gap/,
  );
});
test("Synthetic initialization warning retains substantial early-analysis sensitivity after later convergence", async () => {
  const d = fixture("2010-01-01", "2010-04-30"),
    p = profile(d),
    r = await E.simulate(
      spatialFixture(),
      d,
      p,
      config({
        analysisStart: "2010-01-01",
        analysisEnd: "2010-04-30",
        warmupPolicy: "none",
      }),
    );
  assert.ok(r.initialization.endAnalysisSpread < 0.01);
  assert.ok(r.initialization.maxAnalysisSpread > 0.01);
  assert.equal(r.initialization.warning, true);
  assert.equal(E.historyForFace(r, 0).initializationSummary.warning, true);
});
test("Synthetic threshold precision: Float64 classification is not derived from rounded Float32 display state", async () => {
  const d = fixture("2016-03-01", "2016-03-01");
  d.records[0].precipitation_mm = 0;
  const checked = E.validateDataset(d),
    p = profile(fixture()),
    initial = (0.3 - 1e-9) * Math.exp(0.03),
    r = await E.simulate(
      spatialFixture(),
      checked,
      p,
      config({
        analysisStart: "2016-03-01",
        analysisEnd: "2016-03-01",
        warmupPolicy: "none",
        initialState: initial,
        a: 0,
        b: 0,
        th: 0.3,
      }),
    ),
    m = E.historyForFace(r, 0).series[0];
  assert.ok(m < 0.3);
  assert.ok(Math.fround(m) >= 0.3);
  assert.equal(r.metrics.persistence[0], 0);
});
test("Synthetic first-day event convention: initial wet state countswetdays and boundary longest butnot a newevent", async () => {
  const d = fixture(),
    p = profile(d),
    r = await E.simulate(
      spatialFixture(),
      d,
      p,
      config({ warmupPolicy: "none", initialState: 1, a: 0, b: 0, th: 0.4 }),
    );
  assert.equal(r.metrics.events[0], 0);
  assert.equal(r.metrics.wetDays[0], r.dates.length);
  assert.equal(r.metrics.longest[0], r.dates.length);
});
test("Synthetic building summaries: original face areas used rather than face counts", async () => {
  const s = spatialFixture(),
    d = fixture(),
    p = profile(d),
    r = await E.simulate(s, d, p, config());
  for (let j = 0; j < r.dates.length; j++) {
    let mean = 0;
    for (let i = 0; i < s.n; i++)
      mean += E.historyForFace(r, i).series[j] * s.areas[i];
    near(r.buildingDaily[j], mean / s.totalArea);
  }
});
test("Synthetic bounded memory: nofullbuildingdaily matrix, mapLRU4 andhistoryLRU32 with arbitrarydates", async () => {
  const d = fixture("2010-01-01", "2010-04-30"),
    p = profile(d),
    s = spatialFixture(),
    r = await E.simulate(
      s,
      d,
      p,
      config({
        analysisStart: "2010-01-01",
        analysisEnd: "2010-04-30",
        warmupPolicy: "none",
      }),
    );
  for (const date of r.dates) E.mapAt(r, date);
  assert.equal(r._mapCache.size, 4);
  assert.ok(r._checkpoints.length <= 27);
  assert.equal(r.performance.fullBuildingDailyHistoryStored, false);
  assert.equal(E.publicResult(r)._checkpoints, undefined);
  assert.throws(() => E.mapAt(r, "2010-05-01"), /outside/);
});
test("Synthetic cancellation: generation predicate interrupts between yielded daily blocks", async () => {
  const d = fixture("2010-01-01", "2010-04-30"),
    p = profile(d);
  let stop = false,
    progress = [];
  await assert.rejects(
    E.simulate(
      spatialFixture(),
      d,
      p,
      config({
        analysisStart: "2010-01-01",
        analysisEnd: "2010-04-30",
        warmupPolicy: "none",
      }),
      {
        onProgress: (x) => {
          progress.push(x);
          stop = true;
        },
        isCancelled: () => stop,
      },
    ),
    /cancelled/,
  );
  assert.equal(progress.length, 1);
});
function simplePlan(s) {
  return {
    schemaVersion: "avery-monitoring-plan/1.0",
    planId: "SYNTHETIC_PLAN",
    sourceGeometryIdentity: s.geometryIdentity,
    sourceAnalysisSignature: "DifferentCMIPselectionsource",
    coordinateUnits: s.units,
    coordinateSystem: s.coordinateSystem,
    climateConfiguration: {
      model: "MRI-ESM2-0",
      scenario: "ssp245",
      year: 2046,
      method: 0,
      referenceStart: 2022,
      futureStart: 2042,
    },
    sites: [
      {
        siteId: "SYNTHETIC_PLAN-F1",
        faceId: 1,
        originalFaceId: 1,
        originalCoordinates: [1, 0, 1],
        userApproved: true,
        fieldVerified: false,
      },
    ],
  };
}
test("Synthetic plan import: geometryFaceIDcoordinatesSiteIDs validated while selectionclimate doesnot replace weather", () => {
  const s = spatialFixture(),
    p = simplePlan(s);
  assert.equal(E.validatePlan(p, s).climateConfiguration.year, 2046);
  for (const mutate of [
    (p) => (p.sourceGeometryIdentity = "wrong"),
    (p) => (p.sites[0].faceId = 3),
    (p) => (p.sites[0].originalCoordinates[0] = 9),
    (p) => p.sites.push({ ...p.sites[0] }),
  ]) {
    const x = structuredClone(p);
    mutate(x);
    assert.throws(() => E.validatePlan(x, s));
  }
  for (const flag of [
    "fieldVerified",
    "userApproved",
    "existing",
    "proposed",
    "locked",
  ]) {
    const q = structuredClone(p);
    q.sites[0][flag] = "false";
    assert.throws(() => E.validatePlan(q, s), /boolean/);
  }
  const missingSource = structuredClone(p);
  missingSource.climateConfiguration = {};
  assert.throws(() => E.validatePlan(missingSource, s), /source/);
  const wrongExisting = structuredClone(p);
  wrongExisting.sites[0].existing = false;
  assert.throws(() => E.validatePlan(wrongExisting, s), /identity/);
  const fakeOriginal = structuredClone(p);
  fakeOriginal.sites[0].faceId = 2;
  fakeOriginal.sites[0].originalFaceId = 2;
  fakeOriginal.sites[0].originalCoordinates = [2, 0, 2];
  fakeOriginal.sites[0].existing = true;
  assert.throws(() => E.validatePlan(fakeOriginal, s), /identity/);
  const x = structuredClone(p);
  x.coordinateUnits = "meters";
  assert.throws(() => E.validatePlan(x, s), /coordinate/);
});
test("Synthetic predictions: selectedsite/dayCSVJSON reproduce actualstates, allforcing/profile/init identifiers, no fake observations", async () => {
  const s = spatialFixture(),
    d = fixture(),
    p = profile(d),
    r = await E.simulate(s, d, p, config()),
    plan = simplePlan(s),
    x = E.exportPredictions(r, d, p, plan.sites, plan, { runId: "TEST_RUN" });
  assert.equal(x.schema_version, "avery-observed-weather-prediction/1.0");
  assert.equal(x.records.length, 4);
  assert.equal(x.monitoring_plan_id, plan.planId);
  assert.equal(x.selection_plan_provenance.notWeatherForcing, true);
  assert.equal(x.weather_metadata.source_type, "synthetic_test_fixture");
  assert.equal(
    x.records[0].predicted_moisture_index,
    E.historyForFace(r, 1).series[0],
  );
  assert.equal(x.records[0].normalization_profile_id, p.profile_id);
  const csv = E.predictionCSV(x),
    rows = E.parseCSV(csv),
    first = rows[0];
  assert.equal(csv.split("\r\n").filter(Boolean).length, 5);
  assert.equal(csv.split("\r\n")[0].split(",").length, 47);
  assert.equal(Object.keys(first).length, 47);
  for (const key of [
    "schema_version",
    "weather_checksum",
    "normalization_profile_checksum",
    "geometry_identity",
    "monitoring_plan_id",
    "analysis_start",
    "analysis_end",
    "daily_boundary",
    "warmup_start",
    "warmup_end",
    "initialization_policy",
    "model_formula_version",
    "output_precision",
    "end_of_day_convention",
  ])
    assert.equal(first[key], String(x[key] ?? ""));
  for (const key of [
    "warmup_days",
    "initial_state",
    "solar_method",
    "alpha",
    "beta",
    "threshold",
  ])
    assert.equal(Number(first[key]), x[key]);
  assert.equal(first.source_type, d.metadata.source_type);
  assert.equal(first.source_name, d.metadata.source_name);
  assert.equal(
    Number(first.profile_rain_wind_denominator),
    p.denominators.rain_wind,
  );
  assert.equal(Number(first.profile_solar_denominator), p.denominators.solar);
  assert.equal(Number(first.profile_vpd_denominator), p.denominators.vpd);
  assert.deepEqual(JSON.parse(first.period_metrics), x.sites[0].periodMetrics);
  assert.deepEqual(
    JSON.parse(first.baseline_metrics),
    x.sites[0].baselineMetrics,
  );
  assert.deepEqual(
    JSON.parse(first.quality_limitations).quality_control_policy,
    d.metadata.quality_control_policy,
  );
  assert.equal(
    JSON.parse(first.quality_limitations).valid_days,
    d.quality.valid,
  );
  assert.equal(
    Number(first.predicted_moisture_index),
    x.records[0].predicted_moisture_index,
  );
  assert.ok(!("measured_moisture" in x.records[0]));
  assert.equal(x.output_precision.includes("Float64"), true);
});
// Real original building, unchanged embedded climate values and original native worker oracle.
const html = fs.readFileSync(path.join(root, "index.html"), "utf8"),
  block = (id) =>
    html.match(
      new RegExp('<script[^>]*id="' + id + '"[^>]*>([\\s\\S]*?)<\\/script>'),
    )[1],
  spatial = JSON.parse(
    fs.readFileSync(path.join(root, "avery_spatial_data.json")),
  ),
  realSpatial = E.prepareSpatial(spatial),
  rawClimates = Object.fromEntries(
    Object.entries(JSON.parse(block("climateData"))).map(([k, b64]) => {
      const b = Buffer.from(b64, "base64");
      return [
        k,
        new Float64Array(
          b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength),
        ),
      ];
    }),
  );
const original = new Function(
  "postMessage",
  "let onmessage;" +
    block("workerCode") +
    ";return{dispatch:q=>onmessage({data:q}),simulate,climate,getSpatial:()=>F};",
)(() => {});
original.dispatch({
  type: "init",
  face: spatial.face_data,
  areas: spatial.geometry.face_areas,
  climates: rawClimates,
});
function cmipDataset(key, year) {
  const m = {
      ...metadata(year - 1 + "-01-01", year + "-12-31"),
      dataset_id: "UNCHANGED_CMIP6_PARITY_FIXTURE_" + key,
      source_type: "climate_model_realization",
      source_name:
        "Unchanged embedded CMIP6 values for software parity only; not observed weather",
    },
    raw = rawClimates[key],
    records = E.dateRange(m.coverage_start, m.coverage_end).map((date) => {
      const i = (E.dateNumber(date) - E.dateNumber("2021-01-01")) * 5;
      return {
        date,
        precipitation_mm: raw[i],
        wind_speed_m_s: raw[i + 1],
        ghi_kwh_m2_day: raw[i + 2],
        air_temperature_c: raw[i + 3],
        relative_humidity_pct: raw[i + 4],
        quality_flag: "",
      };
    });
  return E.validateDataset({ metadata: m, records });
}
test("Actual original spatial preparation: all29468 FaceIDs W/S/K/areas andsevenmonitoringidentities exactly align", () => {
  const old = original.getSpatial();
  assert.equal(realSpatial.n, 29468);
  for (const key of ["W", "S"]) assert.deepEqual(realSpatial[key], old[key]);
  for (let j = 0; j < 5; j++) assert.deepEqual(realSpatial.K[j], old.K[j]);
  assert.deepEqual(
    realSpatial.sites.map((s) => s.face_id),
    [27916, 10650, 15665, 2750, 15238, 9693, 13450],
  );
  assert.equal(realSpatial.totalArea, 46502.70309410289);
  report.spatial = {
    faces: realSpatial.n,
    totalArea: realSpatial.totalArea,
    geometryIdentity: realSpatial.geometryIdentity,
    sites: realSpatial.sites.map((s) => s.face_id),
  };
});
test("Actual frozenlegacyprofiles: allsixexact4017day normalizers equal unchanged climate() and remainmodelderived", () => {
  for (const [key, raw] of Object.entries(rawClimates)) {
    const p = E.legacyProfile(raw, key),
      c = original.climate(key);
    assert.equal(p.denominators.rain_wind, c.rr);
    assert.equal(p.denominators.solar, c.sr);
    assert.equal(p.denominators.vpd, c.vr);
    assert.equal(p.valid_reference_day_count, 4017);
    assert.equal(p.source_type, "climate_model_realization");
  }
  assert.throws(
    () => E.legacyProfile(rawClimates["ACCESS-CM2|ssp585"], "invented|key"),
    /Explicit legacy/,
  );
  report.legacyWorkerSha256 = hash(block("workerCode"));
});
for (const [key, year, method, a, b, th] of [
  ["ACCESS-CM2|ssp585", 2024, 1, 0.15, 0.2, 0.4],
  ["MRI-ESM2-0|ssp245", 2026, 0, 0.1, 0.25, 0.3],
  ["MIROC6|ssp585", 2046, 1, 0.2, 0.15, 0.5],
  ["ACCESS-CM2|ssp585", 2046, 1, 0.15, 0.2, 0.4],
])
  test(
    "UNCHANGED CMIP6 parity software fixture: " +
      key +
      "/" +
      year +
      "/method" +
      method +
      " allfaces metrics andselecteddaily",
    async () => {
      const d = cmipDataset(key, year),
        p = E.legacyProfile(rawClimates[key], key),
        c = {
          analysisStart: year + "-01-01",
          analysisEnd: year + "-12-31",
          warmupPolicy: "preceding_year",
          initialState: 0,
          method,
          a,
          b,
          th,
        },
        r = await E.simulate(realSpatial, d, p, c),
        old = original.simulate(key, year, method, a, b, th, true),
        metricsResult = {};
      for (const metric of [
        "mean",
        "peak",
        "persistence",
        "longest",
        "events",
      ]) {
        let maxError = 0,
          mismatch = 0;
        for (let i = 0; i < realSpatial.n; i++) {
          const error = Math.abs(r.metrics[metric][i] - old[metric][i]);
          maxError = Math.max(maxError, error);
          if (error !== 0) mismatch++;
        }
        assert.equal(mismatch, 0, metric + " numerical parity");
        metricsResult[metric] = {
          faces: realSpatial.n,
          exactMismatches: mismatch,
          maxError,
        };
      }
      let daily = 0;
      for (const face of [
        ...realSpatial.sites.map((x) => x.face_id),
        23308,
        3359,
        21876,
        28342,
      ]) {
        const h = E.historyForFace(r, face);
        for (let j = 0; j < h.series.length; j++) {
          assert.equal(
            Math.fround(h.series[j]),
            old.history[j * realSpatial.n + face],
          );
          daily++;
        }
      }
      if (key === "ACCESS-CM2|ssp585" && year === 2046) {
        const day = r.dates.indexOf("2046-10-03"),
          map = E.mapAt(r, "2046-10-03");
        let weighted = 0,
          float32weighted = 0,
          faceMean = 0;
        for (let i = 0; i < realSpatial.n; i++) {
          weighted += map[i] * realSpatial.areas[i];
          float32weighted += Math.fround(map[i]) * realSpatial.areas[i];
          faceMean += map[i];
        }
        report.grasshopper = {
          label:
            "Software parity against supplied rounded Grasshopper values, not a new Grasshopper execution",
          date: "2046-10-03",
          newFloat64: {
            weighted: weighted / realSpatial.totalArea,
            faceMean: faceMean / realSpatial.n,
            min: Math.min(...map),
            max: Math.max(...map),
            faces: Object.fromEntries(
              [23308, 3359, 21876, 28342].map((i) => [i, map[i]]),
            ),
          },
          legacyFloat32Weighted: float32weighted / realSpatial.totalArea,
        };
        assert.equal((weighted / realSpatial.totalArea).toFixed(6), "0.276188");
        assert.equal(map[23308].toFixed(6), "0.344047");
        assert.equal(map[3359].toFixed(6), "0.344929");
      }
      report.parity.push({
        label:
          "CMIP6 software implementation parity, NOT observed-weather or material validation",
        key,
        year,
        method,
        a,
        b,
        th,
        days: r.dates.length,
        warmupDays: r.config.warmupDays,
        metrics: metricsResult,
        selectedDailyFloat32ExactComparisons: daily,
        profile: p,
        performance: r.performance,
      });
    },
  );
test("Actual V7.3plan import: originalgeometry/FaceIDs accepted, alternate selectionclimate remainsseparateprovenance", () => {
  const plan = JSON.parse(
      fs.readFileSync(
        path.join(root, "validation/v7.3/example-monitoring-plan.json"),
      ),
    ),
    checked = E.validatePlan(plan, realSpatial);
  assert.deepEqual(
    checked.sites.map((s) => s.faceId),
    [23277, 20705, 17506, 20158, 21340, 23469],
  );
  assert.equal(checked.climateConfiguration.model, "ACCESS-CM2");
  assert.equal(
    checked.sites.every((s) => !s.fieldVerified),
    true,
  );
});
test("Actual real-weather demonstration: NASA2023warmup2024analysis actualdata andalloriginalsites/summaries/initialsensitivity", async () => {
  const file = path.join(
    root,
    "data/observed-weather/nasa-power-avery-2023-2024.json",
  );
  assert.ok(
    fs.existsSync(file),
    "Authoritative real historical example must exist separately from test fixtures",
  );
  const dataset = E.importJSON(fs.readFileSync(file, "utf8"));
  assert.equal(dataset.quality.valid, 731);
  assert.deepEqual(dataset.quality.missingDates, []);
  assert.notEqual(dataset.metadata.source_type, "station_observed");
  const p = E.createProfile(dataset, {
      profile_id: "nasa-power-reference-2023-frozen",
      start: "2023-01-01",
      end: "2023-12-31",
    }),
    config = {
      analysisStart: "2024-01-01",
      analysisEnd: "2024-12-31",
      warmupPolicy: "preceding_year",
      initialState: 0,
      method: 1,
      a: 0.15,
      b: 0.2,
      th: 0.4,
    },
    began = performance.now(),
    memoryBefore = process.memoryUsage(),
    r = await E.simulate(realSpatial, dataset, p, config),
    plan = E.validatePlan(
      JSON.parse(
        fs.readFileSync(
          path.join(root, "validation/v7.3/example-monitoring-plan.json"),
        ),
      ),
      realSpatial,
    ),
    sites = [
      ...realSpatial.sites.map((s) => ({
        siteId: "original-" + s.label,
        faceId: s.face_id,
        existing: true,
        fieldVerified: false,
      })),
      ...plan.sites,
    ],
    predictions = E.exportPredictions(r, dataset, p, sites, plan),
    stats = {};
  assert.equal(r.dates.length, 366);
  assert.equal(r.config.warmupDays, 365);
  for (const [k, values] of Object.entries(r.metrics)) {
    let sum = 0,
      min = Infinity,
      max = -Infinity;
    for (let i = 0; i < realSpatial.n; i++) {
      sum += values[i] * realSpatial.areas[i];
      min = Math.min(min, values[i]);
      max = Math.max(max, values[i]);
    }
    stats[k] = { areaWeightedMean: sum / realSpatial.totalArea, min, max };
  }
  const histories = {};
  for (const s of sites) {
    const h = E.historyForFace(r, s.faceId);
    histories[s.faceId] = {
      siteId: s.siteId,
      series: [...h.series],
      statistics: h.statistics,
      initialSpreadEnd:
        h.initializationSeries[2].at(-1) - h.initializationSeries[0].at(-1),
    };
    for (let i = 0; i < h.series.length; i++)
      assert.ok(h.series[i] >= 0 && h.series[i] <= 1);
  }
  const march = r.weather.findIndex((x) => x.date === "2024-03-23");
  assert.equal(r.weather[march].precipitation_mm, 72.86);
  report.actualWeather = {
    label:
      "Actual-date NASA POWER reanalysis/satellite forcing; NOT direct Avery Hall station observations",
    dataset: {
      id: dataset.metadata.dataset_id,
      checksum: dataset.checksum,
      metadata: dataset.metadata,
      quality: dataset.quality,
    },
    profile: p,
    config: r.config,
    statistics: stats,
    initialization: {
      endWarmupSpread: r.initialization.endWarmupSpread,
      endAnalysisSpread: r.initialization.endAnalysisSpread,
      warning: r.initialization.warning,
      areaWeightedSpread: [...r.initialization.areaWeightedSpread],
    },
    sites: histories,
    buildingDaily: [...r.buildingDaily],
    event2024March: r.weather
      .filter((x) => x.date >= "2024-03-18" && x.date <= "2024-04-02")
      .map((w) => ({
        ...w,
        areaWeightedMoisture: r.buildingDaily[r.dates.indexOf(w.date)],
      })),
    performance: {
      ...r.performance,
      wallMs: performance.now() - began,
      memoryBefore,
      memoryAfter: process.memoryUsage(),
      note: "Node process snapshots include all test/source allocations, not browser/GPU or instantaneous peaks",
    },
  };
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const dir = path.dirname(out);
  fs.writeFileSync(
    path.join(dir, "example-normalization-profile.json"),
    JSON.stringify(p, null, 2),
  );
  fs.writeFileSync(
    path.join(dir, "example-predictions.json"),
    JSON.stringify(predictions, null, 2),
  );
  fs.writeFileSync(
    path.join(dir, "example-predictions.csv"),
    E.predictionCSV(predictions),
  );
});
// Genuine transfer semantics exercise worker retention/cancellation, without a browser or fake weather observations.
function workerHarness() {
  const source = fs
      .readFileSync(path.join(root, "observed-weather-worker.js"), "utf8")
      .replace("importScripts('observed-weather.js');", ""),
    messages = [];
  let intercept = null;
  const dispatch = new Function(
    "ObservedWeather",
    "postMessage",
    "structuredClone",
    "let onmessage;" + source + ";return q=>onmessage({data:q});",
  )(
    E,
    (m, list) => {
      const received = structuredClone(m, { transfer: list });
      messages.push(received);
      intercept?.(received);
    },
    structuredClone,
  );
  return {
    messages,
    dispatch,
    intercept(fn) {
      intercept = fn;
    },
    last(type, id) {
      return messages.findLast(
        (x) => x.type === type && x.id === id && !x.progress,
      );
    },
  };
}
test("Worker cache: real transfer preserves retainedsummaries/daystates, bounded2runs/4days andexplicitmissingrunerror", async () => {
  const w = workerHarness(),
    s = {
      metadata: {
        face_count: 3,
        mesh_id: "SYNTHETIC_GEOMETRY_ONLY",
        coordinate_system: "Rhino Z-up",
        model_units: "Feet",
      },
      geometry: {
        face_areas: [1, 2, 5],
        face_centers: [0, 0, 0, 1, 0, 1, 2, 0, 2],
      },
      face_data: {
        wdr_base: [0, 1, 2],
        sr_base: [0, 2, 4],
        k_annual: [0, 2, 4],
        k_spring: [0, 1, 3],
        k_summer: [0, 3, 5],
        k_autumn: [0, 2, 3],
        k_winter: [0, 0.5, 1],
        orientation_ids: [0, 1, 2],
      },
      monitoring_sites: [],
    },
    d = fixture(),
    p = profile(d);
  await w.dispatch({ type: "init", id: 0, spatial: s });
  await w.dispatch({
    type: "run",
    id: 1,
    dataset: d,
    profile: p,
    config: config(),
    sites: [1],
  });
  const first = w.last("run", 1);
  assert.ok(!first.error);
  assert.equal(first.result.metrics.mean.length, 3);
  await w.dispatch({
    type: "run",
    id: 2,
    dataset: d,
    profile: p,
    config: config(),
    sites: [1],
  });
  const second = w.last("run", 2);
  assert.equal(second.result.performance.cached, true);
  assert.deepEqual(second.result.metrics.mean, first.result.metrics.mean);
  for (const date of second.result.dates)
    await w.dispatch({ type: "map", id: 3, signature: first.signature, date });
  assert.ok(w.last("map", 3).cache.days <= 4);
  await w.dispatch({
    type: "history",
    id: 4,
    signature: first.signature,
    face: 1,
  });
  assert.equal(w.last("history", 4).history.series.length, 4);
  for (let j = 0; j < 3; j++)
    await w.dispatch({
      type: "run",
      id: 5 + j,
      dataset: d,
      profile: p,
      config: config({ a: 0.2 + j * 0.1 }),
    });
  assert.equal(w.last("run", 7).result.performance.runCacheEntries, 2);
  await w.dispatch({
    type: "map",
    id: 9,
    signature: first.signature,
    date: first.result.dates[0],
  });
  assert.match(w.last("map", 9).error, /evicted/);
  report.worker.push(
    "Genuine transfer, reusable cached outputs and bounded run/day/history caches",
  );
});
test("Worker cancellation/stale: overlappingasyncjobs rejectoldgeneration and canceledrun neverbecomes current", async () => {
  const w = workerHarness(),
    s = spatialFixture(),
    raw = {
      metadata: {
        face_count: 3,
        mesh_id: s.geometryIdentity,
        coordinate_system: "Rhino Z-up",
        model_units: "Feet",
      },
      geometry: { face_areas: [...s.areas], face_centers: s.centers },
      face_data: {
        wdr_base: [0, 1, 2],
        sr_base: [0, 2, 4],
        k_annual: [0, 2, 4],
        k_spring: [0, 1, 3],
        k_summer: [0, 3, 5],
        k_autumn: [0, 2, 3],
        k_winter: [0, 0.5, 1],
        orientation_ids: [0, 1, 2],
      },
      monitoring_sites: [],
    },
    d = fixture(),
    p = profile(d);
  await w.dispatch({ type: "init", id: 0, spatial: raw });
  let newer;
  w.intercept((m) => {
    if (m.type === "run" && m.id === 1 && m.progress && !newer)
      newer = w.dispatch({
        type: "run",
        id: 2,
        dataset: d,
        profile: p,
        config: config({ a: 0.4 }),
        sites: [1],
      });
  });
  await w.dispatch({
    type: "run",
    id: 1,
    dataset: d,
    profile: p,
    config: config(),
    sites: [1],
  });
  await newer;
  assert.equal(w.last("run", 1).cancelled, true);
  assert.ok(w.last("run", 2).result);
  w.intercept((m) => {
    if (m.type === "run" && m.id === 3 && m.progress)
      w.dispatch({ type: "cancel", id: 3 });
  });
  await w.dispatch({
    type: "run",
    id: 3,
    dataset: d,
    profile: p,
    config: config({ a: 0.5 }),
  });
  assert.equal(w.last("run", 3).cancelled, true);
  report.worker.push(
    "Overlapping true asynchronous job generations and cancellation",
  );
});
after(() => {
  fs.mkdirSync(path.dirname(out), { recursive: true });
  report.completedUtc = new Date().toISOString();
  fs.writeFileSync(out, JSON.stringify(report, null, 2));
});
