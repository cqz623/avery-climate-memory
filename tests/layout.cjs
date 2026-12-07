// Layout regression checks: external Playwright + Chrome, no deployed dependency.
// BASE_URL must serve this checkout under its GitHub Pages repository subpath.
// LAYOUT_BASELINE_HTML optionally selects a pre-fix file and records known failures.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:8765/avery-climate-memory/';
const out = process.env.LAYOUT_OUTPUT || path.join(__dirname, '../validation/v5.3');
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
    check(m.sidebar.y >= m.main.bottom - 1, 'narrow touch screen did not stack');
  } else {
    check(
      near(m.sidebar.y, 0) && near(m.main.y, 0) && near(m.sidebar.x, m.main.right),
      'sidebar not on right',
    );
    check(near(m.sidebar.width, Math.min(390, m.document.width / 2)), 'sidebar width');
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
  const profile = fs.mkdtempSync(path.join(path.dirname(out), 'chrome-layout-profile-'));
  let ctx;
  try {
    ctx = await chromium.launchPersistentContext(profile, { ...launch, viewport: null });
    const settings = ctx.pages()[0];
    await settings.goto('chrome://settings/appearance');
    await settings.locator('#zoomLevel').selectOption('1');
    const page = await ctx.newPage();
    await prepare(page);
    await page.goto(base);
    await ready(page);
    const cdp = await ctx.newCDPSession(page),
      { windowId } = await cdp.send('Browser.getWindowForTarget');
    for (const [width, height] of [
      [1024, 768],
      [1280, 720],
      [1366, 768],
      [1440, 900],
      [1920, 1080],
    ]) {
      await settings.locator('#zoomLevel').selectOption('1');
      const chromeHeight = await page.evaluate(() => outerHeight - innerHeight);
      await cdp.send('Browser.setWindowBounds', {
        windowId,
        bounds: { width, height: height + chromeHeight },
      });
      for (const zoom of [0.8, 1, 1.25, 1.5, 1.75, 2]) {
        await settings.locator('#zoomLevel').selectOption(String(zoom));
        await page.waitForFunction((z) => Math.abs(devicePixelRatio - z) < 0.02, zoom);
        const m = await record(page, { kind: 'actual-browser-zoom', width, height, zoom });
        if (width === 1366 && (zoom === 1 || zoom === 1.75)) {
          await screenshot(
            page,
            path.join(
              out,
              `${baseline ? 'before' : 'after'}-${width}x${height}-${zoom * 100}pct.png`,
            ),
          );
        }
        if (!baseline) {
          await page.evaluate(() => {
            window.scrollTo(200, 200);
            document.querySelector('aside').scrollTop = 300;
          });
          assert.deepEqual(await page.evaluate(() => [scrollX, scrollY]), [0, 0]);
          assert.ok(await page.locator('aside').evaluate((e) => e.scrollTop > 0));
          await page.locator('aside').evaluate((e) => (e.scrollTop = 0));
        }
      }
    }
    await ctx.close();
    ctx = null;
    const browser = await chromium.launch(launch);
    try {
      for (const dpr of [1, 1.5, 2, 3]) {
        const c = await browser.newContext({
          viewport: { width: 1440, height: 900 },
          deviceScaleFactor: dpr,
        });
        try {
          const p = await c.newPage();
          await prepare(p);
          await p.goto(base);
          await ready(p);
          await record(p, { kind: 'retina', dpr });
          if (dpr === 2)
            await screenshot(
              p,
              path.join(out, `${baseline ? 'before' : 'after'}-1440x900-dpr2.png`),
            );
        } finally {
          await c.close();
        }
      }
      if (!baseline) {
        const c = await browser.newContext({ viewport: { width: 1440, height: 900 } });
        try {
          const p = await c.newPage();
          await prepare(p);
          await p.goto(base);
          await ready(p);
          const before = await measure(p);
          const cd = await c.newCDPSession(p);
          await cd.send('Emulation.setDeviceMetricsOverride', {
            width: 1440,
            height: 900,
            deviceScaleFactor: 2,
            mobile: false,
          });
          await p.bringToFront();
          await record(p, { kind: 'live-dpr-change', dpr: 2 });
          await p.setViewportSize({ width: 800, height: 650 });
          await record(p, { kind: 'desktop-resize', width: 800, height: 650 });
          const after = await measure(p);
          assert.equal(after.framing.geometries, before.framing.geometries);
          const dot = after.framing.direction.reduce(
            (n, v, i) => n + v * before.framing.direction[i],
            0,
          );
          assert.ok(dot > 0.99999, 'resize lost orbit orientation');
        } finally {
          await c.close();
        }
        for (const [width, height] of [
          [375, 812],
          [390, 844],
          [600, 900],
        ]) {
          const c = await browser.newContext({
            viewport: { width, height },
            isMobile: true,
            hasTouch: true,
            deviceScaleFactor: 2,
          });
          try {
            const p = await c.newPage();
            await prepare(p);
            await p.goto(base);
            await ready(p);
            await record(p, { kind: 'narrow-mobile', width, height }, true);
            if (width === 390) await screenshot(p, path.join(out, 'after-mobile-390.png'));
          } finally {
            await c.close();
          }
        }
      }
    } finally {
      await browser.close();
    }
    assert.deepEqual(errors, []);
    fs.writeFileSync(
      path.join(out, `${baseline ? 'baseline' : 'measurements'}.json`),
      JSON.stringify({ browser: 'Chrome', cases: results, errors }, null, 2),
    );
    console.log('RECORDED', results.length, 'cases');
  } finally {
    if (ctx) await ctx.close();
    fs.rmSync(profile, { recursive: true, force: true });
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
