// V6.3 integration checks; Playwright/pngjs are test-only external dependencies.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { PNG } = require(process.env.PNG_MODULE || 'pngjs');
const base = process.env.BASE_URL || 'http://127.0.0.1:8765/avery-climate-memory/';
const out = process.env.V63_OUTPUT || path.join(__dirname, '../validation/v6.3');
fs.mkdirSync(out, { recursive: true });
const records = [],
  errors = [],
  benchmarks = [];
const near = (a, b, t = 1e-9) => assert.ok(Math.abs(a - b) <= t, `${a} vs ${b}`);
const record = (name, detail) => {
  records.push({ name, detail });
  console.log('PASS', name, JSON.stringify(detail || ''));
};
function diagnostics() {
  let positionBuffer, savedPosition, savedResult;
  const snapshot = () => {
    const t = temporal.result,
      metric = $('comparisonMetric').value,
      m = t?.metrics?.[metric],
      q = t?.q,
      gl = renderer.getContext(),
      r = host.getBoundingClientRect(),
      a = document.querySelector('aside').getBoundingClientRect(),
      timeline = document.querySelector('.timeline').getBoundingClientRect();
    let manual = null,
      annual = null,
      agreement = null;
    if (m) {
      const area = data.geometry.face_areas,
        total = area.reduce((s, v) => s + v, 0);
      manual = Object.fromEntries(
        [
          'reference',
          'comparison',
          'difference',
          'spread',
          'referenceVariability',
          'comparisonVariability',
        ].map((key) => [key, m[key].reduce((s, v, i) => s + v * area[i], 0) / total]),
      );
      agreement = Array.from(
        { length: data.metadata.face_count },
        (_, i) => m.increasing[i] + m.decreasing[i] + m.unchanged[i],
      ).every((v) => v === 3);
      if (selected >= 0)
        annual = Array.from({ length: 3 }, (_, model) =>
          Array.from(
            { length: 20 },
            (_, year) =>
              t.annual[metric][(model * 20 + year) * data.metadata.face_count + selected],
          ),
        );
    }
    return {
      loaded: !!data,
      busy,
      active: temporal.active,
      pending: !!temporal.want || !!temporal.historyWant || !!temporal.request,
      queued: !!queuedRun || !!historyWant || !!historyRequest,
      shownMode,
      selected,
      playing,
      day: +$('day').value,
      config: q,
      metric,
      type: t?.type,
      stats: m?.stats || t?.stats,
      performance: t?.performance,
      models: t?.models,
      years: t?.years,
      manual,
      agreement,
      annual,
      allFour: t?.metrics ? Object.keys(t.metrics) : null,
      displayedMatches: !!m && values.every((v, i) => v === m[$('comparisonView').value][i]),
      lengths: m
        ? [m.reference.length, m.comparison.length, m.difference.length, m.spread.length]
        : null,
      annualBytes: t?.annual ? Object.values(t.annual).reduce((s, a) => s + a.byteLength, 0) : null,
      selectedMetrics:
        m && selected >= 0
          ? Object.fromEntries(
              [
                'reference',
                'comparison',
                'difference',
                'spread',
                'referenceVariability',
                'comparisonVariability',
                'agreement',
                'increasing',
                'decreasing',
                'unchanged',
              ].map((key) => [key, m[key][selected]]),
            )
          : null,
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
      timeline: {
        x: timeline.x,
        y: timeline.y,
        width: timeline.width,
        height: timeline.height,
      },
      canvases: document.querySelectorAll('canvas').length,
      geometryCount: renderer.info.memory.geometries,
    };
  };
  window.__ensembleTest = {
    snapshot,
    saveGeometry() {
      positionBuffer = mesh.geometry.attributes.position.array;
      savedPosition = Float32Array.from(positionBuffer);
    },
    geometryUnchanged() {
      const a = mesh.geometry.attributes.position.array;
      return a === positionBuffer && savedPosition.every((v, i) => v === a[i]);
    },
    saveResult() {
      savedResult = temporal.result;
    },
    resultReused() {
      const t = temporal.result;
      return !!savedResult && t.annual === savedResult.annual && t.metrics === savedResult.metrics;
    },
  };
}

