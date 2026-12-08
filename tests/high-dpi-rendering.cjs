// Test dependencies are external: PLAYWRIGHT_MODULE and PNG_MODULE can be absolute paths.
// No test hooks or diagnostic geometry are shipped in index.html.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { PNG } = require(process.env.PNG_MODULE || 'pngjs');
const base = process.env.BASE_URL || 'http://127.0.0.1:8765/avery-climate-memory/';
const original = process.env.GL_BASELINE_HTML;
const out = process.env.GL_OUTPUT || path.join(__dirname, '../validation/high-dpi-webgl');
fs.mkdirSync(out, { recursive: true });
const records = [],
  errors = [],
  references = new Map();
let nativeFrameInset = 0;
const chrome =
  process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const options = (software) => ({
  executablePath: chrome,
  headless: true,
  args: [
    '--no-sandbox',
    ...(software ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : []),
  ],
});

// Installed into a test response only. The probe triangle respects the CURRENT GL
// viewport; it never sets a viewport/scissor or changes the application geometry.
function diagnostics(renderer, scene, camera, host) {
  const nativeRender = renderer.render.bind(renderer);
  let probe = null,
    material = null,
    geometry = null,
    probeCamera = null;
  const state = { drift: '', probe: false, read: false, raster: null, probeDrawn: false };
  function beforeFrame() {
    if (!state.drift) return;
    const gl = renderer.getContext(),
      w = gl.drawingBufferWidth,
      h = gl.drawingBufferHeight;
    gl.disable(gl.SCISSOR_TEST);
    gl.clearColor(245 / 255, 243 / 255, 238 / 255, 1);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    // Controlled native-state drift: Three still caches the old full viewport.
    gl.viewport(0, Math.floor(h / 2), Math.floor(w / 2), Math.ceil(h / 2));
    if (state.drift === 'scissor') {
      gl.scissor(0, Math.floor(h / 2), Math.floor(w / 2), Math.ceil(h / 2));
      gl.enable(gl.SCISSOR_TEST);
    }
  }
  function setupProbe() {
    if (probe) return;
    geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3),
    );
    material = new THREE.ShaderMaterial({
      vertexShader:
        'varying vec2 uvTest; void main(){uvTest=position.xy*.5+.5; gl_Position=vec4(position,1.);}',
      fragmentShader:
        'varying vec2 uvTest; void main(){gl_FragColor=vec4(uvTest.y>.5?(uvTest.x<.5?vec3(1.,0.,0.):vec3(0.,1.,0.)):(uvTest.x<.5?vec3(0.,0.,1.):vec3(1.,1.,0.)),1.);}',
      depthTest: false,
      depthWrite: false,
    });
    probe = new THREE.Scene();
    probe.background = new THREE.Color('#F5F3EE');
    probe.add(new THREE.Mesh(geometry, material));
    probeCamera = new THREE.Camera();
  }
  function readRaster() {
    const gl = renderer.getContext(),
      w = gl.drawingBufferWidth,
      h = gl.drawingBufferHeight;
    const pixels = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    const rect = renderer.domElement.getBoundingClientRect(),
      timeline = document.querySelector('.timeline').getBoundingClientRect();
    const limit = Math.min(h, Math.floor(((timeline.top - rect.top - 8) / rect.height) * h));
    let left = w,
      right = -1,
      top = h,
      bottom = -1,
      count = 0;
    for (let y = 0; y < limit; y++)
      for (let x = 0; x < w; x++) {
        const p = ((h - y - 1) * w + x) * 4;
        if (
          pixels[p + 3] &&
          Math.max(
            Math.abs(pixels[p] - 245),
            Math.abs(pixels[p + 1] - 243),
            Math.abs(pixels[p + 2] - 238),
          ) > 25
        ) {
          left = Math.min(left, x);
          right = Math.max(right, x);
          top = Math.min(top, y);
          bottom = Math.max(bottom, y);
          count++;
        }
      }
    state.raster = {
      size: [w, h],
      box: [left / w, top / h, (right + 1) / w, (bottom + 1) / h],
      colored: count,
      glError: gl.getError(),
    };
    state.read = false;
  }
  renderer.render = (s, c) => {
    nativeRender(s, c);
    if (state.probe) {
      setupProbe();
      nativeRender(probe, probeCamera);
      state.probeDrawn = true;
    }
    if (state.read) readRaster();
  };
  const array = (gl, key) => Array.from(gl.getParameter(key));
  window.__glTest = {
    beforeFrame,
    setDrift(kind) {
      state.drift = kind;
    },
    setProbe(on) {
      state.probe = on;
      state.probeDrawn = false;
      document.querySelector('.timeline').style.visibility = on ? 'hidden' : '';
      if (!on && probe) {
        geometry.dispose();
        material.dispose();
        probe = null;
      }
    },
    capture() {
      state.raster = null;
      state.read = true;
    },
    raster() {
      return state.raster;
    },
    probeDrawn() {
      return state.probeDrawn;
    },
    snapshot() {
      const gl = renderer.getContext(),
        e = renderer.domElement,
        r = e.getBoundingClientRect(),
        a = document.querySelector('aside').getBoundingClientRect(),
        t = document.querySelector('.timeline').getBoundingClientRect(),
        ext = gl.getExtension('WEBGL_debug_renderer_info');
      return {
        viewportCss: [innerWidth, innerHeight],
        host: [host.clientWidth, host.clientHeight],
        canvasCss: [r.width, r.height],
        canvasAttributes: [e.width, e.height],
        devicePixelRatio,
        rendererPixelRatio: renderer.getPixelRatio(),
        rendererSize: renderer.getSize(new THREE.Vector2()).toArray(),
        rendererExpectedBuffer: renderer.getDrawingBufferSize(new THREE.Vector2()).toArray(),
        actualBuffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
        glViewport: array(gl, gl.VIEWPORT),
        rendererViewport: renderer.getViewport(new THREE.Vector4()).toArray(),
        rendererCurrentViewport: renderer.getCurrentViewport(new THREE.Vector4()).toArray(),
        glScissor: array(gl, gl.SCISSOR_BOX),
        scissorEnabled: gl.isEnabled(gl.SCISSOR_TEST),
        rendererScissorEnabled: renderer.getScissorTest(),
        cameraAspect: camera.aspect,
        cameraView: { ...camera.view },
        sidebar: { x: a.x, y: a.y, width: a.width, height: a.height },
        timeline: { y: t.top - r.top, height: t.height },
        gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
        maxViewport: array(gl, gl.MAX_VIEWPORT_DIMS),
        glError: gl.getError(),
        contextLost: gl.isContextLost(),
        drift: state.drift,
      };
    },
  };
}
async function prepare(page) {
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route(base, async (route) => {
    let html = fs.readFileSync(original || path.join(__dirname, '../index.html'), 'utf8');
    const needle = 'advancePlayback(time);controls.update();';
    assert.ok(html.includes(needle));
    html = html.replace(needle, needle + 'if(window.__glTest)window.__glTest.beforeFrame();');
    const end = html.lastIndexOf('})();');
    assert.ok(end > 0);
    html =
      html.slice(0, end) +
      `(${diagnostics.toString()})(renderer,scene,camera,host);` +
      html.slice(end);
    await route.fulfill({ contentType: 'text/html', body: html });
  });
  await page.goto(base);
  await page.waitForFunction(() =>
    document.querySelector('#status')?.textContent.includes('29,468'),
  );
  await settled(page);
}
async function settled(page) {
  await page.waitForFunction(() => {
    const s = window.__glTest?.snapshot();
    return (
      s &&
      !s.contextLost &&
      s.rendererPixelRatio === Math.min(devicePixelRatio, 2) &&
      s.canvasAttributes[0] === Math.floor(s.host[0] * s.rendererPixelRatio) &&
      s.canvasAttributes[1] === Math.floor(s.host[1] * s.rendererPixelRatio)
    );
  });
  await page.waitForTimeout(200);
}
async function screenshot(page) {
  const cd = await page.context().newCDPSession(page);
  try {
    // Chrome's native window can lose the title-bar inset after Playwright
    // setViewportSize(), while the emulated CSS viewport retains its full size.
    // Synchronize the real window before taking an unscaled compositor capture.
    const size = page.viewportSize();
    if (size) {
      const { windowId, bounds } = await cd.send('Browser.getWindowForTarget');
      if (page.__frameInset === undefined) page.__frameInset = nativeFrameInset;
      const height = size.height + page.__frameInset;
      if (bounds.width !== size.width || bounds.height !== height) {
        await cd.send('Browser.setWindowBounds', {
          windowId,
          bounds: { width: size.width, height },
        });
        await page.waitForTimeout(200);
      }
    }
    const { data } = await cd.send('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: false,
    });
    return Buffer.from(data, 'base64');
  } finally {
    await cd.detach();
  }
}
function analyze(bytes, m, probe = false) {
  const p = PNG.sync.read(bytes),
    sx = p.width / m.viewportCss[0],
    sy = p.height / m.viewportCss[1];
  const w = Math.min(p.width, Math.round(m.canvasCss[0] * sx)),
    h = Math.min(p.height, Math.round(m.canvasCss[1] * sy));
  const cutoff = probe ? h : Math.min(h, Math.floor((m.timeline.y - 8) * sy));
  let left = w,
    right = -1,
    top = h,
    bottom = -1,
    count = 0,
    covered = 0;
  const palette = [
    [255, 0, 0],
    [0, 255, 0],
    [0, 0, 255],
    [255, 255, 0],
  ];
  const isProbe = (i) => palette.some((c) => c.every((v, k) => Math.abs(p.data[i + k] - v) < 8));
  for (let y = 0; y < cutoff; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * p.width + x) * 4;
      if (probe && isProbe(i)) covered++;
      if (
        Math.max(
          Math.abs(p.data[i] - 245),
          Math.abs(p.data[i + 1] - 243),
          Math.abs(p.data[i + 2] - 238),
        ) > 25
      ) {
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
        count++;
      }
    }
  const samples = [
    [0.1, 0.1],
    [0.9, 0.1],
    [0.1, 0.9],
    [0.9, 0.9],
  ].map(([x, y]) => {
    const i =
      (Math.min(h - 1, Math.floor(y * h)) * p.width + Math.min(w - 1, Math.floor(x * w))) * 4;
    return Array.from(p.data.subarray(i, i + 3));
  });
  return {
    png: [p.width, p.height],
    canvasPixels: [w, h],
    box: [left / w, top / h, (right + 1) / w, (bottom + 1) / h],
    colored: count,
    coverage: probe ? covered / (w * h) : null,
    cornerColors: probe ? samples : null,
  };
}
async function capture(page) {
  await page.evaluate(() => window.__glTest.capture());
  await page.waitForFunction(() => !!window.__glTest.raster());
  const raster = await page.evaluate(() => window.__glTest.raster());
  const metrics = await page.evaluate(() => window.__glTest.snapshot());
  const bytes = await screenshot(page);
  return { metrics, raster, screen: analyze(bytes, metrics), bytes };
}
function checkDimensions(m) {
  assert.deepEqual(
    m.canvasAttributes,
    m.actualBuffer,
    'canvas attributes differ from actual GL buffer',
  );
  assert.deepEqual(
    m.glViewport,
    [0, 0, ...m.actualBuffer],
    'GL viewport must fill actual backing buffer',
  );
  assert.equal(m.scissorEnabled, false, 'unexpected GL scissor clipping');
  assert.equal(m.glError, 0);
  assert.ok(Math.abs(m.cameraAspect - m.host[0] / m.host[1]) < 1e-9);
  assert.equal(m.cameraView.fullWidth, m.host[0]);
  assert.equal(m.cameraView.fullHeight, m.host[1]);
  assert.equal(m.rendererPixelRatio, Math.min(m.devicePixelRatio, 2));
  assert.ok(Math.abs(m.canvasCss[0] - m.host[0]) < 1);
  assert.ok(Math.abs(m.canvasCss[1] - m.host[1]) < 1);
  if (m.viewportCss[0] >= 768) {
    const expected = m.viewportCss[0] >= 1400 ? 390 : m.viewportCss[0] >= 1000 ? 340 : 300;
    assert.ok(Math.abs(m.sidebar.width - expected) < 1);
    assert.equal(m.sidebar.y, 0);
  }
}
function checkImage(actual, reference, label) {
  assert.ok(actual.colored > 1000, label + ' is blank');
  for (let i = 0; i < 4; i++)
    assert.ok(
      Math.abs(actual.box[i] - reference.box[i]) < 0.025,
      `${label}: actual pixel bounds differ: ${actual.box} vs ${reference.box}`,
    );
}
async function referenceFor(browser, m) {
  const width = m.viewportCss[0],
    height = m.viewportCss[1],
    key = width + 'x' + height;
  if (references.has(key)) return references.get(key);
  const c = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  try {
    const p = await c.newPage();
    await prepare(p);
    const shot = await capture(p);
    references.set(key, shot.screen);
    return shot.screen;
  } finally {
    await c.close();
  }
}
async function record(page, meta, browser) {
  await settled(page);
  const shot = await capture(page),
    reference = await referenceFor(browser, shot.metrics);
  checkDimensions(shot.metrics);
  checkImage(shot.screen, reference, 'compositor screenshot');
  checkImage(shot.raster, reference, 'WebGL readPixels');
  records.push({ ...meta, ...shot.metrics, raster: shot.raster, screenshot: shot.screen });
  console.log('PASS', JSON.stringify(meta));
  return shot;
}
async function coverage(page, meta, expectQuarter = false) {
  await page.bringToFront();
  await page.evaluate(() => window.__glTest.setProbe(true));
  await page.waitForFunction(() => window.__glTest.probeDrawn());
  const metrics = await page.evaluate(() => window.__glTest.snapshot()),
    bytes = await screenshot(page),
    screen = analyze(bytes, metrics, true);
  if (expectQuarter) {
    assert.ok(
      screen.coverage > 0.23 && screen.coverage < 0.27,
      `expected quarter diagnostic, got ${screen.coverage}`,
    );
    assert.equal(metrics.glViewport[2], Math.floor(metrics.actualBuffer[0] / 2));
  } else {
    checkDimensions(metrics);
    assert.ok(
      screen.coverage > 0.995,
      `actual colored raster covers only ${screen.coverage * 100}% of the canvas`,
    );
    const colors = [
      [255, 0, 0],
      [0, 255, 0],
      [0, 0, 255],
      [255, 255, 0],
    ];
    colors.forEach((c, i) =>
      c.forEach((v, j) =>
        assert.ok(Math.abs(screen.cornerColors[i][j] - v) < 8, 'wrong raster quadrant'),
      ),
    );
  }
  records.push({ ...meta, ...metrics, screenshot: screen, controlledDiagnostic: true });
  await page.evaluate(() => window.__glTest.setProbe(false));
  console.log('PASS coverage', JSON.stringify(meta), screen.coverage);
  return { metrics, screen, bytes };
}
async function main() {
  const engines = original ? ['native'] : ['native', 'software'];
  for (const engine of engines) {
    const browser = await chromium.launch(options(engine === 'software'));
    try {
      const calibration = await browser.newPage({ viewport: null });
      const calibrationCD = await calibration.context().newCDPSession(calibration);
      const calibrationWindow = await calibrationCD.send('Browser.getWindowForTarget');
      nativeFrameInset =
        calibrationWindow.bounds.height - (await calibration.evaluate(() => innerHeight));
      await calibration.close();
      for (const [width, height] of original
        ? [[1440, 900]]
        : [
            [1280, 800],
            [1440, 900],
            [1512, 982],
          ])
        for (const dpr of [1, 1.25, 1.5, 2]) {
          const c = await browser.newContext({
            viewport: { width, height },
            deviceScaleFactor: dpr,
          });
          try {
            const p = await c.newPage();
            await prepare(p);
            const shot = await record(p, { kind: 'stock', engine, width, height, dpr }, browser);
            const full = await coverage(p, { kind: 'stock-coverage', engine, width, height, dpr });
            if (width === 1440 && dpr === 2) {
              fs.writeFileSync(
                path.join(out, `${original ? 'before' : 'after'}-stock-dpr2.png`),
                shot.bytes,
              );
              fs.writeFileSync(
                path.join(out, `${original ? 'before' : 'after'}-coverage-dpr2.png`),
                full.bytes,
              );
            }
          } finally {
            await c.close();
          }
        }
      if (engine === 'native') {
        const c = await browser.newContext({
          viewport: { width: 1440, height: 900 },
          deviceScaleFactor: 2,
        });
        try {
          const p = await c.newPage();
          await prepare(p);
          for (const drift of ['viewport', 'scissor']) {
            await p.evaluate((k) => window.__glTest.setDrift(k), drift);
            await pagePause(p);
            const scene = await capture(p);
            if (!original) {
              checkDimensions(scene.metrics);
              const ref = await referenceFor(browser, scene.metrics);
              checkImage(scene.screen, ref, 'recovered scene');
            }
            fs.writeFileSync(
              path.join(out, `${original ? 'before' : 'after'}-controlled-${drift}-scene.png`),
              scene.bytes,
            );
            records.push({
              kind: 'controlled-scene',
              drift,
              ...scene.metrics,
              raster: scene.raster,
              screenshot: scene.screen,
            });
            const probe = await coverage(
              p,
              { kind: 'controlled-coverage', engine, drift },
              !!original,
            );
            fs.writeFileSync(
              path.join(out, `${original ? 'before' : 'after'}-controlled-${drift}-coverage.png`),
              probe.bytes,
            );
          }
        } finally {
          await c.close();
        }
        if (!original || process.env.GL_EXTENDED_BASELINE) {
          const c = await browser.newContext({ viewport: { width: 1512, height: 900 } });
          try {
            const p = await c.newPage();
            await prepare(p);
            const cd = await c.newCDPSession(p);
            for (const dpr of [1.25, 1.5, 2, 1.5, 1]) {
              await cd.send('Emulation.setDeviceMetricsOverride', {
                width: 1512,
                height: 900,
                deviceScaleFactor: dpr,
                mobile: false,
              });
              await record(p, { kind: 'DPR-transition', dpr }, browser);
              await coverage(p, { kind: 'DPR-transition-coverage', dpr });
            }
          } finally {
            await c.close();
          }
          // Do not mix a custom CDP emulation session with Playwright resizing:
          // Chrome otherwise retains that session's old screenshot surface.
          const resized = await browser.newContext({ viewport: { width: 1512, height: 900 } });
          try {
            const p = await resized.newPage();
            await prepare(p);
            for (const [width, height] of [
              [1280, 720],
              [1512, 982],
              [1000, 700],
              [1440, 900],
            ]) {
              await p.setViewportSize({ width, height });
              await record(p, { kind: 'resize', width, height }, browser);
              await coverage(p, { kind: 'resize-coverage', width, height });
            }
          } finally {
            await resized.close();
          }
        }
      }
    } finally {
      await browser.close();
    }
  }
  if (!original || process.env.GL_EXTENDED_BASELINE) await zoomTests();
  assert.deepEqual(errors, []);
}
async function pagePause(p) {
  await p.waitForTimeout(250);
}
async function zoomTests() {
  const profile = fs.mkdtempSync(path.join(path.dirname(out), 'chrome-gl-zoom-'));
  const context = await chromium.launchPersistentContext(profile, {
    ...options(false),
    viewport: null,
    args: [...options(false).args, '--window-size=1440,987'],
  });
  const referenceBrowser = await chromium.launch(options(false));
  try {
    const settings = context.pages()[0];
    await settings.goto('chrome://settings/appearance');
    await settings.locator('#zoomLevel').selectOption('1');
    const p = await context.newPage();
    await prepare(p);
    for (const zoom of [0.8, 1, 1.25, 1.5, 1.75, 2]) {
      await settings.locator('#zoomLevel').selectOption(String(zoom));
      await p.waitForFunction((z) => Math.abs(devicePixelRatio - z) < 0.02, zoom);
      await record(p, { kind: 'actual-Chrome-zoom', zoom }, referenceBrowser);
      const shot = await coverage(p, { kind: 'actual-zoom-coverage', zoom });
      if (zoom === 1.75)
        fs.writeFileSync(path.join(out, 'after-actual-zoom175-coverage.png'), shot.bytes);
    }
  } finally {
    await context.close();
    await referenceBrowser.close();
    fs.rmSync(profile, { recursive: true, force: true });
  }
}
main()
  .then(() => console.log('PASS all rendering assertions:', records.length, 'records'))
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => {
    fs.writeFileSync(
      path.join(out, `${original ? 'baseline' : 'measurements'}.json`),
      JSON.stringify({ original: !!original, records, errors }, null, 2),
    );
  });
