// Isolated V8.1 native Chrome benchmark and focused transport/cache checks. No measurements are invented.
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const root = path.resolve(__dirname, ".."),
  out = process.env.V81_OUTPUT || path.join(root, "validation/v8.1"),
  base = process.env.BASE_URL || "http://127.0.0.1:8765/avery-climate-memory/";
fs.mkdirSync(out, { recursive: true });
const report = {
  createdUtc: new Date().toISOString(),
  purpose:
    "Isolated native DPR2 actual2024 weather runtime, copied result bytes, cache operations and sampled main/observed-worker V8 memory",
  records: [],
  errors: [],
  sourceHashes: Object.fromEntries(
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
  ),
};
const record = (name, detail) => {
  report.records.push({ name, detail });
  console.log("PASS", name, JSON.stringify(detail || ""));
};
const input = (p, id, value) =>
  p.locator("#" + id).evaluate((e, v) => {
    e.value = String(v);
    e.dispatchEvent(new Event("input", { bubbles: true }));
    e.dispatchEvent(new Event("change", { bubbles: true }));
  }, value);
const idle = (p) =>
  p.waitForFunction(
    () => {
      const s = window.averyObservedWeather.getState();
      return !s.busy && !s.mapBusy;
    },
    null,
    { timeout: 180000 },
  );
