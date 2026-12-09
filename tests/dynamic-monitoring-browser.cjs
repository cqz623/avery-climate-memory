// V7.2 browser checks; Playwright/pngjs are external test-only dependencies.
const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { PNG } = require(process.env.PNG_MODULE || 'pngjs');
const base = process.env.BASE_URL || 'http://127.0.0.1:8765/avery-climate-memory/';
const out = process.env.V72_OUTPUT || path.join(__dirname, '../validation/v7.2');
fs.mkdirSync(out, { recursive: true });
const records = [],
  errors = [],
  benchmarks = [];
const near = (a, b, t = 1e-10) => assert.ok(Math.abs(a - b) <= t, `${a} vs ${b}`);
const record = (name, detail) => {
  records.push({ name, detail });
  console.log('PASS', name, JSON.stringify(detail || ''));
};
const components = ['E', 'C', 'P', 'S'];
const views = [
  'priority',
  'classification',
  'rawE',
  'rawC',
  'rawP',
  'rawS',
  'normE',
  'normC',
  'normP',
  'normS',
];
function diagnostics() {
  let savedGeometry, savedPositions, savedResult;
  const componentNames = ['E', 'C', 'P', 'S'];
  const normalized = (m) => m?.normalized || m?.norm;
  const snapshot = (check = false) => {
    const t = temporal.result,
      q = t?.q,
      metric = $('priorityMetric').value;
    const monitoring = q?.analysis === 'dynamicPriority',
      m = monitoring ? t.metrics?.[metric] : null;
    const c = monitoring ? dynamicPriority.composed : null;
    const gl = renderer.getContext(),
      r = host.getBoundingClientRect(),
      a = document.querySelector('aside').getBoundingClientRect(),
      tr = document.querySelector('.timeline').getBoundingClientRect();
    let manual = null,
      derivedMatches = null,
      normMatches = null,
      selectedData = null,
      expectedClasses = null;
    if (m && c && check) {
      const areas = data.geometry.face_areas,
        total = areas.reduce((s, a) => s + a, 0),
        n = areas.length,
        norm = normalized(m);
      const weights = c.weights || c.weightsNormalized;
      const contributions = c.contributions;
      normMatches = true;
      const normalizedExpected = {};
      for (const k of componentNames) {
        const raw = m.raw[k],
          ids = Array.from({ length: n }, (_, i) => i)
            .filter((i) => raw[i] > 0)
            .sort((a, b) => raw[a] - raw[b]);
        const positiveArea = ids.reduce((s, i) => s + areas[i], 0),
          expected = new Float64Array(n);
        let before = 0;
        for (let start = 0; start < ids.length;) {
          let end = start + 1;
          while (end < ids.length && raw[ids[end]] === raw[ids[start]]) end++;
          let tiedArea = 0;
          for (let j = start; j < end; j++) tiedArea += areas[ids[j]];
          const score = (before + tiedArea / 2) / positiveArea;
          for (let j = start; j < end; j++) expected[ids[j]] = score;
          before += tiedArea;
          start = end;
        }
        for (let i = 0; i < n; i++)
          if (Math.abs(expected[i] - norm[k][i]) > 1e-12) normMatches = false;
        normalizedExpected[k] = expected;
      }
      let sum = 0,
        min = Infinity,
        max = -Infinity;
      derivedMatches = true;
      for (let i = 0; i < n; i++) {
        let score = 0;
        for (let j = 0; j < 4; j++) {
          const k = componentNames[j],
            w = Array.isArray(weights) ? weights[j] : weights[k],
            expected = w * normalizedExpected[k][i];
          const actual = Array.isArray(contributions) ? contributions[j][i] : contributions[k][i];
          if (Math.abs(actual - expected) > 1e-12) derivedMatches = false;
          score += expected;
        }
        if (Math.abs(score - c.priority[i]) > 1e-12) derivedMatches = false;
        sum += score * areas[i];
        min = Math.min(min, score);
        max = Math.max(max, score);
      }
      const top = +$('priorityTopArea').value / 100,
        next = +$('priorityElevatedArea').value / 100;
      const ids = Array.from({ length: n }, (_, i) => i)
        .filter((i) => c.priority[i] > 0)
        .sort((a, b) => c.priority[b] - c.priority[a]);
      const expected = new Uint8Array(n),
        shares = [0, 0, 0, 0];
      let before = 0;
      for (let start = 0; start < ids.length;) {
        let end = start + 1;
        while (end < ids.length && c.priority[ids[end]] === c.priority[ids[start]]) end++;
        let tiedArea = 0;
        for (let j = start; j < end; j++) tiedArea += areas[ids[j]];
        const mid = (before + tiedArea / 2) / total;
        const cl = top > 0 && mid <= top ? 3 : next > 0 && mid <= top + next ? 2 : 1;
        for (let j = start; j < end; j++) expected[ids[j]] = cl;
        before += tiedArea;
        start = end;
      }
      expectedClasses = true;
      for (let i = 0; i < n; i++) {
        if (expected[i] !== c.classes[i]) expectedClasses = false;
        shares[expected[i]] += (areas[i] / total) * 100;
      }
      manual = { mean: sum / total, min, max, classShares: shares };
      if (selected >= 0) {
        selectedData = {
          raw: {},
          normalized: {},
          contributions: {},
          weights: {},
          priority: c.priority[selected],
          class: c.classes[selected],
          context: {},
        };
        componentNames.forEach((k, j) => {
          selectedData.raw[k] = m.raw[k][selected];
          selectedData.normalized[k] = norm[k][selected];
          selectedData.weights[k] = Array.isArray(weights) ? weights[j] : weights[k];
          selectedData.contributions[k] = Array.isArray(contributions)
            ? contributions[j][selected]
            : contributions[k][selected];
        });
        for (const [k, v] of Object.entries(m.context || {}))
          if (ArrayBuffer.isView(v)) selectedData.context[k] = v[selected];
        if (t.thresholdEvents)
          selectedData.thresholdEvents = Object.fromEntries(
            Object.entries(t.thresholdEvents).map(([k, v]) => [k, v[selected]]),
          );
      }
    }
    const selectedView = $('priorityView').value;
    const displayed =
      m && c
        ? selectedView === 'priority'
          ? c.priority
          : selectedView === 'classification'
            ? c.classes
            : selectedView.startsWith('raw')
              ? m.raw[selectedView.slice(3)]
              : normalized(m)[selectedView.slice(4)]
        : null;
    return {
      loaded: !!data,
      busy,
      active: dynamicPriority.active,
      pending: !!temporal.want || !!temporal.request || !!temporal.historyWant,
      queued: !!queuedRun || !!historyWant || !!historyRequest,
      shownMode,
      selected,
      playing,
      day: +$('day').value,
      viewport: [innerWidth, innerHeight],
      config: q,
      type: t?.type,
      metric,
      allFour: monitoring ? Object.keys(t.metrics) : null,
      performance: monitoring ? t.performance : null,
      source: monitoring ? t.sources : null,
      stats: monitoring ? c?.stats : t?.stats,
      legacyParameterPersistence:
        q?.analysis === 'sensitivity' ? t.metrics.persistence.stats.baselineMean : null,
      manual,
      derivedMatches,
      normMatches,
      expectedClasses,
      selectedData,
      controlsError: dynamicPriority.controlsError,
      composed:
        monitoring && c
          ? {
              weights: c.weights || c.weightsNormalized,
              classification: {
                targets: (c.classification || c.areaClassification).targets,
                shares: (c.classification || c.areaClassification).shares,
                policy: (c.classification || c.areaClassification).policy,
              },
            }
          : null,
      displayedMatches: displayed ? values.every((v, i) => v === displayed[i]) : null,
      camera: {
        position: camera.position.toArray(),
        target: controls.target.toArray(),
        view: { ...camera.view },
      },
      scale: shownConfig ? configs[shownConfig.mode]?.slice(1, 4) : null,
      gl: {
        css: [r.width, r.height],
        attributes: [renderer.domElement.width, renderer.domElement.height],
        actual: [gl.drawingBufferWidth, gl.drawingBufferHeight],
        viewport: Array.from(gl.getParameter(gl.VIEWPORT)),
        scissor: gl.isEnabled(gl.SCISSOR_TEST),
        dpr: devicePixelRatio,
        gpu: gl.getExtension('WEBGL_debug_renderer_info')
          ? gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
          : null,
      },
      sidebar: { x: a.x, y: a.y, width: a.width, height: a.height },
      timeline: { x: tr.x, y: tr.y, width: tr.width, height: tr.height },
      canvases: document.querySelectorAll('canvas').length,
      geometryCount: renderer.info.memory.geometries,
    };
  };
  window.__monitoringTest = {
    snapshot,
    saveGeometry() {
      savedGeometry = mesh.geometry.attributes.position.array;
      savedPositions = Float32Array.from(savedGeometry);
    },
    geometryUnchanged() {
      return (
        mesh.geometry.attributes.position.array === savedGeometry &&
        savedPositions.every((v, i) => v === savedGeometry[i])
      );
    },
    saveResult() {
      savedResult = temporal.result;
    },
    resultReused() {
      return (
        savedResult?.metrics === temporal.result?.metrics &&
        Object.keys(savedResult.metrics).every((metric) =>
          ['E', 'C', 'P', 'S'].every(
            (k) =>
              (savedResult.metrics[metric].normalized || savedResult.metrics[metric].norm)[k]
                .buffer ===
              (temporal.result.metrics[metric].normalized || temporal.result.metrics[metric].norm)[
                k
              ].buffer,
          ),
        )
      );
    },
  };
}
function raster(bytes, s) {
  const png = PNG.sync.read(bytes),
    scale = png.width / s.viewport[0],
    width = Math.floor(s.gl.css[0] * scale),
    height = Math.floor((s.timeline.y - 8) * scale);
  let left = width,
    right = -1,
    top = height,
    bottom = -1,
    colored = 0;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = (y * png.width + x) * 4;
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
    left / width,
    top / (s.gl.css[1] * scale),
    (right + 1) / width,
    (bottom + 1) / (s.gl.css[1] * scale),
  ];
  assert.ok(colored > width * height * 0.025, 'too little actual building raster');
  assert.ok(box[0] > 0.025 && box[2] < 0.975, 'building cropped horizontally');
  assert.ok(box[2] > 0.6 && box[3] > 0.5, 'actual scene confined to quarter viewport');
  assert.ok(Math.abs((box[0] + box[2]) / 2 - 0.5) < 0.16, 'building offcenter');
  return { png: [png.width, png.height], colored, box };
}

