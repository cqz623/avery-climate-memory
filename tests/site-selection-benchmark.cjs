const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict'),
  crypto = require('node:crypto');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { PNG } = require(process.env.PNG_MODULE || 'pngjs');
const repo = path.resolve(__dirname, '..'),
  out = process.env.V73_OUTPUT || path.join(repo, 'validation/v7.3'),
  base = process.env.BASE_URL || 'http://127.0.0.1:8765/avery-climate-memory/';
const h = fs.readFileSync(path.join(repo, 'index.html'), 'utf8'),
  test = fs.readFileSync(path.join(repo, 'tests/site-selection-browser.cjs'), 'utf8');
const fn = test.slice(
  test.indexOf('function originalDiagnostics()'),
  test.indexOf('function raster('),
);
const diagnostics = new Function('return (' + fn.trim() + ')')();
const report = {
  createdUtc: new Date().toISOString(),
  purpose:
    'Isolated native DPR2 selection runtime and sampled memory; focused original-site and worker-startup regression checks.',
  sourceHashes: Object.fromEntries(
    [
      'index.html',
      'site-selection.js',
      'site-selection-ui.js',
      'site-selection-worker.js',
      'site-selection.css',
    ].map((n) => [
      n,
      crypto
        .createHash('sha256')
        .update(fs.readFileSync(path.join(repo, n)))
        .digest('hex'),
    ]),
  ),
  errors: [],
  records: [],
};
const record = (name, detail) => {
  report.records.push({ name, detail });
  console.log('PASS', name, JSON.stringify(detail));
};
const input = (p, id, value) =>
  p.locator('#' + id).evaluate((e, v) => {
    e.value = String(v);
    e.dispatchEvent(new Event('input', { bubbles: true }));
    e.dispatchEvent(new Event('change', { bubbles: true }));
  }, value);
const idle = (p) =>
  p.waitForFunction(() => !window.averySiteSelection.getState().busy, null, { timeout: 180000 });
