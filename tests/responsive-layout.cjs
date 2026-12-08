// Layout regression checks: external Playwright + Chrome, no deployed dependency.
// BASE_URL must serve this checkout under its GitHub Pages repository subpath.
// LAYOUT_BASELINE_HTML optionally selects a pre-fix file and records known failures.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:8765/avery-climate-memory/';
const out = process.env.LAYOUT_OUTPUT || path.join(__dirname, '../validation/responsive-sidebar');
fs.mkdirSync(out, { recursive: true });
const baseline = process.env.LAYOUT_BASELINE_HTML;
const results = [],
  errors = [];
const launch = {
  executablePath:
    process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: [
    '--no-sandbox',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--window-size=1366,855',
  ],
};
async function prepare(page) {
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (/ResizeObserver loop/.test(m.text())) errors.push(m.text());
  });
  await page.route(base, async (route) => {
    let html = fs.readFileSync(baseline || path.join(__dirname, '../index.html'), 'utf8');
    const end = html.lastIndexOf('})();');
    assert.ok(end > 0);
    html =
      html.slice(0, end) +
      `window.__layoutTest=()=>{const box=new THREE.Box3().setFromObject(mesh||reference);if(reference.visible)box.union(new THREE.Box3().setFromObject(reference));const bounds={left:Infinity,right:-Infinity,top:Infinity,bottom:-Infinity};for(const o of [mesh,...reference.children]){if(!o||o===mesh&&!mesh.visible||o!==mesh&&!reference.visible)continue;const pos=o.geometry.attributes.position;for(let i=0;i<pos.count;i++){const v=new THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld).project(camera);const x=(v.x+1)*renderer.domElement.clientWidth/2,y=(1-v.y)*renderer.domElement.clientHeight/2;bounds.left=Math.min(bounds.left,x);bounds.right=Math.max(bounds.right,x);bounds.top=Math.min(bounds.top,y);bounds.bottom=Math.max(bounds.bottom,y);}}const center=box.getCenter(new THREE.Vector3()).project(camera),buffer=renderer.getDrawingBufferSize(new THREE.Vector2());return {bounds,center:[(center.x+1)*renderer.domElement.clientWidth/2,(1-center.y)*renderer.domElement.clientHeight/2],direction:camera.position.clone().sub(controls.target).normalize().toArray(),aspect:camera.aspect,buffer:buffer.toArray(),renderDpr:renderer.getPixelRatio(),geometries:renderer.info.memory.geometries,selected,busy,playing};};` +
      html.slice(end);
    await route.fulfill({ contentType: 'text/html', body: html });
  });
}
async function screenshot(page, file) {
  const cd = await page.context().newCDPSession(page);
  try {
    const { data } = await cd.send('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: false,
    });
    fs.writeFileSync(file, Buffer.from(data, 'base64'));
  } finally {
    await cd.detach();
  }
}
async function ready(page) {
  await page.waitForFunction(
    () => document.querySelector('#status')?.textContent.includes('29,468'),
    { timeout: 30000 },
  );
  await page.waitForTimeout(200);
}
async function measure(page) {
  return page.evaluate(() => {
    const rect = (s) => {
      const el = document.querySelector(s),
        r = el.getBoundingClientRect();
      return {
        x: r.x,
        y: r.y,
        width: r.width,
        height: r.height,
        right: r.right,
        bottom: r.bottom,
        clientWidth: el.clientWidth,
        clientHeight: el.clientHeight,
        scrollWidth: el.scrollWidth,
        scrollHeight: el.scrollHeight,
      };
    };
    return {
      viewport: [innerWidth, innerHeight],
      stackedExpected: matchMedia('(width < 768px)').matches,
      sidebarWidthExpected: matchMedia('(min-width:1400px)').matches
        ? 390
        : matchMedia('(min-width:1000px)').matches
          ? 340
          : 300,
      sidebarHitVisible: (() => {
        const a = document.querySelector('aside'),
          r = a.getBoundingClientRect();
        return [30, Math.min(150, r.height - 10)].every((d) => {
          const x = r.x + r.width / 2,
            y = r.y + d;
          return (
            x >= 0 &&
            x < innerWidth &&
            y >= 0 &&
            y < innerHeight &&
            a.contains(document.elementFromPoint(x, y))
          );
        });
      })(),
      dpr: devicePixelRatio,
      grid: getComputedStyle(document.querySelector('.wrap')).gridTemplateColumns,
      main: rect('main'),
      sidebar: rect('aside'),
      canvas: rect('#view canvas'),
      host: rect('#view'),
      timeline: rect('.timeline'),
      document: rect('html'),
      body: rect('body'),
      framing: window.__layoutTest(),
    };
  });
}
function failures(m, mobile = false) {
  const f = [],
    check = (ok, label) => {
      if (!ok) f.push(label);
    },
    near = (a, b) => Math.abs(a - b) <= 1;
  const v = m.viewport;
  mobile = m.stackedExpected;
  check(
    near(m.canvas.width, m.host.width) && near(m.canvas.height, m.host.height),
    'canvas CSS size differs from host',
  );
  check(
    near(m.framing.buffer[0], m.host.clientWidth * Math.min(m.dpr, 2)) &&
      near(m.framing.buffer[1], m.host.clientHeight * Math.min(m.dpr, 2)),
    'DPR drawing-buffer size',
  );
  check(m.document.scrollWidth <= v[0] + 1, 'horizontal page overflow');
  check(
    m.timeline.x >= m.main.x - 1 &&
      m.timeline.right <= m.main.right + 1 &&
      m.timeline.y >= m.main.y - 1 &&
      m.timeline.bottom <= m.main.bottom + 1,
    'timeline outside left viewer',
  );
  if (mobile) {
    check(m.sidebar.y >= m.main.bottom - 1, 'viewport below 768px did not stack');
  } else {
    check(
      near(m.sidebar.y, 0) && near(m.main.y, 0) && near(m.sidebar.x, m.main.right),
      'sidebar not on right',
    );
    check(near(m.sidebar.width, m.sidebarWidthExpected), 'sidebar width');
    check(m.sidebarHitVisible, 'sidebar is obscured or outside viewport');
    check(
      near(m.sidebar.height, v[1]) && near(m.main.height, v[1]),
      'desktop panels exceed viewport height',
    );
    check(
      m.document.scrollHeight <= v[1] + 1 && m.body.scrollHeight <= v[1] + 1,
      'vertical page overflow',
    );
    check(m.sidebar.scrollHeight > m.sidebar.clientHeight, 'sidebar not independently scrollable');
  }
  const b = m.framing.bounds;
  check(
    b.left >= -1 &&
      b.right <= m.host.clientWidth + 1 &&
      b.top >= -1 &&
      b.bottom < m.timeline.y - m.host.y,
    'building cropped or overlaps timeline',
  );
  check(
    Math.abs(m.framing.aspect - m.host.clientWidth / m.host.clientHeight) < 1e-9,
    'camera aspect differs from host',
  );
  check(
    Math.abs(m.framing.center[0] - m.host.clientWidth / 2) < 1,
    'building off horizontal center',
  );
  return f;
}
async function record(page, meta, mobile = false) {
  if (!baseline)
    await page.waitForFunction(
      () => {
        const c = document.querySelector('#view canvas'),
          h = document.querySelector('#view'),
          d = Math.min(devicePixelRatio, 2);
        return (
          c.width === Math.floor(h.clientWidth * d) && c.height === Math.floor(h.clientHeight * d)
        );
      },
      null,
      { timeout: 10000 },
    );
  await page.waitForTimeout(180);
  const m = await measure(page),
    failed = failures(m, mobile);
  results.push({ ...meta, ...m, failures: failed });
  console.log(failed.length ? 'FAIL' : 'PASS', JSON.stringify(meta), JSON.stringify(failed));
  if (failed.length && !baseline) console.log('DETAIL', JSON.stringify(m));
  if (!baseline) assert.deepEqual(failed, [], JSON.stringify(meta));
  return m;
}
(async () => {
  let browser, context, profile;
  try {
    // Real Chrome Page zoom, no CSS zoom or pinch emulation.
    profile = fs.mkdtempSync(path.join(path.dirname(out), 'chrome-responsive-profile-'));
    context = await chromium.launchPersistentContext(profile, { ...launch, viewport: null });
    const settings = context.pages()[0];
    await settings.goto('chrome://settings/appearance');
    await settings.locator('#zoomLevel').selectOption('1');
    const page = await context.newPage();
    await prepare(page);
    await page.goto(base);
    await ready(page);
    const cd = await context.newCDPSession(page),
      { windowId } = await cd.send('Browser.getWindowForTarget');
    for (const [width, height] of [
      [1280, 800],
      [1440, 900],
      [1512, 982],
    ]) {
      await settings.locator('#zoomLevel').selectOption('1');
      const chromeHeight = await page.evaluate(() => outerHeight - innerHeight);
      await cd.send('Browser.setWindowBounds', {
        windowId,
        bounds: { width, height: height + chromeHeight },
      });
      for (const zoom of [0.8, 1, 1.25, 1.5, 1.75, 2]) {
        await settings.locator('#zoomLevel').selectOption(String(zoom));
        await page.waitForFunction((z) => Math.abs(devicePixelRatio - z) < 0.02, zoom);
        const m = await record(page, { kind: 'actual-browser-zoom', width, height, zoom });
        if (width === 1440 && zoom === 1.75)
          await screenshot(
            page,
            path.join(out, `${baseline ? 'before' : 'after'}-1440x900-175pct.png`),
          );
        if (!baseline && !m.stackedExpected) {
          await page.evaluate(() => {
            window.scrollTo(200, 200);
            document.querySelector('aside').scrollTop = 250;
          });
          assert.deepEqual(await page.evaluate(() => [scrollX, scrollY]), [0, 0]);
          assert.ok(await page.locator('aside').evaluate((e) => e.scrollTop > 0));
          await page.locator('aside').evaluate((e) => (e.scrollTop = 0));
        }
      }
    }
    await context.close();
    context = null;
    browser = await chromium.launch(launch);
    // Exact breakpoint boundaries tested at both device pixel ratios.
    for (const dpr of [1, 2])
      for (const width of [390, 767, 768, 850, 999, 1000, 1280, 1399, 1400, 1512, 1920]) {
        const c = await browser.newContext({
          viewport: { width, height: 900 },
          deviceScaleFactor: dpr,
        });
        try {
          const p = await c.newPage();
          await prepare(p);
          await p.goto(base);
          await ready(p);
          await record(p, { kind: 'viewport-and-DPR', width, height: 900, dpr });
          if ((width === 1280 && dpr === 2) || (width === 850 && dpr === 1))
            await screenshot(
              p,
              path.join(out, `${baseline ? 'before' : 'after'}-${width}x900-dpr${dpr}.png`),
            );
        } finally {
          await c.close();
        }
      }
    if (!baseline) {
      for (const width of [390, 767, 768]) {
        const c = await browser.newContext({
          viewport: { width, height: 900 },
          deviceScaleFactor: 2,
          isMobile: true,
          hasTouch: true,
        });
        try {
          const p = await c.newPage();
          await prepare(p);
          await p.goto(base);
          await ready(p);
          await record(p, { kind: 'touch-breakpoint', width, dpr: 2 });
        } finally {
          await c.close();
        }
      }
      const c = await browser.newContext({
        viewport: { width: 1512, height: 900 },
        deviceScaleFactor: 1,
      });
      try {
        const p = await c.newPage();
        await prepare(p);
        await p.goto(base);
        await ready(p);
        const initial = await measure(p);
        const cd = await c.newCDPSession(p);
        await cd.send('Emulation.setDeviceMetricsOverride', {
          width: 1512,
          height: 900,
          deviceScaleFactor: 2,
          mobile: false,
        });
        await record(p, { kind: 'live-DPR-change', dpr: 2 });
        for (const width of [1000, 999, 768, 767, 1400]) {
          await p.setViewportSize({ width, height: 900 });
          await record(p, { kind: 'live-resize', width, dpr: 2 });
        }
        const end = await measure(p);
        assert.equal(end.framing.geometries, initial.framing.geometries);
      } finally {
        await c.close();
      }
    }
    await browser.close();
    browser = null;
    assert.deepEqual(errors, []);
    console.log('RECORDED', results.length, 'cases');
  } finally {
    if (context) await context.close();
    if (browser) await browser.close();
    if (profile) fs.rmSync(profile, { recursive: true, force: true });
    fs.writeFileSync(
      path.join(out, `${baseline ? 'baseline' : 'measurements'}.json`),
      JSON.stringify({ browser: 'Chrome', cases: results, errors }, null, 2),
    );
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
