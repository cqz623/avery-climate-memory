// V6.2 scenario comparison integration checks. Test dependencies remain outside the deployed site.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:8765/avery-climate-memory/';
const out = process.env.V62_OUTPUT || path.join(__dirname, '../validation/v6.2');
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
      displayedMatches: t ? values?.every((v, i) => v === t[$('comparisonView').value][i]) : null,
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
            referenceKey: h.q.key,
            comparisonKey: h.q.comparisonKey,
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
  window.__scenarioTest = {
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
      window.__priorScenarioComparison = {
        reference: Float64Array.from(t.reference),
        comparison: Float64Array.from(t.comparison),
        difference: Float64Array.from(t.difference),
      };
    },
    reverseError() {
      const p = window.__priorScenarioComparison,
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
        await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 90000 });
        await page
          .waitForFunction(() => window.__scenarioTest?.snapshot().loaded, null, { timeout: 90000 })
          .catch(async (e) => {
            console.error(
              'INITIAL_STATE',
              JSON.stringify(
                await page.evaluate(() => ({
                  status: document.querySelector('#status')?.textContent,
                  error: document.querySelector('#error')?.textContent,
                  viewError: document.querySelector('#viewError')?.textContent,
                  canvas: !!document.querySelector('canvas'),
                  diagnostics: !!window.__scenarioTest,
                })),
              ),
              'SPATIAL',
              spatial,
            );
            throw e;
          });
        const snap = () => page.evaluate(() => window.__scenarioTest.snapshot());
        const idle = async () =>
          page.waitForFunction(
            () => {
              const s = window.__scenarioTest?.snapshot();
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
          await page.waitForTimeout(200);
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
        const scenarioIdentity = (
          s,
          reference = 'ssp245',
          comparison = 'ssp585',
          year = 2046,
          model = 'ACCESS-CM2',
        ) => {
          assert.equal(s.config.comparisonMode, 'scenario');
          assert.equal(s.config.key, model + '|' + reference);
          assert.equal(s.config.comparisonKey, model + '|' + comparison);
          assert.equal(s.config.referenceYear, year);
          assert.equal(s.config.comparisonYear, year);
        };
        const originalStats = (s) => {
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
          near(
            s.stats.increasingPercent + s.stats.decreasingPercent + s.stats.unchangedPercent,
            100,
          );
        };
        await idle();
        assert.deepEqual(spatial, [200]);
        assert.equal((await snap()).canvases, 1);
        await page.locator('#temporalPanel > summary').click();
        assert.match(
          await page.locator('#temporalPanel > summary').textContent(),
          /Climate comparison/i,
        );
        assert.equal(await page.locator('#comparisonMode').inputValue(), 'temporal');
        assert.ok(await page.locator('#comparisonMode option[value="model"]').isDisabled());
        assert.equal(await page.locator('#temporalPanel').count(), 1);
        assert.equal(await page.locator('#runComparison').count(), 1);
        assert.equal(await page.locator('#comparisonStats').count(), 1);
        assert.ok(await page.locator('#referenceYear').isVisible());
        assert.ok(await page.locator('#comparisonScenario').isVisible());
        await page.selectOption('#comparisonMode', 'scenario');
        await idle();
        assert.ok(await page.locator('#referenceYear').isHidden());
        assert.ok(await page.locator('#comparisonYear').isHidden());
        assert.ok(await page.locator('#comparisonScenario').isHidden());
        for (const id of [
          'scenarioReference',
          'scenarioComparison',
          'scenarioYear',
          'comparisonModel',
          'comparisonSolar',
          'comparisonMetric',
        ])
          assert.ok(await page.locator('#' + id).isVisible());
        assert.equal(await page.locator('#scenarioReference').inputValue(), 'ssp245');
        assert.equal(await page.locator('#scenarioComparison').inputValue(), 'ssp585');
        assert.equal(await page.locator('#scenarioYear').inputValue(), '2046');
        assert.equal(await page.locator('#scenarioYear option').count(), 21);
        assert.equal(await page.locator('#comparisonModel option').count(), 3);
        assert.equal(await page.locator('#comparisonSolar').inputValue(), '1');
        for (const [id, value] of [
          ['alpha', '0.15'],
          ['beta', '0.2'],
          ['threshold', '0.4'],
        ])
          near(+(await page.locator('#' + id).inputValue()), +value);
        record('unified panel, preserved temporal controls and scenario defaults', { dpr });
        let s = await compare();
        scenarioIdentity(s);
        originalStats(s);
        const contextText = await page.locator('#comparisonContext').textContent();
        for (const token of [
          'ACCESS-CM2',
          '2046',
          'SSP2-4.5',
          'SSP5-8.5',
          'Seasonal',
          '0.15',
          '0.20',
          '0.40',
        ])
          assert.ok(
            contextText.includes(token),
            `missing comparison identity ${token}: ${contextText}`,
          );
        const panelText = await page.locator('#temporalPanel').textContent();
        assert.match(panelText, /normaliz/i);
        assert.match(panelText, /own|each/i);
        assert.match(panelText, /variability/i);
        assert.match(panelText, /forcing/i);
        assert.match(panelText, /not calibrated|uncalibrated|not.*material moisture/i);
        const displayed = await page
          .locator('#comparisonStats tr')
          .evaluateAll((rows) =>
            rows
              .filter((r) => r.cells[0].textContent.startsWith('Area '))
              .map((r) => parseFloat(r.cells[1].textContent)),
          );
        near(
          displayed.reduce((a, b) => a + b, 0),
          100,
          1e-8,
        );
        record('scenario identities, original-area results and scientific disclosure', {
          dpr,
          stats: s.stats,
          config: s.config,
        });
        const camera = s.camera,
          resources = s.geometryCount;
        await page.evaluate(() => window.__scenarioTest.saveGeometry());
        for (const view of ['reference', 'comparison', 'difference']) {
          await page.selectOption('#comparisonView', view);
          await idle();
          await page.waitForTimeout(150);
          const v = await snap();
          cameraNear(v.camera, camera);
          assert.equal(v.geometryCount, resources);
          assert.equal(await page.evaluate(() => window.__scenarioTest.geometryUnchanged()), true);
          assert.deepEqual(v.gl.actual, v.gl.attributes);
          assert.deepEqual(v.gl.viewport, [0, 0, ...v.gl.actual]);
          assert.equal(v.gl.scissor, false);
          assert.equal(v.canvases, 1);
          assert.equal(v.displayedMatches, true, 'viewer paints the wrong scenario array');
          if (view !== 'difference') assert.deepEqual(v.scale, [0, 1, 'index']);
          else assert.equal(v.scale[0], -v.scale[1]);
          if (dpr === 2) {
            await page.locator('#comparisonStats').scrollIntoViewIfNeeded();
            await page.screenshot({ path: path.join(out, `scenario-${view}-dpr2.png`) });
          }
        }
        assert.ok(await page.locator('#play').isDisabled());
        record('three scenario views preserve camera, geometry and actual GL viewport', {
          dpr,
          camera,
          gl: (await snap()).gl,
        });
        await page.evaluate(() => window.__scenarioTest.save());
        await page.selectOption('#scenarioReference', 'ssp585');
        await page.selectOption('#scenarioComparison', 'ssp245');
        s = await compare();
        scenarioIdentity(s, 'ssp585', 'ssp245');
        near(await page.evaluate(() => window.__scenarioTest.reverseError()), 0);
        record('reversing scenarios reverses all 29468 differences', { dpr });
        await page.selectOption('#scenarioReference', 'ssp245');
        await page.selectOption('#scenarioComparison', 'ssp245');
        s = await compare();
        assert.equal(s.allZero, true);
        assert.equal(s.allWhite, true);
        assert.equal(s.stats.signedMean, 0);
        assert.equal(s.stats.absoluteMean, 0);
        near(s.stats.unchangedPercent, 100);
        record('identical scenarios are exact zero with a white difference map', { dpr });
        await page.selectOption('#scenarioComparison', 'ssp585');
        for (const metric of ['mean', 'persistence', 'longest', 'peak']) {
          await page.selectOption('#comparisonMetric', metric);
          s = await compare();
          scenarioIdentity(s);
          originalStats(s);
          const text = await page.locator('#comparisonStats').textContent();
          assert.match(
            text,
            metric === 'persistence' ? /pp/ : metric === 'longest' ? /days/ : /index/,
          );
          record('scenario metric ' + metric + ' shares existing statistics', {
            dpr,
            stats: s.stats,
          });
        }
        await page.selectOption('#scenarioYear', '2028');
        await page.selectOption('#comparisonMetric', 'mean');
        s = await compare();
        scenarioIdentity(s, 'ssp245', 'ssp585', 2028);
        // Actual picking through the original triangle-to-face mapping.
        const canvas = page.locator('#view canvas'),
          r = await canvas.boundingBox();
        let face = -1;
        for (const [x, y] of [
          [0.5, 0.5],
          [0.45, 0.55],
          [0.55, 0.55],
          [0.4, 0.5],
        ]) {
          await page.mouse.click(r.x + r.width * x, r.y + r.height * y);
          face = (await snap()).selected;
          if (face >= 0) break;
        }
        assert.ok(face >= 0);
        await idle();
        record('actual face picking while scenario comparison is active', { dpr, face });
        for (const faceID of ['27916', '10650']) {
          await page.selectOption('#siteList select', faceID);
          await idle();
          s = await snap();
          assert.equal(s.selected, +faceID);
          assert.equal(s.history.face, +faceID);
          assert.equal(s.history.referenceDays, 366);
          assert.equal(s.history.comparisonDays, 366);
          assert.equal(s.history.referenceKey, 'ACCESS-CM2|ssp245');
          assert.equal(s.history.comparisonKey, 'ACCESS-CM2|ssp585');
          assert.ok(s.history.february29.every(Number.isFinite));
          assert.deepEqual(s.history.march1, s.history.expectedMarch1);
          const text = await page.locator('#faceInfo').textContent();
          assert.match(text, /SSP2-4.5/);
          assert.match(text, /SSP5-8.5/);
          for (const value of s.selectedValues)
            assert.ok(
              text.includes(
                value.toLocaleString('en-US', {
                  minimumFractionDigits: 6,
                  maximumFractionDigits: 6,
                }),
              ),
            );
        }
        for (const id of ['temporalReferencePath', 'temporalComparisonPath'])
          assert.equal(
            ((await page.locator('#' + id).getAttribute('d')).match(/M/g) || []).length,
            1,
          );
        const annualDay = s.day;
        await page.locator('#moistureChart').focus();
        await page.keyboard.press('Home');
        for (let i = 0; i < 59; i++) await page.keyboard.press('ArrowRight');
        assert.match(await page.locator('#historyStats').textContent(), /02-29/);
        assert.match(await page.locator('#historyStats').textContent(), /SSP2-4.5/);
        assert.match(await page.locator('#historyStats').textContent(), /SSP5-8.5/);
        assert.doesNotMatch(await page.locator('#historyStats').textContent(), /No February 29/);
        assert.equal((await snap()).day, annualDay);
        assert.equal((await snap()).shownMode, 'temporal');
        const historyContext = await page.locator('#historyContext').textContent();
        for (const token of [
          'ACCESS-CM2',
          '2028',
          'SSP2-4.5',
          'SSP5-8.5',
          'Seasonal',
          '0.15',
          '0.20',
          '0.40',
        ])
          assert.ok(historyContext.includes(token), 'history identity missing ' + token);
        await page.locator('#reset').click();
        await page.locator('#moistureChart').scrollIntoViewIfNeeded();
        await page.screenshot({ path: path.join(out, `scenario-history-dpr${dpr}.png`) });
        record('both monitoring sites retain true scenario histories and leap-day values', {
          dpr,
          history: s.history,
        });
        // Shared edits invalidate both experiment outputs, never leave a stale comparison.
        await input('alpha', 0.19);
        await idle();
        assert.equal((await snap()).active, false);
        assert.ok(await page.locator('#comparisonResults').isHidden());
        await page.selectOption('#comparisonModel', 'MRI-ESM2-0');
        await page.selectOption('#comparisonSolar', '0');
        s = await compare();
        scenarioIdentity(s, 'ssp245', 'ssp585', 2028, 'MRI-ESM2-0');
        assert.equal(s.config.a, 0.19);
        assert.equal(s.config.method, 0);
        const editedContext = await page.locator('#comparisonContext').textContent();
        for (const token of ['MRI-ESM2-0', '2028', 'SSP2-4.5', 'SSP5-8.5', 'Annual', '0.19'])
          assert.ok(editedContext.includes(token));
        record('shared model, solar method and parameter edits invalidate both scenarios', {
          dpr,
          config: s.config,
        });
        await page.selectOption('#scenarioYear', '2030');
        await page.click('#runComparison');
        await page.selectOption('#scenarioYear', '2046');
        await page.selectOption('#scenarioComparison', 'ssp245');
        s = await compare();
        scenarioIdentity(s, 'ssp245', 'ssp245', 2046, 'MRI-ESM2-0');
        assert.equal(s.allZero, true);
        record('latest scenario request wins after rapid edits', { dpr });
        // Restore temporal mode through the same panel and components.
        await page.selectOption('#comparisonMode', 'temporal');
        await page.selectOption('#comparisonModel', 'ACCESS-CM2');
        await page.selectOption('#comparisonSolar', '1');
        await page.selectOption('#comparisonScenario', 'ssp585');
        await page.selectOption('#referenceYear', '2026');
        await page.selectOption('#comparisonYear', '2046');
        await input('alpha', 0.15);
        await page.selectOption('#comparisonMetric', 'mean');
        s = await compare();
        assert.equal(s.config.comparisonMode, 'temporal');
        assert.equal(s.config.key, 'ACCESS-CM2|ssp585');
        assert.equal(s.config.referenceYear, 2026);
        assert.equal(s.config.comparisonYear, 2046);
        near(s.stats.referenceMean, 0.2524214917915507);
        near(s.stats.comparisonMean, 0.24692502809488137);
        near(s.stats.signedMean, -0.005496463696675899);
        assert.ok(await page.locator('#scenarioYear').isHidden());
        assert.ok(await page.locator('#referenceYear').isVisible());
        record('V6.1 temporal comparison is numerically unchanged in the unified panel', {
          dpr,
          stats: s.stats,
        });
        await page.click('#exitComparison');
        await idle();
        await page.selectOption('#metric', '0');
        await idle();
        assert.ok(await page.locator('#play').isEnabled());
        assert.equal(await page.locator('#temporalReferencePath').count(), 0);
        assert.ok(await page.locator('#moisturePath').isVisible());
        await page.selectOption('#speed', '10');
        const day = (await snap()).day;
        await page.click('#play');
        await page.waitForTimeout(650);
        await page.click('#pause');
        await idle();
        assert.ok((await snap()).day > day);
        record('ordinary daily chart and playback remain operational', { dpr });
        await page.selectOption('#metric', 'priority');
        await idle();
        assert.match(await page.locator('#mean').textContent(), /37\.512/);
        assert.equal((await snap()).canvases, 1);
        record('imported priority remains fixed and one viewer is retained', { dpr });
      } finally {
        await context.close();
      }
    }
    assert.deepEqual(errors, []);
    record('no uncaught browser errors');
  } finally {
    await browser.close();
    fs.writeFileSync(
      path.join(out, 'scenario-browser-results.json'),
      JSON.stringify({ records, errors }, null, 2),
    );
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