async function verifyControlSync(page) {
  await input(page, 'ssControls', 2);
  assert.equal(await page.locator('#ssRolecontrol').inputValue(), '2');
  await input(page, 'ssRolecontrol', 3);
  assert.equal(await page.locator('#ssControls').inputValue(), '3');
  await input(page, 'ssControls', 1);
  assert.equal(await page.locator('#ssRolecontrol').inputValue(), '1');
  return { controlsToRole: 2, roleToControls: 3, restored: 1 };
}
async function memoryProbe(browser, context, page) {
  const root = await browser.newBrowserCDPSession(),
    main = await context.newCDPSession(page),
    workers = [],
    pending = new Map();
  let seq = 0,
    stop = false;
  root.on('Target.receivedMessageFromTarget', (e) => {
    const m = JSON.parse(e.message),
      key = e.sessionId + '|' + m.id,
      q = pending.get(key);
    if (q) {
      pending.delete(key);
      clearTimeout(q.timer);
      m.error ? q.reject(Error(m.error.message)) : q.resolve(m.result);
    }
  });
  root.on('Target.detachedFromTarget', (e) => {
    for (const w of workers) if (w.session === e.sessionId) w.closed = true;
    for (const [key, q] of pending)
      if (key.startsWith(e.sessionId + '|')) {
        pending.delete(key);
        clearTimeout(q.timer);
        q.reject(Error('Worker terminated after completed operation'));
      }
  });
  const request = (session) =>
    new Promise((resolve, reject) => {
      const id = ++seq,
        key = session + '|' + id,
        timer = setTimeout(() => {
          pending.delete(key);
          reject(Error('Memory sample timed out'));
        }, 1000);
      pending.set(key, { resolve, reject, timer });
      root
        .send('Target.sendMessageToTarget', {
          sessionId: session,
          message: JSON.stringify({ id, method: 'Runtime.getHeapUsage' }),
        })
        .catch(reject);
    });
  const seen = new Set();
  const attach = async (info) => {
    if (seen.has(info.targetId) || !info.url.includes('site-selection-worker.js')) return;
    seen.add(info.targetId);
    try {
      const session = (
          await root.send('Target.attachToTarget', { targetId: info.targetId, flatten: false })
        ).sessionId,
        w = { targetId: info.targetId, url: info.url, session, closed: false, samples: [] };
      workers.push(w);
      while (!stop && !w.closed) {
        try {
          w.samples.push({ at: performance.now(), ...(await request(session)) });
        } catch (e) {
          w.lastSampleError = e.message;
          break;
        }
        await new Promise((r) => setTimeout(r, 20));
      }
    } catch (e) {
      workers.push({ targetId: info.targetId, url: info.url, attachError: e.message, samples: [] });
    }
  };
  root.on('Target.targetCreated', (e) => attach(e.targetInfo));
  root.on('Target.targetInfoChanged', (e) => attach(e.targetInfo));
  await root.send('Target.setDiscoverTargets', { discover: true });
  const samples = [];
  const collecting = (async () => {
    while (!stop) {
      samples.push({ at: performance.now(), ...(await main.send('Runtime.getHeapUsage')) });
      await new Promise((r) => setTimeout(r, 20));
    }
  })();
  return async () => {
    stop = true;
    await collecting;
    await new Promise((r) => setTimeout(r, 30));
    samples.push({ at: performance.now(), ...(await main.send('Runtime.getHeapUsage')) });
    for (const w of workers) {
      try {
        await root.send('Target.detachFromTarget', { sessionId: w.session });
      } catch {}
      delete w.session;
      delete w.closed;
    }
    await root.detach();
    await main.detach();
    const keys = ['usedSize', 'totalSize', 'backingStorageSize', 'embedderHeapUsedSize'],
      peak = (a) =>
        Object.fromEntries(keys.map((k) => [k, Math.max(0, ...a.map((s) => s[k] || 0))]));
    return {
      main: { samples, peaks: peak(samples) },
      workers: workers.map((w) => ({ ...w, peaks: peak(w.samples) })),
      note: '20ms CDP target samples; main and short-lived selection worker are separate targets. Sampling can miss transient peaks and excludes full browser/GPU/native memory. Workers are observed without pausing or delaying production execution; terminated targets can end the final sample.',
    };
  };
}
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
    args: ['--no-sandbox'],
  });
  let stopMemory;
  try {
    const context = await browser.newContext({
        viewport: { width: 1440, height: 1000 },
        deviceScaleFactor: 2,
      }),
      page = await context.newPage();
    page.setDefaultTimeout(60000);
    page.on('pageerror', (e) => report.errors.push(e.message));
    await page.addInitScript(() => {
      window.__benchTraffic = [];
      const Native = Worker;
      window.Worker = class extends Native {
        constructor(...a) {
          super(...a);
          this.__url = String(a[0]);
        }
        postMessage(m, ...r) {
          window.__benchTraffic.push({ url: this.__url, type: m.type, id: m.id });
          return super.postMessage(m, ...r);
        }
      };
    });
    await page.route(base, (route) => {
      const i = h.lastIndexOf('})();');
      return route.fulfill({
        contentType: 'text/html',
        body: h.slice(0, i) + `(${diagnostics.toString()})();` + h.slice(i),
      });
    });
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(
      () => window.averySiteSelection && window.__siteOriginal?.snapshot().loaded,
    );
    record(
      'control count and role allocation controls remain synchronized in both directions',
      await verifyControlSync(page),
    );
    await page.locator('#dynamicPriorityPanel').evaluate((e) => (e.open = true));
    await page.click('#priorityRun');
    await page.waitForFunction(() => window.averySiteSelection.getState().ctx, null, {
      timeout: 360000,
    });
    await page.locator('#siteSelectionPanel').evaluate((e) => (e.open = true));
    report.environment = await page.evaluate(() => {
      const gl =
          document.querySelector('#view canvas').getContext('webgl2') ||
          document.querySelector('#view canvas').getContext('webgl'),
        e = gl.getExtension('WEBGL_debug_renderer_info');
      return {
        userAgent: navigator.userAgent,
        hardwareConcurrency: navigator.hardwareConcurrency,
        dpr: devicePixelRatio,
        viewport: [innerWidth, innerHeight],
        gpu: e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : null,
      };
    });
    report.browser = await browser.version();
    report.source = await page.evaluate(() => {
      const s = window.averySiteSelection.getState(),
        buffers = new Set(),
        walk = (v) => {
          if (!v || typeof v !== 'object') return;
          if (ArrayBuffer.isView(v)) {
            buffers.add(v.buffer);
            return;
          }
          if (v instanceof ArrayBuffer) {
            buffers.add(v);
            return;
          }
          if (Array.isArray(v)) {
            for (const x of v) if (typeof x === 'object') walk(x);
            return;
          }
          for (const x of Object.values(v)) walk(x);
        };
      walk(s.source);
      return {
        signature: s.signature,
        config: s.source.sourceConfig,
        n: s.ctx.n,
        typedPayloadBytes: [...buffers].reduce((a, b) => a + b.byteLength, 0),
        mainSelectionDerivedTypedBytes:
          s.ctx.responses.rawAlpha.byteLength +
          s.ctx.responses.rawBeta.byteLength +
          s.ctx.responses.alpha.byteLength +
          s.ctx.responses.beta.byteLength +
          s.ctx.overlap.count.byteLength +
          s.source.strategies.reduce((a, x) => a + x.classes.byteLength, 0),
        rawNote:
          'Unique typed buffers only; original spatial JS-number arrays and general object/JS heap overhead excluded.',
      };
    });
    const sourceBefore = await page.evaluate(() =>
      window.__benchTraffic.filter((m) => m.url.startsWith('blob:')),
    );
    report.runtime = {
      methods: {},
      note: 'No concurrent heavy test work. UI wall time covers worker creation, structured cloning, source validation and selection up to receipt; workerMs is the actual selection operation, excluding source init and main rendering. Driver-observed time also includes browser automation/DOM waits.',
    };
    const main = await context.newCDPSession(page);
    report.runtime.before = await main.send('Runtime.getHeapUsage');
    for (const method of ['A', 'B', 'C', 'D']) {
      await page.selectOption('#ssMethod', method);
      const t = performance.now();
      await page.click('#ssGenerate');
      await idle(page);
      report.runtime.methods[method] = {
        driverObservedMs: performance.now() - t,
        ...(await page.evaluate(() => {
          const s = window.averySiteSelection.getState(),
            p = s.plan;
          return {
            last: s.performance.at(-1),
            ids: p.ids,
            statistics: p.statistics,
            sourceRequests: window.__benchTraffic.filter((m) => m.url.startsWith('blob:')).length,
          };
        })),
        mainAfter: await main.send('Runtime.getHeapUsage'),
      };
    }
    report.runtime.after = await main.send('Runtime.getHeapUsage');
    await main.detach();
    await page
      .locator('#siteSelectionPanel > summary')
      .evaluate((e) => e.scrollIntoView({ block: 'start' }));
    await page.screenshot({
      path: path.join(out, 'site-selection-default-controls-dpr2.png'),
      animations: 'disabled',
    });
    const face = await page.evaluate(() => window.averySiteSelection.getState().plan.ids[0]);
    await input(page, 'ssManualFace', face);
    await page.locator('#ssManualPanel').evaluate((e) => (e.open = true));
    await page.click('#ssInspect');
    await page.locator('#ssResponseChart').evaluate((e) => e.scrollIntoView({ block: 'center' }));
    await page.screenshot({
      path: path.join(out, 'site-selection-response-chart-table-dpr2.png'),
      animations: 'disabled',
    });
    stopMemory = await memoryProbe(browser, context, page);
    await page.click('#ssCompare');
    await idle(page);
    report.sampledMemory = await stopMemory();
    stopMemory = null;
    report.sampledMemory.operation = await page.evaluate(() =>
      window.averySiteSelection.getState().performance.at(-1),
    );
    assert.equal(Object.keys(report.runtime.methods).length,4);
    assert.ok(Object.values(report.runtime.methods).every(m=>m.ids.length===6&&Number.isFinite(m.last.wallMs)&&m.last.wallMs>0&&m.last.workerMs>0));
    assert.ok(report.sampledMemory.main.samples.length>0);
    assert.ok(report.sampledMemory.workers.some(w=>w.samples.length>0));
    record('isolated runtime and actual sampled main/selection-worker memory recorded', {
      methods: Object.fromEntries(
        Object.entries(report.runtime.methods).map(([k, v]) => [k, v.last]),
      ),
      workerSamples: report.sampledMemory.workers.map((w) => w.samples.length),
    });
    // Focused original-site distinction: existing identities/positions remain exact;
    // pink ring and locked marker must add actual PNG pixels over the scene.
    await page
      .locator('#siteSelectionPanel')
      .evaluate((e) => e.querySelectorAll('details').forEach((d) => (d.open = true)));
    await page.selectOption('#ssMethod', 'A');
    await page.selectOption('#ssExisting', 'only');
    await input(page, 'ssLocked', '27916');
    await page.click('#ssGenerate');
    await idle(page);
    await page.selectOption('#ssView', 'priority');
    const originalSites = await page.evaluate(() => window.__siteOriginal.originalSites());
    for (const s of originalSites) assert.deepEqual(s.actualDisplay, s.expectedDisplay);
    assert.deepEqual(
      originalSites.map((x) => x.faceId),
      [27916, 10650, 15665, 2750, 15238, 9693, 13450],
    );
    report.originalSites = originalSites;
    const markers = await page.evaluate(() => window.averySiteSelection.getState().markers),
      locked = markers.find((x) => x.faceId === 27916);
    assert.ok(locked?.original && locked.status === 'locked');
    await page.locator('#ssPlanTable').evaluate((e) => e.scrollIntoView({ block: 'start' }));
    await page.waitForTimeout(100);
    const withBytes = await page.screenshot({
      path: path.join(out, 'site-selection-original-locked-marker-dpr2.png'),
    });
    await page.evaluate(() => window.__siteOriginal.proposalsVisible(false));
    await page.waitForTimeout(100);
    const withoutBytes = await page.screenshot({
      path: path.join(out, 'site-selection-original-marker-without-proposal-probe-dpr2.png'),
    });
    await page.evaluate(() => window.__siteOriginal.proposalsVisible(true));
    const a = PNG.sync.read(withBytes),
      b = PNG.sync.read(withoutBytes),
      cx = Math.round(locked.x * 2),
      cy = Math.round(locked.y * 2),
      r = Math.ceil(locked.radiusCss * 2 * 2.4),
      rgb = { pink: [142, 44, 72], locked: [40, 61, 82] },
      added = { pink: 0, locked: 0 };
    for (let y = Math.max(0, cy - r); y <= Math.min(a.height - 1, cy + r); y++)
      for (let x = Math.max(0, cx - r); x <= Math.min(a.width - 1, cx + r); x++) {
        const i = (y * a.width + x) * 4,
          changed = Math.max(...[0, 1, 2].map((k) => Math.abs(a.data[i + k] - b.data[i + k]))) > 20;
        if (changed)
          for (const [k, c] of Object.entries(rgb))
            if (Math.max(...c.map((v, j) => Math.abs(a.data[i + j] - v))) < 45) added[k]++;
      }
    assert.ok(added.pink > 4 && added.locked > 4);
    report.lockedOriginalPixelCheck = {
      faceId: 27916,
      point: [locked.x, locked.y],
      added,
      originalPositionsMatched: 7,
    };
    record(
      'original sites retain exact registered positions and a locked original adds distinct pink-ring and locked-color pixels',
      report.lockedOriginalPixelCheck,
    );
    const geometry = await page.evaluate(() => window.__siteOriginal.snapshot().geometries);
    for (const v of ['agreement', 'priority', 'sites', 'priority'])
      await page.selectOption('#ssView', v);
    await page.waitForTimeout(100);
    assert.equal(await page.evaluate(() => window.__siteOriginal.snapshot().geometries), geometry);
    const validIds = await page.evaluate(() => window.averySiteSelection.getState().plan.ids),
      traffic = await page.evaluate(() =>
        window.__benchTraffic.filter((m) => m.url.startsWith('blob:')),
      );
    await page.evaluate(() => {
      window.__v73OriginalWorker = window.Worker;
      window.Worker = class extends window.__v73OriginalWorker {
        constructor(url, ...rest) {
          if (String(url).includes('site-selection-worker.js'))
            throw Error('Intentional browser test fixture: selection Worker startup failed');
          super(url, ...rest);
        }
      };
      document.querySelector('#ssGenerate').click();
    });
    const failure = await page.evaluate(() => {
      const s = window.averySiteSelection.getState();
      return {
        busy: s.busy,
        error: s.error,
        ids: s.plan.ids,
        generateDisabled: document.querySelector('#ssGenerate').disabled,
        status: document.querySelector('#ssStatus').textContent,
      };
    });
    assert.equal(failure.busy, false);
    assert.equal(failure.generateDisabled, false);
    assert.deepEqual(failure.ids, validIds);
    assert.match(failure.error, /Intentional browser test fixture/);
    await page.evaluate(() => (window.Worker = window.__v73OriginalWorker));
    assert.deepEqual(
      await page.evaluate(() => window.__benchTraffic.filter((m) => m.url.startsWith('blob:'))),
      traffic,
    );
    record(
      'selection worker startup failure leaves controls usable and preserves the prior plan without climate requests',
      failure,
    );
    assert.deepEqual(
      await page.evaluate(() => window.__benchTraffic.filter((m) => m.url.startsWith('blob:'))),
      sourceBefore,
    );
    report.sourceRequestsUnchanged = true;
    assert.deepEqual(report.errors, []);
    report.passed = true;
  } finally {
    if (stopMemory) await stopMemory().catch(() => {});
    await browser.close();
    fs.writeFileSync(
      path.join(out, 'isolated-browser-benchmark.json'),
      JSON.stringify(report, null, 2),
    );
  }
})().catch((e) => {
  report.error = e.message;
  report.passed = false;
  fs.writeFileSync(
    path.join(out, 'isolated-browser-benchmark.json'),
    JSON.stringify(report, null, 2),
  );
  console.error(e);
  process.exitCode = 1;
});