function raster(bytes, s) {
  const png = PNG.sync.read(bytes),
    scale = png.width / 1440,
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
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
        colored++;
      }
    }
  const box = [
    left / width,
    top / (s.gl.css[1] * scale),
    (right + 1) / width,
    (bottom + 1) / (s.gl.css[1] * scale),
  ];
  assert.ok(colored > width * height * 0.03, 'actual raster contains too little building');
  assert.ok(box[0] > 0.05 && box[2] < 0.95, 'actual building cropped horizontally');
  assert.ok(box[2] > 0.6 && box[3] > 0.55, 'actual scene is confined to an upper-left quarter');
  assert.ok(Math.abs((box[0] + box[2]) / 2 - 0.5) < 0.15, 'actual building is off center');
  return { png: [png.width, png.height], box, colored };
}

// Read actual V8 heap and ArrayBuffer backing storage through CDP. These values
// are process-target measurements, not a claim about total browser/GPU memory.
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
      try {
        const page = await context.newPage(),
          spatial = [];
        page.on('pageerror', (e) => errors.push(e.message));
        page.on('response', (r) => {
          if (r.url().endsWith('avery_spatial_data.json')) spatial.push(r.status());
        });
        await page.addInitScript(() => {
          window.__ensembleTraffic = { sent: [], received: [] };
          const Original = Worker;
          window.Worker = class extends Original {
            constructor(...args) {
              super(...args);
              this.addEventListener('message', (e) => {
                const m = e.data;
                window.__ensembleTraffic.received.push({
                  id: m.id,
                  type: m.type,
                  progress: m.progress,
                  completed: m.completed,
                  total: m.total,
                  aggregatedPeriods: m.aggregatedPeriods,
                  cancelled: m.cancelled,
                  at: performance.now(),
                });
              });
            }
            postMessage(m, ...rest) {
              window.__ensembleTraffic.sent.push({
                id: m.id,
                type: m.type,
                scenario: m.scenario,
                at: performance.now(),
              });
              return super.postMessage(m, ...rest);
            }
          };
        });
        await page.route(base, (route) => {
          const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8'),
            i = html.lastIndexOf('})();');
          assert.ok(i > 0);
          return route.fulfill({
            contentType: 'text/html',
            body: html.slice(0, i) + `(${diagnostics.toString()})();` + html.slice(i),
          });
        });
        await page.goto(base, {
          waitUntil: 'domcontentloaded',
          timeout: 90000,
        });
        const snap = () => page.evaluate(() => window.__ensembleTest.snapshot());
        const idle = () =>
          page.waitForFunction(
            () => {
              const s = window.__ensembleTest?.snapshot();
              return s?.loaded && !s.busy && !s.pending && !s.queued;
            },
            null,
            { timeout: 360000 },
          );
        const sent = () =>
          page.evaluate(
            () => window.__ensembleTraffic.sent.filter((m) => m.type === 'ensemble').length,
          );
        const input = (id, value) =>
          page.locator('#' + id).evaluate((e, v) => {
            e.value = String(v);
            e.dispatchEvent(new Event('input', { bubbles: true }));
          }, value);
        await idle();
        assert.deepEqual(spatial, [200]);
        await page.locator('#temporalPanel > summary').click();
        await page.selectOption('#comparisonMode', 'ensemble');
        await idle();
        assert.equal(await page.locator('#ensembleReferenceStart').inputValue(), '2022');
        assert.equal(await page.locator('#ensembleFutureStart').inputValue(), '2042');
        assert.equal(await page.locator('#ensembleReferenceStart option').count(), 21);
        assert.equal(await page.locator('#ensembleFutureStart option').count(), 21);
        assert.equal(await page.locator('#ensembleScenario').inputValue(), 'ssp585');
        assert.ok(await page.locator('#comparisonModel').isHidden());
        assert.ok(await page.locator('#comparisonScenario').isHidden());
        assert.ok(await page.locator('#scenarioYear').isHidden());
        assert.ok(await page.locator('#referenceYear').isHidden());
        assert.ok(await page.locator('#comparisonMode option[value="model"]').isDisabled());
        assert.equal(await page.locator('#runComparison').count(), 1);
        assert.equal(await page.locator('#comparisonStats').count(), 1);
        record('unified multi-year controls and complete default periods', {
          dpr,
        });
        const stopMemory = await memoryMonitor(browser, context, page),
          started = performance.now();
        await page.click('#runComparison');
        await page.waitForFunction(
          () => window.__ensembleTraffic.received.some((m) => m.progress),
          null,
          { timeout: 90000 },
        );
        assert.ok(await page.locator('#play').isDisabled());
        const progress = await page.locator('#comparisonStatus').textContent();
        // Rendering and camera controls stay interactive while the worker runs.
        await page.locator('#view canvas').hover({ position: { x: 300, y: 200 } });
        await idle();
        const elapsedMs = performance.now() - started;
        const memory = await stopMemory();
        let s = await snap();
        assert.equal(s.type, 'ensemble');
        assert.equal(s.config.comparisonMode, 'ensemble');
        assert.equal(s.config.scenario, 'ssp585');
        assert.equal(s.config.referenceStart, 2022);
        assert.equal(s.config.futureStart, 2042);
        assert.deepEqual(s.allFour.sort(), ['longest', 'mean', 'peak', 'persistence']);
        assert.deepEqual(s.lengths, [29468, 29468, 29468, 29468]);
        assert.equal(s.annualBytes, 56578560);
        assert.equal(s.agreement, true);
        assert.equal(s.performance.simulationCalls, 60);
        assert.ok(s.performance.cacheEntries <= 6);
        assert.equal(s.performance.historyEntries, 0);
        assert.equal(s.performance.aggregatedPeriods, 6);
        near(s.stats.referenceMean, s.manual.reference);
        near(s.stats.comparisonMean, s.manual.comparison);
        near(s.stats.signedMean, s.manual.difference);
        near(s.stats.spreadMean, s.manual.spread);
        near(s.stats.referenceVariabilityMean, s.manual.referenceVariability);
        near(s.stats.comparisonVariabilityMean, s.manual.comparisonVariability);
        const traffic = await page.evaluate(() => window.__ensembleTraffic);
        assert.ok(traffic.received.filter((m) => m.progress).length >= 60);
        const annualProgress = traffic.received.filter((m) => Number.isInteger(m.completed));
        assert.equal(annualProgress.length, 60);
        annualProgress.forEach((m, i) => {
          assert.equal(m.completed, i + 1);
          assert.equal(m.total, 60);
          assert.equal(m.aggregatedPeriods, Math.floor(m.completed / 10));
        });
        benchmarks.push({
          dpr,
          browser: browser.version(),
          wallMs: elapsedMs,
          worker: s.performance,
          gpu: s.gl.gpu,
          memory,
        });
        record('60 annual runs compute four metrics with progress and bounded memory', {
          dpr,
          wallMs: elapsedMs,
          worker: s.performance,
          progress,
          memoryPeaks: memory.peaks,
        });
        const text = await page.locator('#temporalPanel').textContent();
        for (const expression of [
          /2022/,
          /2031/,
          /2042/,
          /2051/,
          /normaliz/i,
          /own/i,
          /confidence/i,
          /probability/i,
          /interannual/i,
          /model/i,
          /warm.up/i,
        ])
          assert.match(text, expression);
        assert.equal(s.canvases, 1);
        record('period, normalization and descriptive uncertainty limitations disclosed', {
          dpr,
          stats: s.stats,
        });
        await page.evaluate(() => {
          window.__ensembleTest.saveGeometry();
          window.__ensembleTest.saveResult();
        });
        const camera = s.camera,
          geometryCount = s.geometryCount,
          annualRuns = await sent();
        for (const view of [
          'reference',
          'comparison',
          'difference',
          'spread',
          'referenceVariability',
          'comparisonVariability',
          'agreement',
        ]) {
          await page.selectOption('#comparisonView', view);
          await idle();
          await page.waitForTimeout(150);
          s = await snap();
          assert.ok(s.displayedMatches, 'wrong ensemble face map');
          for (const key of ['position', 'target'])
            s.camera[key].forEach((v, i) => near(v, camera[key][i], 1e-8));
          assert.deepEqual(s.camera.view, camera.view);
          assert.equal(s.geometryCount, geometryCount);
          assert.equal(await page.evaluate(() => window.__ensembleTest.geometryUnchanged()), true);
          assert.deepEqual(s.gl.actual, s.gl.attributes);
          assert.deepEqual(s.gl.viewport, [0, 0, ...s.gl.actual]);
          assert.equal(s.gl.scissor, false);
          assert.equal(s.sidebar.x, 1050);
          assert.equal(s.sidebar.width, 390);
          assert.equal(s.sidebar.height, 1000);
          assert.ok(s.timeline.y + s.timeline.height <= s.gl.css[1]);
          if (view === 'difference') assert.equal(s.scale[0], -s.scale[1]);
          else assert.ok(s.scale[0] >= 0);
          await page.locator('#comparisonStats').scrollIntoViewIfNeeded();
          const bytes = await page.screenshot();
          const pixels = raster(bytes, s);
          if (dpr === 2 || view === 'difference')
            fs.writeFileSync(path.join(out, `ensemble-${view}-dpr${dpr}.png`), bytes);
          record('actual-pixel ensemble map ' + view, {
            dpr,
            scale: s.scale,
            gl: s.gl,
            raster: pixels,
          });
        }
        for (const metric of ['mean', 'persistence', 'longest', 'peak']) {
          await page.selectOption('#comparisonMetric', metric);
          await idle();
          s = await snap();
          assert.equal(s.metric, metric);
          assert.equal(s.active, true);
          assert.equal(await page.evaluate(() => window.__ensembleTest.resultReused()), true);
          assert.equal(await sent(), annualRuns);
          near(s.stats.signedMean, s.manual.difference);
          const identity = await page.locator('#comparisonContext').textContent();
          for (const token of [
            '2022',
            '2031',
            '2042',
            '2051',
            'ACCESS-CM2',
            'MRI-ESM2-0',
            'MIROC6',
            '0.15',
            '0.20',
            '0.40',
          ])
            assert.ok(identity.includes(token), 'missing context ' + token);
          if (metric === 'longest' || metric === 'peak')
            assert.match(
              await page.locator('#temporalPanel').textContent(),
              /means? of annual.*maxima/i,
            );
        }
        record('all four metrics reuse the same 60 recurrence outputs', {
          dpr,
          ensembleRequests: annualRuns,
        });
        await page.selectOption('#comparisonMetric', 'mean');
        await page.selectOption('#comparisonView', 'difference');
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
        record('original face picking remains active on ensemble maps', {
          dpr,
          face: (await snap()).selected,
        });
        for (const face of ['27916', '10650']) {
          await page.selectOption('#siteList select', face);
          await idle();
          s = await snap();
          assert.equal(s.selected, +face);
          assert.equal(s.annual.length, 3);
          s.annual.forEach((a) => assert.equal(a.length, 20));
          const historyText = await page.locator('#historyStats').textContent();
          for (const model of ['ACCESS-CM2', 'MRI-ESM2-0', 'MIROC6'])
            assert.ok((await page.locator('#historyContext').textContent()).includes(model));
          for (const annual of s.annual.flat())
            assert.ok(
              historyText.includes(annual.toFixed(6)),
              'missing actual annual metric ' + annual,
            );
          for (let model = 0; model < 3; model++) {
            const d = await page.locator('#ensembleSeries' + model).getAttribute('d');
            assert.equal((d.match(/M/g) || []).length, 2, 'chart bridges uncomputed years');
            assert.equal((d.match(/L/g) || []).length, 18);
            const points = [...d.matchAll(/[ML]([\d.-]+)[ ,]([\d.-]+)/g)];
            assert.equal(points.length, 20);
            points.forEach((point, year) => {
              near(+point[1], 30 + Math.floor(year / 10) * 167 + ((year % 10) / 9) * 132, 0.0051);
              near(+point[2], 120 - s.annual[model][year] * 94, 0.0051);
            });
          }
          assert.equal(
            s.selectedMetrics.increasing +
              s.selectedMetrics.decreasing +
              s.selectedMetrics.unchanged,
            3,
          );
          const faceText = await page.locator('#faceInfo').textContent();
          assert.match(faceText, /Original face ID/);
          assert.ok(faceText.includes(face));
        }
        await page.locator('#reset').click();
        await page.locator('#moistureChart').scrollIntoViewIfNeeded();
        await page.screenshot({
          path: path.join(out, `ensemble-annual-history-dpr${dpr}.png`),
        });
        assert.equal(await sent(), annualRuns);
        record('both monitoring sites display actual segmented three-model annual histories', {
          dpr,
          face: s.selected,
          annual: s.annual,
          selected: s.selectedMetrics,
        });
        // A new annual job must yield often enough for cancellation/stale rejection.
        await page.selectOption('#ensembleScenario', 'ssp245');
        await page.click('#runComparison');
        await page.waitForFunction(
          (n) => window.__ensembleTraffic.received.filter((m) => m.progress).length > n,
          traffic.received.filter((m) => m.progress).length,
          { timeout: 90000 },
        );
        await page.selectOption('#ensembleReferenceStart', '2023');
        await idle();
        assert.equal((await snap()).active, false);
        assert.ok(await page.locator('#comparisonResults').isHidden());
        const cancelTraffic = await page.evaluate(() => window.__ensembleTraffic);
        assert.ok(cancelTraffic.sent.some((m) => m.type === 'ensembleCancel'));
        record('editing a running ensemble cancels or rejects its stale results', {
          dpr,
          sent: cancelTraffic.sent.filter((m) => m.type.startsWith('ensemble')),
        });
        await page.selectOption('#comparisonMode', 'temporal');
        await page.click('#runComparison');
        await idle();
        const temporalStats = (await snap()).stats;
        near(temporalStats.referenceMean, 0.2524214917915507);
        near(temporalStats.comparisonMean, 0.24692502809488137);
        await page.selectOption('#comparisonMode', 'scenario');
        await page.click('#runComparison');
        await idle();
        const scenarioStats = (await snap()).stats;
        near(scenarioStats.referenceMean, 0.27342207521562323);
        near(scenarioStats.comparisonMean, 0.24692502809488137);
        record('V6.1 and V6.2 retain exact numerical behavior after ensemble work', {
          dpr,
          temporalStats,
          scenarioStats,
        });
        await page.click('#exitComparison');
        await idle();
        // The original dynamic and imported modes remain usable after ensemble work.
        await page.selectOption('#metric', '0');
        await idle();
        assert.ok(await page.locator('#play').isEnabled());
        assert.ok(await page.locator('#moisturePath').isVisible());
        await page.selectOption('#speed', '10');
        const day = (await snap()).day;
        await page.click('#play');
        await page.waitForTimeout(650);
        await page.click('#pause');
        await idle();
        assert.ok((await snap()).day > day);
        await page.selectOption('#metric', 'priority');
        await idle();
        assert.match(await page.locator('#mean').textContent(), /37\.512/);
        assert.equal((await snap()).canvases, 1);
        record('daily playback/history and unchanged imported priority survive ensemble work', {
          dpr,
        });
      } finally {
        await context.close();
      }
    }
    assert.deepEqual(errors, []);
    record('no uncaught browser errors');
  } finally {
    await browser.close();
    fs.writeFileSync(
      path.join(out, 'ensemble-browser-results.json'),
      JSON.stringify({ records, errors, benchmarks }, null, 2),
    );
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
