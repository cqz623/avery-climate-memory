// V8.1 browser integration. Synthetic weather below is software test data, never observations.
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const { PNG } = require(process.env.PNG_MODULE || "pngjs");
const root = path.resolve(__dirname, ".."),
  out = process.env.V81_OUTPUT || path.join(root, "validation/v8.1"),
  base = process.env.BASE_URL || "http://127.0.0.1:8765/avery-climate-memory/";
fs.mkdirSync(out, { recursive: true });
const records = [],
  errors = [],
  runtimes = [],
  sourceHashes = Object.fromEntries(
    [
      "index.html",
      "observed-weather.js",
      "observed-weather-ui.js",
      "observed-weather-worker.js",
      "observed-weather.css",
      "data/observed-weather/nasa-power-avery-2023-2024.json",
    ].map((n) => [
      n,
      crypto
        .createHash("sha256")
        .update(fs.readFileSync(path.join(root, n)))
        .digest("hex"),
    ]),
  );
const near = (a, b, t = 1e-13) =>
  assert.ok(
    Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= t,
    `${a} vs ${b} (tolerance${t})`,
  );
const record = (name, detail) => {
  records.push({ name, detail });
  console.log("PASS", name, JSON.stringify(detail || ""));
};
const VARIABLES = [
  "precipitation_mm",
  "wind_speed_m_s",
  "ghi_kwh_m2_day",
  "air_temperature_c",
  "relative_humidity_pct",
];
const DAY = 86400000,
  dateRange = (a, b) => {
    const n = Math.round((Date.parse(b) - Date.parse(a)) / DAY);
    return Array.from({ length: n + 1 }, (_, i) =>
      new Date(Date.parse(a) + i * DAY).toISOString().slice(0, 10),
    );
  };
function fixture(options = {}) {
  const start = options.start || "2016-02-01",
    end = options.end || "2016-03-20",
    dates = dateRange(start, end);
  const metadata = {
    dataset_id: options.id || "synthetic-browser-leap-2016",
    schema_version: "avery-daily-weather/1.0",
    source_type: options.type || "synthetic_test_fixture",
    source_name:
      "Explicit synthetic browser mathematical fixture; no weather observations",
    station_or_grid_id: "SYNTHETIC-NO-STATION",
    latitude: 40.8086,
    longitude: -73.9629,
    timezone_or_day_boundary: options.timezone || "UTC",
    coverage_start: start,
    coverage_end: end,
    variable_provenance: Object.fromEntries(
      VARIABLES.map((v) => [
        v,
        {
          provider: "Software test fixture",
          product: "Deterministic synthetic input",
          method:
            "Invented values solely for regression testing, not observations",
          variable: v,
        },
      ]),
    ),
    units: {
      precipitation_mm: "mm",
      wind_speed_m_s: "m/s",
      ghi_kwh_m2_day: "kWh/m²/day",
      air_temperature_c: "°C",
      relative_humidity_pct: "%",
    },
    aggregation_method:
      "Synthetic daily test records supplied directly; no aggregation or imputation",
    quality_control_policy: {
      accepted_flags: ["good", ""],
      rejected_flags: ["rejected"],
    },
    limitations: [
      "SYNTHETIC SOFTWARE TEST FIXTURE. Not observations, reanalysis or physically validated weather.",
    ],
  };
  const rows = dates.map((date, i) => ({
    date,
    precipitation_mm: i % 9 === 2 ? 35 : i % 9 === 3 ? 12 : i % 9 === 7 ? 4 : 0,
    wind_speed_m_s: 2 + (i % 5) * 0.6,
    ghi_kwh_m2_day: 1.5 + (i % 7) * 0.5,
    air_temperature_c: 5 + (i % 13),
    relative_humidity_pct: 45 + (i % 7) * 5,
    wind_direction_deg: i % 2 ? 1 : 359,
    quality_flag: "good",
    source_record_id: "synthetic-" + date,
    notes: "Synthetic browser test, not measured weather",
  }));
  return { metadata, records: rows };
}
function csvWeather(dataset) {
  const columns = [
    "date",
    ...VARIABLES,
    "wind_direction_deg",
    "quality_flag",
    "source_record_id",
    "notes",
  ];
  const quote = (x) =>
    /[",\r\n]/.test(String(x))
      ? '"' + String(x).replace(/"/g, '""') + '"'
      : String(x);
  return (
    [
      columns.join(","),
      ...dataset.records.map((r) =>
        columns.map((k) => quote(r[k] ?? "")).join(","),
      ),
    ].join("\r\n") + "\r\n"
  );
}
function originalDiagnostics() {
  window.__observedOriginal = {
    snapshot() {
      const rect = (e) => {
          if (!e) return null;
          const r = e.getBoundingClientRect();
          return { x: r.x, y: r.y, width: r.width, height: r.height };
        },
        gl = renderer.getContext();
      return {
        loaded: !!data,
        selected,
        mode: shownMode,
        legacyBusy: busy,
        faces: data?.metadata.face_count,
        siteIds: data?.monitoring_sites.map((s) => s.face_id),
        camera: {
          position: camera.position.toArray(),
          target: controls.target.toArray(),
        },
        dpr: devicePixelRatio,
        viewport: [innerWidth, innerHeight],
        canvas: rect(renderer.domElement),
        attributes: [renderer.domElement.width, renderer.domElement.height],
        buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
        glViewport: Array.from(gl.getParameter(gl.VIEWPORT)),
        scissor: gl.isEnabled(gl.SCISSOR_TEST),
        sidebar: rect(document.querySelector("aside")),
        timeline: rect(document.querySelector(".timeline")),
        canvasCount: document.querySelectorAll("canvas").length,
        scroll: [
          document.documentElement.scrollWidth,
          document.documentElement.scrollHeight,
        ],
        geometries: renderer.info.memory.geometries,
        objects: scene.children.length,
      };
    },
    inspect(face) {
      inspect(face, false);
    },
    map() {
      return Array.from(values || []);
    },
    proposalsVisible(visible) {
      const ids = new Set(
        window.averyObservedWeather
          .getState()
          .plan?.sites.map((x) => x.faceId) || [],
      );
      let found = 0;
      for (const g of scene.children)
        if (
          g.isGroup &&
          g.children.length === ids.size &&
          g.children.length &&
          g.children.every((o) => ids.has(o.userData.face))
        ) {
          g.visible = visible;
          found++;
        }
      return found;
    },
    legacyReference(key) {
      const a = climates[key];
      let R = 0,
        S = 0,
        V = 0;
      for (let i = 0; i < 4017; i++) {
        const j = i * 5;
        R += a[j] * a[j + 1];
        S += a[j + 2];
        V +=
          0.6108 *
          Math.exp((17.27 * a[j + 3]) / (a[j + 3] + 237.3)) *
          (1 - a[j + 4] / 100);
      }
      return { rain_wind: R / 4017, solar: S / 4017, vpd: V / 4017 };
    },
    pickCandidate() {
      const r = renderer.domElement.getBoundingClientRect();
      for (let y = 0.25; y < 0.72; y += 0.035)
        for (let x = 0.25; x < 0.78; x += 0.03) {
          const ray = new THREE.Raycaster();
          ray.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), camera);
          const hits = ray.intersectObjects(
            [
              ...(mesh.visible ? [mesh] : []),
              ...(siteGroup.visible ? siteGroup.children : []),
            ],
            false,
          );
          if (hits.length) {
            const h = hits[0];
            return {
              x: r.left + x * r.width,
              y: r.top + y * r.height,
              face:
                h.object === mesh
                  ? data.geometry.triangle_face_ids[h.faceIndex]
                  : h.object.userData.face,
            };
          }
        }
      return null;
    },
  };
}
const input = async (page, id, value) => {
  await page.locator("#" + id).evaluate((e, v) => {
    e.value = String(v);
    e.dispatchEvent(new Event("input", { bubbles: true }));
    e.dispatchEvent(new Event("change", { bubbles: true }));
  }, value);
};
async function upload(
  page,
  id,
  value,
  name = "synthetic-software-fixture.json",
) {
  await page.locator("#" + id).setInputFiles({
    name,
    mimeType: name.endsWith(".csv") ? "text/csv" : "application/json",
    buffer: Buffer.from(
      typeof value === "string" ? value : JSON.stringify(value),
    ),
  });
  await page.waitForFunction(
    (id) => document.getElementById(id).value === "",
    id,
    {
      timeout: 10000,
    },
  );
}
const get = (page) =>
  page.evaluate(() => {
    const s = window.averyObservedWeather.getState();
    return {
      active: s.active,
      busy: s.busy,
      error: s.error,
      dataset: s.dataset
        ? {
            metadata: s.dataset.metadata,
            checksum: s.dataset.checksum,
            quality: s.dataset.quality,
          }
        : null,
      profile: s.profile,
      config: s.run?.config || s.result?.config,
      dateIndex: s.dateIndex,
      playing: s.playing,
      signature: s.signature,
      selected: s.selected,
      hasResult: !!s.result,
      history: s.history
        ? {
            face: s.history.face,
            dates: s.history.dates,
            series: Array.from(s.history.series || []),
          }
        : null,
      dates: s.result?.dates,
      metrics: s.result
        ? Object.fromEntries(
            Object.entries(s.result.metrics).map(([k, v]) => [
              k,
              { length: v.length },
            ]),
          )
        : null,
      plan: s.plan,
      workerRequests: s.workerRequests,
    };
  });
const idle = (page) =>
  page.waitForFunction(
    () =>
      window.averyObservedWeather &&
      !window.averyObservedWeather.getState().busy &&
      !window.averyObservedWeather.getState().mapBusy,
    null,
    { timeout: 180000 },
  );