async function memoryMonitor(browser, context, page) {
  const main = await context.newCDPSession(page),
    root = await browser.newBrowserCDPSession();
  const targets = (await root.send('Target.getTargets')).targetInfos;
  const target = targets.find(
    (t) => t.type === 'worker' && t.url.startsWith('blob:' + new URL(base).origin),
  );
  let attached = null,
    sequence = 0;
  const pending = new Map();
  if (target) {
    attached = (
      await root.send('Target.attachToTarget', {
        targetId: target.targetId,
        flatten: false,
      })
    ).sessionId;
    root.on('Target.receivedMessageFromTarget', (e) => {
      if (e.sessionId !== attached) return;
      const m = JSON.parse(e.message),
        waiting = pending.get(m.id);
      if (waiting) {
        pending.delete(m.id);
        m.error ? waiting.reject(new Error(m.error.message)) : waiting.resolve(m.result);
      }
    });
  }
  const worker = () =>
    new Promise((resolve, reject) => {
      const id = ++sequence;
      pending.set(id, { resolve, reject });
      root
        .send('Target.sendMessageToTarget', {
          sessionId: attached,
          message: JSON.stringify({ id, method: 'Runtime.getHeapUsage' }),
        })
        .catch(reject);
    });
  let running = true;
  const samples = [];
  const collecting = (async () => {
    while (running) {
      const [m, w] = await Promise.all([
        main.send('Runtime.getHeapUsage'),
        attached ? worker() : null,
      ]);
      samples.push({ elapsedMs: performance.now(), main: m, worker: w });
      await new Promise((r) => setTimeout(r, 150));
    }
  })();
  return async () => {
    running = false;
    await collecting;
    // Include final transferred buffers even when the last periodic sample
    // happened immediately before the worker posted its completed result.
    const [m, w] = await Promise.all([
      main.send('Runtime.getHeapUsage'),
      attached ? worker() : null,
    ]);
    samples.push({ elapsedMs: performance.now(), main: m, worker: w });
    if (attached) await root.send('Target.detachFromTarget', { sessionId: attached });
    await root.detach();
    await main.detach();
    const peaks = {};
    for (const side of ['main', 'worker'])
      for (const key of ['usedSize', 'totalSize', 'backingStorageSize', 'embedderHeapUsedSize']) {
        const a = samples.map((v) => v[side]?.[key]).filter(Number.isFinite);
        if (a.length) peaks[side + '.' + key] = Math.max(...a);
      }
    const firstTime = samples[0]?.elapsedMs || 0;
    samples.forEach((s) => (s.elapsedMs -= firstTime));
    return {
      samples,
      peaks,
      workerAttached: !!attached,
      note: '150ms samples of target V8 heap/backing storage; excludes full browser/GPU/native memory and may miss transient peaks.',
    };
  };
}

