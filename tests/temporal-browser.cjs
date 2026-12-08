// V6.1 integration checks. Test dependencies remain outside the deployed site.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:8765/avery-climate-memory/';
const out = process.env.V61_OUTPUT || path.join(__dirname, '../validation/v6.1');
fs.mkdirSync(out, { recursive: true });
const records = [],
  errors = [];
const near = (a, b, t = 1e-10) => assert.ok(Math.abs(a - b) <= t, `${a} vs ${b}`);
const cameraNear = (a, b) => {
  for (const k of ['position', 'target']) a[k].forEach((v, i) => near(v, b[k][i], 1e-8));
  assert.deepEqual(a.view, b.view);
};
const record = (name, details) => {
  records.push({ name, details });
  console.log('PASS', name, JSON.stringify(details || ''));
};
function diagnostics() {
  let savedBuffer = null,
    savedPositions = null;
  const snapshot = () => {
    const t = temporal.result,
      h = temporal.history,
      gl = renderer.getContext(),
      r = host.getBoundingClientRect(),
      a = document.querySelector('aside').getBoundingClientRect();
    let manual = null;
    if (t) {
      const areas = data.geometry.face_areas,
        total = areas.reduce((s, v) => s + v, 0);
      let r = 0,
        c = 0,
        signed = 0,
        absolute = 0,
        inc = 0,
        dec = 0,
        eq = 0;
      for (let i = 0; i < t.reference.length; i++) {
        const d = t.comparison[i] - t.reference[i],
          area = areas[i];
        r += t.reference[i] * area;
        c += t.comparison[i] * area;
        signed += d * area;
        absolute += Math.abs(d) * area;
        if (d > 0) inc += area;
        else if (d < 0) dec += area;
        else eq += area;
      }
      manual = {
        referenceMean: r / total,
        comparisonMean: c / total,
        signedMean: signed / total,
        absoluteMean: absolute / total,
        increasingPercent: (inc / total) * 100,
        decreasingPercent: (dec / total) * 100,
        unchangedPercent: (eq / total) * 100,
      };
    }
    return {
      loaded: !!data,
      busy,
      queued: !!queuedRun,
      historyPending: !!historyWant,
      active: temporal.active,
      pending: !!temporal.want || !!temporal.historyWant,
      request: !!temporal.request,
      shownMode,
      selected,
      playing,
      day: +$('day').value,
      config: t?.q,
      stats: t?.stats,
      manual,
      lengths: t ? [t.reference.length, t.comparison.length, t.difference.length] : null,
      selectedValues:
        t && selected >= 0
          ? [t.reference[selected], t.comparison[selected], t.difference[selected]]
          : null,
      allZero: t ? Array.from(t.difference).every((v) => v === 0) : null,
      allWhite: faceColors ? faceColors.every((v) => v === 1) : null,
      history: h
        ? {
            face: h.face,
            referenceDays: h.referenceDays,
            comparisonDays: h.comparisonDays,
            referenceYear: h.q.referenceYear,
            comparisonYear: h.q.comparisonYear,
            february29: [
              temporalValueAt(h.reference, h.q.referenceYear, 59),
              temporalValueAt(h.comparison, h.q.comparisonYear, 59),
            ],
            march1: [
              temporalValueAt(h.reference, h.q.referenceYear, 60),
              temporalValueAt(h.comparison, h.q.comparisonYear, 60),
            ],
            expectedMarch1: [
              h.reference[h.q.referenceYear % 4 === 0 ? 60 : 59],
              h.comparison[h.q.comparisonYear % 4 === 0 ? 60 : 59],
            ],
          }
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
      },
      sidebar: { x: a.x, y: a.y, width: a.width, height: a.height },
      canvases: document.querySelectorAll('canvas').length,
      geometryCount: renderer.info.memory.geometries,
    };
  };
  window.__temporalTest = {
    snapshot,
    saveGeometry() {
      savedBuffer = mesh.geometry.attributes.position.array;
      savedPositions = Float32Array.from(savedBuffer);
    },
    geometryUnchanged() {
      const a = mesh.geometry.attributes.position.array;
      return a === savedBuffer && savedPositions.every((v, i) => v === a[i]);
    },
    save() {
      const t = temporal.result;
      window.__priorComparison = {
        reference: Float64Array.from(t.reference),
        comparison: Float64Array.from(t.comparison),
        difference: Float64Array.from(t.difference),
      };
    },
    reverseError() {
      const p = window.__priorComparison,
        t = temporal.result;
      let e = 0;
      for (let i = 0; i < t.difference.length; i++)
        e = Math.max(
          e,
          Math.abs(t.reference[i] - p.comparison[i]),
          Math.abs(t.comparison[i] - p.reference[i]),
          Math.abs(t.difference[i] + p.difference[i]),
        );
      return e;
    },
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
        await page.route(base, async (route) => {
          let html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
          const i = html.lastIndexOf('})();');
          assert.ok(i > 0);
          html = html.slice(0, i) + `(${diagnostics.toString()})();` + html.slice(i);
          await route.fulfill({ contentType: 'text/html', body: html });
        });
        await page.goto(base);
        await page.waitForFunction(() => window.__temporalTest?.snapshot().loaded);
        const snap = () => page.evaluate(() => window.__temporalTest.snapshot());
        const idle = async () =>
          page.waitForFunction(
            () => {
              const s = window.__temporalTest?.snapshot();
              return (
                s?.loaded && !s.busy && !s.queued && !s.historyPending && !s.pending && !s.request
              );
            },
            null,
            { timeout: 180000 },
          );
        const compare = async () => {
          await page.click('#runComparison');
          await idle();
          const s = await snap();
          assert.ok(s.active && s.config);
          assert.equal(s.shownMode, 'temporal');
          return s;
        };
        const input = async (id, value) =>
          page.locator('#' + id).evaluate((e, v) => {
            e.value = String(v);
            e.dispatchEvent(new Event('input', { bubbles: true }));
          }, value);
        await idle();
        assert.deepEqual(spatial, [200]);
        assert.equal((await snap()).canvases, 1);
        record('repository-subpath spatial loading and one canvas', { dpr });
        await page.locator('#temporalPanel > summary').click();
        assert.equal(await page.locator('#referenceYear').inputValue(), '2026');
        assert.equal(await page.locator('#comparisonYear').inputValue(), '2046');
        assert.equal(await page.locator('#referenceYear option').count(), 21);
        assert.equal(await page.locator('#comparisonYear option').count(), 21);
        let s = await compare();
        assert.deepEqual(s.lengths, [29468, 29468, 29468]);
        for (const k of [
          'referenceMean',
          'comparisonMean',
          'signedMean',
          'absoluteMean',
          'increasingPercent',
          'decreasingPercent',
          'unchangedPercent',
        ])
          near(s.stats[k], s.manual[k]);
        near(s.stats.increasingPercent + s.stats.decreasingPercent + s.stats.unchangedPercent, 100);
        const percentages = await page
          .locator('#comparisonStats tr')
          .evaluateAll((rows) =>
            rows
              .filter((r) => r.cells[0].textContent.startsWith('Area '))
              .map((r) => parseFloat(r.cells[1].textContent)),
          );
        near(
          percentages.reduce((a, b) => a + b, 0),
          100,
          1e-8,
        );
        record('default comparison, original areas and displayed area totals', {
          dpr,
          stats: s.stats,
        });
        const camera = s.camera,
          resources = s.geometryCount;
        await page.evaluate(() => window.__temporalTest.saveGeometry());
        for (const view of ['reference', 'comparison', 'difference']) {
          await page.selectOption('#comparisonView', view);
          await idle();
          await page.waitForTimeout(200);
          const v = await snap();
          cameraNear(v.camera, camera);
          assert.equal(v.geometryCount, resources);
          assert.equal(await page.evaluate(() => window.__temporalTest.geometryUnchanged()), true);
          assert.equal(v.gl.actual[0], v.gl.attributes[0]);
          assert.deepEqual(v.gl.viewport, [0, 0, ...v.gl.actual]);
          assert.equal(v.gl.scissor, false);
          if (view === 'reference') assert.deepEqual(v.scale, [0, 1, 'index']);
          if (view === 'comparison') assert.deepEqual(v.scale, [0, 1, 'index']);
          if (view === 'difference') assert.equal(v.scale[0], -v.scale[1]);
        }
        assert.ok(await page.locator('#play').isDisabled());
        record('three views share camera and correct GL backing viewport', {
          dpr,
          camera,
          gl: (await snap()).gl,
        });
        await page.locator('#comparisonStats').scrollIntoViewIfNeeded();
        await page.screenshot({ path: path.join(out, `temporal-difference-dpr${dpr}.png`) });
        await page.evaluate(() => window.__temporalTest.save());
        await page.selectOption('#referenceYear', '2046');
        await page.selectOption('#comparisonYear', '2026');
        s = await compare();
        near(await page.evaluate(() => window.__temporalTest.reverseError()), 0);
        record('reverse years reverses every face difference', { dpr });
        await page.selectOption('#referenceYear', '2026');
        await page.selectOption('#comparisonYear', '2026');
        s = await compare();
        assert.equal(s.allZero, true);
        assert.equal(s.allWhite, true);
        near(s.stats.unchangedPercent, 100);
        assert.equal(s.stats.signedMean, 0);
        record('identical years: exact zero and white map', { dpr });
        await page.selectOption('#referenceYear', '2027');
        await page.selectOption('#comparisonYear', '2028');
        await page.selectOption('#comparisonMetric', 'persistence');
        s = await compare();
        assert.match(await page.locator('#comparisonStats').textContent(), /pp/);
        const canvas = page.locator('#view canvas'),
          rect = await canvas.boundingBox();
        let picked = -1;
        for (const [x, y] of [
          [0.5, 0.5],
          [0.45, 0.55],
          [0.55, 0.55],
          [0.4, 0.5],
        ]) {
          await page.mouse.click(rect.x + rect.width * x, rect.y + rect.height * y);
          picked = (await snap()).selected;
          if (picked >= 0) break;
        }
        assert.ok(picked >= 0, 'temporal face picking missed every sample');
        await idle();
        assert.match(await page.locator('#faceInfo').textContent(), /Temporal difference/);
        record('actual analysis-face picking during comparison', { dpr, face: picked });
        await page.selectOption('#siteList select', '27916');
        await idle();
        s = await snap();
        assert.equal(s.selected, 27916);
        assert.equal(s.history.face, 27916);
        assert.equal(s.history.referenceDays, 365);
        assert.equal(s.history.comparisonDays, 366);
        assert.equal(s.history.february29[0], null);
        assert.ok(Number.isFinite(s.history.february29[1]));
        assert.deepEqual(s.history.march1, s.history.expectedMarch1);
        const nonLeap = await page.locator('#temporalReferencePath').getAttribute('d'),
          leap = await page.locator('#temporalComparisonPath').getAttribute('d');
        assert.equal((nonLeap.match(/M/g) || []).length, 2);
        assert.equal((leap.match(/M/g) || []).length, 1);
        for (const [label, value] of [
          ['2027 reference', s.selectedValues[0]],
          ['2028 comparison', s.selectedValues[1]],
          ['Temporal difference', s.selectedValues[2]],
        ]) {
          const row = page.locator('#faceInfo tr').filter({ hasText: label });
          assert.ok(
            (await row.textContent()).includes(
              value.toLocaleString('en-US', { minimumFractionDigits: 6, maximumFractionDigits: 6 }),
            ),
          );
        }
        const focusedCamera = s.camera,
          focusedResources = s.geometryCount;
        for (const view of ['reference', 'comparison', 'difference']) {
          await page.selectOption('#comparisonView', view);
          await idle();
          await page.waitForTimeout(120);
          const v = await snap();
          cameraNear(v.camera, focusedCamera);
          assert.equal(v.geometryCount, focusedResources);
          assert.equal(await page.evaluate(() => window.__temporalTest.geometryUnchanged()), true);
        }
        record('focused site retains camera and resources across comparison views', { dpr });
        const annualDay = s.day;
        await page.locator('#moistureChart').focus();
        await page.keyboard.press('Home');
        for (let i = 0; i < 59; i++) await page.keyboard.press('ArrowRight');
        assert.match(await page.locator('#historyStats').textContent(), /02-29/);
        assert.match(await page.locator('#historyStats').textContent(), /No February 29/);
        assert.equal((await snap()).day, annualDay);
        assert.equal((await snap()).shownMode, 'temporal');
        record('monitoring-site values and leap-calendar overlay with honest gap', {
          dpr,
          history: s.history,
        });
        // Camera invariance was checked above; reset only for an uncropped evidence image.
        await page.locator('#reset').click();
        await page.locator('#moistureChart').scrollIntoViewIfNeeded();
        await page.screenshot({ path: path.join(out, `temporal-history-dpr${dpr}.png`) });
        // Rapid comparison edits while a worker result is pending must not repaint stale data.
        await page.selectOption('#comparisonModel', 'MRI-ESM2-0');
        await page.selectOption('#comparisonYear', '2030');
        await page.click('#runComparison');
        await page.selectOption('#comparisonYear', '2046');
        await page.selectOption('#comparisonMetric', 'peak');
        s = await compare();
        assert.equal(s.config.comparisonYear, 2046);
        assert.equal(s.config.metric, 'peak');
        assert.equal(s.config.key, 'MRI-ESM2-0|ssp585');
        await input('alpha', 0.19);
        await idle();
        assert.equal((await snap()).active, false);
        assert.ok(await page.locator('#comparisonResults').isHidden());
        s = await compare();
        assert.equal(s.config.a, 0.19);
        record('latest comparison and shared parameter invalidation', { dpr, config: s.config });
        await page.click('#exitComparison');
        await idle();
        assert.equal((await snap()).active, false);
        await page.selectOption('#metric', '0');
        await idle();
        assert.ok(await page.locator('#play').isEnabled());
        assert.equal(await page.locator('#temporalReferencePath').count(), 0);
        assert.ok(await page.locator('#moisturePath').isVisible());
        await page.selectOption('#speed', '10');
        const day = (await snap()).day;
        await page.click('#play');
        await page.waitForTimeout(600);
        await page.click('#pause');
        await idle();
        assert.ok((await snap()).day > day);
        record('return to ordinary daily mode and playback', { dpr });
        await page.selectOption('#metric', 'priority');
        await idle();
        assert.match(await page.locator('#mean').textContent(), /37\.512/);
        record('imported priority is unchanged', { dpr });
        assert.equal((await snap()).canvases, 1);
      } finally {
        await context.close();
      }
    }
    assert.deepEqual(errors, []);
    record('no uncaught browser errors');
  } finally {
    await browser.close();
    fs.writeFileSync(
      path.join(out, 'temporal-browser-results.json'),
      JSON.stringify({ records, errors }, null, 2),
    );
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