const runReady = (page) =>
  page.waitForFunction(
    () => {
      const s = window.averyObservedWeather?.getState();
      return s?.result && !s.busy;
    },
    null,
    { timeout: 180000 },
  );
async function run(page) {
  const started = Date.now();
  await page.click("#owRun");
  await runReady(page);
  runtimes.push({ ms: Date.now() - started, metadata: await get(page) });
}
async function download(page, id, file) {
  const promise = page.waitForEvent("download");
  await page.click("#" + id);
  const result = await promise;
  const destination = path.join(out, file || result.suggestedFilename());
  await result.saveAs(destination);
  return {
    file: destination,
    text: fs.readFileSync(destination, "utf8"),
    suggestedFilename: result.suggestedFilename(),
  };
}
function raster(buffer, dom) {
  const png = PNG.sync.read(buffer),
    scale = png.width / dom.viewport[0],
    view = dom.canvas,
    limit = Math.max(1, Math.floor((dom.timeline.y - 8 - view.y) * scale));
  let left = view.width * scale,
    right = -1,
    top = limit,
    bottom = -1,
    colored = 0;
  for (let y = 0; y < Math.min(limit, view.height * scale); y++)
    for (let x = 0; x < view.width * scale; x++) {
      const i =
        ((Math.floor(view.y * scale) + y) * png.width +
          Math.floor(view.x * scale) +
          x) *
        4;
      if (
        Math.max(
          Math.abs(png.data[i] - 245),
          Math.abs(png.data[i + 1] - 243),
          Math.abs(png.data[i + 2] - 238),
        ) > 45
      ) {
        colored++;
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
    }
  const box = [
    left / (view.width * scale),
    top / (view.height * scale),
    (right + 1) / (view.width * scale),
    (bottom + 1) / (view.height * scale),
  ];
  assert.ok(colored > 5000, "actual scene pixels missing");
  assert.ok(
    box[0] > 0.04 && box[2] < 0.96 && box[2] > 0.6 && box[3] > 0.55,
    "cropped/quarter-sized scene: " + box,
  );
  return { colored, box, png: [png.width, png.height] };
}
function independent(
  spatial,
  dataset,
  profile,
  config,
  faces = [27916, 10650, 15665, 2750, 15238, 9693, 13450],
) {
  const g = spatial.geometry,
    f = spatial.face_data,
    n = g.face_areas.length,
    max = (a) => a.reduce((x, y) => Math.max(x, y), 0),
    wmax = max(f.wdr_base),
    smax = max(f.sr_base),
    W = f.wdr_base.map((x) => x / wmax),
    S = f.sr_base.map((x) => x / smax),
    annualMax = max(f.k_annual),
    K = ["k_annual", "k_spring", "k_summer", "k_autumn", "k_winter"].map((k) =>
      f[k].map((x) => x / annualMax),
    ),
    days = dateRange(config.analysisStart, config.analysisEnd),
    start =
      config.warmupPolicy === "none"
        ? config.analysisStart
        : config.warmupPolicy === "preceding_year"
          ? +config.analysisStart.slice(0, 4) - 1 + "-01-01"
          : config.warmupStart,
    rows = dataset.records.filter(
      (r) => r.date >= start && r.date <= config.analysisEnd,
    ),
    state = Float64Array.from({ length: n }, () => config.initialState),
    initial = [
      new Float64Array(n),
      Float64Array.from({ length: n }, () => 0.5),
      Float64Array.from({ length: n }, () => 1),
    ],
    sum = new Float64Array(n),
    peak = new Float64Array(n),
    wet = new Uint32Array(n),
    longest = new Uint32Array(n),
    events = new Uint32Array(n),
    streak = new Uint32Array(n),
    previous = new Uint8Array(n),
    history = Object.fromEntries(faces.map((face) => [face, []])),
    maps = [],
    building = [],
    initialSpread = [],
    area = g.face_areas.reduce((x, y) => x + y, 0);
  for (const row of rows) {
    const month = +row.date.slice(5, 7),
      season =
        month >= 3 && month <= 5
          ? 1
          : month >= 6 && month <= 8
            ? 2
            : month >= 9 && month <= 11
              ? 3
              : 4,
      k = config.method ? K[season] : S,
      V =
        0.6108 *
        Math.exp(
          (17.27 * row.air_temperature_c) / (row.air_temperature_c + 237.3),
        ) *
        (1 - row.relative_humidity_pct / 100),
      r =
        (config.a * (row.precipitation_mm * row.wind_speed_m_s)) /
        profile.denominators.rain_wind,
      s = (0.5 * config.b * row.ghi_kwh_m2_day) / profile.denominators.solar,
      d = 0.03 + (0.5 * config.b * V) / profile.denominators.vpd,
      record = row.date >= config.analysisStart;
    let weighted = 0,
      spread = 0;
    for (let i = 0; i < n; i++) {
      state[i] =
        (1 - (1 - state[i]) * Math.exp(-r * W[i])) * Math.exp(-(d + s * k[i]));
      for (const z of initial)
        z[i] =
          (1 - (1 - z[i]) * Math.exp(-r * W[i])) * Math.exp(-(d + s * k[i]));
      spread += (initial[2][i] - initial[0][i]) * g.face_areas[i];
      if (record) {
        sum[i] += state[i];
        peak[i] = Math.max(peak[i], state[i]);
        const w = state[i] >= config.th;
        if (w) {
          wet[i]++;
          streak[i]++;
          longest[i] = Math.max(longest[i], streak[i]);
          if (row.date > config.analysisStart && !previous[i]) events[i]++;
        } else streak[i] = 0;
        previous[i] = w ? 1 : 0;
        weighted += state[i] * g.face_areas[i];
      }
    }
    initialSpread.push(spread / area);
    if (record) {
      maps.push(state.slice());
      building.push(weighted / area);
      for (const face of faces) history[face].push(state[face]);
    }
  }
  return {
    dates: days,
    history,
    maps,
    building,
    initialSpread,
    metrics: {
      mean: Float64Array.from(sum, (x) => x / days.length),
      peak,
      persistence: Float64Array.from(wet, (x) => (x / days.length) * 100),
      longest,
      events,
      wetDays: wet,
    },
  };
}
// Integration scenarios are appended once the UI adapter is available.
function readPredictionCSV(text) {
  const rows = [];
  let cells = [],
    cell = "",
    quote = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quote) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quote = false;
      else cell += c;
    } else if (c === '"') quote = true;
    else if (c === ",") {
      cells.push(cell);
      cell = "";
    } else if (c === "\r" || c === "\n") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      cells.push(cell);
      if (cells.some((x) => x !== "")) rows.push(cells);
      cells = [];
      cell = "";
    } else cell += c;
  }
  if (cell || cells.length) {
    cells.push(cell);
    rows.push(cells);
  }
  const header = rows.shift();
  return rows.map((cells) => {
    assert.equal(cells.length, header.length);
    return Object.fromEntries(header.map((k, i) => [k, cells[i]]));
  });
}
function verifyPredictionCSV(csv, exported) {
  assert.equal(csv.length, exported.records.length);
  assert.equal(Object.keys(csv[0]).length, 47);
  const sites = new Map(exported.sites.map((site) => [site.siteId, site]));
  const scalarMetadata = [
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
    "warmup_days",
    "initial_state",
    "initialization_policy",
    "solar_method",
    "alpha",
    "beta",
    "threshold",
    "model_formula_version",
    "output_precision",
    "end_of_day_convention",
  ];
  for (let i = 0; i < csv.length; i++) {
    const row = csv[i],
      original = exported.records[i],
      site = sites.get(original.site_id);
    for (const key of Object.keys(row).slice(0, 19))
      assert.equal(row[key], String(original[key] ?? ""));
    for (const key of scalarMetadata)
      assert.equal(row[key], String(exported[key] ?? ""));
    assert.equal(row.source_type, exported.weather_metadata.source_type);
    assert.equal(row.source_name, exported.weather_metadata.source_name);
    for (const [column, key] of [
      ["profile_rain_wind_denominator", "rain_wind"],
      ["profile_solar_denominator", "solar"],
      ["profile_vpd_denominator", "vpd"],
    ])
      assert.equal(
        Number(row[column]),
        exported.normalization_profile.denominators[key],
      );
    assert.deepEqual(JSON.parse(row.period_metrics), site.periodMetrics);
    if (site.baselineMetrics)
      assert.deepEqual(JSON.parse(row.baseline_metrics), site.baselineMetrics);
    else assert.equal(row.baseline_metrics, "");
    assert.deepEqual(JSON.parse(row.quality_limitations), {
      quality_control_policy: exported.weather_metadata.quality_control_policy,
      valid_days: exported.data_quality.valid,
      rejected_rows: exported.data_quality.rejected,
      missing_dates: exported.data_quality.missingDates.length,
      model_limitations: exported.limitations,
      source_limitations: exported.weather_metadata.limitations || [],
      profile_limitations: exported.normalization_profile.limitations,
    });
    assert.ok(!("measurement_value" in row));
  }
}
async function configure(page, c) {
  for (const [id, v] of Object.entries({
    owStart: c.analysisStart,
    owEnd: c.analysisEnd,
    owWarmup: c.warmupPolicy,
    owWarmupStart: c.warmupStart || c.analysisStart,
    owInitial: c.initialState,
    owSolar: c.method,
    owAlpha: c.a,
    owBeta: c.b,
    owThreshold: c.th,
  }))
    await input(page, id, v);
}
async function importWeather(
  page,
  value,
  name = "synthetic-observed-looking-filename.json",
) {
  await upload(page, "owWeatherJSON", value, name);
  await page.waitForFunction(
    (id) =>
      window.averyObservedWeather?.getState().dataset?.metadata.dataset_id ===
      id,
    value.metadata.dataset_id,
  );
}
async function freezeWeather(
  page,
  dataset,
  start = dataset.metadata.coverage_start,
  end = dataset.metadata.coverage_end,
) {
  await input(page, "owReferenceMethod", "weather");
  await input(page, "owReferenceStart", start);
  await input(page, "owReferenceEnd", end);
  await page.click("#owFreeze");
  await page.waitForFunction(
    () => !!window.averyObservedWeather.getState().profile,
  );
  const s = await get(page);
  return s.profile;
}
function assertProfile(profile, dataset, start, end) {
  const rows = dataset.records.filter((r) => r.date >= start && r.date <= end);
  let R = 0,
    S = 0,
    V = 0;
  for (const r of rows) {
    R += r.precipitation_mm * r.wind_speed_m_s;
    S += r.ghi_kwh_m2_day;
    V +=
      0.6108 *
      Math.exp((17.27 * r.air_temperature_c) / (r.air_temperature_c + 237.3)) *
      (1 - r.relative_humidity_pct / 100);
  }
  near(profile.denominators.rain_wind, R / rows.length);
  near(profile.denominators.solar, S / rows.length);
  near(profile.denominators.vpd, V / rows.length);
  assert.equal(profile.valid_reference_day_count, rows.length);
  assert.equal(profile.reference_dataset_id, dataset.metadata.dataset_id);
}
async function assertAllMetrics(page, expected) {
  const actual = await page.evaluate(() => {
    const s = window.averyObservedWeather.getState();
    return {
      metrics: Object.fromEntries(
        Object.entries(s.result.metrics).map(([k, v]) => [k, Array.from(v)]),
      ),
      building: Array.from(s.result.buildingDaily),
      spread: Array.from(s.result.initialization.areaWeightedSpread),
      warmup: s.result.config.warmupDays,
      days: s.result.dates,
      faceCount: s.result.performance.faceCount,
    };
  });
  assert.equal(actual.faceCount, 29468);
  assert.deepEqual(actual.days, expected.dates);
  for (const [k, want] of Object.entries(expected.metrics)) {
    assert.equal(actual.metrics[k].length, 29468);
    for (let i = 0; i < want.length; i++)
      near(actual.metrics[k][i], want[i], k === "persistence" ? 1e-12 : 1e-13);
  }
  actual.building.forEach((v, i) => near(v, expected.building[i], 1e-14));
  actual.spread.forEach((v, i) => near(v, expected.initialSpread[i], 1e-14));
  return {
    faceCount: 29468,
    metrics: Object.keys(expected.metrics),
    days: actual.days.length,
    warmup: actual.warmup,
  };
}
async function checkMap(page, metric, expected) {
  await page.selectOption("#owMetric", metric);
  await idle(page);
  const actual = await page.evaluate(() => window.__observedOriginal.map());
  assert.equal(actual.length, 29468);
  for (let i = 0; i < actual.length; i++)
    near(actual[i], expected[i], metric === "persistence" ? 1e-12 : 1e-13);
}
async function checkHistory(page, face, expected) {
  await page.evaluate((f) => window.__observedOriginal.inspect(f), face);
  await page.waitForFunction((f) => {
    const s = window.averyObservedWeather.getState();
    return s.history?.face === f && !s.busy;
  }, face);
  const actual = await page.evaluate(() => {
    const h = window.averyObservedWeather.getState().history;
    return {
      face: h.face,
      series: Array.from(h.series),
      dates: h.dates,
      warmupDates: h.warmupDates,
      statistics: h.statistics,
    };
  });
  assert.equal(actual.series.length, expected.length);
  actual.series.forEach((x, i) => near(x, expected[i], 1e-14));
  return actual;
}
(async () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8"),
    spatial = JSON.parse(
      fs.readFileSync(path.join(root, "avery_spatial_data.json"), "utf8"),
    );
  const fixtureData = fixture();
  fs.writeFileSync(
    path.join(out, "synthetic-browser-weather-fixture.json"),
    JSON.stringify(fixtureData, null, 2),
  );
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROME_PATH ||
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    headless: true,
    args: ["--no-sandbox"],
  });
  try {
    for (const dpr of [1, 2]) {
      const context = await browser.newContext({
        viewport: { width: 1440, height: 1000 },
        deviceScaleFactor: dpr,
        acceptDownloads: true,
      });
      const page = await context.newPage();
      page.on("pageerror", (e) => errors.push(e.message));
      await page.addInitScript(() => {
        window.__weatherTraffic = [];
        const Native = Worker;
        window.Worker = class extends Native {
          constructor(url, ...args) {
            super(url, ...args);
            this.__url = String(url);
          }
          set onmessage(handler) {
            super.onmessage = (e) => {
              const delay =
                this.__url.includes("observed-weather-worker.js") &&
                !e.data.progress
                  ? window.__delayObservedReplies?.[e.data.type] || 0
                  : 0;
              if (delay) setTimeout(() => handler.call(this, e), delay);
              else handler.call(this, e);
            };
          }
          get onmessage() {
            return super.onmessage;
          }
          postMessage(m, ...rest) {
            window.__weatherTraffic.push({
              url: this.__url,
              type: m.type,
              id: m.id,
              signature: m.signature,
            });
            return super.postMessage(m, ...rest);
          }
        };
      });
      await page.route(base, (route) => {
        const at = html.lastIndexOf("})();");
        assert.ok(at > 0);
        return route.fulfill({
          contentType: "text/html",
          body:
            html.slice(0, at) +
            `(${originalDiagnostics.toString()})();` +
            html.slice(at),
        });
      });
      await page.goto(base, { waitUntil: "domcontentloaded" });
      await page.waitForFunction(
        () =>
          window.averyObservedWeather &&
          window.__observedOriginal?.snapshot().loaded,
        null,
        { timeout: 90000 },
      );
      await page
        .locator("#observedWeatherPanel")
        .evaluate((e) => (e.open = true));
      const required = [
        "owMode",
        "owWeatherJSON",
        "owWeatherCSV",
        "owMetadataJSON",
        "owMetadata",
        "owQuality",
        "owSource",
        "owReferenceMethod",
        "owReferenceStart",
        "owReferenceEnd",
        "owLegacyExperiment",
        "owFreeze",
        "owProfileJSON",
        "owExportProfile",
        "owStart",
        "owEnd",
        "owWarmup",
        "owInitial",
        "owSolar",
        "owAlpha",
        "owBeta",
        "owThreshold",
        "owRun",
        "owCancel",
        "owMetric",
        "owPlanJSON",
        "owSite",
        "owExportJSON",
        "owExportCSV",
      ];
      for (const id of required)
        assert.equal(await page.locator("#" + id).count(), 1, id);
      record(
        "one observed-weather panel and isolated controls coexist with all original panels and one viewer",
        {
          dpr,
          controls: required.length,
          canvases: (
            await page.evaluate(() => window.__observedOriginal.snapshot())
          ).canvasCount,
        },
      );
      await page.selectOption("#owMode", "observed");
      assert.equal((await get(page)).active, true);
      assert.match(
        await page.locator("#owActiveSource").innerText(),
        /weather|observed|forcing/i,
      );
      const initial = await get(page);
      assert.equal(initial.profile, null);
      assert.ok(!initial.hasResult);
      record(
        "observed mode requires weather and an explicitly frozen profile rather than silently choosing CMIP6 normalization",
        { dpr },
      );
      // Invalid schema/units/chronology imports never gain observation status from their file name.
      for (const [name, change] of [
        ["missingmetadata", (v) => delete v.metadata],
        ["wrongunits", (v) => (v.metadata.units.wind_speed_m_s = "mph")],
        ["duplicate", (v) => v.records.splice(1, 0, { ...v.records[0] })],
        ["outoforder", (v) => v.records.reverse()],
      ]) {
        const bad = JSON.parse(JSON.stringify(fixtureData));
        change(bad);
        await upload(
          page,
          "owWeatherJSON",
          bad,
          "noaa-station-observation-" + name + ".json",
        );
        await page.waitForTimeout(35);
        const s = await get(page);
        assert.ok(
          s.error || s.dataset?.quality.fatalErrors.length || !s.dataset,
          name + " must reject",
        );
        assert.ok(!s.hasResult);
        record(
          "invalid weather " +
            name +
            " is rejected or explicitly blocked before continuous simulation",
          { dpr },
        );
      }
      const zero = fixture({ id: "synthetic-zero-rain-for-profile" });
      zero.records.forEach((r) => (r.precipitation_mm = 0));
      await importWeather(page, zero);
      await input(page, "owReferenceMethod", "weather");
      await input(page, "owReferenceStart", zero.metadata.coverage_start);
      await input(page, "owReferenceEnd", zero.metadata.coverage_end);
      await page.click("#owFreeze");
      const rejectedZero = await get(page);
      assert.equal(rejectedZero.profile, null);
      assert.match(
        String(rejectedZero.error) +
          " " +
          (await page.locator("#observedWeatherPanel").innerText()),
        /denominator|positive|rain.wind/i,
      );
      record(
        "true zero precipitation stays zero and cannot create a nonpositive normalization denominator",
        { dpr },
      );
      const gap = fixture({ id: "synthetic-missing-qc-fixture" });
      gap.records[10].precipitation_mm = null;
      gap.records[20].quality_flag = "rejected";
      gap.records.splice(30, 1);
      await importWeather(page, gap);
      const gapState = await get(page);
      assert.equal(gapState.dataset.quality.rejected, 2);
      assert.equal(gapState.dataset.quality.missingDates.length, 3);
      assert.ok(gapState.dataset.quality.contiguousPeriods.length >= 3);
      assert.match(
        await page.locator("#owQuality").innerText(),
        /reject|missing|gap/i,
      );
      record(
        "quality report preserves invalid/missing records and flags, lists gaps and complete contiguous periods",
        { dpr, quality: gapState.dataset.quality },
      );
      await importWeather(
        page,
        fixtureData,
        "NOAA-real-observed-looking-name.json",
      );
      const imported = await get(page);
      assert.equal(
        imported.dataset.metadata.source_type,
        "synthetic_test_fixture",
      );
      assert.match(await page.locator("#owSource").innerText(), /synthetic/i);
      assert.equal(imported.dataset.quality.valid, 49);
      assert.equal(imported.dataset.quality.rejected, 0);
      assert.equal(imported.dataset.quality.missingDates.length, 0);
      record(
        "explicit metadata, not a station-like filename, identifies synthetic software data and 2016 leap-day coverage",
        { dpr, sourceType: imported.dataset.metadata.source_type },
      );
      const profile = await freezeWeather(page, fixtureData);
      assertProfile(
        profile,
        fixtureData,
        fixtureData.metadata.coverage_start,
        fixtureData.metadata.coverage_end,
      );
      assert.match(profile.checksum, /^[0-9a-f]{64}$/);
      assert.ok(
        await page.evaluate(
          () =>
            Object.isFrozen(window.averyObservedWeather.getState().profile) &&
            Object.isFrozen(
              window.averyObservedWeather.getState().profile.denominators,
            ),
        ),
      );
      record(
        "frozen reference profile exactly matches independent full-reference means and is immutable",
        { dpr, denominators: profile.denominators, checksum: profile.checksum },
      );
      const exportedProfile = await download(
        page,
        "owExportProfile",
        "synthetic-frozen-profile-dpr" + dpr + ".json",
      );
      assert.deepEqual(JSON.parse(exportedProfile.text), profile);
      await upload(
        page,
        "owProfileJSON",
        exportedProfile.text,
        "saved-frozen-profile.json",
      );
      assert.equal((await get(page)).profile.checksum, profile.checksum);
      record(
        "profile export/import preserves all values and checksum unchanged",
        { dpr },
      );
      const tampered = JSON.parse(exportedProfile.text);
      tampered.denominators.solar *= 2;
      await upload(
        page,
        "owProfileJSON",
        tampered,
        "invalid-checksum-profile.json",
      );
      assert.notEqual(
        (await get(page)).profile?.denominators.solar,
        tampered.denominators.solar,
      );
      record(
        "profile checksum tampering is rejected without silently replacing its denominators",
        {
          dpr,
        },
      );
      const config = {
        analysisStart: "2016-02-20",
        analysisEnd: "2016-03-10",
        warmupPolicy: "custom",
        warmupStart: "2016-02-01",
        initialState: 0.2,
        method: 1,
        a: 0.15,
        b: 0.2,
        th: 0.4,
      };
      await configure(page, config);
      assert.equal((await get(page)).profile.checksum, profile.checksum);
      const oracle = independent(spatial, fixtureData, profile, config);
      await run(page);
      record(
        "arbitrary-date Float64 simulation matches independently calculated metrics at all original faces and actual area-weighted/initial-condition histories",
        { dpr, ...(await assertAllMetrics(page, oracle)) },
      );
      const result = await get(page);
      assert.ok(result.dates.includes("2016-02-29"));
      assert.equal(result.config.warmupDays, 19);
      assert.equal(result.config.days, 20);
      assert.equal(result.profile.checksum, profile.checksum);
      record(
        "warm-up and analysis dates are separate, leap years are real and normalization does not depend on the selected window",
        { dpr, config: result.config },
      );
      const normalized = await page.evaluate(() =>
        window.averyObservedWeather
          .getState()
          .result.weather.map((w) => w.normalized_rain_wind),
      );
      assert.ok(normalized.some((v) => v > 1));
      record("extreme normalized forcing greater than one remains unclamped", {
        dpr,
        max: Math.max(...normalized),
      });
      const annualConfig = { ...config, method: 0 },
        annualOracle = independent(spatial, fixtureData, profile, annualConfig);
      await input(page, "owSolar", 0);
      await run(page);
      record(
        "AnnualV1 observed output uses exact original annualsolar preparation at all faces",
        {
          dpr,
          ...(await assertAllMetrics(page, annualOracle)),
        },
      );
      await input(page, "owSolar", 1);
      await run(page);
      assert.equal((await get(page)).profile.checksum, profile.checksum);
      record(
        "returning SeasonalV2.1 reuses a compatible isolated run cache without changing fixed normalization",
        {
          dpr,
          cached: await page.evaluate(
            () =>
              window.averyObservedWeather.getState().result.performance.cached,
          ),
        },
      );
      for (const metric of [
        "mean",
        "persistence",
        "longest",
        "peak",
        "events",
      ]) {
        await checkMap(page, metric, oracle.metrics[metric]);
        const dom = await page.evaluate(() =>
            window.__observedOriginal.snapshot(),
          ),
          bytes = await page.screenshot({
            path: path.join(
              out,
              "synthetic-observed-" + metric + "-dpr" + dpr + ".png",
            ),
            animations: "disabled",
          });
        record(
          "actual " +
            metric +
            " map uses original-aligned real computed arrays and fills the native viewport",
          { dpr, raster: raster(bytes, dom), buffer: dom.buffer },
        );
        if (metric === "longest")
          assert.equal(Number(await page.locator("#hi").innerText()), 20);
      }
      const cameraBefore = await page.evaluate(
        () => window.__observedOriginal.snapshot().camera,
      );
      await checkMap(page, "daily", oracle.maps[0]);
      for (const day of [10, 20, 1, 10, 1]) {
        await input(page, "timelineDay", day);
        await idle(page);
        const map = await page.evaluate(() => window.__observedOriginal.map());
        for (let i = 0; i < map.length; i++)
          near(map[i], oracle.maps[day - 1][i], 1e-13);
        assert.equal(
          await page.locator("#timelineDate").innerText(),
          oracle.dates[day - 1],
        );
      }
      {
        const a = await page.evaluate(
          () => window.__observedOriginal.snapshot().camera,
        );
        for (const key of ["position", "target"])
          a[key].forEach((x, i) => near(x, cameraBefore[key][i], 1e-9));
      }
      record(
        "date scrubbing/restart-cache retrieval preserve exact daily maps, leap dates and camera position",
        { dpr },
      );
      for (const speed of ["1", "5", "10"]) {
        await input(page, "timelineDay", 1);
        await page.selectOption("#speed", speed);
        await page.click("#play");
        await page.waitForTimeout(speed === "1" ? 1250 : 450);
        await page.click("#pause");
        const after = await get(page);
        assert.ok(after.dateIndex >= 1);
        const day = after.dateIndex;
        await page.waitForTimeout(180);
        assert.equal((await get(page)).dateIndex, day);
      }
      await page.click("#restart");
      await idle(page);
      assert.equal(
        await page.locator("#timelineDate").innerText(),
        oracle.dates[0],
      );
      record(
        "observed daily playback supports1/5/10simulateddayspersecond, pause and restart within analyzed coverage",
        { dpr },
      );
      for (const face of [27916, 10650, 15665, 2750, 15238, 9693, 13450]) {
        const actual = await checkHistory(page, face, oracle.history[face]);
        assert.deepEqual(actual.dates, oracle.dates);
        assert.equal(actual.statistics.wetDays, oracle.metrics.wetDays[face]);
      }
      record(
        "all seven original monitoring sites retain their IDs and exact selected-face histories/period statistics",
        { dpr },
      );
      const candidate = await page.evaluate(() =>
        window.__observedOriginal.pickCandidate(),
      );
      assert.ok(candidate);
      await page.mouse.click(candidate.x, candidate.y);
      await page.waitForFunction(
        (f) => window.__observedOriginal.snapshot().selected === f,
        candidate.face,
      );
      record(
        "actual original analysis mesh picking remains operational in observed mode",
        {
          dpr,
          face: candidate.face,
        },
      );
      await page.evaluate(() => window.__observedOriginal.inspect(27916));
      await page.waitForFunction(
        () => window.averyObservedWeather.getState().history?.face === 27916,
      );
      const profileStill = (await get(page)).profile.checksum;
      await page.click("#play");
      await input(page, "owEnd", "2016-03-09");
      assert.equal((await get(page)).profile.checksum, profileStill);
      assert.equal((await get(page)).playing ?? false, false);
      assert.equal(await page.locator("#play").isDisabled(), true);
      await input(page, "owAlpha", 0.17);
      assert.ok(!(await get(page)).hasResult || !(await get(page)).busy);
      await configure(page, config);
      await run(page);
      record(
        "changing dates or recurrence parameters pauses/invalidates outputs while the frozen denominators remain unchanged",
        { dpr },
      );
      // Imported monitoring plan provenance never replaces the active real-date forcing.
      const plan = JSON.parse(
          fs.readFileSync(
            path.join(root, "validation/v7.3/example-monitoring-plan.json"),
            "utf8",
          ),
        ),
        beforePlan = await get(page);
      await upload(page, "owPlanJSON", plan, "v73-monitoring-plan.json");
      await page.waitForFunction(
        (id) => window.averyObservedWeather.getState().plan?.planId === id,
        plan.planId,
      );
      const afterPlan = await get(page);
      assert.equal(afterPlan.dataset.checksum, beforePlan.dataset.checksum);
      assert.equal(afterPlan.profile.checksum, beforePlan.profile.checksum);
      assert.equal(afterPlan.plan.climateConfiguration.year, 2026);
      assert.equal(afterPlan.config.analysisStart, "2016-02-20");
      assert.ok((await page.locator("#owSite option").count()) >= 13);
      record(
        "V7.3 plan import validates geometry and preserves its separate selection-climate provenance without changing observed weather",
        {
          dpr,
          planId: plan.planId,
          planSelectionYear: 2026,
          forcingYear: 2016,
        },
      );
      for (const [name, change] of [
        ["geometry", (p) => (p.sourceGeometryIdentity = "incorrect-geometry")],
        ["units", (p) => (p.coordinateUnits = "Meters")],
        ["coordinates", (p) => (p.sites[0].originalCoordinates[0] += 1)],
        ["duplicateids", (p) => (p.sites[1].siteId = p.sites[0].siteId)],
      ]) {
        const bad = JSON.parse(JSON.stringify(plan));
        change(bad);
        await upload(page, "owPlanJSON", bad, "invalid-" + name + "-plan.json");
        assert.notEqual(
          (await get(page)).plan?.sourceGeometryIdentity,
          "incorrect-geometry",
        );
        assert.ok(
          (await get(page)).error ||
            (await page
              .locator("#observedWeatherPanel")
              .innerText()
              .then((t) => /mismatch|duplicate|invalid/i.test(t))),
        );
        record("imported plan " + name + " mismatch is explicitly rejected", {
          dpr,
        });
      }
      await upload(page, "owPlanJSON", plan, "v73-monitoring-plan.json");
      const prediction = await download(
          page,
          "owExportJSON",
          "synthetic-prediction-export-dpr" + dpr + ".json",
        ),
        json = JSON.parse(prediction.text);
      assert.equal(
        json.schema_version,
        "avery-observed-weather-prediction/1.0",
      );
      assert.equal(json.weather_checksum, imported.dataset.checksum);
      assert.equal(json.normalization_profile_checksum, profile.checksum);
      assert.equal(json.geometry_identity, spatial.metadata.mesh_id);
      assert.ok(json.records.length > 0 && json.records.length < 29468 * 20);
      assert.ok(json.selection_plan_provenance.notWeatherForcing);
      for (const row of json.records) {
        assert.ok(oracle.dates.includes(row.date));
        assert.equal(row.weather_dataset_id, fixtureData.metadata.dataset_id);
        assert.equal(row.normalization_profile_id, profile.profile_id);
        assert.ok(!("measurement_value" in row));
        assert.ok(row.interval_start && row.interval_end);
        near(
          row.predicted_moisture_index,
          oracle.maps[oracle.dates.indexOf(row.date)][row.original_face_id],
          1e-13,
        );
      }
      record(
        "selected-site prediction JSON exports exact modeled daily states and complete reproducibility metadata without fake sensor measurements",
        { dpr, sites: json.sites.length, records: json.records.length },
      );
      const predictionCSV = await download(
          page,
          "owExportCSV",
          "synthetic-prediction-export-dpr" + dpr + ".csv",
        ),
        csv = readPredictionCSV(predictionCSV.text);
      verifyPredictionCSV(csv, json);
      record(
        "self-contained47-column prediction CSV exactly preserves JSON daily values, checksums, frozen denominators, geometry, initialization, parameters, site metrics and quality limitations",
        {
          dpr,
          columns: Object.keys(csv[0]),
          records: csv.length,
        },
      );
      await extraScenarios(page, dpr, {
        spatial,
        fixtureData,
        profile,
        config,
        oracle,
        plan,
      });
      const lastCamera = await page.evaluate(
        () => window.__observedOriginal.snapshot().camera,
      );
      for (const width of [1280, 1000, 900, 768, 767, 1440]) {
        await page.setViewportSize({ width, height: 1000 });
        await page.waitForTimeout(200);
        const dom = await page.evaluate(() =>
          window.__observedOriginal.snapshot(),
        );
        const expectedSidebar =
          width >= 1400
            ? 390
            : width >= 1000
              ? 340
              : width >= 768
                ? 300
                : width;
        near(dom.sidebar.width, expectedSidebar, 1);
        if (width >= 768) {
          near(dom.sidebar.x, dom.canvas.width, 1);
          assert.deepEqual(dom.scroll, [width, 1000]);
          assert.ok(dom.timeline.y + dom.timeline.height <= 1000);
        }
        assert.deepEqual(dom.buffer, dom.attributes);
        assert.deepEqual(dom.glViewport, [0, 0, ...dom.buffer]);
        assert.equal(dom.scissor, false);
        assert.equal(dom.canvasCount, 1);
        record(
          "observed native responsive element positions and drawing-buffer dimensions remain correct",
          {
            dpr,
            width,
            sidebar: dom.sidebar,
            canvas: dom.canvas,
            buffer: dom.buffer,
          },
        );
      }
      await page.selectOption("#owMode", "legacy");
      await page.waitForTimeout(250);
      assert.equal((await get(page)).active, false);
      assert.equal(await page.locator("#metric").isDisabled(), false);
      assert.match(
        await page.locator("#climateDate").innerText(),
        /ACCESS|MRI|MIROC/,
      );
      {
        const a = await page.evaluate(
          () => window.__observedOriginal.snapshot().camera,
        );
        for (const key of ["position", "target"])
          a[key].forEach((x, i) => near(x, lastCamera[key][i], 1e-9));
      }
      record(
        "switching to original projection restores CMIP6 metadata, original controls and camera without rebuilding the viewer",
        { dpr },
      );
      await context.close();
    }
    assert.deepEqual(errors, []);
    record("no uncaught browser errors");
  } finally {
    await browser.close();
    fs.writeFileSync(
      path.join(out, "observed-weather-browser-results.json"),
      JSON.stringify({ sourceHashes, records, errors, runtimes }, null, 2),
    );
  }
})().catch((error) => {
  fs.writeFileSync(
    path.join(out, "observed-weather-browser-results.json"),
    JSON.stringify(
      { sourceHashes, records, errors, error: error.message },
      null,
      2,
    ),
  );
  console.error(error);
  process.exitCode = 1;
});
function independentSite(spatial, dataset, profile, config, face) {
  const f = spatial.face_data,
    max = (a) => a.reduce((x, y) => Math.max(x, y), 0),
    W = f.wdr_base[face] / max(f.wdr_base),
    S = f.sr_base[face] / max(f.sr_base),
    annualMax = max(f.k_annual),
    K = ["k_annual", "k_spring", "k_summer", "k_autumn", "k_winter"].map(
      (k) => f[k][face] / annualMax,
    ),
    from =
      config.warmupPolicy === "none"
        ? config.analysisStart
        : config.warmupPolicy === "preceding_year"
          ? +config.analysisStart.slice(0, 4) - 1 + "-01-01"
          : config.warmupStart;
  let m = config.initialState;
  const series = [];
  for (const row of dataset.records.filter(
    (r) => r.date >= from && r.date <= config.analysisEnd,
  )) {
    const month = +row.date.slice(5, 7),
      season =
        month >= 3 && month <= 5
          ? 1
          : month >= 6 && month <= 8
            ? 2
            : month >= 9 && month <= 11
              ? 3
              : 4,
      r =
        (config.a * (row.precipitation_mm * row.wind_speed_m_s)) /
        profile.denominators.rain_wind,
      s = (0.5 * config.b * row.ghi_kwh_m2_day) / profile.denominators.solar,
      V =
        0.6108 *
        Math.exp(
          (17.27 * row.air_temperature_c) / (row.air_temperature_c + 237.3),
        ) *
        (1 - row.relative_humidity_pct / 100),
      d = 0.03 + (0.5 * config.b * V) / profile.denominators.vpd;
    m =
      (1 - (1 - m) * Math.exp(-r * W)) *
      Math.exp(-(d + s * (config.method ? K[season] : S)));
    if (row.date >= config.analysisStart) series.push(m);
  }
  return series;
}
async function extraScenarios(
  page,
  dpr,
  { spatial, fixtureData, profile, config, oracle, plan },
) {
  // Verify actual SVG coordinates, not only visible chart nodes or projected mesh coordinates.
  await checkHistory(page, 27916, oracle.history[27916]);
  await input(page, "timelineDay", 10);
  await idle(page);
  const pathText = await page.locator("#owMoisturePath").getAttribute("d"),
    points = [...pathText.matchAll(/[ML]([\d.e+-]+) ([\d.e+-]+)/g)].map((m) => [
      +m[1],
      +m[2],
    ]);
  assert.equal(points.length, 20);
  points.forEach((p, i) => {
    near(p[0], 28 + ((19 + i) / 38) * 304, 0.00051);
    near(p[1], 126 - oracle.history[27916][i] * 110, 0.00051);
  });
  const dot = await page.locator("#owMoistureDot").evaluate((e) => ({
    date: e.dataset.date,
    value: +e.dataset.value,
    cx: +e.getAttribute("cx"),
    cy: +e.getAttribute("cy"),
  }));
  assert.equal(dot.date, "2016-02-29");
  near(dot.value, oracle.history[27916][9], 1e-14);
  near(dot.cx, 28 + (28 / 38) * 304, 1e-12);
  near(dot.cy, 126 - dot.value * 110, 1e-12);
  assert.equal(await page.locator("#owWarmupPath").count(), 1);
  assert.equal(await page.locator("#owBuildingPath").count(), 1);
  assert.equal(await page.locator("#owRainMarker").count(), 1);
  record(
    "actual SVG paths/dot/precipitation cursor align Float64 moisture, warm-up and leap-day dates",
    { dpr, points: points.length, dot },
  );
  await page.locator("#moistureChart").focus();
  await page.keyboard.press("ArrowRight");
  await idle(page);
  assert.equal(await page.locator("#timelineDate").innerText(), "2016-03-01");
  await page.keyboard.press("Home");
  await idle(page);
  assert.equal(await page.locator("#timelineDate").innerText(), "2016-02-20");
  await page.keyboard.press("End");
  await idle(page);
  assert.equal(await page.locator("#timelineDate").innerText(), "2016-03-10");
  record(
    "selected-face chart keyboard dates stay in the actual analyzed interval",
    { dpr },
  );
  // Plan status flags here are explicit browser fixtures, not physical field verification.
  const statusPlan = JSON.parse(JSON.stringify(plan));
  statusPlan.planId += "-SYNTHETIC-STATUS-UI-FIXTURE";
  statusPlan.notes =
    "Software UI status fixture only; no field work or verification performed";
  statusPlan.sites[0].fieldVerified = true;
  statusPlan.sites[0].annotations.notes =
    "SYNTHETIC UI flag fixture, not a physical verification claim";
  statusPlan.sites[1].userApproved = true;
  statusPlan.sites[2].locked = true;
  await upload(
    page,
    "owPlanJSON",
    statusPlan,
    "synthetic-plan-status-ui-fixture.json",
  );
  await page.waitForFunction(
    (id) => window.averyObservedWeather.getState().plan?.planId === id,
    statusPlan.planId,
  );
  const markers = await page.evaluate(
    () => window.averyObservedWeather.getState().markers,
  );
  assert.equal(markers.length, 6);
  assert.ok(new Set(markers.map((m) => m.color)).size >= 4);
  await page
    .locator("#owPlanStatus")
    .evaluate((e) => e.scrollIntoView({ block: "start" }));
  await page.waitForTimeout(80);
  const withMarkers = PNG.sync.read(
    await page.screenshot({
      path: path.join(out, "synthetic-plan-status-markers-dpr" + dpr + ".png"),
    }),
  );
  assert.equal(
    await page.evaluate(() =>
      window.__observedOriginal.proposalsVisible(false),
    ),
    1,
  );
  await page.waitForTimeout(80);
  const hidden = PNG.sync.read(
    await page.screenshot({
      path: path.join(
        out,
        "synthetic-plan-status-marker-hidden-probe-dpr" + dpr + ".png",
      ),
    }),
  );
  await page.evaluate(() => window.__observedOriginal.proposalsVisible(true));
  const changed = [];
  for (const m of markers) {
    const color = m.color.replace("#", ""),
      rgb = [0, 2, 4].map((k) => parseInt(color.slice(k, k + 2), 16)),
      cx = Math.round(m.x * dpr),
      cy = Math.round(m.y * dpr);
    let count = 0,
      matching = 0;
    for (
      let y = Math.max(0, cy - 18 * dpr);
      y <= Math.min(withMarkers.height - 1, cy + 18 * dpr);
      y++
    )
      for (
        let x = Math.max(0, cx - 18 * dpr);
        x <= Math.min(withMarkers.width - 1, cx + 18 * dpr);
        x++
      ) {
        const i = (y * withMarkers.width + x) * 4;
        if (
          Math.max(
            ...[0, 1, 2].map((k) =>
              Math.abs(withMarkers.data[i + k] - hidden.data[i + k]),
            ),
          ) > 20
        ) {
          count++;
          if (
            Math.max(
              ...rgb.map((v, k) => Math.abs(withMarkers.data[i + k] - v)),
            ) < 55
          )
            matching++;
        }
      }
    assert.ok(
      count > 3 && matching > 3,
      "actual proposed marker pixels " + m.faceId,
    );
    changed.push({
      faceId: m.faceId,
      color: m.color,
      changed: count,
      matching,
    });
  }
  record(
    "paired actual PNGs distinguish proposed, approved, locked and explicit field-status fixture markers from the unmodified scene",
    { dpr, changed },
  );
  const clicked = markers[0];
  await page.mouse.click(clicked.x, clicked.y);
  await page.waitForFunction(
    (face) => window.averyObservedWeather.getState().selected === face,
    clicked.faceId,
  );
  record(
    "proposed weather-plan marker clicking inspects its original Face ID",
    {
      dpr,
      faceId: clicked.faceId,
    },
  );
  const beforeGeo = await page.evaluate(
    () => window.__observedOriginal.snapshot().geometries,
  );
  for (const metric of ["mean", "daily", "peak", "daily"])
    await page.selectOption("#owMetric", metric);
  await input(page, "timelineDay", 2);
  await idle(page);
  assert.equal(
    await page.evaluate(() => window.__observedOriginal.snapshot().geometries),
    beforeGeo,
  );
  record(
    "repeated maps/days reuse proposal marker resources without accumulating geometry",
    {
      dpr,
      geometries: beforeGeo,
    },
  );
  await upload(page, "owPlanJSON", plan, "v73-monitoring-plan.json");
  const emptyWeather = await download(
    page,
    "owWeatherTemplate",
    "empty-weather-template-dpr" + dpr + ".csv",
  );
  assert.equal(emptyWeather.text.trim().split(/\r?\n/).length, 1);
  for (const name of VARIABLES) assert.ok(emptyWeather.text.includes(name));
  const emptyMetadata = JSON.parse(
    (
      await download(
        page,
        "owMetadataTemplate",
        "empty-weather-metadata-template-dpr" + dpr + ".json",
      )
    ).text,
  );
  assert.equal(emptyMetadata.schema_version, "avery-daily-weather/1.0");
  assert.ok(
    emptyMetadata.source_type === "" ||
      emptyMetadata.source_type === "synthetic_test_fixture",
  );
  record(
    "downloaded empty weather/metadata templates provide no fabricated weather records or observation status",
    { dpr },
  );
  // Plain CSV requires explicit separate metadata, independently of filename.
  await input(page, "owMetadata", "");
  await upload(
    page,
    "owWeatherCSV",
    csvWeather(fixtureData),
    "NOAA-observation-looking.csv",
  );
  assert.ok((await get(page)).error);
  await upload(
    page,
    "owMetadataJSON",
    fixtureData.metadata,
    "synthetic-metadata.json",
  );
  assert.deepEqual(
    JSON.parse(await page.locator("#owMetadata").inputValue()),
    fixtureData.metadata,
  );
  await upload(
    page,
    "owWeatherCSV",
    csvWeather(fixtureData),
    "synthetic-input.csv",
  );
  await page.waitForFunction(
    () =>
      window.averyObservedWeather.getState().dataset?.metadata.dataset_id ===
      "synthetic-browser-leap-2016",
  );
  assert.equal(
    (await get(page)).dataset.checksum,
    profile.source_dataset_checksum,
  );
  record(
    "plain CSV import requires explicit metadata and agrees with JSON canonical weather",
    {
      dpr,
    },
  );
  // Complete interval selection can avoid unresolved gaps, while crossing them remains blocked.
  const gap = fixture({ id: "synthetic-gap-contiguous-selection" });
  gap.records[10].ghi_kwh_m2_day = null;
  await importWeather(page, gap);
  await upload(
    page,
    "owProfileJSON",
    profile,
    "fixed-profile-from-other-dataset.json",
  );
  await configure(page, {
    ...config,
    analysisStart: "2016-02-09",
    analysisEnd: "2016-02-13",
    warmupPolicy: "none",
    initialState: 0.5,
  });
  await page.click("#owRun");
  await page.waitForTimeout(50);
  assert.ok((await get(page)).error);
  assert.ok(!(await get(page)).hasResult);
  await page.selectOption("#owIntervals", "0");
  await page.click("#owUseInterval");
  assert.equal(await page.locator("#owStart").inputValue(), "2016-02-01");
  assert.equal(await page.locator("#owEnd").inputValue(), "2016-02-10");
  await input(page, "owWarmup", "none");
  await input(page, "owInitial", 0.5);
  await run(page);
  assert.equal((await get(page)).dates.length, 10);
  assert.equal((await get(page)).profile.checksum, profile.checksum);
  record(
    "unresolved-gap crossing blocks continuous runs; explicit contiguous interval selection works with the same frozen profile",
    { dpr },
  );
  // A separate reference is independent forcing provenance and can be explicitly replaced.
  await importWeather(page, fixtureData);
  const reference = fixture({
    id: "synthetic-separate-reference-2015",
    start: "2015-05-01",
    end: "2015-05-12",
  });
  await upload(
    page,
    "owReferenceJSON",
    reference,
    "synthetic-independent-reference.json",
  );
  await input(page, "owReferenceMethod", "weather");
  await page.click("#owFreeze");
  const separate = (await get(page)).profile;
  assert.equal(separate.reference_dataset_id, reference.metadata.dataset_id);
  assert.equal(
    (await get(page)).dataset.metadata.dataset_id,
    fixtureData.metadata.dataset_id,
  );
  const fixedChecksum = separate.checksum;
  await page.click("#owUseWeatherReference");
  assert.equal((await get(page)).profile.checksum, fixedChecksum);
  await page.click("#owFreeze");
  assert.equal(
    (await get(page)).profile.reference_dataset_id,
    fixtureData.metadata.dataset_id,
  );
  record(
    "separate reference weather and the explicit active-weather reference selector never silently replace a frozen profile",
    { dpr },
  );
  await input(page, "owReferenceMethod", "legacy");
  await input(page, "owLegacyExperiment", "");
  await page.click("#owFreeze");
  assert.match(String((await get(page)).error), /explicit|select.*experiment/i);
  await page.selectOption("#owLegacyExperiment", "ACCESS-CM2|ssp585");
  await page.click("#owFreeze");
  const legacy = (await get(page)).profile,
    originalMean = await page.evaluate(() =>
      window.__observedOriginal.legacyReference("ACCESS-CM2|ssp585"),
    );
  for (const k of ["rain_wind", "solar", "vpd"])
    near(legacy.denominators[k], originalMean[k], 1e-14);
  assert.equal(legacy.source_type, "climate_model_realization");
  assert.match(
    (await page.locator("#owProfileStatus").innerText()) +
      JSON.stringify(legacy.limitations),
    /climate.model|observed climatology/i,
  );
  record(
    "legacy normalization requires an explicit experiment and exactly preserves its original4017-day means with climate-derived labeling",
    { dpr, denominators: legacy.denominators },
  );
  await upload(
    page,
    "owProfileJSON",
    profile,
    "frozen-synthetic-reference.json",
  );
  // Explicit initialization must be visible and substantial residual spread cannot be hidden by convergence later.
  const short = {
    ...config,
    analysisStart: "2016-02-01",
    analysisEnd: "2016-02-01",
    warmupPolicy: "none",
    initialState: 0.5,
  };
  await configure(page, short);
  await run(page);
  const initialization = await page.evaluate(() => {
    const s = window.averyObservedWeather.getState();
    return s.result.initialization;
  });
  assert.ok(initialization.warning);
  assert.equal(initialization.endWarmupSpread, 1);
  assert.match(
    await page.locator("#owInitialization").innerText(),
    /warning|substantial/i,
  );
  assert.ok(
    await page
      .locator("#owInitialization")
      .evaluate((e) => e.classList.contains("ow-warning")),
  );
  record(
    "explicit short-event initialization reports 0/0.5/1 residual spread and a visible sensitivity warning",
    {
      dpr,
      endWarmupSpread: initialization.endWarmupSpread,
      endAnalysisSpread: initialization.endAnalysisSpread,
    },
  );
  const oneDay = await page.evaluate(() => {
    const s = window.averyObservedWeather.getState(),
      m = s.result.metrics;
    let checked = 0;
    for (let i = 0; i < s.mapValues.length; i++) {
      if (
        m.mean[i] !== s.mapValues[i] ||
        m.peak[i] !== s.mapValues[i] ||
        m.events[i] !== 0 ||
        m.longest[i] > 1 ||
        ![0, 100].includes(m.persistence[i])
      )
        throw Error("Single-day metric mismatch at" + i);
      checked++;
    }
    return { checked, days: s.result.dates.length };
  });
  assert.equal(oneDay.checked, 29468);
  await page.waitForFunction(
    () =>
      document.querySelector("#owBuildingMoistureDot") &&
      document.querySelector("#owMoistureDot"),
  );
  record(
    "single-day analysis has daily=mean=peak, exact binary persistence, zero events and visible moisture dots",
    { dpr, ...oneDay },
  );
  await configure(page, config);
  await page.evaluate(() => {
    document.querySelector("#owRun").click();
    document.querySelector("#owCancel").click();
  });
  await page.waitForTimeout(180);
  assert.equal((await get(page)).busy, false);
  assert.equal((await get(page)).hasResult, false);
  record(
    "cancel during worker preparation or simulation rejects partial outputs and keeps controls usable",
    { dpr },
  );
  await page.evaluate(() => {
    document.querySelector("#owRun").click();
    document.querySelector("#owMode").value = "legacy";
    document
      .querySelector("#owMode")
      .dispatchEvent(new Event("change", { bubbles: true }));
  });
  await page.waitForTimeout(180);
  assert.equal((await get(page)).active, false);
  assert.equal((await get(page)).hasResult, false);
  await page.selectOption("#owMode", "observed");
  await run(page);
  assert.equal((await get(page)).config.a, 0.15);
  record(
    "leaving observed mode during an in-flight run cannot rehydrate a stale result after return",
    { dpr },
  );
  // Artificially delayed, already-received messages must not revive history or exports after mode exit.
  await page.evaluate(() => {
    window.__delayObservedReplies = { history: 180 };
    window.__observedOriginal.inspect(3456);
    window.averyObservedWeather.setActive(false);
  });
  await page.waitForTimeout(250);
  assert.equal((await get(page)).active, false);
  assert.equal((await get(page)).hasResult, false);
  assert.equal((await get(page)).history, null);
  await page.evaluate(() => (window.__delayObservedReplies = {}));
  await page.selectOption("#owMode", "observed");
  await run(page);
  record(
    "late selected-face history cannot revive observed charts or results after switching data modes",
    { dpr },
  );
  await page.evaluate(async () => {
    window.__delayObservedReplies = { export: 180 };
    window.__lateExport = null;
    window.averyObservedWeather.exportPredictions().then(
      (v) => (window.__lateExport = { accepted: true }),
      (e) => (window.__lateExport = { accepted: false, error: e.message }),
    );
    await new Promise((r) => setTimeout(r, 25));
    window.averyObservedWeather.setActive(false);
  });
  await page.waitForTimeout(240);
  const late = await page.evaluate(() => window.__lateExport);
  assert.ok(late && !late.accepted);
  assert.equal((await get(page)).hasResult, false);
  await page.evaluate(() => (window.__delayObservedReplies = {}));
  await page.selectOption("#owMode", "observed");
  await run(page);
  record(
    "late prediction export is rejected after a mode change rather than returning obsolete weather predictions",
    { dpr, late },
  );
  const stableObserved = (await get(page)).signature;
  await page.evaluate(() => {
    window.averyObservedWeather.setActive(false);
    const m = document.querySelector("#metric");
    m.value = "0";
    m.dispatchEvent(new Event("change", { bubbles: true }));
    window.averyObservedWeather.setActive(true);
  });
  await page.waitForTimeout(1000);
  assert.equal((await get(page)).signature, stableObserved);
  assert.ok(
    !/ACCESS-CM2|ssp585|ssp245/.test(
      await page.locator("#climateDate").innerText(),
    ),
  );
  assert.match(
    await page.locator("#resultContext").innerText(),
    /Observed Weather/,
  );
  record(
    "in-flight legacy daily/history replies cannot overwrite an active observed source, date or map",
    { dpr },
  );
  // A slower demonstration fetch must not overwrite a newer local import.
  const delayed = JSON.parse(
      fs.readFileSync(
        path.join(
          root,
          "data/observed-weather/nasa-power-avery-2023-2024.json",
        ),
        "utf8",
      ),
    ),
    newer = fixture({ id: "synthetic-newer-local-import-wins" });
  await page.route(
    "**/data/observed-weather/nasa-power-avery-2023-2024.json",
    async (route) => {
      await new Promise((r) => setTimeout(r, 220));
      await route.fulfill({
        contentType: "application/json",
        body: JSON.stringify(delayed),
      });
    },
  );
  await page.click("#owDemo");
  await importWeather(page, newer);
  await page.waitForTimeout(300);
  assert.equal(
    (await get(page)).dataset.metadata.dataset_id,
    newer.metadata.dataset_id,
  );
  await page.unroute(
    "**/data/observed-weather/nasa-power-avery-2023-2024.json",
  );
  record(
    "a delayed real-weather demonstration fetch cannot replace a newer local weather import",
    {
      dpr,
    },
  );
  // Missing preceding year/out-of-coverage never use CMIP6 or zero-filled days as fallback.
  await configure(page, {
    ...config,
    analysisStart: "2016-01-01",
    analysisEnd: "2016-02-02",
    warmupPolicy: "preceding_year",
  });
  await page.click("#owRun");
  await page.waitForTimeout(30);
  assert.ok((await get(page)).error);
  assert.ok(!(await get(page)).hasResult);
  record(
    "unavailable preceding-year forcing is explicitly rejected without climate or zero filling",
    { dpr },
  );
  // Real actual-date NASA weather is a separate demonstration, never a synthetic or station-observation claim.
  await page.click("#owDemo");
  await page.waitForFunction(() =>
    window.averyObservedWeather
      .getState()
      .dataset?.metadata.dataset_id.includes("nasa-power"),
  );
  const realState = await get(page),
    actual = JSON.parse(
      fs.readFileSync(
        path.join(
          root,
          "data/observed-weather/nasa-power-avery-2023-2024.json",
        ),
        "utf8",
      ),
    );
  assert.equal(realState.dataset.metadata.source_type, "reanalysis");
  assert.ok(
    !(await page.locator("#owQuality").innerText()).includes("[object Object]"),
  );
  assert.equal(realState.dataset.quality.valid, 731);
  assert.equal(realState.dataset.quality.missingDates.length, 0);
  assert.equal(
    realState.dataset.metadata.variable_provenance.ghi_kwh_m2_day.source_type,
    "satellite_or_modeled_solar",
  );
  await input(page, "owReferenceMethod", "weather");
  await page.click("#owUseWeatherReference");
  const realProfile = await freezeWeather(
    page,
    actual,
    "2023-01-01",
    "2023-12-31",
  );
  assertProfile(realProfile, actual, "2023-01-01", "2023-12-31");
  const annual = {
    analysisStart: "2024-01-01",
    analysisEnd: "2024-12-31",
    warmupPolicy: "preceding_year",
    warmupStart: "2023-01-01",
    initialState: 0,
    method: 1,
    a: 0.15,
    b: 0.2,
    th: 0.4,
  };
  await configure(page, annual);
  await run(page);
  const year = await get(page);
  assert.equal(year.dates.length, 366);
  assert.equal(year.config.warmupDays, 365);
  assert.ok(year.dates.includes("2024-02-29"));
  assert.equal(year.profile.checksum, realProfile.checksum);
  for (const face of [27916, 10650, 15665, 2750, 15238, 9693, 13450])
    await checkHistory(
      page,
      face,
      independentSite(spatial, actual, realProfile, annual, face),
    );
  record(
    "real2024 reanalysis/satellite forcing runs366days with365actual2023warm-up days and exact seven-site histories",
    {
      dpr,
      weatherId: actual.metadata.dataset_id,
      denominators: realProfile.denominators,
    },
  );
  await page.selectOption("#owSite", "27916");
  await input(page, "owDate", "2024-03-23");
  await idle(page);
  assert.equal(await page.locator("#timelineDate").innerText(), "2024-03-23");
  const storm = await page.evaluate(() => {
    const s = window.averyObservedWeather.getState();
    return {
      weather: s.result.weather[s.dateIndex],
      moisture: s.history?.series[s.dateIndex],
      profile: s.profile.checksum,
    };
  });
  assert.equal(storm.weather.precipitation_mm, 72.86);
  assert.match(
    await page.locator("#owActiveSource").innerText(),
    /reanalysis/i,
  );
  assert.ok(
    !(await page
      .locator("#climateDate")
      .innerText()
      .then((t) => /ACCESS-CM2|ssp585|ssp245/.test(t))),
  );
  record(
    "actual March23rainfall forcing and modeled response are clearly identified as gridded weather, not direct Avery observations",
    { dpr, storm },
  );
  const event = {
    ...annual,
    analysisStart: "2024-03-20",
    analysisEnd: "2024-03-31",
    warmupPolicy: "custom",
    warmupStart: "2023-01-01",
  };
  await configure(page, event);
  await run(page);
  assert.equal((await get(page)).profile.checksum, realProfile.checksum);
  const eventHistory = await checkHistory(
    page,
    27916,
    independentSite(spatial, actual, realProfile, event, 27916),
  );
  record(
    "actual rainfall/drying event-window inspection uses unchanged normalization and only selected-period metrics",
    {
      dpr,
      dates: eventHistory.dates,
      modeled: eventHistory.series,
      realForcing: actual.records.filter(
        (r) => r.date >= "2024-03-20" && r.date <= "2024-03-31",
      ),
    },
  );
  if (dpr === 2) {
    await input(page, "owDate", "2024-03-23");
    await idle(page);
    const focused = await page.evaluate(() => {
      const s = window.averyObservedWeather.getState();
      const points = [
        ...document
          .querySelector("#owMoisturePath")
          .getAttribute("d")
          .matchAll(/[ML]([\d.e+-]+) ([\d.e+-]+)/g),
      ].map((m) => [+m[1], +m[2]]);
      const x = (id) =>
        +document
          .querySelector(id)
          .getAttribute("d")
          .match(/M([\d.e+-]+)/)[1];
      window.__chartProof = {
        profile: s.profile.checksum,
        signature: s.signature,
        result: s.result,
        matrices: Object.values(s.result.metrics),
        history: s.history.series,
        traffic: window.__weatherTraffic.length,
      };
      return {
        range: s.chartRange,
        appliedWarmup: s.result.config.warmupDays,
        points,
        markers: [
          x("#owRainMarker"),
          x("#owBuildingDateMarker"),
          +document.querySelector("#owMoistureDot").getAttribute("cx"),
        ],
        caption: document.querySelector("#owChartWindow").textContent,
      };
    });
    assert.equal(focused.appliedWarmup, 444);
    assert.equal(focused.range.hiddenWarmupDays, 414);
    assert.equal(focused.range.visibleWarmupDays, 30);
    assert.equal(focused.range.totalDays, 42);
    assert.equal(focused.range.startDate, "2024-02-19");
    assert.equal(focused.range.endDate, "2024-03-31");
    assert.equal(focused.points.length, 12);
    assert.ok(focused.points.at(-1)[0] - focused.points[0][0] > 80);
    focused.points.forEach((p, i) => {
      near(p[0], 28 + ((30 + i) / 41) * 304, 0.00051);
      near(p[1], 126 - eventHistory.series[i] * 110, 0.00051);
    });
    focused.markers.forEach((x) => near(x, 28 + (33 / 41) * 304, 1e-10));
    assert.match(focused.caption, /414|444/);
    record(
      "short-event charts visibly focus the actual12-day event with30gray warm-up days while retaining all444computed warm-up days",
      { dpr, ...focused },
    );
    await page.locator("#owShowFullWarmup").check();
    const full = await page.evaluate(() => {
      const s = window.averyObservedWeather.getState(),
        b = window.__chartProof;
      return {
        range: s.chartRange,
        profileUnchanged: s.profile.checksum === b.profile,
        signatureUnchanged: s.signature === b.signature,
        resultUnchanged: s.result === b.result,
        metricsUnchanged: Object.values(s.result.metrics).every(
          (v, i) => v === b.matrices[i],
        ),
        historyUnchanged: s.history.series === b.history,
        workerDelta: window.__weatherTraffic.length - b.traffic,
      };
    });
    assert.equal(full.range.hiddenWarmupDays, 0);
    assert.equal(full.range.visibleWarmupDays, 444);
    assert.equal(full.range.totalDays, 456);
    for (const k of [
      "profileUnchanged",
      "signatureUnchanged",
      "resultUnchanged",
      "metricsUnchanged",
      "historyUnchanged",
    ])
      assert.equal(full[k], true);
    assert.equal(full.workerDelta, 0);
    await page.locator("#owShowFullWarmup").uncheck();
    assert.equal(
      (
        await page.evaluate(
          () => window.averyObservedWeather.getState().chartRange,
        )
      ).hiddenWarmupDays,
      414,
    );
    record(
      "full-warm-up display toggle preserves all simulation/profile/history buffers and sends zero worker requests",
      { dpr, full },
    );
    await page.locator("#moistureChart").scrollIntoViewIfNeeded();
    const chartRect = await page.locator("#moistureChart").boundingBox(),
      chartX = 28 + (38 / 41) * 304;
    await page.mouse.click(
      chartRect.x + (chartX / 340) * chartRect.width,
      chartRect.y + (75 / 155) * chartRect.height,
    );
    await idle(page);
    assert.equal(await page.locator("#timelineDate").innerText(), "2024-03-28");
    assert.equal(
      await page.locator("#owMoistureDot").getAttribute("data-date"),
      "2024-03-28",
    );
    await input(page, "owDate", "2024-03-23");
    await idle(page);
    record(
      "event-chart clicking uses the displayed warm-up offset to select the correct real calendar day",
      { dpr, selected: "2024-03-28", restored: "2024-03-23" },
    );
    await page
      .locator("#owBuildingChart")
      .evaluate((e) => e.scrollIntoView({ block: "center" }));
    await page.screenshot({
      path: path.join(out, "actual-2024-event-building-history-dpr2.png"),
      animations: "disabled",
    });
    await page
      .locator("#moistureHistory")
      .evaluate((e) => e.scrollIntoView({ block: "start" }));
    await page.screenshot({
      path: path.join(out, "actual-2024-event-selected-site-dpr2.png"),
      animations: "disabled",
    });
  }
  await page.selectOption("#owExportSites", ["27916", "10650"]);
  const exported = await download(
      page,
      "owExportJSON",
      "actual-2024-event-two-site-prediction-dpr" + dpr + ".json",
    ),
    e = JSON.parse(exported.text);
  assert.equal(e.sites.length, 2);
  assert.equal(e.records.length, 24);
  assert.equal(e.weather_metadata.source_type, "reanalysis");
  assert.equal(e.normalization_profile_checksum, realProfile.checksum);
  record(
    "real-event selected two-site prediction exports contain24modeled site-days and full actual weather/profile provenance",
    { dpr, records: e.records.length, sites: e.sites.map((x) => x.siteId) },
  );
  const realCSV = await download(
    page,
    "owExportCSV",
    "actual-2024-event-two-site-prediction-dpr" + dpr + ".csv",
  );
  const realCSVRows = readPredictionCSV(realCSV.text);
  assert.equal(realCSVRows.length, 24);
  verifyPredictionCSV(realCSVRows, e);
  // A local NY daily boundary stays local, including a 23-hour spring DST day.
  const local = fixture({
    id: "synthetic-local-new-york-dst-2016",
    start: "2016-03-10",
    end: "2016-03-16",
    timezone: "America/New_York",
  });
  await importWeather(page, local);
  await page.click("#owUseWeatherReference");
  const localProfile = await freezeWeather(page, local);
  const localConfig = {
    ...config,
    analysisStart: "2016-03-12",
    analysisEnd: "2016-03-14",
    warmupPolicy: "custom",
    warmupStart: "2016-03-10",
    initialState: 0,
  };
  await configure(page, localConfig);
  await run(page);
  await page.selectOption("#owExportSites", ["27916"]);
  const localExport = JSON.parse(
      (
        await download(
          page,
          "owExportJSON",
          "synthetic-local-dst-prediction-dpr" + dpr + ".json",
        )
      ).text,
    ),
    dst = localExport.records.find((r) => r.date === "2016-03-13");
  assert.ok(dst);
  assert.equal(
    (Date.parse(dst.interval_end) - Date.parse(dst.interval_start)) / 3600000,
    23,
  );
  assert.equal(localExport.daily_boundary, "America/New_York");
  assert.equal((await get(page)).profile.checksum, localProfile.checksum);
  record(
    "NewYork calendar daily forcing exports the real23-hour DST interval without silently relabeling UTC days",
    { dpr, interval: [dst.interval_start, dst.interval_end] },
  );
}