(async () => {
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
    args: ['--no-sandbox'],
  });
  try {
    for (const dpr of [1, 2]) {
      const context = await browser.newContext({
        viewport: { width: 1440, height: 1000 },
        deviceScaleFactor: dpr,
      });
      let stopMemory;
      try {
        const page = await context.newPage(),
          spatial = [];
        page.setDefaultTimeout(60000);
        page.on('pageerror', (e) => errors.push(e.message));
        page.on('response', (r) => {
          if (r.url().endsWith('avery_spatial_data.json')) spatial.push(r.status());
        });
        await page.addInitScript(() => {
          window.__monitoringTraffic = { sent: [], received: [] };
          const Original = Worker;
          window.Worker = class extends Original {
            constructor(...args) {
              super(...args);
              this.addEventListener('message', (e) => {
                const m = e.data;
                window.__monitoringTraffic.received.push({
                  id: m.id,
                  type: m.type,
                  stage: m.stage,
                  progress: m.progress,
                  completed: m.completed,
                  total: m.total,
                  simulationCalls: m.simulationCalls,
                  completedSimulations: m.completedSimulations,
                  recurrenceRuns: m.recurrenceRuns,
                  annualCacheHits: m.annualCacheHits,
                  cancelled: m.cancelled,
                  at: performance.now(),
                });
              });
            }
            postMessage(m, ...rest) {
              window.__monitoringTraffic.sent.push({
                id: m.id,
                type: m.type,
                scenario: m.scenario,
                referenceStart: m.referenceStart,
                futureStart: m.futureStart,
                model: m.model,
                year: m.year,
                method: m.method,
                at: performance.now(),
              });
              return super.postMessage(m, ...rest);
            }
          };
        });
        await page.route(base, (route) => {
          const h = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8'),
            i = h.lastIndexOf('})();');
          assert.ok(i > 0);
          return route.fulfill({
            contentType: 'text/html',
            body: h.slice(0, i) + `(${diagnostics.toString()})();` + h.slice(i),
          });
        });
        await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 90000 });
        const snap = () => page.evaluate(() => window.__monitoringTest.snapshot(true));
        const idle = () =>
          page.waitForFunction(
            () => {
              const s = window.__monitoringTest?.snapshot();
              return s?.loaded && !s.busy && !s.pending && !s.queued;
            },
            null,
            { timeout: 360000 },
          );
        const traffic = () => page.evaluate(() => window.__monitoringTraffic);
        const sent = () =>
          page.evaluate(
            () => window.__monitoringTraffic.sent.filter((m) => m.type === 'monitoring').length,
          );
        const input = (id, v) =>
          page.locator('#' + id).evaluate((e, v) => {
            e.value = String(v);
            e.dispatchEvent(new Event('input', { bubbles: true }));
            e.dispatchEvent(new Event('change', { bubbles: true }));
          }, v);
        const run = async () => {
          await page.click('#priorityRun');
          await idle();
          const s = await snap();
          assert.ok(s.active);
          assert.equal(s.type, 'monitoring');
          return s;
        };
        const valid = (s) => {
          assert.ok(s.derivedMatches && s.normMatches && s.expectedClasses);
          near(s.stats.mean, s.manual.mean);
          near(s.stats.min, s.manual.min);
          near(s.stats.max, s.manual.max);
          const weights = s.composed.weights;
          near(
            weights.reduce((a, b) => a + b, 0),
            1,
          );
          assert.ok(weights.every((v) => v >= 0 && v <= 1));
        };
        await idle();
        assert.deepEqual(spatial, [200]);
        await page.locator('#dynamicPriorityPanel > summary').click();
        assert.match(
          await page.locator('#dynamicPriorityPanel > summary').textContent(),
          /Dynamic Monitoring Priority.*V7\.2/i,
        );
        for (const [id, value] of [
          ['priorityScenario', 'ssp585'],
          ['priorityReferenceStart', '2022'],
          ['priorityFutureStart', '2042'],
          ['priorityModel', 'ACCESS-CM2'],
          ['priorityYear', '2026'],
          ['prioritySolar', '1'],
          ['priorityMetric', 'persistence'],
        ])
          assert.equal(await page.locator('#' + id).inputValue(), value);
        assert.equal(await page.locator('#priorityView option').count(), 10);
        assert.equal(await page.locator('canvas').count(), 1);
        // Standalone defaults are preserved independently of the new present-day plan.
        assert.equal(await page.locator('#year').inputValue(), '2046');
        assert.equal(await page.locator('#ensembleReferenceStart').inputValue(), '2022');
        assert.equal(await page.locator('#ensembleFutureStart').inputValue(), '2042');
        record('independent present-day monitoring defaults preserve standalone defaults', { dpr });
        stopMemory = await memoryMonitor(browser, context, page);
        const start = performance.now();
        await page.click('#priorityRun');
        await page.waitForFunction(
          () => window.__monitoringTraffic.received.some((m) => m.progress),
          null,
          { timeout: 90000 },
        );
        await page.selectOption('#priorityMetric', 'peak');
        await page.selectOption('#priorityMetric', 'persistence');
        await idle();
        const wallMs = performance.now() - start,
          memory = await stopMemory();
        stopMemory = null;
        let s = await snap();
        valid(s);
        assert.equal(s.config.analysis, 'dynamicPriority');
        assert.equal(s.config.year, 2026);
        assert.equal(s.config.model, 'ACCESS-CM2');
        assert.equal(s.config.scenario, 'ssp585');
        assert.deepEqual(s.allFour.sort(), ['longest', 'mean', 'peak', 'persistence']);
        for (const key of ['ensemble', 'parameter', 'solar']) assert.ok(s.source[key].signature);
        assert.equal(s.source.ensemble.config.scenario, 'ssp585');
        assert.equal(s.source.ensemble.config.referenceStart, 2022);
        assert.equal(s.source.ensemble.config.futureStart, 2042);
        assert.equal(s.source.parameter.config.key, 'ACCESS-CM2|ssp585');
        assert.equal(s.source.parameter.config.year, 2026);
        assert.deepEqual(s.source.solar.config.methods, [0, 1]);
        assert.ok(s.performance.simulationCalls > 0 && s.performance.simulationCalls <= 72);
        assert.ok(s.performance.cacheEntries <= 6);
        assert.equal(await sent(), 1);
        assert.ok(await page.locator('#play').isDisabled());
        const coldTraffic = await traffic();
        assert.ok(coldTraffic.received.some((m) => m.progress));
        benchmarks.push({
          dpr,
          browser: browser.version(),
          wallMs,
          worker: s.performance,
          gpu: s.gl.gpu,
          memory,
        });
        record('staged sources produce all four metrics with bounded buffers and progress', {
          dpr,
          wallMs,
          performance: s.performance,
          memoryPeaks: memory.peaks,
        });
        const panel = await page.locator('#dynamicPriorityPanel').textContent();
        for (const re of [
          /realization/i,
          /observed|observation/i,
          /reference/i,
          /normaliz|percentile/i,
          /tie/i,
          /confidence/i,
          /calibrat/i,
          /threshold/i,
          /Mode\s*10/i,
        ])
          assert.match(panel, re);
        record('provenance, percentile meaning and scientific limits remain explicit', { dpr });
        await page.evaluate(() => {
          window.__monitoringTest.saveGeometry();
          window.__monitoringTest.saveResult();
        });
        const camera = s.camera,
          geometries = s.geometryCount,
          runs = await sent();
        for (const view of views) {
          await page.selectOption('#priorityView', view);
          await idle();
          await page.waitForTimeout(100);
          s = await snap();
          valid(s);
          assert.ok(s.displayedMatches);
          for (const key of ['position', 'target'])
            s.camera[key].forEach((v, i) => near(v, camera[key][i], 1e-8));
          assert.deepEqual(s.camera.view, camera.view);
          assert.equal(s.geometryCount, geometries);
          assert.equal(
            await page.evaluate(() => window.__monitoringTest.geometryUnchanged()),
            true,
          );
          assert.deepEqual(s.gl.actual, s.gl.attributes);
          assert.deepEqual(s.gl.viewport, [0, 0, ...s.gl.actual]);
          assert.equal(s.gl.scissor, false);
          assert.equal(s.sidebar.x, 1050);
          assert.equal(s.sidebar.width, 390);
          assert.ok(s.timeline.y + s.timeline.height <= s.gl.css[1]);
          if (view === 'priority' || view.startsWith('norm'))
            assert.deepEqual(s.scale.slice(0, 2), [0, 1]);
          await page.locator('#priorityStats').scrollIntoViewIfNeeded();
          const bytes = await page.screenshot({ timeout: 60000 }),
            pixels = raster(bytes, s);
          if (dpr === 2 || view === 'priority')
            fs.writeFileSync(path.join(out, `dynamic-${view}-dpr${dpr}.png`), bytes);
          record('actual-pixel dynamic monitoring view ' + view, {
            dpr,
            scale: s.scale,
            raster: pixels,
            gl: s.gl,
          });
        }
        const presets = [
          ['balanced', [0.25, 0.25, 0.25, 0.25]],
          ['exposure', [0.7, 0.1, 0.1, 0.1]],
          ['climate', [0.1, 0.7, 0.1, 0.1]],
          ['calibration', [0.1, 0.1, 0.7, 0.1]],
          ['solar', [0.1, 0.1, 0.1, 0.7]],
        ];
        for (const [preset, expected] of presets) {
          await page.selectOption('#priorityPreset', preset);
          await idle();
          s = await snap();
          valid(s);
          s.composed.weights.forEach((w, i) => near(w, expected[i]));
          assert.equal(await sent(), runs);
          assert.equal(await page.evaluate(() => window.__monitoringTest.resultReused()), true);
          record('exploratory weight preset ' + preset, {
            dpr,
            weights: s.composed.weights,
            mean: s.stats.mean,
            classes: s.composed.classification,
          });
        }
        for (let i = 0; i < 4; i++) await input('priorityWeight' + components[i], [2, 3, 4, 1][i]);
        await idle();
        s = await snap();
        valid(s);
        s.composed.weights.forEach((v, i) => near(v, [0.2, 0.3, 0.4, 0.1][i]));
        for (let one = 0; one < 4; one++) {
          for (let j = 0; j < 4; j++)
            await input('priorityWeight' + components[j], j === one ? 1 : 0);
          await idle();
          s = await snap();
          valid(s);
          s.composed.weights.forEach((v, i) => near(v, i === one ? 1 : 0));
          assert.equal(await sent(), runs);
        }
        record('adjustable weights normalize and one-hot strategies reproduce component scores', {
          dpr,
        });
        for (const k of components) await input('priorityWeight' + k, 0);
        await idle();
        s = await snap();
        assert.ok(s.controlsError);
        assert.equal(await sent(), runs);
        assert.match(
          await page.locator('#priorityWeightNote').textContent(),
          /positive|zero|weight/i,
        );
        await input('priorityWeightE', -1);
        await idle();
        assert.ok((await snap()).controlsError);
        await page.selectOption('#priorityPreset', 'balanced');
        await idle();
        valid(await snap());
        record(
          'all-zero and negative weights are rejected without simulation or missing-data substitution',
          { dpr },
        );
        await input('priorityTopArea', 15);
        await input('priorityElevatedArea', 25);
        await idle();
        s = await snap();
        valid(s);
        assert.equal(await sent(), runs);
        assert.match(await page.locator('#priorityClassNote').textContent(), /actual|target/i);
        await input('priorityTopArea', 90);
        await input('priorityElevatedArea', 20);
        await idle();
        assert.ok((await snap()).controlsError);
        await input('priorityTopArea', 10);
        await input('priorityElevatedArea', 20);
        await idle();
        valid(await snap());
        record(
          'classification uses original area and whole ties with separate actual and target shares',
          { dpr },
        );
        for (const metric of ['mean', 'persistence', 'longest', 'peak']) {
          await page.selectOption('#priorityMetric', metric);
          await idle();
          s = await snap();
          valid(s);
          assert.ok(s.displayedMatches);
          assert.equal(await sent(), runs);
          assert.equal(await page.evaluate(() => window.__monitoringTest.resultReused()), true);
        }
        record('metric, weight and class-only edits reuse fixed source normalization', {
          dpr,
          requests: runs,
        });
        await page.selectOption('#priorityMetric', 'persistence');
        await page.selectOption('#priorityView', 'priority');
        await idle();
        const canvas = await page.locator('#view canvas').boundingBox();
        for (const [x, y] of [
          [0.5, 0.5],
          [0.45, 0.55],
          [0.55, 0.55],
          [0.4, 0.5],
        ]) {
          await page.mouse.click(canvas.x + canvas.width * x, canvas.y + canvas.height * y);
          if ((await snap()).selected >= 0) break;
        }
        assert.ok((await snap()).selected >= 0);
        await idle();
        record('original face picking works on dynamic priority maps', {
          dpr,
          face: (await snap()).selected,
        });
        for (const face of ['27916', '10650']) {
          await page.selectOption('#siteList select', face);
          await idle();
          s = await snap();
          assert.equal(s.selected, +face);
          assert.ok(s.selectedData);
          const f = s.selectedData;
          near(
            Object.values(f.contributions).reduce((a, b) => a + b, 0),
            f.priority,
          );
          for (const k of components) {
            const row = page.locator('tr[data-priority-component="' + k + '"]');
            assert.equal(await row.count(), 1);
            const text = await row.textContent();
            for (const v of [f.raw[k], f.normalized[k], f.weights[k], f.contributions[k]])
              assert.ok(
                text.includes(v.toFixed(6)) || text.includes((v * 100).toFixed(2)),
                `${k} displayedvalue ${v}`,
              );
            const bar = page.locator('#priorityContribution' + k);
            near(+(await bar.getAttribute('data-value')), f.contributions[k]);
            near(+(await bar.getAttribute('width')), f.contributions[k] * 210, 1e-5);
          }
          assert.equal(await page.locator('#moistureChart').getAttribute('role'), 'img');
          const faceText = await page.locator('#faceInfo').textContent();
          for (const re of [/Original face ID/, /Orientation/, /Face area/])
            assert.match(faceText, re);
          const selectedText = faceText + (await page.locator('#historyStats').textContent());
          for (const re of [/priority/i, /threshold/i, /interaction/i])
            assert.match(selectedText, re);
          assert.equal(await sent(), runs);
        }
        await page.setViewportSize({ width: 900, height: 1000 });
        await page.waitForTimeout(250);
        const table300 = await page.locator('#historyStats').evaluate((e) => {
          const a = document.querySelector('aside'),
            r = a.getBoundingClientRect(),
            s = getComputedStyle(a),
            edge = r.right - parseFloat(s.paddingRight);
          return {
            clientWidth: e.clientWidth,
            scrollWidth: e.scrollWidth,
            tableRight: e.getBoundingClientRect().right,
            innerEdge: edge,
            maxCellRight: Math.max(
              ...Array.from(e.querySelectorAll('td'), (c) => c.getBoundingClientRect().right),
            ),
          };
        });
        assert.ok(
          table300.maxCellRight <= table300.innerEdge + 1,
          'selected-face table clips at300px',
        );
        assert.ok(table300.scrollWidth <= table300.clientWidth + 1);
        record('selected-face table measured at 300px sidebar', { dpr, ...table300 });
        await page.setViewportSize({ width: 1440, height: 1000 });
        await page.waitForTimeout(250);
        await page.locator('#reset').click();
        await page.locator('#moistureChart').scrollIntoViewIfNeeded();
        await page.screenshot({
          path: path.join(out, `dynamic-contributions-sites-dpr${dpr}.png`),
          timeout: 60000,
        });
        record(
          'both primary monitoring sites show actual raw normalized weighted contributions and context',
          { dpr, face: s.selected, selected: s.selectedData },
        );
        for (const [width, height, side] of [
          [1280, 800, 340],
          [1000, 700, 340],
          [900, 700, 300],
          [768, 800, 300],
          [767, 800, 767],
        ]) {
          await page.setViewportSize({ width, height });
          await page.evaluate(() => window.scrollTo(0, 0));
          await page.waitForTimeout(250);
          s = await snap();
          assert.deepEqual(s.gl.actual, s.gl.attributes);
          assert.deepEqual(s.gl.viewport, [0, 0, ...s.gl.actual]);
          near(s.sidebar.width, side);
          if (width >= 768) {
            near(s.sidebar.x, width - side);
            near(s.sidebar.height, height);
          } else {
            near(s.sidebar.x, 0);
            assert.ok(s.sidebar.y >= s.gl.css[1]);
          }
          if (width === 900 || width === 768) {
            const measured = await page.locator('#historyStats').evaluate((e) => {
              const a = document.querySelector('aside'),
                r = a.getBoundingClientRect(),
                s = getComputedStyle(a),
                edge = r.right - parseFloat(s.paddingRight),
                table = e.getBoundingClientRect();
              return {
                width: e.clientWidth,
                scrollWidth: e.scrollWidth,
                tableRight: table.right,
                innerEdge: edge,
                maxCellRight: Math.max(
                  ...Array.from(e.querySelectorAll('td'), (c) => c.getBoundingClientRect().right),
                ),
              };
            });
            assert.ok(
              measured.maxCellRight <= measured.innerEdge + 1,
              'selected-face table clips afterresize',
            );
            assert.ok(measured.scrollWidth <= measured.width + 1);
            record('300px sidebar contribution table actual dimensions', {
              dpr,
              viewportWidth: width,
              ...measured,
            });
          }
          raster(await page.screenshot({ timeout: 60000 }), s);
        }
        await page.setViewportSize({ width: 1440, height: 1000 });
        await page.waitForTimeout(250);
        record('responsive dynamic monitoring scene stays correctly rendered', { dpr });
        // Identical source signatures reuse completed bounded source analyses.
        s = await run();
        valid(s);
        assert.equal(s.performance.simulationCalls, 0);
        assert.equal(s.performance.recurrenceRuns, 0);
        assert.ok(Object.values(s.performance.sourceReuse).every(Boolean));
        record('compatible complete sources are safely reused with zero simulations', {
          dpr,
          performance: s.performance,
        });
        // Representative inputs change P/S while the compatible ensemble stays cached.
        await page.selectOption('#priorityModel', 'MRI-ESM2-0');
        await input('priorityYear', 2028);
        await idle();
        s = await run();
        valid(s);
        assert.equal(s.config.model, 'MRI-ESM2-0');
        assert.equal(s.config.year, 2028);
        assert.equal(s.config.method, 1);
        assert.equal(s.performance.stageCalls.ensemble, 0);
        assert.ok(s.performance.stageCalls.parameter > 0);
        record('representative model and leap year changes reuse the compatible climate ensemble', {
          dpr,
          config: s.config,
          performance: s.performance,
        });
        const count = (await traffic()).received.filter((m) => m.progress).length;
        await page.selectOption('#priorityScenario', 'ssp245');
        await page.click('#priorityRun');
        await page.waitForFunction(
          (n) => window.__monitoringTraffic.received.filter((m) => m.progress).length > n,
          count,
          { timeout: 90000 },
        );
        await page.click('#priorityCancel');
        await idle();
        assert.equal((await snap()).active, false);
        record('staged monitoring computation can be cancelled', { dpr });
        const before = (await traffic()).received.filter((m) => m.progress).length;
        await page.click('#priorityRun');
        await page.waitForFunction(
          (n) => window.__monitoringTraffic.received.filter((m) => m.progress).length > n,
          before,
          { timeout: 90000 },
        );
        await input('priorityYear', 2029);
        await idle();
        assert.equal((await snap()).active, false);
        assert.ok((await traffic()).sent.some((m) => m.type === 'monitoringCancel'));
        record('changed monitoring configuration cancels or rejects stale sources', { dpr });
        // Legacy comparisons and imported fixed priority retain their own meaning.
        if ((await page.locator('#temporalPanel').getAttribute('open')) === null)
          await page.locator('#temporalPanel > summary').click();
        await page.selectOption('#comparisonMode', 'temporal');
        await page.click('#runComparison');
        await idle();
        let old = (await snap()).stats;
        near(old.referenceMean, 0.2524214917915507);
        near(old.comparisonMean, 0.24692502809488137);
        await page.selectOption('#comparisonMode', 'scenario');
        await page.click('#runComparison');
        await idle();
        old = (await snap()).stats;
        near(old.referenceMean, 0.27342207521562323);
        near(old.comparisonMean, 0.24692502809488137);
        if (dpr === 1) {
          await page.selectOption('#comparisonMode', 'ensemble');
          await page.click('#runComparison');
          await idle();
          old = (await snap()).stats;
          near(old.referenceMean, 0.24493765053064695);
          near(old.comparisonMean, 0.23471318703914085);
          assert.ok(await page.locator('#ensembleSeries0').isVisible());
          record('V6.3 ensemble and its annual chart restore after dynamic priority', { dpr });
        }
        await page.click('#exitComparison');
        if ((await page.locator('#sensitivityPanel').getAttribute('open')) === null)
          await page.locator('#sensitivityPanel > summary').click();
        await page.click('#sensitivityRun');
        await idle();
        const legacySensitivity = (await snap()).legacyParameterPersistence;
        near(legacySensitivity, 22.575614443280845);
        await page.click('#sensitivityReturn');
        if (dpr === 1) {
          await page.selectOption('#priorityScenario', 'ssp585');
          await page.selectOption('#priorityModel', 'ACCESS-CM2');
          await input('priorityYear', 2046);
          await page.selectOption('#prioritySolar', '1');
          await idle();
          s = await run();
          valid(s);
          assert.equal(s.performance.stageCalls.ensemble, 0);
          assert.equal(s.performance.stageCalls.parameter, 0);
          assert.ok(s.performance.stageCalls.solar <= 1);
          assert.ok(s.performance.sourceReuse.ensemble && s.performance.sourceReuse.parameter);
          assert.equal(s.source.parameter.config.year, 2046);
          record('compatible standalone ensemble and sensitivity sources are harvested safely', {
            dpr,
            performance: s.performance,
            sources: s.source,
          });
          await page.click('#priorityReturn');
        }
        await page.selectOption('#metric', '0');
        await idle();
        assert.ok(await page.locator('#play').isEnabled());
        assert.equal(await page.locator('#moistureChart').getAttribute('role'), 'slider');
        await page.selectOption('#speed', '10');
        const day = (await snap()).day;
        await page.click('#play');
        await page.waitForTimeout(600);
        await page.click('#pause');
        await idle();
        assert.ok((await snap()).day > day);
        await page.selectOption('#metric', 'priority');
        await idle();
        assert.match(await page.locator('#mean').textContent(), /37\.512/);
        assert.equal((await snap()).canvases, 1);
        record(
          'legacy temporal scenario parameter daily playback and imported priority survive dynamic monitoring',
          { dpr },
        );
      } finally {
        if (stopMemory) await stopMemory().catch(() => {});
        await context.close();
      }
    }
  } finally {
    await browser.close();
    fs.writeFileSync(
      path.join(out, 'dynamic-monitoring-browser-results.json'),
      JSON.stringify({ records, errors, benchmarks }, null, 2),
    );
  }
  assert.deepEqual(errors, []);
  record('no uncaught browser errors');
  fs.writeFileSync(
    path.join(out, 'dynamic-monitoring-browser-results.json'),
    JSON.stringify({ records, errors, benchmarks }, null, 2),
  );
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