function diagnostics() {
  window.__observedBench = {
    inspect(face) {
      inspect(face, false);
    },
    snapshot() {
      const s = window.averyObservedWeather.getState(),
        r = s.result;
      const bytes = (value) => {
        const seen = new Set();
        function scan(x) {
          if (!x || typeof x !== "object") return;
          if (ArrayBuffer.isView(x)) {
            seen.add(x.buffer);
            return;
          }
          for (const v of Object.values(x)) scan(v);
        }
        scan(value);
        return [...seen].reduce((sum, b) => sum + b.byteLength, 0);
      };
      const area = data.geometry.face_areas,
        total = area.reduce((a, b) => a + b, 0),
        weighted = (v) => {
          let sum = 0;
          for (let i = 0; i < v.length; i++) sum += area[i] * v[i];
          return sum / total;
        };
      return {
        active: s.active,
        busy: s.busy,
        mapBusy: s.mapBusy,
        signature: s.signature,
        profile: s.profile,
        dataset: {
          checksum: s.dataset?.checksum,
          metadata: s.dataset?.metadata,
        },
        performance: r?.performance,
        config: r?.config,
        dateIndex: s.dateIndex,
        days: r?.dates.length,
        historyFace: s.history?.face,
        sourceRequests: window.__observedTraffic.filter((x) =>
          x.url.startsWith("blob:"),
        ).length,
        transferredTypedBytes: r
          ? bytes({ result: r, values: s.mapValues })
          : 0,
        publicResultTypedBytes: r ? bytes(r) : 0,
        metrics: r
          ? Object.fromEntries(
              Object.entries(r.metrics).map(([key, v]) => [
                key,
                {
                  areaWeightedMean: weighted(v),
                  min: v.reduce((a, b) => Math.min(a, b), Infinity),
                  max: v.reduce((a, b) => Math.max(a, b), -Infinity),
                },
              ]),
            )
          : null,
        initialization: r
          ? {
              endWarmupSpread: r.initialization.endWarmupSpread,
              maxAnalysisSpread: r.initialization.maxAnalysisSpread,
              endAnalysisSpread: r.initialization.endAnalysisSpread,
              warning: r.initialization.warning,
            }
          : null,
        geometry: renderer.info.memory.geometries,
        objects: scene.children.length,
        camera: camera.position.toArray(),
        target: controls.target.toArray(),
      };
    },
  };
}
async function memoryProbe(browser, context, page) {
  const rootCDP = await browser.newBrowserCDPSession(),
    main = await context.newCDPSession(page),
    workers = [],
    pending = new Map();
  let seq = 0,
    stop = false;
  const delay = (ms) => new Promise((r) => setTimeout(r, ms));
  rootCDP.on("Target.receivedMessageFromTarget", (event) => {
    const m = JSON.parse(event.message),
      key = event.sessionId + "|" + m.id,
      q = pending.get(key);
    if (q) {
      pending.delete(key);
      clearTimeout(q.timer);
      m.error ? q.reject(Error(m.error.message)) : q.resolve(m.result);
    }
  });
  rootCDP.on("Target.detachedFromTarget", (e) => {
    for (const w of workers) if (w.session === e.sessionId) w.closed = true;
    for (const [key, q] of pending)
      if (key.startsWith(e.sessionId + "|")) {
        pending.delete(key);
        clearTimeout(q.timer);
        q.reject(Error("Observed worker terminated"));
      }
  });
  const request = (session, method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = ++seq,
        key = session + "|" + id,
        timer = setTimeout(() => {
          pending.delete(key);
          reject(Error("CDP sample timed out"));
        }, 3000);
      pending.set(key, { resolve, reject, timer });
      rootCDP
        .send("Target.sendMessageToTarget", {
          sessionId: session,
          message: JSON.stringify({ id, method, params }),
        })
        .catch(reject);
    });
  const seen = new Set();
  const attach = async (info) => {
    if (
      seen.has(info.targetId) ||
      !info.url.includes("observed-weather-worker.js")
    )
      return;
    seen.add(info.targetId);
    try {
      const session = (
          await rootCDP.send("Target.attachToTarget", {
            targetId: info.targetId,
            flatten: false,
          })
        ).sessionId,
        w = {
          targetId: info.targetId,
          url: info.url,
          session,
          closed: false,
          samples: [],
        };
      workers.push(w);
      while (!stop && !w.closed) {
        try {
          w.samples.push({
            at: performance.now(),
            ...(await request(session, "Runtime.getHeapUsage")),
          });
        } catch (e) {
          w.lastSampleError = e.message;
          break;
        }
        await delay(30);
      }
    } catch (e) {
      workers.push({
        targetId: info.targetId,
        url: info.url,
        attachError: e.message,
        samples: [],
      });
    }
  };
  rootCDP.on("Target.targetCreated", (e) => attach(e.targetInfo));
  rootCDP.on("Target.targetInfoChanged", (e) => attach(e.targetInfo));
  await rootCDP.send("Target.setDiscoverTargets", { discover: true });
  const samples = [];
  const collecting = (async () => {
    while (!stop) {
      samples.push({
        at: performance.now(),
        ...(await main.send("Runtime.getHeapUsage")),
      });
      await delay(30);
    }
  })();
  const readCache = async () => {
    const w = workers.find((x) => !x.closed && x.session);
    if (!w) throw Error("Observed worker target not sampled");
    const result = await request(w.session, "Runtime.evaluate", {
      expression: `(()=>{let maxLength=0;const seen=new Set(),buffers=new Set();function scan(x){if(!x||typeof x!=='object'||seen.has(x))return;seen.add(x);if(ArrayBuffer.isView(x)){maxLength=Math.max(maxLength,x.length);buffers.add(x.buffer);return;}if(x instanceof Map){for(const v of x.values())scan(v);return;}for(const v of Object.values(x))scan(v);}for(const r of runs.values())scan(r);return{runCacheEntries:runs.size,runs:[...runs.values()].map(r=>({signature:r.signature,analysisDays:r.dates.length,checkpoints:r._checkpoints.length,mapCache:r._mapCache.size,historyCache:r._historyCache.size,fullBuildingHistoryStored:r.performance.fullBuildingDailyHistoryStored})),maximumTypedArrayLength:maxLength,uniqueTypedBufferBytes:[...buffers].reduce((s,b)=>s+b.byteLength,0)};})()`,
      returnByValue: true,
    });
    if (result.exceptionDetails) throw Error(result.exceptionDetails.text);
    return result.result.value;
  };
  const finish = async () => {
    stop = true;
    await collecting;
    await delay(40);
    samples.push({
      at: performance.now(),
      ...(await main.send("Runtime.getHeapUsage")),
    });
    for (const w of workers) {
      try {
        await rootCDP.send("Target.detachFromTarget", { sessionId: w.session });
      } catch {}
      delete w.session;
      delete w.closed;
    }
    await rootCDP.detach();
    await main.detach();
    const keys = [
        "usedSize",
        "totalSize",
        "backingStorageSize",
        "embedderHeapUsedSize",
      ],
      peaks = (a) =>
        Object.fromEntries(
          keys.map((k) => [k, Math.max(0, ...a.map((x) => x[k] || 0))]),
        );
    return {
      main: { samples, peaks: peaks(samples) },
      workers: workers.map((w) => ({ ...w, peaks: peaks(w.samples) })),
      note: "30ms CDP main and observed-worker target samples, unpaused production execution. Sampling may miss transient peaks and excludes full browser, GPU and native-process memory.",
    };
  };
  return { finish, readCache };
}
async function configure(p, c) {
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
    await input(p, id, v);
}
async function timedRun(page) {
  const before = await page.evaluate(() => window.__observedBench.snapshot());
  await page.evaluate(() => {
    window.__weatherRunStarted = performance.now();
    window.__weatherRunDOMReady = null;
    const mo = new MutationObserver(() => {
      const s = window.averyObservedWeather.getState();
      if (
        s.result &&
        !s.busy &&
        document.querySelector("#owStatus").textContent.includes("ready")
      ) {
        window.__weatherRunDOMReady = performance.now();
        mo.disconnect();
      }
    });
    mo.observe(document.querySelector("#owStatus"), {
      childList: true,
      subtree: true,
      characterData: true,
    });
    document.querySelector("#owRun").click();
  });
  await page.waitForFunction(() => !!window.__weatherRunDOMReady, null, {
    timeout: 180000,
  });
  const result = await page.evaluate(() => ({
    wallMs: window.__weatherRunDOMReady - window.__weatherRunStarted,
    snapshot: window.__observedBench.snapshot(),
    traffic: window.__observedTraffic.filter((x) =>
      x.url.includes("observed-weather-worker.js"),
    ),
  }));
  return { before, ...result };
}
(async () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8"),
    browser = await chromium.launch({
      executablePath:
        process.env.CHROME_PATH ||
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      headless: true,
      args: ["--no-sandbox"],
    });
  let memory;
  try {
    const context = await browser.newContext({
        viewport: { width: 1440, height: 1000 },
        deviceScaleFactor: 2,
        acceptDownloads: true,
      }),
      page = await context.newPage();
    page.on("pageerror", (e) => report.errors.push(e.message));
    page.setDefaultTimeout(60000);
    await page.addInitScript(() => {
      window.__observedTraffic = [];
      const Native = Worker;
      window.Worker = class extends Native {
        constructor(url, ...args) {
          super(url, ...args);
          this.__url = String(url);
          this.addEventListener("message", (e) => {
            if (e.data.progress) return;
            const q = window.__observedTraffic.findLast(
              (x) => x.url === this.__url && x.id === e.data.id,
            );
            if (q) {
              q.receivedAt = performance.now();
              q.roundTripMs = q.receivedAt - q.sentAt;
            }
          });
        }
        postMessage(m, ...rest) {
          window.__observedTraffic.push({
            url: this.__url,
            type: m.type,
            id: m.id,
            signature: m.signature,
            sentAt: performance.now(),
          });
          return super.postMessage(m, ...rest);
        }
      };
    });
    await page.route(base, (route) => {
      const at = html.lastIndexOf("})();");
      return route.fulfill({
        contentType: "text/html",
        body:
          html.slice(0, at) + `(${diagnostics.toString()})();` + html.slice(at),
      });
    });
    await page.goto(base, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(
      () =>
        window.averyObservedWeather &&
        document.querySelector("#faces").textContent === "29,468",
    );
    await page
      .locator("#observedWeatherPanel")
      .evaluate((e) => (e.open = true));
    await page.selectOption("#owMode", "observed");
    await page.click("#owDemo");
    await page.waitForFunction(
      () =>
        window.averyObservedWeather.getState().dataset?.quality.valid === 731,
    );
    await input(page, "owReferenceMethod", "weather");
    await input(page, "owReferenceStart", "2023-01-01");
    await input(page, "owReferenceEnd", "2023-12-31");
    await page.click("#owFreeze");
    await page.waitForFunction(
      () => !!window.averyObservedWeather.getState().profile,
    );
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
    report.browser = await browser.version();
    report.environment = await page.evaluate(() => {
      const c = document.querySelector("#view canvas"),
        gl = c.getContext("webgl2") || c.getContext("webgl"),
        ext = gl.getExtension("WEBGL_debug_renderer_info");
      return {
        dpr: devicePixelRatio,
        viewport: [innerWidth, innerHeight],
        logicalCores: navigator.hardwareConcurrency,
        userAgent: navigator.userAgent,
        gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : null,
      };
    });
    const malformedProfile = await page.evaluate(() => {
      const s = window.averyObservedWeather.getState();
      window.__validProfileChecksum = s.profile.checksum;
      const p = structuredClone(s.profile);
      p.profile_id = 42;
      delete p.checksum;
      p.checksum = ObservedWeather.checksum(p);
      return p;
    });
    await page.locator("#owProfileJSON").setInputFiles({
      name: "synthetic-invalid-numeric-profile-id.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(malformedProfile)),
    });
    await page.waitForFunction(
      () => document.querySelector("#owProfileJSON").value === "",
    );
    const rejectedProfile = await page.evaluate(() => {
      const s = window.averyObservedWeather.getState();
      return {
        error: s.error,
        retained: s.profile.checksum === window.__validProfileChecksum,
        id: s.profile.profile_id,
      };
    });
    assert.equal(rejectedProfile.retained, true);
    assert.equal(typeof rejectedProfile.id, "string");
    assert.match(rejectedProfile.error, /profile_id|string/i);
    record(
      "a correctly checksummed profile with a numeric identifier is rejected before replacing the validated frozen profile",
      rejectedProfile,
    );
    // Startup failure is a labeled software fixture. It must not strand the interface or run the old climate worker.
    const sourceRequests = await page.evaluate(
      () =>
        window.__observedTraffic.filter((x) => x.url.startsWith("blob:"))
          .length,
    );
    await page.evaluate(() => {
      window.__originalWeatherWorker = Worker;
      window.Worker = class extends Worker {
        constructor(url, ...args) {
          if (String(url).includes("observed-weather-worker.js"))
            throw Error("Intentional observed-worker startup failure fixture");
          super(url, ...args);
        }
      };
      document.querySelector("#owRun").click();
    });
    await page.waitForFunction(
      () => !!window.averyObservedWeather.getState().error,
    );
    const failure = await page.evaluate(() => {
      const s = window.averyObservedWeather.getState();
      return {
        busy: s.busy,
        error: s.error,
        enabled: !document.querySelector("#owRun").disabled,
        result: !!s.result,
      };
    });
    assert.equal(failure.busy, false);
    assert.equal(failure.enabled, true);
    assert.equal(failure.result, false);
    await page.evaluate(() => (window.Worker = window.__originalWeatherWorker));
    record(
      "observed-worker startup failure resets busy controls without producing predictions or climate requests",
      failure,
    );
    memory = await memoryProbe(browser, context, page);
    report.cold = await timedRun(page);
    assert.equal(report.cold.snapshot.performance.cached, false);
    assert.equal(report.cold.snapshot.days, 366);
    assert.equal(
      report.cold.snapshot.performance.fullBuildingDailyHistoryStored,
      false,
    );
    assert.equal(
      report.cold.snapshot.publicResultTypedBytes,
      report.cold.snapshot.performance.resultBytes,
    );
    record(
      "isolated native2024 cold run and result-buffer measurements recorded",
      {
        wallMs: report.cold.wallMs,
        workerMs: report.cold.snapshot.performance.elapsedMs,
        resultBytes: report.cold.snapshot.performance.resultBytes,
        checkpointBytes: report.cold.snapshot.performance.checkpointBytes,
      },
    );
    const runCalls = report.cold.traffic.filter((x) => x.type === "run").length;
    report.maps = [];
    for (const index of [59, 82, 100, 365, 0, 82]) {
      await page.evaluate(
        (i) => window.averyObservedWeather.chooseDay(i),
        index,
      );
      await idle(page);
      assert.equal(
        await page.evaluate(
          () => window.averyObservedWeather.getState().dateIndex,
        ),
        index,
      );
      report.maps.push(
        await page.evaluate(() => {
          const s = window.averyObservedWeather.getState();
          const m = window.__observedTraffic.findLast(
            (x) =>
              x.url.includes("observed-weather-worker.js") && x.type === "map",
          );
          return {
            index: s.dateIndex,
            date: s.result.dates[s.dateIndex],
            mapRoundTripMs: m.roundTripMs,
            values: s.mapValues.length,
          };
        }),
      );
    }
    assert.equal(
      await page.evaluate(
        () =>
          window.__observedTraffic.filter(
            (x) =>
              x.url.includes("observed-weather-worker.js") && x.type === "run",
          ).length,
      ),
      runCalls,
    );
    record(
      "daily scrubbing uses checkpoint/day-map requests without recomputing the annual run",
      report.maps,
    );
    report.cached = await timedRun(page);
    assert.equal(report.cached.snapshot.performance.cached, true);
    assert.equal(
      report.cached.snapshot.signature,
      report.cold.snapshot.signature,
    );
    record(
      "same fixed dataset/profile/configuration returns an isolated cached run",
      {
        wallMs: report.cached.wallMs,
        cached: report.cached.snapshot.performance.cached,
      },
    );
    report.windows = [];
    for (const [start, end] of [
      ["2024-03-20", "2024-03-31"],
      ["2024-07-01", "2024-07-14"],
    ]) {
      await configure(page, {
        ...annual,
        analysisStart: start,
        analysisEnd: end,
        warmupPolicy: "custom",
      });
      const result = await timedRun(page);
      assert.equal(
        result.snapshot.profile.checksum,
        report.cold.snapshot.profile.checksum,
      );
      report.windows.push({
        wallMs: result.wallMs,
        config: result.snapshot.config,
        performance: result.snapshot.performance,
      });
    }
    for (let i = 0; i < 36; i++) {
      const face = 2500 + i;
      await page.evaluate((f) => window.__observedBench.inspect(f), face);
      await page.waitForFunction(
        (f) => window.averyObservedWeather.getState().history?.face === f,
        face,
      );
    }
    report.privateCache = await memory.readCache();
    assert.equal(report.privateCache.runCacheEntries, 2);
    assert.ok(report.privateCache.runs.some((r) => r.historyCache === 32));
    assert.ok(
      report.privateCache.runs.every(
        (r) =>
          r.mapCache <= 4 &&
          r.historyCache <= 32 &&
          r.checkpoints <= 24 &&
          !r.fullBuildingHistoryStored,
      ),
    );
    assert.ok(report.privateCache.maximumTypedArrayLength <= 29468);
    record(
      "actual worker cache inspection confirms bounded runs/maps/histories/checkpoints and no full-building daily matrix",
      report.privateCache,
    );
    report.memory = await memory.finish();
    memory = null;
    assert.ok(report.memory.workers.some((w) => w.samples.length > 0));
    record(
      "actual sampled main and persistent observed-worker V8 memory recorded",
      {
        mainPeak: report.memory.main.peaks,
        workers: report.memory.workers.map((w) => ({
          samples: w.samples.length,
          peaks: w.peaks,
        })),
      },
    );
    // Restore the actual rainfall event for a reviewable screenshot and reproducible selected-site examples.
    await configure(page, {
      ...annual,
      analysisStart: "2024-03-20",
      analysisEnd: "2024-03-31",
      warmupPolicy: "custom",
    });
    await timedRun(page);
    await page.selectOption("#owSite", "27916");
    await page.waitForFunction(
      () => window.averyObservedWeather.getState().history?.face === 27916,
    );
    await page.evaluate(() => window.averyObservedWeather.chooseDay(3));
    await idle(page);
    await page
      .locator("#owActiveSource")
      .evaluate((e) => e.scrollIntoView({ block: "start" }));
    await page.screenshot({
      path: path.join(out, "actual-2024-weather-controls-native-dpr2.png"),
      animations: "disabled",
    });
    await page
      .locator("#owBuildingChart")
      .evaluate((e) => e.scrollIntoView({ block: "center" }));
    await page.screenshot({
      path: path.join(out, "actual-2024-weather-building-native-dpr2.png"),
      animations: "disabled",
    });
    await page
      .locator("#moistureHistory")
      .evaluate((e) => e.scrollIntoView({ block: "start" }));
    await page.screenshot({
      path: path.join(out, "actual-2024-weather-selected-site-native-dpr2.png"),
      animations: "disabled",
    });
    await page.selectOption("#owExportSites", ["27916", "10650"]);
    const exported = await page.evaluate(async () => {
      const m = await window.averyObservedWeather.exportPredictions();
      return { prediction: m.prediction, csv: m.csv };
    });
    fs.writeFileSync(
      path.join(out, "example-weather-prediction.json"),
      JSON.stringify(exported.prediction, null, 2),
    );
    fs.writeFileSync(
      path.join(out, "example-weather-prediction.csv"),
      exported.csv,
    );
    fs.writeFileSync(
      path.join(out, "example-browser-frozen-profile.json"),
      JSON.stringify(exported.prediction.normalization_profile, null, 2),
    );
    assert.equal(exported.prediction.records.length, 24);
    report.final = await page.evaluate(() => window.__observedBench.snapshot());
    assert.equal(report.final.sourceRequests, sourceRequests);
    assert.deepEqual(report.errors, []);
    report.passed = true;
  } finally {
    if (memory)
      report.memory = await memory
        .finish()
        .catch((e) => ({ error: e.message }));
    await browser.close();
    fs.writeFileSync(
      path.join(out, "isolated-observed-weather-benchmark.json"),
      JSON.stringify(report, null, 2),
    );
  }
})().catch((e) => {
  report.passed = false;
  report.error = e.message;
  fs.writeFileSync(
    path.join(out, "isolated-observed-weather-benchmark.json"),
    JSON.stringify(report, null, 2),
  );
  console.error(e);
  process.exitCode = 1;
});
