// V7.3 integration tests. External Playwright/pngjs are test-only dependencies.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { PNG } = require(process.env.PNG_MODULE || 'pngjs');
const base = process.env.BASE_URL || 'http://127.0.0.1:8765/avery-climate-memory/';
const out = process.env.V73_OUTPUT || path.join(__dirname, '../validation/v7.3');
fs.mkdirSync(out, { recursive: true });
const records = [],
  errors = [];
const record = (name, detail) => {
  records.push({ name, detail });
  console.log('PASS', name, JSON.stringify(detail || ''));
};
const near = (a, b, t = 1e-10) => assert.ok(Math.abs(a - b) <= t, `${a} vs ${b}`);
function originalDiagnostics() {
  window.__siteOriginal = {
    snapshot() {
      const gl = renderer.getContext(),
        rect = (e) => {
          const r = e.getBoundingClientRect();
          return { x: r.x, y: r.y, width: r.width, height: r.height };
        };
      return {
        loaded: !!data,
        busy,
        selected,
        viewport: [innerWidth, innerHeight],
        dpr: devicePixelRatio,
        canvas: rect(renderer.domElement),
        attributes: [renderer.domElement.width, renderer.domElement.height],
        buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
        glViewport: Array.from(gl.getParameter(gl.VIEWPORT)),
        scissor: gl.isEnabled(gl.SCISSOR_TEST),
        sidebar: rect(document.querySelector('aside')),
        timeline: rect(document.querySelector('.timeline')),
        camera: {
          position: camera.position.toArray(),
          target: controls.target.toArray(),
          view: camera.view ? { ...camera.view } : null,
        },
        faces: data?.metadata.face_count,
        canvases: document.querySelectorAll('canvas').length,
        geometries: renderer.info.memory.geometries,
        mode: shownMode,
        day: +$('day').value,
        siteIds: data?.monitoring_sites.map((s) => s.face_id),
      };
    },
    mapMatches(view) {
      const s = window.averySiteSelection.getState(),
        c = s.ctx;
      if (!c || shownMode !== 'siteSelection') return false;
      const eligible = new Set(s.filter?.ids || []),
        selected = new Set(s.plan?.ids || []);
      for (let i = 0; i < c.n; i++) {
        let expected;
        if (view === 'priority') expected = c.priority[i];
        if (view === 'agreement') expected = c.overlap.count[i];
        if (view === 'response') {
          if (selected.has(i)) expected = 0;
          else {
            let a = 0,
              b = 0,
              d = 0;
            for (const j of selected) {
              a += c.responses.alpha[j] ** 2;
              b += c.responses.alpha[j] * c.responses.beta[j];
              d += c.responses.beta[j] ** 2;
            }
            const ld = (a, b, d) => {
              const hi = (a + d + Math.hypot(a - d, 2 * b)) / 2,
                lo = hi ? Math.max(0, (a * d - b * b) / hi) : 0;
              return (
                Math.log(hi + s.plan.constraints.lambda) + Math.log(lo + s.plan.constraints.lambda)
              );
            };
            const x = c.responses.alpha[i],
              y = c.responses.beta[i];
            expected = Math.max(0, ld(a + x * x, b + x * y, d + y * y) - ld(a, b, d));
          }
        }
        if (view === 'eligibility') {
          expected = eligible.has(i) ? 1 : 0;
          if (
            expected &&
            document
              .querySelector('#ssApproved')
              .value.split(/[\s,;]+/)
              .filter(Boolean)
              .map(Number)
              .includes(i)
          )
            expected = 2;
          if (
            document
              .querySelector('#ssExcluded')
              .value.split(/[\s,;]+/)
              .filter(Boolean)
              .map(Number)
              .includes(i)
          )
            expected = 3;
        }
        if (view === 'sites') expected = selected.has(i) ? 1 : 0;
        if (view === 'roles') {
          const role = s.plan?.sites.find((v) => v.faceId === i)?.primaryRole;
          expected = selected.has(i)
            ? {
                exposure: 1,
                climate: 2,
                parameter: 3,
                solar: 4,
                control: 5,
                priority: 6,
                locked: 7,
                'orientation-coverage': 8,
                manual: 9,
              }[role] || 9
            : 0;
        }
        if (view === 'response' ? Math.abs(values[i] - expected) > 1e-9 : values[i] !== expected)
          return false;
      }
      return true;
    },
    originalSites() {
      return data.monitoring_sites.map((s) => ({
        faceId: s.face_id,
        label: s.label,
        sourcePosition: s.position,
        actualDisplay: siteGroup.children
          .find((p) => p.userData.face === s.face_id)
          .position.toArray(),
        expectedDisplay: displayPoint(...s.position),
      }));
    },
    ordinaryPickPoint() {
      const r = renderer.domElement.getBoundingClientRect(),
        m = window.averySiteSelection.getState().markers;
      for (const x of [0.32, 0.4, 0.5, 0.6, 0.68])
        for (const y of [0.42, 0.5, 0.58, 0.65]) {
          const px = r.x + x * r.width,
            py = r.y + y * r.height;
          if (m.some((p) => Math.hypot(p.x - px, p.y - py) < 20)) continue;
          const ray = new THREE.Raycaster();
          ray.setFromCamera(new THREE.Vector2(2 * x - 1, 1 - 2 * y), camera);
          const hit = ray.intersectObject(mesh, false)[0];
          if (hit) return { x: px, y: py, faceId: data.geometry.triangle_face_ids[hit.faceIndex] };
        }
      return null;
    },
    proposalsVisible(visible) {
      const groups = scene.children.filter((g) => g.userData?.sharedResources);
      for (const g of groups) g.visible = visible;
      return groups.length;
    },
    inspect(i) {
      inspect(i, false);
    },
    originalFace(i) {
      const g = data.geometry;
      return {
        center: g.face_centers.slice(i * 3, i * 3 + 3),
        orientation: data.face_data.orientation_ids[i],
        area: g.face_areas[i],
        display: displayPoint(...g.face_centers.slice(i * 3, i * 3 + 3)),
      };
    },
  };
}
function raster(bytes, s) {
  const png = PNG.sync.read(bytes),
    scale = png.width / s.viewport[0],
    w = Math.floor(s.canvas.width * scale),
    h = Math.floor((s.timeline.y - 8) * scale);
  let l = w,
    r = -1,
    t = h,
    b = -1,
    colored = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * png.width + x) * 4;
      if (
        Math.max(
          Math.abs(png.data[i] - 245),
          Math.abs(png.data[i + 1] - 243),
          Math.abs(png.data[i + 2] - 238),
        ) > 45
      ) {
        colored++;
        l = Math.min(l, x);
        r = Math.max(r, x);
        t = Math.min(t, y);
        b = Math.max(b, y);
      }
    }
  const box = [
    l / w,
    t / (s.canvas.height * scale),
    (r + 1) / w,
    (b + 1) / (s.canvas.height * scale),
  ];
  assert.ok(colored > w * h * 0.025, 'Insufficient actual rendered building pixels');
  assert.ok(box[0] > 0.025 && box[2] < 0.975, 'Cropped building raster');
  assert.ok(box[2] > 0.6 && box[3] > 0.5, 'Quarter-view rendering regression');
  return { size: [png.width, png.height], colored, box };
}
function markerPixels(bytes, points, dpr) {
  const png = PNG.sync.read(bytes),
    results = [];
  for (const p of points) {
    const hex = typeof p.color === 'string' ? parseInt(p.color.replace('#', ''), 16) : p.color;
    const color = Number.isFinite(hex) ? [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255] : p.rgb;
    if (!color || !Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
    const cx = Math.round(p.x * dpr),
      cy = Math.round(p.y * dpr),
      radius = Math.ceil((p.radiusCss || 12) * dpr);
    let matches = 0;
    for (let y = Math.max(0, cy - radius); y <= Math.min(png.height - 1, cy + radius); y++)
      for (let x = Math.max(0, cx - radius); x <= Math.min(png.width - 1, cx + radius); x++) {
        const i = (y * png.width + x) * 4;
        if (Math.max(...color.map((v, j) => Math.abs(png.data[i + j] - v))) < 45) matches++;
      }
    results.push({ faceId: p.faceId, kind: p.status || p.kind, point: [p.x, p.y], color, matches });
  }
  return results;
}
function markerDifferences(withBytes, withoutBytes, points, dpr) {
  const a = PNG.sync.read(withBytes),
    b = PNG.sync.read(withoutBytes);
  assert.equal(a.width, b.width);
  assert.equal(a.height, b.height);
  return points.map((p) => {
    let changed = 0;
    const cx = Math.round(p.x * dpr),
      cy = Math.round(p.y * dpr),
      r = Math.ceil((p.radiusCss || 12) * dpr * 1.8);
    for (let y = Math.max(0, cy - r); y <= Math.min(a.height - 1, cy + r); y++)
      for (let x = Math.max(0, cx - r); x <= Math.min(a.width - 1, cx + r); x++) {
        const i = (y * a.width + x) * 4;
        if (Math.max(...[0, 1, 2].map((k) => Math.abs(a.data[i + k] - b.data[i + k]))) > 20)
          changed++;
      }
    return { faceId: p.faceId, status: p.status, point: [p.x, p.y], changedPixels: changed };
  });
}
async function download(page, id, name) {
  const pending = page.waitForEvent('download');
  await page.click('#' + id);
  const d = await pending;
  const p = path.join(out, name);
  await d.saveAs(p);
  return { suggestedFilename: d.suggestedFilename(), text: fs.readFileSync(p, 'utf8'), path: p };
}
// Test cases are completed against the application API below. No fixture data is
// substituted for the original worker source arrays or the rendered geometry.
async function prepare(page) {
  page.setDefaultTimeout(60000);
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    window.__siteTraffic = [];
    const Native = Worker;
    window.Worker = class extends Native {
      constructor(...a) {
        super(...a);
        this.__testUrl = String(a[0]);
      }
      postMessage(m, ...rest) {
        window.__siteTraffic.push({
          url: this.__testUrl,
          type: m.type,
          id: m.id,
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
      body: h.slice(0, i) + `(${originalDiagnostics.toString()})();` + h.slice(i),
    });
  });
  await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForFunction(
    () => window.__siteOriginal?.snapshot().loaded && window.averySiteSelection,
    null,
    { timeout: 90000 },
  );
  await page.waitForFunction(() => !window.__siteOriginal.snapshot().busy);
}
const sourceTraffic = (page) =>
  page.evaluate(() => window.__siteTraffic.filter((m) => m.url.startsWith('blob:')));
const original = (page) => page.evaluate(() => window.__siteOriginal.snapshot());
const ss = (page) =>
  page.evaluate(() => {
    const s = window.averySiteSelection.getState(),
      compact = (p) =>
        p
          ? {
              method: p.method,
              ids: p.ids,
              sites: p.sites,
              sequence: p.sequence,
              statistics: p.statistics,
              constraints: p.constraints,
              issues: p.issues,
              warnings: p.warnings,
              feasible: p.feasible,
              filter: {
                before: p.filter?.before,
                after: p.filter?.after,
                stages: p.filter?.stages,
              },
              regularizationSensitivity: p.regularizationSensitivity,
            }
          : null;
    return {
      ready: !!s.ctx,
      signature: s.signature,
      plan: compact(s.plan),
      comparisons: s.comparisons
        ? Object.fromEntries(Object.entries(s.comparisons).map(([k, p]) => [k, compact(p)]))
        : null,
      active: s.active,
      busy: s.busy,
      error: s.error,
      markers: s.markers,
      performance: s.performance,
      workerRequests: s.workerRequests,
    };
  });
async function input(page, id, value) {
  await page.locator('#' + id).evaluate((e, v) => {
    e.value = String(v);
    e.dispatchEvent(new Event('input', { bubbles: true }));
    e.dispatchEvent(new Event('change', { bubbles: true }));
  }, value);
}
async function select(page, id, value) {
  await page.selectOption('#' + id, String(value));
}
async function idle(page) {
  await page.waitForFunction(() => !window.averySiteSelection.getState().busy, null, {
    timeout: 180000,
  });
}
async function shot(page, name) {
  await page.waitForTimeout(150);
  const s = await original(page),
    bytes = await page.screenshot({ path: path.join(out, name), animations: 'disabled' });
  return { bytes, metrics: s, raster: raster(bytes, s) };
}
async function verifyPlan(page, method) {
  const r = await page.evaluate(() => {
    const { ctx: c, plan: p } = window.averySiteSelection.getState();
    if (!c || !p) return null;
    let A = 0,
      aa = 0,
      bb = 0;
    for (let i = 0; i < c.n; i++) {
      const ga = (c.sourceContext.alphaUpper[i] - c.sourceContext.alphaLower[i]) / 0.1,
        gb = (c.sourceContext.betaUpper[i] - c.sourceContext.betaLower[i]) / 0.1;
      A += c.areas[i];
      aa += c.areas[i] * ga * ga;
      bb += c.areas[i] * gb * gb;
    }
    const scales = [Math.sqrt(aa / A), Math.sqrt(bb / A)];
    let h00 = 0,
      h01 = 0,
      h11 = 0,
      D = 0,
      minD = Infinity,
      pairs = 0,
      priority = 0,
      minPriority = Infinity;
    const raw = { E: 0, C: 0, P: 0, S: 0 },
      normalized = { E: 0, C: 0, P: 0, S: 0 },
      orientations = {};
    let valuesMatch = true,
      coordinatesMatch = true,
      feasible = true;
    for (let k = 0; k < p.ids.length; k++) {
      const i = p.ids[k],
        site = p.sites[k],
        ga = (c.sourceContext.alphaUpper[i] - c.sourceContext.alphaLower[i]) / 0.1,
        gb = (c.sourceContext.betaUpper[i] - c.sourceContext.betaLower[i]) / 0.1,
        sa = scales[0] ? ga / scales[0] : 0,
        sb = scales[1] ? gb / scales[1] : 0;
      h00 += sa * sa;
      h01 += sa * sb;
      h11 += sb * sb;
      priority += c.priority[i];
      minPriority = Math.min(minPriority, c.priority[i]);
      orientations[c.orientations[i]] = (orientations[c.orientations[i]] || 0) + 1;
      if (
        site.signedResponses.alpha !== ga ||
        site.signedResponses.beta !== gb ||
        Math.abs(site.signedResponses.scaledAlpha - sa) > 1e-12 ||
        Math.abs(site.signedResponses.scaledBeta - sb) > 1e-12
      )
        valuesMatch = false;
      for (const d of ['E', 'C', 'P', 'S']) {
        raw[d] += c.raw[d][i];
        normalized[d] += c.normalized[d][i];
        if (
          site.raw[d] !== c.raw[d][i] ||
          site.normalized[d] !== c.normalized[d][i] ||
          site.weightedContributions[d] !==
            c.normalized[d][i] * c.weights[['E', 'C', 'P', 'S'].indexOf(d)]
        )
          valuesMatch = false;
      }
      for (let j = 0; j < 3; j++)
        if (site.originalCoordinates[j] !== c.centers[3 * i + j]) coordinatesMatch = false;
      if (site.orientation !== c.orientations[i] || site.originalFaceArea !== c.areas[i])
        valuesMatch = false;
      if (
        p.constraints.excludedIDs.includes(i) ||
        !p.constraints.allowedOrientations.includes(c.orientations[i]) ||
        c.priority[i] < p.constraints.minPriority ||
        c.areas[i] < p.constraints.minFaceArea ||
        c.centers[3 * i + 2] < p.constraints.elevationMin ||
        c.centers[3 * i + 2] > p.constraints.elevationMax
      )
        feasible = false;
      for (let j = 0; j < k; j++) {
        const v = p.ids[j],
          d = Math.hypot(...[0, 1, 2].map((q) => c.centers[3 * i + q] - c.centers[3 * v + q]));
        D += d;
        minD = Math.min(minD, d);
        pairs++;
        if (d + 1e-12 < p.constraints.minSeparation) feasible = false;
      }
    }
    for (const v of Object.values(orientations))
      if (v > p.constraints.maxPerOrientation) feasible = false;
    const determinant = h00 * h11 - h01 * h01,
      large = (h00 + h11 + Math.hypot(h00 - h11, 2 * h01)) / 2,
      small = large > 0 ? Math.max(0, determinant / large) : 0,
      logdet = Math.log(large + p.constraints.lambda) + Math.log(small + p.constraints.lambda);
    return {
      method: p.method,
      ids: p.ids,
      unique: new Set(p.ids).size,
      n: p.ids.length,
      valuesMatch,
      coordinatesMatch,
      feasible,
      scales,
      ctxScales: [c.responses.scaleAlpha, c.responses.scaleBeta],
      meanPriority: p.ids.length ? priority / p.ids.length : null,
      minPriority: p.ids.length ? minPriority : null,
      H: [
        [h00, h01],
        [h01, h11],
      ],
      determinant,
      logdet,
      minDistance: pairs ? minD : null,
      meanDistance: pairs ? D / pairs : null,
      raw: Object.fromEntries(
        Object.entries(raw).map(([k, v]) => [k, p.ids.length ? v / p.ids.length : null]),
      ),
      normalized: Object.fromEntries(
        Object.entries(normalized).map(([k, v]) => [k, p.ids.length ? v / p.ids.length : null]),
      ),
      stats: p.statistics,
      issues: p.issues,
      roles: p.sites.map((x) => x.primaryRole),
      units: c.units,
      filter: { before: p.filter.before, after: p.filter.after, stages: p.filter.stages },
      originalSiteIds: [...c.existing.keys()],
    };
  });
  assert.ok(r, 'Missing completed actual plan');
  if (method) assert.equal(r.method, method);
  assert.equal(r.unique, r.n);
  assert.ok(r.valuesMatch && r.coordinatesMatch && r.feasible);
  assert.deepEqual(r.ctxScales, r.scales);
  if (r.n) {
    near(r.meanPriority, r.stats.meanPriority);
    near(r.minPriority, r.stats.minPriority);
  }
  for (const k of ['E', 'C', 'P', 'S'])
    if (r.n) {
      near(r.raw[k], r.stats.meanRaw[k]);
      near(r.normalized[k], r.stats.meanNormalized[k]);
    }
  for (let a = 0; a < 2; a++)
    for (let b = 0; b < 2; b++) near(r.H[a][b], r.stats.responses.H[a][b]);
  near(r.determinant, r.stats.responses.determinant, 1e-9);
  near(r.logdet, r.stats.responses.regularizedLogDet, 1e-9);
  if (r.n > 1) {
    near(r.minDistance, r.stats.minPairwiseDistance);
    near(r.meanDistance, r.stats.meanPairwiseDistance);
  }
  assert.deepEqual(r.originalSiteIds, [27916, 10650, 15665, 2750, 15238, 9693, 13450]);
  assert.match(r.stats.weighting, /Site-weighted/);
  return r;
}
function parseCSV(text) {
  const rows = [],
    row = [];
  let cell = '',
    quote = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quote) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quote = false;
      else cell += c;
    } else if (c === '"') quote = true;
    else if (c === ',') {
      row.push(cell);
      cell = '';
    } else if (c === '\n') {
      row.push(cell.replace(/\r$/, ''));
      rows.push([...row]);
      row.length = 0;
      cell = '';
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push([...row]);
  }
  return rows;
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
        const page = await context.newPage();
        await prepare(page);
        await page.locator('#siteSelectionPanel').evaluate((e) => (e.open = true));
        assert.ok(await page.locator('#ssGenerate').isDisabled());
        assert.equal((await ss(page)).ready, false);
        assert.deepEqual(
          (await original(page)).siteIds,
          [27916, 10650, 15665, 2750, 15238, 9693, 13450],
        );
        record(
          'V7.3 requires completed compatible V7.2 sources and preserves all seven original sites',
          { dpr },
        );
        await page.locator('#dynamicPriorityPanel').evaluate((e) => (e.open = true));
        await page.click('#priorityRun');
        await page.waitForFunction(
          () => window.averySiteSelection.getState().ctx && !window.__siteOriginal.snapshot().busy,
          null,
          { timeout: 360000 },
        );
        await page.locator('#siteSelectionPanel').evaluate((e) => {
          e.open = true;
          e.querySelectorAll('details').forEach((d) => (d.open = true));
        });
        const source = await page.evaluate(() => {
          const { ctx: c, source: s } = window.averySiteSelection.getState();
          return {
            n: c.n,
            config: c.sourceConfig,
            metric: c.metric,
            weights: c.weights,
            units: c.units,
            diagonal: c.diagonal,
            spacing: +document.querySelector('#ssSeparation').value,
            baselines: Object.keys(c.baselineMetrics),
            identity: c.geometryIdentity,
          };
        });
        assert.equal(source.n, 29468);
        assert.equal(source.metric, 'persistence');
        assert.equal(source.config.year, 2026);
        assert.equal(source.config.model, 'ACCESS-CM2');
        assert.equal(source.config.scenario, 'ssp585');
        assert.equal(source.config.referenceStart, 2022);
        assert.equal(source.config.futureStart, 2042);
        assert.equal(source.config.method, 1);
        assert.deepEqual(source.weights, [0.25, 0.25, 0.25, 0.25]);
        near(source.spacing, 0.03 * source.diagonal);
        assert.deepEqual(source.baselines.sort(), ['longest', 'mean', 'peak', 'persistence']);
        const trafficBefore = await sourceTraffic(page);
        record(
          'actual default V7.2 source arrays are adopted with original face alignment and fixed baseline provenance',
          { dpr, source },
        );
        const overlap = await page.evaluate(() => {
          const s = window.averySiteSelection.getState(),
            c = s.ctx,
            a = c.areas,
            strategies = c.strategies;
          let all = 0;
          const matrix = [],
            exact = Array(6).fill(0),
            counts = new Uint8Array(c.n),
            tot = a.reduce((v, x) => v + x, 0);
          for (let i = 0; i < c.n; i++) {
            for (const st of strategies) if (st.classes[i] === 3) counts[i]++;
            exact[counts[i]] += a[i];
          }
          let match = true;
          for (let x = 0; x < 5; x++) {
            matrix[x] = [];
            for (let y = 0; y < 5; y++) {
              let intersection = 0,
                union = 0;
              for (let i = 0; i < c.n; i++) {
                const sx = strategies[x].classes[i] === 3,
                  sy = strategies[y].classes[i] === 3;
                if (sx && sy) intersection += a[i];
                if (sx || sy) union += a[i];
              }
              const v = { intersection, union, jaccard: union ? intersection / union : null };
              matrix[x][y] = v;
              const actual = s.overlap.matrix[x][y];
              if (
                Math.abs((actual.intersectionArea ?? actual.intersection) - intersection) > 1e-9 ||
                Math.abs((actual.unionArea ?? actual.union) - union) > 1e-9 ||
                (actual.jaccard === null || v.jaccard === null
                  ? actual.jaccard !== v.jaccard
                  : Math.abs(actual.jaccard - v.jaccard) > 1e-12)
              )
                match = false;
            }
          }
          for (let i = 0; i < c.n; i++) if (s.overlap.count[i] !== counts[i]) match = false;
          return {
            match,
            matrix,
            exact,
            total: tot,
            names: strategies.map((s) => s.name),
            cells: document.querySelectorAll('#ssOverlap .ss-matrix tbody td').length,
            common: exact[5],
          };
        });
        assert.ok(overlap.match);
        assert.equal(overlap.cells, 25);
        near(
          overlap.exact.reduce((a, b) => a + b, 0),
          overlap.total,
          1e-8,
        );
        record(
          'five-by-five original-area Jaccard matrix and all-face 0–5 strategy membership match independent sums',
          { dpr, overlap },
        );
        await select(page, 'ssMethod', 'D');
        await page.click('#ssGenerate');
        await idle(page);
        let checked = await verifyPlan(page, 'D'),
          state = await ss(page);
        assert.equal(checked.n, 6);
        assert.deepEqual(checked.roles.sort(), [
          'climate',
          'control',
          'exposure',
          'parameter',
          'parameter',
          'solar',
        ]);
        const initialIds = checked.ids;
        record(
          'default six-site research-balanced proposal satisfies hard constraints and requested primary roles',
          { dpr, checked },
        );
        assert.equal(await page.locator('#ssPlanTable .ss-card').count(), 6);
        assert.match(await page.locator('#ssPlanSummary').textContent(), /equal site weights/);
        record(
          'selected-site table shows actual original IDs, components, coordinates and field-feasibility status',
          { dpr, ids: initialIds },
        );
        const initialCamera = (await original(page)).camera,
          geometry0 = (await original(page)).geometries;
        for (const view of ['priority', 'agreement', 'eligibility', 'sites', 'roles', 'response']) {
          await select(page, 'ssView', view);
          assert.ok(await page.evaluate((v) => window.__siteOriginal.mapMatches(v), view));
          const capture = await shot(page, `site-selection-${view}-dpr${dpr}.png`);
          assert.deepEqual(capture.metrics.camera, initialCamera);
          assert.equal(capture.metrics.canvases, 1);
          assert.deepEqual(capture.metrics.buffer, capture.metrics.attributes);
          assert.deepEqual(capture.metrics.glViewport, [0, 0, ...capture.metrics.buffer]);
          assert.equal(capture.metrics.scissor, false);
          record(
            'selection map ' +
              view +
              ' retains actual full-viewport rendering, exact face values and camera',
            { dpr, raster: capture.raster },
          );
        }
        state = await ss(page);
        let capture = await shot(page, `site-selection-markers-dpr${dpr}.png`),
          pixels = markerPixels(
            capture.bytes,
            state.markers.filter(
              (m) =>
                m.visible &&
                m.x > 0 &&
                m.x < capture.metrics.canvas.width &&
                m.y > 0 &&
                m.y < capture.metrics.timeline.y,
            ),
            dpr,
          );
        assert.ok(pixels.length >= 3);
        assert.ok(pixels.filter((p) => p.matches > 3).length >= 3);
        assert.ok(new Set(state.markers.map((m) => m.color)).size >= 4);
        assert.ok(state.markers.some((m) => m.status === 'control'));
        record(
          'actual raster pixels contain distinctly colored proposed/control markers at registered surface positions',
          { dpr, pixels },
        );
        for (const m of state.markers) {
          const p = await page.evaluate((i) => window.__siteOriginal.originalFace(i), m.faceId);
          m.position.forEach((v, k) => near(v, p.display[k]));
        }
        record(
          'marker registration uses unchanged display transform while distances retain original coordinates',
          { dpr },
        );
        assert.equal(await page.evaluate(() => window.__siteOriginal.proposalsVisible(false)), 1);
        await page.waitForTimeout(100);
        const hiddenBytes = await page.screenshot({
          path: path.join(out, `site-selection-without-proposed-marker-probe-dpr${dpr}.png`),
          animations: 'disabled',
        });
        assert.equal(await page.evaluate(() => window.__siteOriginal.proposalsVisible(true)), 1);
        await page.waitForTimeout(100);
        const restoredBytes = await page.screenshot({ animations: 'disabled' }),
          difference = markerDifferences(
            restoredBytes,
            hiddenBytes,
            state.markers.filter((m) => m.visible),
            dpr,
          );
        assert.ok(difference.filter((x) => x.changedPixels > 4).length >= 3);
        assert.ok(difference.some((x) => x.status === 'control' && x.changedPixels > 4));
        record(
          'paired actual PNGs prove proposed markers render above the scene independently of surface colors',
          { dpr, difference },
        );
        const surfacePick = await page.evaluate(() => window.__siteOriginal.ordinaryPickPoint());
        assert.ok(surfacePick);
        await page.mouse.click(surfacePick.x, surfacePick.y);
        await page.waitForTimeout(100);
        assert.equal((await original(page)).selected, surfacePick.faceId);
        record('original mesh face picking remains active on the new comparison maps', {
          dpr,
          surfacePick,
        });
        const pick = state.markers.find(
          (m) =>
            m.visible &&
            m.x > 20 &&
            m.x < capture.metrics.canvas.width - 20 &&
            m.y > 20 &&
            m.y < capture.metrics.timeline.y - 20,
        );
        assert.ok(pick);
        await page.mouse.click(pick.x, pick.y);
        await page.waitForTimeout(100);
        assert.equal((await original(page)).selected, pick.faceId);
        assert.match(
          await page.locator('#ssFaceDetails').textContent(),
          new RegExp(String(pick.faceId)),
        );
        record('actual proposed marker clicking selects its associated original Face ID', {
          dpr,
          faceId: pick.faceId,
        });
        const chart = await page.evaluate(() => {
          const s = window.averySiteSelection.getState(),
            c = s.ctx,
            face = s.selected,
            els = [...document.querySelectorAll('#ssResponseChart path[data-face-id]')],
            points = [...new Set([...s.plan.ids, face])],
            vs = points.map((i) => [c.responses.alpha[i], c.responses.beta[i]]),
            bound = Math.max(1, ...vs.flatMap((v) => v.map(Math.abs))),
            scale = 65 / bound;
          let match = true;
          for (const e of els) {
            const i = +e.dataset.faceId,
              d = e.getAttribute('d'),
              expected = `M150 85L${150 + c.responses.alpha[i] * scale} ${85 - c.responses.beta[i] * scale}`;
            if (d !== expected) match = false;
          }
          return {
            match,
            paths: els.length,
            expected: points.length,
            selected: face,
            alpha: c.responses.rawAlpha[face],
            beta: c.responses.rawBeta[face],
          };
        });
        assert.ok(chart.match);
        assert.equal(chart.paths, chart.expected);
        assert.ok(chart.alpha >= 0 && chart.beta <= 0);
        record(
          'compact SVG response vectors preserve actual signed finite differences and fixed all-face scaling',
          { dpr, chart },
        );
        await page.click('#ssCompare');
        await idle(page);
        state = await ss(page);
        assert.deepEqual(Object.keys(state.comparisons), ['A', 'B', 'C', 'D']);
        assert.equal(await page.locator('#ssComparison > details').count(), 4);
        const comparison = {};
        for (const method of ['A', 'B', 'C', 'D']) {
          await page
            .locator(`#ssComparison button[data-method="${method}"]`)
            .evaluate((e) => e.click());
          comparison[method] = await verifyPlan(page, method);
          assert.equal(comparison[method].n, 6);
        }
        assert.deepEqual((await original(page)).camera, initialCamera);
        record(
          'all four methods compare actual Avery proposals under identical hard constraints and report diagnostics',
          { dpr, comparison },
        );
        await page.locator('#ssComparison button[data-method="D"]').evaluate((e) => e.click());
        await page.evaluate(() =>
          window.__siteOriginal.inspect(window.averySiteSelection.getState().plan.ids[0]),
        );
        const exportedJSON = await download(
            page,
            'ssExportJSON',
            `example-monitoring-plan-dpr${dpr}.json`,
          ),
          plan = JSON.parse(exportedJSON.text),
          csv = await download(page, 'ssExportCSV', `example-monitoring-plan-dpr${dpr}.csv`),
          parsed = parseCSV(csv.text),
          headers = parsed[0];
        assert.equal(plan.schemaVersion, 'avery-monitoring-plan/1.0');
        assert.equal(plan.applicationVersion, 'V7.3');
        assert.equal(plan.sites.length, 6);
        assert.deepEqual(plan.selectionOrder, (await ss(page)).plan.ids);
        assert.equal(plan.annualMetric, 'persistence');
        assert.deepEqual(plan.simulationParameters, { alpha: 0.15, beta: 0.2, threshold: 0.4 });
        assert.deepEqual(plan.futureObservationTemplate.rows, []);
        assert.equal(parsed.length, 7);
        for (let i = 0; i < 6; i++) {
          const site = plan.sites[i],
            row = Object.fromEntries(headers.map((h, j) => [h, parsed[i + 1][j]])),
            actual = await page.evaluate(
              (id) => window.__siteOriginal.originalFace(id),
              site.faceId,
            );
          assert.equal(row.site_id, site.siteId);
          assert.equal(row.plan_id, plan.planId);
          assert.equal(+row.original_face_id, site.faceId);
          assert.deepEqual(site.originalCoordinates, actual.center);
          assert.deepEqual(site.displayCoordinates, actual.display);
          near(site.originalFaceArea, actual.area);
          assert.deepEqual(Object.keys(site.baselineSimulatedAnnualMetrics).sort(), [
            'longest',
            'mean',
            'peak',
            'persistence',
          ]);
          assert.equal(site.fieldVerified, false);
          assert.equal(
            site.existing,
            [27916, 10650, 15665, 2750, 15238, 9693, 13450].includes(site.faceId),
          );
          for (const k of ['E', 'C', 'P', 'S']) near(+row[k + '_raw'], site.raw[k]);
        }
        record(
          'downloaded JSON and CSV preserve stable site IDs, original/display coordinates, all-metric baselines and scientific provenance',
          { dpr, planId: plan.planId, ids: plan.selectionOrder },
        );
        const observation = await download(
            page,
            'ssExportObservations',
            `empty-observation-template-dpr${dpr}.csv`,
          ),
          ob = parseCSV(observation.text);
        assert.equal(ob.length, 1);
        assert.deepEqual(ob[0], [
          'site_id',
          'original_face_id',
          'timestamp_iso8601',
          'timezone',
          'measurement_type',
          'measurement_value',
          'measurement_unit',
          'instrument_id',
          'quality_flag',
          'notes',
        ]);
        record(
          'future observation download is explicitly empty and contains no fabricated sensor values',
          { dpr },
        );
        // Remaining manual/filter/responsive/source lifecycle checks follow below.
        await input(page, 'ssManualFace', initialIds[0]);
        await page.click('#ssLock');
        await idle(page);
        state = await ss(page);
        assert.ok(state.plan.constraints.lockedIDs.includes(initialIds[0]));
        assert.ok(state.plan.sites.find((x) => x.faceId === initialIds[0]).locked);
        assert.equal(state.comparisons, null);
        assert.equal(await page.locator('#ssComparison > details').count(), 0);
        capture = await shot(page, `site-selection-locked-dpr${dpr}.png`);
        pixels = markerPixels(
          capture.bytes,
          state.markers.filter((m) => m.status === 'locked' && m.visible),
          dpr,
        );
        assert.ok(pixels.some((p) => p.matches > 3));
        record(
          'manual locking counts within the same site budget and renders a distinct actual locked marker',
          { dpr, pixels },
        );
        await page.click('#ssRemove');
        await idle(page);
        state = await ss(page);
        assert.ok(state.plan.ids.includes(initialIds[0]));
        assert.match(state.error, /unlock/i);
        record('removing a locked site is rejected without silently violating the lock', {
          dpr,
          error: state.error,
        });
        await page.click('#ssUnlock');
        await idle(page);
        await page.click('#ssRemove');
        await idle(page);
        checked = await verifyPlan(page);
        assert.equal(checked.n, 5);
        assert.ok(!checked.ids.includes(initialIds[0]));
        await page.click('#ssAdd');
        await idle(page);
        checked = await verifyPlan(page);
        assert.equal(checked.n, 6);
        assert.ok(checked.ids.includes(initialIds[0]));
        record(
          'manual remove and eligible add recalculate site-weighted statistics and response diagnostics',
          { dpr, checked },
        );
        const note =
          'Browser input fixture only; no real field visit occurred.\nUser review, material "unconfirmed". No sensor values supplied.';
        await page.fill('#ssAccessibility', 'Unknown; site visit pending');
        await page.fill('#ssMaterial', 'User-entered material note');
        await page.fill('#ssContact', 'Not assessed');
        await page.fill('#ssObstructions', 'Unknown');
        await page.fill('#ssRestrictions', 'Permission pending');
        await page.fill('#ssNotes', note);
        await page.check('#ssFieldVerified');
        await page.click('#ssSaveAnnotation');
        await idle(page);
        state = await ss(page);
        assert.ok(state.plan.sites.find((x) => x.faceId === initialIds[0]).fieldVerified);
        assert.equal(
          state.plan.sites.find((x) => x.faceId === initialIds[0]).annotations.notes,
          note,
        );
        const annotated = await download(
            page,
            'ssExportCSV',
            `browser-input-fixture-annotated-plan-dpr${dpr}.csv`,
          ),
          ar = parseCSV(annotated.text),
          ac = ar[0].indexOf('annotations'),
          idc = ar[0].indexOf('original_face_id'),
          row = ar.slice(1).find((x) => +x[idc] === initialIds[0]);
        assert.equal(JSON.parse(row[ac]).notes, note);
        record(
          'explicit user field-verification annotations and quoted multiline notes survive CSV export',
          { dpr, faceId: initialIds[0] },
        );
        await page.click('#ssLock');
        await idle(page);
        const victim = (await ss(page)).plan.ids.find((x) => x !== initialIds[0]);
        await input(page, 'ssManualFace', victim);
        await page.click('#ssExclude');
        await idle(page);
        assert.ok(!(await ss(page)).plan.ids.includes(victim));
        await page.click('#ssRegenerate');
        await idle(page);
        checked = await verifyPlan(page);
        assert.ok(checked.ids.includes(initialIds[0]));
        assert.ok(!checked.ids.includes(victim));
        record(
          'exclusion and regeneration preserve retained locks and never reintroduce excluded faces',
          { dpr, locked: initialIds[0], excluded: victim, ids: checked.ids },
        );
        const reset = async () => {
          await page.evaluate(() => {
            const d = SiteSelection.defaults(window.averySiteSelection.getState().ctx),
              fields = {
                ssBudget: 6,
                ssSeparation: d.minSeparation,
                ssMaxOrientation: 6,
                ssRequiredOrientations: '',
                ssElevationMin: d.elevationMin,
                ssElevationMax: d.elevationMax,
                ssMinArea: 0,
                ssMinPriority: 0,
                ssInclude: '',
                ssApproved: '',
                ssLocked: '',
                ssExcluded: '',
                ssControls: 1,
                ssControlTolerance: d.controlElevationTolerance,
                ssRoleexposure: 1,
                ssRoleclimate: 1,
                ssRoleparameter: 2,
                ssRolesolar: 1,
                ssRolecontrol: 1,
              };
            for (const [id, value] of Object.entries(fields))
              document.getElementById(id).value = String(value);
            document.getElementById('ssApprovedOnly').checked = false;
            document.getElementById('ssControlMatch').checked = true;
            for (const [id, value] of Object.entries({
              ssExisting: 'all',
              ssControlType: 'positive',
              ssMethod: 'A',
            }))
              document.getElementById(id).value = value;
            for (const e of document.querySelectorAll('#ssOrientations input,#ssClasses input'))
              e.checked = true;
            document
              .getElementById('ssBudget')
              .dispatchEvent(new Event('change', { bubbles: true }));
          });
        };
        await reset();
        for (const budget of [4, 8, 12]) {
          await input(page, 'ssBudget', budget);
          assert.equal((await ss(page)).plan, null);
          await page.click('#ssGenerate');
          await idle(page);
          checked = await verifyPlan(page, 'A');
          assert.equal(checked.n, budget);
          record(
            'alternative site budget ' +
              budget +
              ' preserves hard spatial constraints and unique original IDs',
            { dpr, ids: checked.ids },
          );
        }
        await reset();
        await input(page, 'ssApproved', initialIds.slice(0, 2).join(','));
        await page.check('#ssApprovedOnly');
        await input(page, 'ssControls', 0);
        await page.click('#ssGenerate');
        await idle(page);
        checked = await verifyPlan(page);
        assert.equal(checked.n, 2);
        assert.ok(checked.ids.every((x) => initialIds.slice(0, 2).includes(x)));
        assert.match(checked.issues.join(' '), /Partial/);
        assert.equal(checked.filter.after, 2);
        record(
          'manually approved-only filtering returns an explicit partial proposal without relaxing eligibility',
          { dpr, checked },
        );
        await input(page, 'ssApproved', '');
        await page.click('#ssGenerate');
        await idle(page);
        state = await ss(page);
        assert.equal(state.plan.ids.length, 0);
        assert.match(state.plan.issues.join(' '), /No eligible candidates.*Manually approved/);
        assert.equal(state.plan.statistics.responses.numericalRank, 0);
        assert.equal(state.plan.statistics.responses.conditionNumber, null);
        record('empty candidate pools report the causal filter and zero-rank diagnostics', {
          dpr,
          issues: state.plan.issues,
        });
        await reset();
        for (const [id, value, cause] of [
          ['ssMinArea', 1e9, 'Minimum original face area'],
          ['ssMinPriority', 1, 'Minimum V7.2 priority score'],
        ]) {
          await input(page, id, value);
          await page.click('#ssGenerate');
          await idle(page);
          const p = (await ss(page)).plan;
          assert.equal(p.ids.length, 0);
          assert.match(p.issues.join(' '), new RegExp(cause));
          await input(page, id, 0);
        }
        const z = await page.evaluate(
          () => window.averySiteSelection.getState().ctx.maximum[2] + 1,
        );
        await input(page, 'ssElevationMax', z);
        await input(page, 'ssElevationMin', z);
        await page.click('#ssGenerate');
        await idle(page);
        assert.equal((await ss(page)).plan.ids.length, 0);
        assert.match((await ss(page)).plan.issues.join(' '), /Original-coordinate elevation/);
        record(
          'area, priority and original elevation filters report their real empty-pool causes',
          { dpr },
        );
        await reset();
        await input(page, 'ssSeparation', source.diagonal * 2);
        await page.click('#ssGenerate');
        await idle(page);
        checked = await verifyPlan(page);
        assert.ok(checked.n <= 1);
        assert.match(checked.issues.join(' '), /Partial/);
        record('infeasible geometric separation produces only a partial hard-feasible proposal', {
          dpr,
          checked,
        });
        await reset();
        await input(page, 'ssControls', 0);
        await input(page, 'ssMaxOrientation', 1);
        await input(page, 'ssRequiredOrientations', '0,1');
        await page.locator('#ssOrientations input').evaluateAll((es) => {
          for (const e of es) e.checked = ['0', '1'].includes(e.value);
          es[0].dispatchEvent(new Event('change', { bubbles: true }));
        });
        await page.click('#ssGenerate');
        await idle(page);
        checked = await verifyPlan(page);
        assert.equal(checked.n, 2);
        assert.deepEqual(checked.stats.orientationCoverage, ['0', '1']);
        assert.match(checked.issues.join(' '), /Partial/);
        record(
          'required allowed orientation coverage and per-orientation maxima remain hard constraints',
          { dpr, checked },
        );
        await reset();
        await input(page, 'ssRequiredOrientations', '99');
        await page.click('#ssGenerate');
        await idle(page);
        state = await ss(page);
        assert.match(state.plan.issues.join(' '), /Required orientation 99 unavailable/);
        record(
          'unavailable orientation quotas are reported explicitly without invented categories',
          { dpr, issues: state.plan.issues },
        );
        await reset();
        await select(page, 'ssExisting', 'only');
        await select(page, 'ssLockOriginal', '27916');
        await page.click('#ssLockOriginalAdd');
        await page.click('#ssGenerate');
        await idle(page);
        checked = await verifyPlan(page);
        assert.ok(checked.ids.includes(27916));
        assert.equal(checked.filter.after, 7);
        assert.ok((await ss(page)).plan.sites.every((x) => x.existing));
        assert.equal(
          (await ss(page)).plan.sites.find((x) => x.faceId === 27916).fieldVerified,
          false,
        );
        record(
          'original supplied sites can be locked while retaining identities and unverified field status',
          { dpr, checked },
        );
        await reset();
        await select(page, 'ssControlType', 'zeroWDR');
        await page.click('#ssGenerate');
        await idle(page);
        state = await ss(page);
        const diagnostic = state.plan.sites.find((s) => s.primaryRole === 'control');
        assert.ok(diagnostic);
        assert.equal(diagnostic.raw.E, 0);
        assert.match(diagnostic.selectionReason, /model-assumption diagnostic/);
        record(
          'zero-WDR controls are explicitly separate model diagnostics rather than confirmed dry surfaces',
          { dpr, faceId: diagnostic.faceId },
        );
        await reset();
        await select(page, 'ssMethod', 'D');
        await page.click('#ssGenerate');
        await idle(page);
        state = await ss(page);
        const saveIds = [...state.plan.ids],
          requests = state.workerRequests;
        await page.evaluate(() => {
          document.querySelector('#ssCompare').click();
          document.querySelector('#ssCancel').click();
        });
        await page.waitForTimeout(500);
        state = await ss(page);
        assert.equal(state.busy, false);
        assert.deepEqual(state.plan.ids, saveIds);
        assert.ok(state.workerRequests > requests);
        record(
          'selection-only worker cancellation rejects partial asynchronous results and retains the previous valid proposal',
          { dpr },
        );
        const norm = await page.evaluate(() => {
          const s = window.averySiteSelection.getState();
          window.__v73Norms = Object.values(s.source.normalized).map((x) => x.buffer);
          return true;
        });
        assert.ok(norm);
        const memoryBase = (await original(page)).geometries;
        for (let i = 0; i < 12; i++)
          await select(page, 'ssView', ['priority', 'agreement', 'sites', 'roles'][i % 4]);
        await page.waitForTimeout(100);
        assert.equal((await original(page)).geometries, memoryBase);
        record(
          'repeated map switches dispose shared marker geometries without accumulating renderer resources',
          { dpr, geometries: memoryBase },
        );
        for (const [width, sidebar] of [
          [1440, 390],
          [1280, 340],
          [1000, 340],
          [900, 300],
          [768, 300],
          [767, null],
        ]) {
          await page.setViewportSize({ width, height: 1000 });
          await page.waitForTimeout(250);
          const m = await original(page),
            layout = await page.evaluate(() => {
              const a = document.querySelector('aside'),
                p = document.querySelector('#siteSelectionPanel'),
                r = p.getBoundingClientRect();
              return {
                scroll: [
                  document.documentElement.scrollWidth,
                  document.documentElement.scrollHeight,
                ],
                sidebarScroll: a.scrollHeight > a.clientHeight,
                panelRight: r.right,
                asideRight: a.getBoundingClientRect().right,
                tableRights: [...p.querySelectorAll('table')].map(
                  (t) => t.getBoundingClientRect().right,
                ),
              };
            });
          if (sidebar) {
            near(m.sidebar.width, sidebar);
            near(m.sidebar.x, m.canvas.width);
            near(m.sidebar.y, 0);
            assert.deepEqual(layout.scroll, [width, 1000]);
            assert.ok(layout.sidebarScroll);
            assert.ok(layout.tableRights.every((x) => x <= layout.asideRight + 1));
            assert.ok(m.timeline.x >= 0 && m.timeline.y + m.timeline.height <= 1000);
          } else assert.ok(m.sidebar.y >= m.canvas.height);
          assert.deepEqual(m.buffer, m.attributes);
          assert.deepEqual(m.glViewport, [0, 0, ...m.buffer]);
          assert.equal(m.scissor, false);
          record(
            'actual selection sidebar dimensions and table bounds at ' + width + ' CSS pixels',
            { dpr, width, sidebar: m.sidebar, canvas: m.canvas, layout },
          );
        }
        await page.setViewportSize({ width: 1440, height: 1000 });
        await page.waitForTimeout(250);
        assert.deepEqual(await sourceTraffic(page), trafficBefore);
        assert.ok(
          await page.evaluate(() =>
            window.__v73Norms.every(
              (b, i) =>
                b ===
                Object.values(window.averySiteSelection.getState().source.normalized)[i].buffer,
            ),
          ),
        );
        record(
          'all site-only methods, edits, constraints, maps and exports send zero additional climate-worker requests',
          {
            dpr,
            sourceRequests: trafficBefore.length,
            selectionRequests: (await ss(page)).workerRequests,
          },
        );
        await page.click('#ssClear');
        state = await ss(page);
        assert.equal(state.plan, null);
        assert.equal(state.markers.length, 0);
        assert.equal(await page.locator('#ssPlanTable .ss-card').count(), 0);
        assert.ok(state.ready);
        await page.click('#ssGenerate');
        await idle(page);
        record(
          'clear proposal releases proposed markers while preserving completed V7.2 sources and original sites',
          { dpr },
        );
        for (const metric of ['mean', 'persistence']) {
          await select(page, 'priorityMetric', metric);
          state = await ss(page);
          assert.equal(state.plan, null);
          assert.ok(state.ready);
          await page.click('#ssGenerate');
          await idle(page);
          await verifyPlan(page);
        }
        assert.deepEqual(await sourceTraffic(page), trafficBefore);
        record(
          'annual-metric changes rebuild response scaling and invalidate plans without new simulations',
          { dpr },
        );
        for (const [id, value] of [
          ['priorityTopArea', 12],
          ['priorityElevatedArea', 18],
        ]) {
          await input(page, id, value);
          state = await ss(page);
          assert.equal(state.plan, null);
          assert.ok(state.ready);
          await page.click('#ssGenerate');
          await idle(page);
          assert.ok((await ss(page)).plan);
          record(
            'V7.2 class target ' + id + ' invalidates incompatible plans before regeneration',
            { dpr },
          );
        }
        await input(page, 'priorityTopArea', 120);
        state = await ss(page);
        assert.equal(state.plan, null);
        assert.equal(state.ready, false);
        assert.ok(await page.locator('#ssExportJSON').isDisabled());
        record(
          'invalid V7.2 class targets disable stale plan export and do not substitute prior arrays',
          { dpr },
        );
        await input(page, 'priorityTopArea', 10);
        await input(page, 'priorityElevatedArea', 20);
        await page.waitForFunction(() => window.averySiteSelection.getState().ctx);
        await page.click('#ssGenerate');
        await idle(page);
        const oldSignature = (await ss(page)).signature;
        await select(page, 'priorityPreset', 'climate');
        state = await ss(page);
        assert.equal(state.plan, null);
        assert.notEqual(state.signature, oldSignature);
        assert.ok(state.ready);
        await page.click('#ssGenerate');
        await idle(page);
        record(
          'changing the V7.2 weight strategy invalidates plans while reusing completed climate results',
          { dpr },
        );
        await page.evaluate(() => {
          document.querySelector('#ssCompare').click();
          const e = document.querySelector('#priorityYear');
          e.value = '2027';
          e.dispatchEvent(new Event('change', { bubbles: true }));
        });
        await page.waitForTimeout(500);
        state = await ss(page);
        assert.equal(state.busy, false);
        assert.equal(state.ready, false);
        assert.equal(state.plan, null);
        assert.ok(await page.locator('#ssGenerate').isDisabled());
        record(
          'source changes cancel in-flight selection and reject old plans and stale worker results',
          { dpr },
        );
        await page.selectOption('#metric', 'priority');
        await page.waitForTimeout(250);
        assert.match(await page.locator('#mean').textContent(), /37\.512/);
        assert.equal((await ss(page)).markers.length, 0);
        assert.equal((await original(page)).canvases, 1);
        await page.selectOption('#metric', '0');
        await page.waitForFunction(() => !window.__siteOriginal.snapshot().busy);
        await page.selectOption('#speed', '10');
        const day = (await original(page)).day;
        await page.click('#play');
        await page.waitForTimeout(550);
        await page.click('#pause');
        await page.waitForFunction(() => !window.__siteOriginal.snapshot().busy);
        assert.ok((await original(page)).day > day);
        record(
          'legacy imported priority and daily playback restore after site selection with one viewer',
          { dpr },
        );
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
    fs.writeFileSync(
      path.join(out, 'site-selection-browser-results.json'),
      JSON.stringify({ records, errors }, null, 2),
    );
  }
  assert.deepEqual(errors, []);
  record('no uncaught browser errors');
  fs.writeFileSync(
    path.join(out, 'site-selection-browser-results.json'),
    JSON.stringify({ records, errors }, null, 2),
  );
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
