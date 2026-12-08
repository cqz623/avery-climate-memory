// Browser integration check. Install Playwright outside this repository, then set
// PLAYWRIGHT_MODULE to its module path and CHROME_PATH to a Chrome executable.
// Serve the repository at BASE_URL (default includes the GitHub Pages subpath).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:8765/avery-climate-memory/';
const logs = [];
const record = (name, detail) => {
  logs.push({ name, detail });
  console.log('PASS', name, JSON.stringify(detail ?? ''));
};
(async () => {
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
    args: process.env.NATIVE_GL === '1'
      ? ['--no-sandbox']
      : ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1400, height: 1000 },
      deviceScaleFactor: Number(process.env.TEST_DPR || 1),
    }),
      errors = [],
      requests = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (r) => {
      if (r.url().includes('avery_spatial_data.json'))
        requests.push({ url: r.url(), status: r.status() });
    });
    // Read-only diagnostics injected only into this test response, never into production.
    await page.route(base, async (route) => {
      let html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
      const end = html.lastIndexOf('})();');
      assert.ok(end > 0);
      html =
        html.slice(0, end) +
        `window.__averyTest={snapshot:()=>({loaded:!!data,selected,shownMode,shownConfig,playing,busy,dirty,queued:!!queuedRun,historyPending:!!historyWant,historyMatches:!!historyData&&historyData.sig===historySignature(),historyDays:historyData?.days,historyFace:historyData?.face,daily:historyData?.series[+$('day').value-1],selectedValue:values?.[selected],historyMean:historyData?.mean,historyPeak:historyData?.peak,wetDays:historyData?.wetDays,longest:historyData?.longest,events:historyData?.events,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,objects:scene.children.length,position:camera.position.toArray(),target:controls.target.toArray(),layers:{reference:reference.visible,context:context.visible,ground:ground.visible,analysis:mesh?.visible,edges:edgeMesh?.visible,sites:siteGroup?.visible}})};` +
        html.slice(end);
      await route.fulfill({ contentType: 'text/html', body: html });
    });
    await page.goto(base);
    const snap = () => page.evaluate(() => window.__averyTest.snapshot());
    const idle = async () => {
      await page.waitForFunction(
        () => {
          const s = window.__averyTest?.snapshot();
          return s?.loaded && !s.busy && !s.queued && !s.historyPending && !s.dirty;
        },
        { timeout: 180000 },
      );
    };
    const input = async (id, value) =>
      page.locator('#' + id).evaluate((el, v) => {
        el.value = String(v);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }, value);
    const mode = async (m) => {
      await page.selectOption('#metric', m);
      await idle();
      assert.equal((await snap()).shownMode, m);
    };
    await idle();
    assert.deepEqual(requests, [
      { url: new URL('avery_spatial_data.json', base).href, status: 200 },
    ]);
    assert.match(await page.locator('#mean').textContent(), /37\.512/);
    assert.ok(await page.locator('#play').isDisabled());
    record('automatic JSON loading at repository subpath', requests);
    await mode('0');
    assert.equal((await snap()).shownConfig.day, 276);
    record('reference daily map', await page.locator('#mean').textContent());
    // Actual canvas picking; no direct call to inspect().
    const canvas = page.locator('#view canvas'),
      rect = await canvas.boundingBox();
    let picked = -1;
    for (const [x, y] of [
      [0.5, 0.5],
      [0.45, 0.6],
      [0.55, 0.6],
      [0.4, 0.5],
      [0.6, 0.5],
    ]) {
      await page.mouse.click(rect.x + rect.width * x, rect.y + rect.height * y);
      picked = (await snap()).selected;
      if (picked >= 0) break;
    }
    assert.ok(picked >= 0);
    await idle();
    assert.equal((await snap()).historyFace, picked);
    record('original analysis face picking and history', picked);
    const beforeOrbit = (await snap()).position;
    await page.mouse.move(rect.x + rect.width * 0.5, rect.y + rect.height * 0.4);
    await page.mouse.down();
    await page.mouse.move(rect.x + rect.width * 0.55, rect.y + rect.height * 0.43, { steps: 8 });
    await page.mouse.up();
    await page.waitForTimeout(400);
    assert.notDeepEqual((await snap()).position, beforeOrbit);
    const beforeZoom = (await snap()).position;
    await canvas.hover();
    await page.mouse.wheel(0, -200);
    await page.waitForTimeout(400);
    assert.notDeepEqual((await snap()).position, beforeZoom);
    const beforePan = (await snap()).target;
    await page.mouse.move(rect.x + rect.width * 0.5, rect.y + rect.height * 0.4);
    await page.mouse.down({ button: 'right' });
    await page.mouse.move(rect.x + rect.width * 0.53, rect.y + rect.height * 0.42, { steps: 8 });
    await page.mouse.up({ button: 'right' });
    await page.waitForTimeout(400);
    assert.notDeepEqual((await snap()).target, beforePan);
    record('orbit, zoom and right-drag pan');
    await page.selectOption('#siteList select', '27916');
    await idle();
    let s = await snap();
    assert.equal(s.historyFace, 27916);
    assert.ok(await page.locator('#moistureChart').isVisible());
    assert.ok(Math.abs(s.daily - 0.182132) < 0.0000005);
    assert.equal(s.daily, s.selectedValue);
    assert.match(await page.locator('#faceInfo').textContent(), /G2-H/);
    record('monitoring site history and displayed daily value', s.daily);
    const baselineMemory = { geometries: s.geometries, textures: s.textures, objects: s.objects };
    for (const speed of [1, 5, 10]) {
      await input('day', 100);
      await idle();
      await page.selectOption('#speed', String(speed));
      const start = Date.now();
      await page.click('#play');
      await page.waitForTimeout(1800);
      await page.click('#pause');
      await idle();
      s = await snap();
      const elapsed = (Date.now() - start) / 1000,
        advanced = s.shownConfig.day - 100;
      assert.ok(
        advanced >= Math.max(1, Math.floor((elapsed - 0.8) * speed)),
        `${speed}: ${advanced} in ${elapsed}`,
      );
      assert.ok(
        advanced <= Math.ceil((elapsed + 0.4) * speed),
        `${speed}: ${advanced} in ${elapsed}`,
      );
      assert.equal(s.daily, s.selectedValue);
      assert.equal(+(await page.locator('#timelineDay').inputValue()), s.shownConfig.day);
      assert.ok(
        (await page.locator('#climateDate').textContent()).includes(
          await page.locator('#timelineDate').textContent(),
        ),
      );
      const pausedDay = s.shownConfig.day;
      await page.waitForTimeout(350);
      assert.equal((await snap()).shownConfig.day, pausedDay);
      record('playback / pause at ' + speed + ' simulated days per second', { advanced, elapsed });
    }
    await page.click('#restart');
    await idle();
    assert.equal((await snap()).shownConfig.day, 1);
    await input('timelineDay', 276);
    await idle();
    assert.equal((await snap()).shownConfig.day, 276);
    assert.match(await page.locator('#historyDaily').textContent(), /2046-10-03/);
    record('restart and timeline scrubbing');
    s = await snap();
    assert.deepEqual(
      { geometries: s.geometries, textures: s.textures, objects: s.objects },
      baselineMemory,
    );
    record('stable renderer resources through all playback speeds', baselineMemory);
    await page.locator('#moistureChart').scrollIntoViewIfNeeded();
    let chart = await page.locator('#moistureChart').boundingBox();
    await page.mouse.click(
      chart.x + (chart.width * (28 + (99 / 364) * 304)) / 340,
      chart.y + chart.height * 0.4,
    );
    await idle();
    const clickedDay = (await snap()).shownConfig.day;
    assert.ok(Math.abs(clickedDay - 100) <= 1);
    await page.locator('#moistureChart').focus();
    await page.keyboard.press('ArrowRight');
    await idle();
    assert.equal((await snap()).shownConfig.day, clickedDay + 1);
    record('chart click and keyboard date selection');
    await input('year', 2028);
    await idle();
    assert.equal((await snap()).historyDays, 366);
    assert.equal(await page.locator('#timelineDay').getAttribute('max'), '366');
    await input('day', 59);
    await idle();
    assert.equal(await page.locator('#timelineDate').textContent(), '2028-02-28');
    await page.selectOption('#speed', '1');
    await page.click('#play');
    await page.waitForFunction(
      () => document.querySelector('#timelineDate').textContent === '2028-02-29',
      { timeout: 5000 },
    );
    await page.click('#pause');
    await idle();
    await input('day', 61);
    await idle();
    assert.equal(await page.locator('#timelineDate').textContent(), '2028-03-01');
    await input('day', 366);
    await idle();
    assert.equal(await page.locator('#timelineDate').textContent(), '2028-12-31');
    await input('year', 2029);
    await idle();
    assert.equal(await page.locator('#day').inputValue(), '365');
    assert.equal((await snap()).historyDays, 365);
    record('leap-day playback and non-leap-year clamping');
    await input('day', 100);
    await idle();
    await page.click('#play');
    await input('alpha', 0.21);
    assert.equal((await snap()).playing, false);
    await input('alpha', 0.22);
    await input('alpha', 0.23);
    await input('beta', 0.27);
    await input('threshold', 0.35);
    await page.selectOption('#model', 'MRI-ESM2-0');
    await page.selectOption('#scenario', 'ssp245');
    await page.selectOption('#solar', '0');
    await idle();
    s = await snap();
    assert.equal(s.shownConfig.a, 0.23);
    assert.equal(s.shownConfig.b, 0.27);
    assert.equal(s.shownConfig.th, 0.35);
    assert.equal(s.shownConfig.method, 0);
    assert.equal(s.shownConfig.key, 'MRI-ESM2-0|ssp245');
    assert.equal(s.historyMatches, true);
    assert.equal(s.daily, s.selectedValue);
    record('parameter edits pause playback and latest settings win', s.shownConfig);
    // Restore reference settings and cover every existing visualization mode.
    await input('year', 2046);
    await input('alpha', 0.15);
    await input('beta', 0.2);
    await input('threshold', 0.4);
    await page.selectOption('#model', 'ACCESS-CM2');
    await page.selectOption('#scenario', 'ssp585');
    await page.selectOption('#solar', '1');
    await idle();
    for (const m of [
      'priority',
      'wdr',
      'sr',
      'k',
      'orientation',
      '7',
      '8',
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
      '9',
      '10',
      'abs',
      'signed',
      'spread',
      'robust',
    ]) {
      await mode(m);
      assert.equal(await page.locator('#play').isDisabled(), !['0', '7', '8'].includes(m));
      assert.equal((await snap()).historyMatches, true);
      record('existing visualization mode ' + m, await page.locator('#mean').textContent());
    }
    await mode('priority');
    const priorityMean = await page.locator('#mean').textContent();
    await input('alpha', 0.17);
    await input('day', 220);
    await idle();
    assert.equal(await page.locator('#mean').textContent(), priorityMean);
    assert.match(await page.locator('#fixedNote').textContent(), /do not recalculate/);
    assert.ok(await page.locator('#play').isDisabled());
    record('imported priority stays fixed when simulation changes', priorityMean);
    for (const [id, key] of [
      ['context', 'context'],
      ['referenceLayer', 'reference'],
      ['edges', 'edges'],
      ['sites', 'sites'],
      ['analysisLayer', 'analysis'],
    ]) {
      await page.locator('#' + id).setChecked(false);
      assert.equal((await snap()).layers[key], false);
      await page.locator('#' + id).setChecked(true);
      assert.equal((await snap()).layers[key], true);
    }
    assert.equal((await snap()).layers.ground, true);
    record('all layer toggles and ground visibility');
    await page.selectOption('#siteList select', '10650');
    await idle();
    assert.equal((await snap()).historyFace, 10650);
    assert.match(await page.locator('#faceInfo').textContent(), /G2-L/);
    record('second monitoring site selection');
    await mode('0');
    for (let i = 0; i < 10; i++) {
      await page.selectOption('#siteList select', i % 2 ? '10650' : '27916');
      await idle();
    }
    await page.waitForTimeout(150);
    s = await snap();
    const warmedMemory = { geometries: s.geometries, textures: s.textures, objects: s.objects };
    await input('day', 100);
    await idle();
    await page.selectOption('#speed', '10');
    await page.click('#play');
    await page.waitForTimeout(3000);
    await page.click('#pause');
    await idle();
    s = await snap();
    assert.deepEqual(
      { geometries: s.geometries, textures: s.textures, objects: s.objects },
      warmedMemory,
    );
    record(
      'stable renderer geometry, texture and scene-object counts after playback and selections',
      warmedMemory,
    );
    await page.locator('#reset').click();
    await page.locator('#moistureChart').scrollIntoViewIfNeeded();
    await page.screenshot({
      path: process.env.SCREENSHOT_PATH || path.join(__dirname, '../../../browser-validation.png'),
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('#play').scrollIntoViewIfNeeded();
    assert.ok(await page.locator('#play').isVisible());
    assert.ok(await page.locator('#timelineDay').isVisible());
    record('narrow viewport timeline remains accessible');
    assert.deepEqual(errors, []);
    record('no uncaught browser errors');
    if (process.env.BROWSER_REPORT)
      fs.writeFileSync(process.env.BROWSER_REPORT, JSON.stringify(logs, null, 2));
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
