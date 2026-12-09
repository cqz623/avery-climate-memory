// V7.1 integration checks. Playwright/pngjs remain test-only external dependencies.
const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { PNG } = require(process.env.PNG_MODULE || 'pngjs');
const base = process.env.BASE_URL || 'http://127.0.0.1:8765/avery-climate-memory/';
const out = process.env.V71_OUTPUT || path.join(__dirname, '../validation/v7.1');
fs.mkdirSync(out, { recursive: true });
const records = [],
  errors = [],
  benchmarks = [];
const near = (a, b, t = 1e-10) => assert.ok(Math.abs(a - b) <= t, `${a} vs ${b}`);
const record = (name, detail) => {
  records.push({ name, detail });
  console.log('PASS', name, JSON.stringify(detail || ''));
};
const views = [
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
function diagnostics() {
  let savedPosition, savedPositions, savedResult;
  const snapshot = () => {
    const t = temporal.result,
      q = t?.q,
      metric = $('sensitivityMetric').value,
      m = t?.metrics?.[metric],
      sensitive = q?.analysis === 'sensitivity';
    const gl = renderer.getContext(),
      r = host.getBoundingClientRect(),
      a = document.querySelector('aside').getBoundingClientRect(),
      timeline = document.querySelector('.timeline').getBoundingClientRect();
    let manual = null,
      derivedMatches = null,
      selectedAnnual = null,
      selectedEvents = null;
    if (sensitive && m) {
      const n = data.metadata.face_count,
        areas = data.geometry.face_areas,
        total = areas.reduce((s, v) => s + v, 0),
        raw = t.annual[metric];
      const sums = Object.fromEntries(
        [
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
        ].map((k) => [k, 0]),
      );
      derivedMatches = true;
      for (let face = 0; face < n; face++) {
        const cell = (slot) => raw[slot * n + face],
          baseline = cell(4),
          factor = Array.from({ length: 9 }, (_, j) => cell(j)),
          minimum = Math.min(...factor),
          maximum = Math.max(...factor);
        const expected = {
          baseline,
          alphaLower: cell(1) - baseline,
          alphaUpper: cell(7) - baseline,
          betaLower: cell(3) - baseline,
          betaUpper: cell(5) - baseline,
          minimum,
          maximum,
          range: maximum - minimum,
          interaction: cell(8) - cell(6) - (cell(2) - cell(0)),
          thresholdLower: cell(9) - baseline,
          thresholdUpper: cell(10) - baseline,
        };
        for (const key of Object.keys(sums)) {
          sums[key] += expected[key] * areas[face];
          if (m[key][face] !== expected[key]) derivedMatches = false;
        }
      }
      manual = Object.fromEntries(Object.entries(sums).map(([k, v]) => [k + 'Mean', v / total]));
      if (selected >= 0) {
        selectedAnnual = Array.from({ length: 11 }, (_, i) => raw[i * n + selected]);
        selectedEvents = Array.from({ length: 11 }, (_, i) => t.events[i * n + selected]);
      }
    }
    return {
      loaded: !!data,
      busy,
      active: sensitivity.active,
      pending: !!temporal.want || !!temporal.historyWant || !!temporal.request,
      queued: !!queuedRun || !!historyWant || !!historyRequest,
      shownMode,
      selected,
      playing,
      day: +$('day').value,
      viewport: [innerWidth, innerHeight],
      config: q,
      type: t?.type,
      metric,
      allFour: sensitive ? Object.keys(t.metrics) : null,
      stats: sensitive ? m?.stats : t?.stats,
      performance: sensitive ? t.performance : null,
      derivedMatches,
      manual,
      selectedAnnual,
      selectedEvents,
      experiments: sensitive ? t.experiments : null,
      eventsLength: sensitive ? t.events.length : null,
      annualLengths: sensitive ? Object.values(t.annual).map((a) => a.length) : null,
      displayedMatches: sensitive
        ? values.every((v, i) => v === m[$('sensitivityView').value][i])
        : null,
      thresholdIndependent:
        sensitive && ['mean', 'peak'].includes(metric)
          ? m.thresholdLower.every((v) => v === 0) && m.thresholdUpper.every((v) => v === 0)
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
      timeline: { x: timeline.x, y: timeline.y, width: timeline.width, height: timeline.height },
      canvases: document.querySelectorAll('canvas').length,
      geometryCount: renderer.info.memory.geometries,
    };
  };
  window.__sensitivityTest = {
    snapshot,
    saveGeometry() {
      savedPosition = mesh.geometry.attributes.position.array;
      savedPositions = Float32Array.from(savedPosition);
    },
    geometryUnchanged() {
      const a = mesh.geometry.attributes.position.array;
      return a === savedPosition && savedPositions.every((v, i) => v === a[i]);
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
        page.on('pageerror', (e) => errors.push(e.message));
        page.on('response', (r) => {
          if (r.url().endsWith('avery_spatial_data.json')) spatial.push(r.status());
        });
        await page.addInitScript(() => {
          window.__sensitivityTraffic = { sent: [], received: [] };
          const Original = Worker;
          window.Worker = class extends Original {
            constructor(...args) {
              super(...args);
              this.addEventListener('message', (e) => {
                const m = e.data;
                window.__sensitivityTraffic.received.push({
                  id: m.id,
                  type: m.type,
                  progress: m.progress,
                  completed: m.completed,
                  total: m.total,
                  cancelled: m.cancelled,
                  at: performance.now(),
                });
              });
            }
            postMessage(m, ...rest) {
              window.__sensitivityTraffic.sent.push({
                id: m.id,
                type: m.type,
                key: m.key,
                year: m.year,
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
        await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 90000 });
        const snap = () => page.evaluate(() => window.__sensitivityTest.snapshot());
        const idle = () =>
          page.waitForFunction(
            () => {
              const s = window.__sensitivityTest?.snapshot();
              return s?.loaded && !s.busy && !s.pending && !s.queued;
            },
            null,
            { timeout: 180000 },
          );
        const sent = () =>
          page.evaluate(
            () => window.__sensitivityTraffic.sent.filter((m) => m.type === 'sensitivity').length,
          );
        const input = (id, v) =>
          page.locator('#' + id).evaluate((e, v) => {
            e.value = String(v);
            e.dispatchEvent(new Event('input', { bubbles: true }));
          }, v);
        const compare = async () => {
          await page.click('#sensitivityRun');
          await idle();
          assert.equal((await snap()).active, true);
        };
        await idle();
        assert.deepEqual(spatial, [200]);
        await page.locator('#sensitivityPanel > summary').click();
        assert.match(
          await page.locator('#sensitivityPanel > summary').textContent(),
          /Parameter sensitivity.*V7\.1/i,
        );
        for (const [id, value] of [
          ['model', 'ACCESS-CM2'],
          ['scenario', 'ssp585'],
          ['year', '2046'],
          ['solar', '1'],
        ])
          assert.equal(await page.locator('#' + id).inputValue(), value);
        assert.equal(await page.locator('#sensitivityMetric option').count(), 4);
        assert.equal(await page.locator('#sensitivityView option').count(), 11);
        assert.equal(await page.locator('canvas').count(), 1);
        assert.equal(await page.locator('#sensitivityPanel').count(), 1);
        record('one sensitivity panel reuses existing viewer and climate settings', { dpr });
        stopMemory = await memoryMonitor(browser, context, page);
        const started = performance.now();
        await page.click('#sensitivityRun');
        await page.waitForFunction(
          () => window.__sensitivityTraffic.received.some((m) => m.progress && m.total === 11),
          null,
          { timeout: 90000 },
        );
        await page.selectOption('#sensitivityMetric', 'peak');
        await page.selectOption('#sensitivityMetric', 'mean');
        await idle();
        const wallMs = performance.now() - started,
          memory = await stopMemory();
        stopMemory = null;
        let s = await snap();
        assert.equal(s.type, 'sensitivity');
        assert.equal(s.config.analysis, 'sensitivity');
        assert.equal(s.config.key, 'ACCESS-CM2|ssp585');
        assert.equal(s.config.year, 2046);
        assert.equal(s.config.method, 1);
        assert.deepEqual(s.allFour.sort(), ['longest', 'mean', 'peak', 'persistence']);
        assert.deepEqual(s.annualLengths, [324148, 324148, 324148, 324148]);
        assert.equal(s.eventsLength, 324148);
        assert.equal(s.experiments.length, 11);
        assert.equal(s.performance.simulationCalls, 11);
        assert.equal(s.performance.historyEntries, 0);
        assert.ok(s.performance.cacheEntries <= 6);
        assert.ok(s.derivedMatches);
        for (const key of Object.keys(s.manual)) near(s.stats[key], s.manual[key]);
        const firstTraffic = await page.evaluate(() => window.__sensitivityTraffic),
          firstRequest = firstTraffic.sent.find((m) => m.type === 'sensitivity');
        const progress = firstTraffic.received.filter(
          (m) => m.id === firstRequest.id && Number.isInteger(m.completed),
        );
        assert.equal(progress.length, 11);
        progress.forEach((m, i) => {
          assert.equal(m.completed, i + 1);
          assert.equal(m.total, 11);
        });
        assert.equal(await sent(), 1);
        assert.ok(await page.locator('#play').isDisabled());
        benchmarks.push({
          dpr,
          browser: browser.version(),
          wallMs,
          worker: s.performance,
          gpu: s.gl.gpu,
          memory,
        });
        record(
          'eleven original simulations yield all metrics with progress and pending metric reuse',
          { dpr, wallMs, worker: s.performance, memoryPeaks: memory.peaks },
        );
        const panelText = await page.locator('#sensitivityPanel').textContent();
        for (const pattern of [
          /0\.10/,
          /0\.15/,
          /0\.20/,
          /0\.25/,
          /0\.30/,
          /0\.40/,
          /0\.50/,
          /normaliz/i,
          /warm.up/i,
          /recurrence/i,
          /threshold/i,
          /interaction/i,
          /probability/i,
          /calibrat/i,
        ])
          assert.match(panelText, pattern);
        record('fixed experiment, interaction definition and scientific limitations disclosed', {
          dpr,
        });
        await page.evaluate(() => {
          window.__sensitivityTest.saveGeometry();
          window.__sensitivityTest.saveResult();
        });
        const camera = s.camera,
          geometries = s.geometryCount,
          runs = await sent();
        for (const view of views) {
          await page.selectOption('#sensitivityView', view);
          await idle();
          await page.waitForTimeout(100);
          s = await snap();
          assert.ok(s.displayedMatches && s.derivedMatches, 'wrong sensitivity map ' + view);
          for (const key of ['position', 'target'])
            s.camera[key].forEach((v, i) => near(v, camera[key][i], 1e-8));
          assert.deepEqual(s.camera.view, camera.view);
          assert.equal(s.geometryCount, geometries);
          assert.equal(
            await page.evaluate(() => window.__sensitivityTest.geometryUnchanged()),
            true,
          );
          assert.deepEqual(s.gl.actual, s.gl.attributes);
          assert.deepEqual(s.gl.viewport, [0, 0, ...s.gl.actual]);
          assert.equal(s.gl.scissor, false);
          assert.equal(s.sidebar.x, 1050);
          assert.equal(s.sidebar.width, 390);
          assert.ok(s.timeline.y + s.timeline.height <= s.gl.css[1]);
          if (
            [
              'alphaLower',
              'alphaUpper',
              'betaLower',
              'betaUpper',
              'interaction',
              'thresholdLower',
              'thresholdUpper',
            ].includes(view)
          )
            near(s.scale[0], -s.scale[1]);
          else assert.ok(s.scale[0] >= 0);
          near(s.stats[view + 'Mean'], s.manual[view + 'Mean']);
          await page.locator('#sensitivityStats').scrollIntoViewIfNeeded();
          const bytes = await page.screenshot(),
            pixels = raster(bytes, s);
          if (
            (dpr === 2 &&
              [
                'baseline',
                'alphaUpper',
                'betaUpper',
                'range',
                'interaction',
                'thresholdUpper',
              ].includes(view)) ||
            (dpr === 1 && view === 'range')
          )
            fs.writeFileSync(path.join(out, `sensitivity-${view}-dpr${dpr}.png`), bytes);
          record('actual-pixel sensitivity map ' + view, {
            dpr,
            scale: s.scale,
            raster: pixels,
            gl: s.gl,
          });
        }
        for (const metric of ['mean', 'persistence', 'longest', 'peak']) {
          await page.selectOption('#sensitivityMetric', metric);
          await idle();
          s = await snap();
          assert.ok(s.derivedMatches);
          assert.equal(await sent(), runs);
          assert.equal(await page.evaluate(() => window.__sensitivityTest.resultReused()), true);
          for (const key of Object.keys(s.manual)) near(s.stats[key], s.manual[key]);
          if (['mean', 'peak'].includes(metric)) assert.equal(s.thresholdIndependent, true);
          const identity = await page.locator('#sensitivityContext').textContent();
          for (const token of ['ACCESS-CM2', '2046', 'SSP5-8.5', '0.15', '0.20', '0.40'])
            assert.ok(identity.includes(token), 'missing experiment identity ' + token);
        }
        record(
          'all four metrics reuse exact annual buffers; threshold-independent responses stay zero',
          { dpr, requests: runs },
        );
        await page.selectOption('#sensitivityMetric', 'persistence');
        await page.selectOption('#sensitivityView', 'range');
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
        record('original face picking remains active on sensitivity maps', {
          dpr,
          face: (await snap()).selected,
        });
        for (const face of ['27916', '10650']) {
          await page.selectOption('#siteList select', face);
          await idle();
          s = await snap();
          assert.equal(s.selected, +face);
          assert.equal(s.selectedAnnual.length, 11);
          assert.equal(s.selectedEvents.length, 11);
          const text = await page.locator('#historyStats').textContent();
          for (const value of s.selectedAnnual)
            assert.ok(text.includes(value.toFixed(6)), 'missing actual experiment result ' + value);
          for (let j = 0; j < 9; j++) {
            assert.ok(
              (await page.locator('#sensitivityValue' + j).textContent()).includes(
                s.selectedAnnual[j].toFixed(3),
              ) ||
                (await page.locator('#sensitivityValue' + j).textContent()).includes(
                  s.selectedAnnual[j].toFixed(6),
                ),
              'wrong grid value ' + j,
            );
            assert.ok(await page.locator('#sensitivityCell' + j).isVisible());
          }
          assert.equal(await page.locator('td[data-sensitivity-slot]').count(), 9);
          assert.equal(await page.locator('[data-sensitivity-threshold]').count(), 3);
          for (const slot of [9, 4, 10]) {
            const tr = page.locator(
                'tr[data-sensitivity-threshold][data-sensitivity-slot="' + slot + '"]',
              ),
              cells = await tr.locator('td').allTextContents();
            assert.equal(cells[1], s.selectedAnnual[slot].toFixed(6));
            assert.equal(cells[2], (s.selectedAnnual[slot] - s.selectedAnnual[4]).toFixed(6));
            assert.equal(cells[3], String(s.selectedEvents[slot]));
          }
          assert.equal(await page.locator('#moistureChart').getAttribute('role'), 'img');
          const faceText = await page.locator('#faceInfo').textContent();
          assert.ok(faceText.includes(face));
          assert.match(faceText, /Original face ID/);
          assert.match(faceText, /interaction/i);
        }
        await page.locator('#reset').click();
        await page.locator('#moistureChart').scrollIntoViewIfNeeded();
        await page.screenshot({
          path: path.join(out, `sensitivity-factorial-sites-dpr${dpr}.png`),
        });
        assert.equal(await sent(), runs);
        record('both monitoring sites display actual factorial and threshold results', {
          dpr,
          face: s.selected,
          annual: s.selectedAnnual,
          events: s.selectedEvents,
        });
        // Resize while the sensitivity result is active; verify actual pixels too.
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
          assert.equal(s.sidebar.width, side);
          if (width >= 768) {
            near(s.sidebar.x, width - side);
            near(s.sidebar.height, height);
          } else {
            near(s.sidebar.x, 0);
            assert.ok(s.sidebar.y >= s.gl.css[1]);
          }
          assert.ok(s.timeline.y + s.timeline.height <= s.gl.css[1] + 1);
          raster(await page.screenshot(), s);
        }
        await page.setViewportSize({ width: 1440, height: 1000 });
        await page.waitForTimeout(250);
        record(
          'responsive sensitivity viewer stays correctly rendered at desktop and mobile breakpoints',
          { dpr },
        );
        // Edited climate inputs remain common to every parameter combination.
        await page.selectOption('#model', 'MRI-ESM2-0');
        await page.selectOption('#scenario', 'ssp245');
        await input('year', 2028);
        await page.selectOption('#solar', '0');
        await page.waitForFunction(() => !window.__sensitivityTest.snapshot().active);
        await idle();
        assert.equal((await snap()).active, false);
        await compare();
        s = await snap();
        assert.equal(s.config.key, 'MRI-ESM2-0|ssp245');
        assert.equal(s.config.year, 2028);
        assert.equal(s.config.method, 0);
        assert.ok(s.derivedMatches);
        assert.equal(s.performance.simulationCalls, 11);
        record('shared edited model scenario leap year and solar inputs apply to one experiment', {
          dpr,
          config: s.config,
        });
        // Explicit cancellation, then setting changes while another request is active.
        await page.click('#sensitivityRun');
        await page.waitForFunction(
          (n) =>
            window.__sensitivityTraffic.received.filter((m) => m.progress && m.total === 11)
              .length > n,
          firstTraffic.received.filter((m) => m.progress && m.total === 11).length + 11,
          { timeout: 90000 },
        );
        await page.click('#sensitivityCancel');
        await idle();
        assert.equal((await snap()).active, false);
        assert.ok(await page.locator('#sensitivityResults').isHidden());
        record('explicit sensitivity cancellation releases worker state', { dpr });
        const count = await page.evaluate(
          () =>
            window.__sensitivityTraffic.received.filter((m) => m.progress && m.total === 11).length,
        );
        await page.click('#sensitivityRun');
        await page.waitForFunction(
          (n) =>
            window.__sensitivityTraffic.received.filter((m) => m.progress && m.total === 11)
              .length > n,
          count,
          { timeout: 90000 },
        );
        await input('year', 2029);
        await page.waitForFunction(() => !window.__sensitivityTest.snapshot().active);
        await idle();
        assert.equal((await snap()).active, false);
        const traffic = await page.evaluate(() => window.__sensitivityTraffic);
        assert.ok(traffic.sent.some((m) => m.type === 'sensitivityCancel'));
        assert.ok(await page.locator('#sensitivityResults').isHidden());
        record('climate edits cancel or reject stale sensitivity results', { dpr });
        await page.selectOption('#model', 'ACCESS-CM2');
        await page.selectOption('#scenario', 'ssp585');
        await input('year', 2046);
        await page.selectOption('#solar', '1');
        await idle();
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
        record('V6.1 and V6.2 retain numeric behavior after sensitivity and cancellation', { dpr });
        await page.click('#exitComparison');
        await page.selectOption('#metric', '0');
        await idle();
        assert.ok(await page.locator('#play').isEnabled());
        assert.equal(await page.locator('#moistureChart').getAttribute('role'), 'slider');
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
        record('daily history playback and fixed imported priority remain operational', { dpr });
      } finally {
        if (stopMemory) await stopMemory().catch(() => {});
        await context.close();
      }
    }
  } finally {
    await browser.close();
    fs.writeFileSync(
      path.join(out, 'parameter-sensitivity-browser-results.json'),
      JSON.stringify({ records, errors, benchmarks }, null, 2),
    );
  }
  assert.deepEqual(errors, []);
  record('no uncaught browser errors');
  // Save the final no-error record too.
  fs.writeFileSync(
    path.join(out, 'parameter-sensitivity-browser-results.json'),
    JSON.stringify({ records, errors, benchmarks }, null, 2),
  );
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
