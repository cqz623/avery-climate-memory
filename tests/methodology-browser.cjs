// V9.1 methodology-only integration checks. Test dependencies remain external.
// Serve the repository under BASE_URL, including its GitHub Pages repository subpath.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const { PNG } = require(process.env.PNG_MODULE || "pngjs");
const root = path.resolve(__dirname, "..");
const out = process.env.V91_OUTPUT || path.join(root, "validation/v9.1");
const base =
  process.env.BASE_URL || "http://127.0.0.1:8765/avery-climate-memory/";
fs.mkdirSync(out, { recursive: true });
const report = {
  startedUtc: new Date().toISOString(),
  base,
  records: [],
  errors: [],
  screenshots: [],
};
const record = (name, detail) => {
  report.records.push({ name, detail });
  console.log("PASS", name, JSON.stringify(detail ?? ""));
};
const sha = (b) => crypto.createHash("sha256").update(b).digest("hex");
const sections = [
  "Research Objective",
  "Building Geometry and Spatial Discretization",
  "Climate Data",
  "Wind-Driven Rain",
  "Solar Radiation",
  "Climate Memory Model",
  "Temporal Simulation",
  "Normalization and Scenario Comparison",
  "Sensitivity and Uncertainty",
  "Monitoring Strategy",
  "Computational Verification",
  "Scientific Limitations",
  "References and Data Sources",
];
async function screenshot(page, name, options = {}) {
  const file = path.join(out, name);
  const bytes = await page.screenshot({
    path: file,
    animations: "disabled",
    ...options,
  });
  const png = PNG.sync.read(bytes);
  report.screenshots.push({
    name,
    pixels: [png.width, png.height],
    sha256: sha(bytes),
  });
  return { png, bytes };
}
async function run() {
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROME_PATH ||
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    headless: true,
    args: ["--no-sandbox"],
  });
  try {
    report.browser = await browser.version();
    for (const dpr of [1, 2]) {
      const context = await browser.newContext({
        viewport: { width: 1440, height: 1000 },
        deviceScaleFactor: dpr,
      });
      const page = await context.newPage();
      await page.emulateMedia({ reducedMotion: "reduce" });
      page.on("pageerror", (e) => report.errors.push(e.message));
      await page.goto(base, { waitUntil: "domcontentloaded" });
      await page.waitForFunction(
        () => document.querySelector("#faces")?.textContent === "29,468",
      );
      await page.waitForTimeout(800);
      assert.equal(await page.locator("#view canvas").count(), 1);
      assert.equal(
        await page.locator("#researchMethodologyLink").getAttribute("href"),
        "methodology.html",
      );
      assert.equal(
        await page.locator("#researchMethodologyLink").getAttribute("target"),
        "_blank",
      );
      const viewer = await page.evaluate(() => {
        const canvas = document.querySelector("#view canvas"),
          gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
        const box = (e) => {
          const r = e.getBoundingClientRect();
          return { x: r.x, y: r.y, width: r.width, height: r.height };
        };
        return {
          canvas: box(canvas),
          attributes: [canvas.width, canvas.height],
          buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
          viewport: Array.from(gl.getParameter(gl.VIEWPORT)),
          scissor: gl.isEnabled(gl.SCISSOR_TEST),
          sidebar: box(document.querySelector("aside")),
          timeline: box(document.querySelector(".timeline")),
          page: [
            document.documentElement.scrollWidth,
            document.documentElement.scrollHeight,
          ],
        };
      });
      assert.deepEqual(viewer.buffer, [1050 * dpr, 1000 * dpr]);
      assert.deepEqual(viewer.attributes, viewer.buffer);
      assert.deepEqual(viewer.viewport, [0, 0, ...viewer.buffer]);
      assert.equal(viewer.scissor, false);
      assert.equal(viewer.sidebar.x, 1050);
      assert.equal(viewer.sidebar.width, 390);
      assert.ok(viewer.timeline.y + viewer.timeline.height <= 1000);
      assert.deepEqual(viewer.page, [1440, 1000]);
      const { png } = await screenshot(
        page,
        `simulation-preserved-dpr${dpr}.png`,
      );
      const w = viewer.canvas.width * dpr,
        h = Math.floor((viewer.timeline.y - 8) * dpr);
      let left = w,
        right = -1,
        top = h,
        bottom = -1,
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
            left = Math.min(left, x);
            right = Math.max(right, x);
            top = Math.min(top, y);
            bottom = Math.max(bottom, y);
          }
        }
      const raster = {
        colored,
        box: [
          left / w,
          top / viewer.buffer[1],
          (right + 1) / w,
          (bottom + 1) / viewer.buffer[1],
        ],
      };
      assert.ok(
        raster.colored > 1000 &&
          raster.box[0] > 0.05 &&
          raster.box[2] < 0.95 &&
          raster.box[2] > 0.6 &&
          raster.box[3] > 0.55,
      );
      record(
        `DPR${dpr} unchanged simulator actual screenshot, high-DPI buffer and sidebar`,
        { viewer, raster },
      );
      const popupPromise = page.waitForEvent("popup");
      await page.locator("#researchMethodologyLink").click();
      const popup = await popupPromise;
      await popup.waitForLoadState("networkidle");
      assert.equal(popup.url(), new URL("methodology.html", base).href);
      assert.equal(await page.locator("#view canvas").count(), 1);
      await popup.close();
      record(
        `DPR${dpr} simulation opens the companion methodology without replacing its viewer`,
      );
      const response = await page.goto(new URL("methodology.html", base).href, {
        waitUntil: "networkidle",
      });
      assert.equal(response.status(), 200);
      await page.waitForFunction(
        () =>
          document.querySelectorAll('#methodologyNav a[href^="#"]').length >=
          13,
      );
      assert.match(await page.title(), /Methodology/i);
      assert.equal(await page.locator("canvas").count(), 0);
      record(
        `DPR${dpr} standalone methodology loads under repository subpath without a second viewer`,
        page.url(),
      );
      const nav = await page
        .locator('#methodologyNav a[href^="#"]')
        .evaluateAll((links) =>
          links.map((e) => ({
            id: e.hash.slice(1),
            text: e.textContent.trim(),
          })),
        );
      assert.equal(nav.length, 13);
      assert.equal(new Set(nav.map((e) => e.id)).size, 13);
      for (let i = 0; i < nav.length; i++) {
        const target = page.locator('[id="' + nav[i].id + '"]');
        assert.equal(await target.count(), 1);
        assert.match(
          await target.textContent(),
          new RegExp(sections[i].replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"),
        );
        await page.locator(`#methodologyNav a[href="#${nav[i].id}"]`).click();
        await page.waitForTimeout(150);
        assert.equal(new URL(page.url()).hash, "#" + nav[i].id);
        assert.equal(
          await page
            .locator(`#methodologyNav a[href="#${nav[i].id}"]`)
            .getAttribute("aria-current"),
          "location",
        );
        const b = await target.boundingBox();
        assert.ok(
          b && b.y < 1000 && b.y + b.height > 0,
          `Navigation target ${nav[i].id} is not in the viewport`,
        );
        record(`DPR${dpr} section navigation ${i + 1}`, {
          id: nav[i].id,
          y: b.y,
        });
      }
      const formulaRegistry = await (
        await context.request.get(
          new URL("methodology/formulas.json", base).href,
        )
      ).json();
      assert.equal(
        await page.locator("details.formula-details").count(),
        formulaRegistry.formulas.length,
      );
      for (const formula of formulaRegistry.formulas) {
        assert.equal(
          await page
            .locator(`#formula-${formula.id} .formula-expression`)
            .textContent(),
          formula.expression,
        );
        assert.ok(
          (await page.locator(`#formula-${formula.id}`).textContent()).includes(
            "Project-specific adaptation",
          ),
        );
      }
      const expandable = page.locator("details.formula-details").first();
      await expandable.locator("summary").click();
      assert.ok(await expandable.locator(".formula-expression").isVisible());
      assert.ok(await expandable.locator("table").isVisible());
      await expandable.locator("summary").click();
      record(
        `DPR${dpr} rendered formula expressions match registry and expand to variables and provenance`,
        { formulas: formulaRegistry.formulas.length },
      );
      const parameterRegistry = await (
        await context.request.get(
          new URL("methodology/parameters.json", base).href,
        )
      ).json();
      for (const parameter of parameterRegistry.parameters) {
        const row = page.locator(`#parameter-${parameter.id}`);
        assert.equal(await row.count(), 1);
        assert.ok((await row.textContent()).includes(parameter.unit));
      }
      record(`DPR${dpr} parameter definitions and units reach the document`, {
        parameters: parameterRegistry.parameters.length,
      });
      const referenceRegistry = await (
        await context.request.get(
          new URL("methodology/references.json", base).href,
        )
      ).json();
      for (const reference of referenceRegistry.references) {
        const item = page.locator(`#ref-${reference.id}`);
        assert.equal(await item.count(), 1);
        assert.equal(
          await item.locator("h3 a").getAttribute("href"),
          reference.url,
        );
        assert.match(await item.textContent(), /Does not establish:/);
      }
      record(
        `DPR${dpr} verified reference registry renders exact source links and support boundaries`,
        { references: referenceRegistry.references.length },
      );
      const math = await page.locator("math").evaluateAll((nodes) =>
        nodes.map((e) => {
          const r = e.getBoundingClientRect();
          return {
            width: r.width,
            height: r.height,
            text: e.textContent.trim(),
            display: getComputedStyle(e).display,
          };
        }),
      );
      assert.ok(math.length >= 3, "Expected native mathematical expressions");
      assert.ok(
        math.every(
          (m) =>
            m.width > 0 &&
            m.height > 0 &&
            m.text.length > 0 &&
            m.display !== "none",
        ),
      );
      record(`DPR${dpr} native mathematical expressions render`, math);
      const mathBytes = await page
        .locator("math")
        .first()
        .screenshot({
          path: path.join(out, `methodology-math-glyphs-dpr${dpr}.png`),
          animations: "disabled",
        });
      const mathPng = PNG.sync.read(mathBytes);
      let ink = 0;
      for (let i = 0; i < mathPng.data.length; i += 4)
        if (
          Math.min(mathPng.data[i], mathPng.data[i + 1], mathPng.data[i + 2]) <
          150
        )
          ink++;
      assert.ok(ink > 20, "Native equation screenshot has no rendered glyphs");
      record(
        `DPR${dpr} mathematical glyphs appear in actual screenshot pixels`,
        { ink, pixels: [mathPng.width, mathPng.height] },
      );
      const external = await page
        .locator('a[href^="https://"]')
        .evaluateAll((nodes) =>
          nodes.map((e) => ({ url: e.href, text: e.textContent.trim() })),
        );
      assert.ok(external.length >= 6);
      assert.ok(
        external.every((e) => e.text && new URL(e.url).protocol === "https:"),
      );
      record(
        `DPR${dpr} reference links have readable labels and HTTPS destinations`,
        { count: external.length },
      );
      const fullText = await page.locator("body").textContent();
      for (const phrase of [
        /29,?468/,
        /dimensionless/i,
        /uncalibrated/i,
        /field calibration/i,
        /V9\.2/,
        /V9\.3/,
        /V8\.2.*V8\.4/s,
        /Grasshopper/,
        /Python/,
        /NASA POWER/,
        /MERRA.?2/,
        /CERES/,
        /unresolved/i,
      ])
        assert.match(fullText, phrase);
      record(
        `DPR${dpr} provenance, limitations and revised roadmap are visible in the document`,
      );
      // Every repository-local link is fetched, including registry files, diagrams and downloads.
      const local = await page
        .locator('a[href], img[src], script[src], link[rel="stylesheet"]')
        .evaluateAll((nodes) =>
          nodes.map((e) => e.href || e.src).filter(Boolean),
        );
      const unique = [
        ...new Set(
          local
            .map((h) => new URL(h, page.url()))
            .filter((u) => u.origin === new URL(base).origin)
            .map((u) => {
              u.hash = "";
              return u.href;
            }),
        ),
      ];
      for (const url of unique) {
        const resource = await context.request.get(url);
        assert.equal(resource.status(), 200, url);
      }
      record(
        `DPR${dpr} all repository-local document links and assets resolve`,
        { count: unique.length },
      );
      const downloads = await page.locator("a[download]").evaluateAll((nodes) =>
        nodes.map((e) => ({
          url: e.href,
          filename: e.download,
          text: e.textContent.trim(),
        })),
      );
      assert.ok(
        downloads.some((d) => /\.zip(?:$|\?)/i.test(d.url)),
        "Methodology package download missing",
      );
      assert.ok(
        downloads.some((d) => /\.(?:txt|html)(?:$|\?)/i.test(d.url)),
        "Human-readable methodology download missing",
      );
      for (const d of downloads) {
        const resource = await context.request.get(d.url),
          body = await resource.body();
        assert.equal(resource.status(), 200);
        assert.ok(body.length > 100);
        if (/\.json(?:$|\?)/i.test(d.url)) JSON.parse(body.toString());
        if (/\.zip(?:$|\?)/i.test(d.url))
          assert.equal(body.subarray(0, 4).toString("hex"), "504b0304");
      }
      record(
        `DPR${dpr} downloadable document and reproducibility package return actual content`,
        downloads,
      );
      for (const extension of ["zip", "txt"]) {
        const candidate = downloads.find((d) =>
          new RegExp("\\." + extension + "(?:$|\\?)", "i").test(d.url),
        );
        assert.ok(candidate, `Expected downloadable ${extension} file`);
        const downloadPromise = page.waitForEvent("download");
        await page
          .locator("a[download]")
          .filter({ hasText: candidate.text })
          .first()
          .click();
        const download = await downloadPromise;
        assert.equal(await download.failure(), null);
        const content = fs.readFileSync(await download.path());
        assert.ok(content.length > 100);
        const responseContent = await (
          await context.request.get(candidate.url)
        ).body();
        assert.equal(sha(content), sha(responseContent));
        const detail = {
          filename: download.suggestedFilename(),
          bytes: content.length,
          sha256: sha(content),
        };
        if (extension === "zip") {
          // Inspect the central directory rather than trusting a .zip filename.
          let end = -1;
          for (
            let i = content.length - 22;
            i >= Math.max(0, content.length - 65557);
            i--
          )
            if (content.readUInt32LE(i) === 0x06054b50) {
              end = i;
              break;
            }
          assert.ok(end >= 0);
          const count = content.readUInt16LE(end + 10),
            names = [];
          let offset = content.readUInt32LE(end + 16);
          for (let i = 0; i < count; i++) {
            assert.equal(content.readUInt32LE(offset), 0x02014b50);
            const n = content.readUInt16LE(offset + 28),
              extra = content.readUInt16LE(offset + 30),
              comment = content.readUInt16LE(offset + 32);
            names.push(content.toString("utf8", offset + 46, offset + 46 + n));
            offset += 46 + n + extra + comment;
          }
          for (const file of [
            "formulas.json",
            "data-sources.json",
            "parameters.json",
            "references.json",
            "implementation-map.json",
            "unresolved-sources.json",
          ])
            assert.ok(
              names.some((n) => n.endsWith(file)),
              `Package lacks ${file}`,
            );
          detail.entries = names;
        } else assert.match(content.toString("utf8"), /Research Methodology/i);
        record(
          `DPR${dpr} actual browser ${extension} download matches served bytes`,
          detail,
        );
      }
      await page.goto(new URL("methodology.html", base).href, {
        waitUntil: "networkidle",
      });
      await screenshot(page, `methodology-desktop-dpr${dpr}.png`);
      const workflowName = `methodology-workflow-dpr${dpr}.png`;
      const workflowBytes = await page.locator("figure.workflow").screenshot({
        path: path.join(out, workflowName),
        animations: "disabled",
      });
      const workflowPng = PNG.sync.read(workflowBytes);
      report.screenshots.push({
        name: workflowName,
        pixels: [workflowPng.width, workflowPng.height],
        sha256: sha(workflowBytes),
      });
      const climateMemory =
        nav.find((e) => /Climate Memory Model/i.test(e.text)) || nav[5];
      await page
        .locator(`#methodologyNav a[href="#${climateMemory.id}"]`)
        .click();
      await screenshot(page, `methodology-equations-dpr${dpr}.png`);
      for (const viewport of [
        { width: 1024, height: 768 },
        { width: 800, height: 900 },
        { width: 390, height: 844 },
      ]) {
        await page.setViewportSize(viewport);
        await page.goto(new URL("methodology.html", base).href, {
          waitUntil: "networkidle",
        });
        await page.bringToFront();
        const layout = await page.evaluate(() => ({
          viewport: [innerWidth, innerHeight],
          documentWidth: document.documentElement.scrollWidth,
          nav: (() => {
            const r = document.querySelector("nav").getBoundingClientRect();
            return { x: r.x, y: r.y, width: r.width, height: r.height };
          })(),
          main: (() => {
            const r = document.querySelector("main").getBoundingClientRect();
            return { x: r.x, y: r.y, width: r.width, height: r.height };
          })(),
        }));
        assert.ok(
          layout.documentWidth <= viewport.width + 1,
          JSON.stringify(layout),
        );
        assert.ok(layout.nav.width > 0 && layout.main.width > 0);
        await page.locator(`#methodologyNav a[href="#${nav[12].id}"]`).click();
        await page.waitForTimeout(150);
        const target = await page.locator(`[id="${nav[12].id}"]`).boundingBox();
        assert.ok(target.y < viewport.height && target.y + target.height > 0);
        record(
          `DPR${dpr} responsive document ${viewport.width}×${viewport.height}`,
          layout,
        );
        if (viewport.width === 390) {
          await page.goto(new URL("methodology.html", base).href, {
            waitUntil: "networkidle",
          });
          await screenshot(page, `methodology-mobile-dpr${dpr}.png`);
        }
      }
      await context.close();
    }
    // Chrome page zoom changes the CSS viewport and DPR. This uses Chrome's real
    // zoom setting, not a CSS transform or DevTools page-scale emulation.
    const profile = fs.mkdtempSync(path.join(out, "methodology-zoom-"));
    const zoomContext = await chromium.launchPersistentContext(profile, {
      executablePath:
        process.env.CHROME_PATH ||
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      headless: true,
      viewport: null,
      args: ["--no-sandbox", "--window-size=1440,987"],
    });
    try {
      const settings = zoomContext.pages()[0];
      await settings.goto("chrome://settings/appearance");
      await settings.locator("#zoomLevel").selectOption("1");
      const page = await zoomContext.newPage();
      await page.emulateMedia({ reducedMotion: "reduce" });
      page.on("pageerror", (e) => report.errors.push(e.message));
      await page.goto(new URL("methodology.html", base).href, {
        waitUntil: "networkidle",
      });
      for (const zoom of [1, 1.25, 1.5, 2]) {
        await settings.locator("#zoomLevel").selectOption(String(zoom));
        await page.waitForFunction(
          (z) => Math.abs(devicePixelRatio - z) < 0.02,
          zoom,
        );
        await page.bringToFront();
        const layout = await page.evaluate(() => ({
          viewport: [innerWidth, innerHeight],
          dpr: devicePixelRatio,
          documentWidth: document.documentElement.scrollWidth,
        }));
        assert.ok(layout.documentWidth <= layout.viewport[0] + 1);
        assert.equal(
          await page.locator('#methodologyNav a[href^="#"]').count(),
          13,
        );
        assert.ok(await page.locator("main").isVisible());
        await page.locator('#methodologyNav a[href="#climate-memory"]').click();
        await page.waitForTimeout(150);
        assert.equal(new URL(page.url()).hash, "#climate-memory");
        assert.equal(
          await page
            .locator('#methodologyNav a[href="#climate-memory"]')
            .getAttribute("aria-current"),
          "location",
        );
        await page.evaluate(
          () =>
            new Promise((resolve) =>
              requestAnimationFrame(() => requestAnimationFrame(resolve)),
            ),
        );
        // Native compositor capture avoids Playwright's scroll/clip conversion at
        // actual page zoom. Pixel assertions must reject a blank capture.
        const cd = await page.context().newCDPSession(page);
        let bytes;
        try {
          const capture = await cd.send("Page.captureScreenshot", {
            format: "png",
            captureBeyondViewport: false,
          });
          bytes = Buffer.from(capture.data, "base64");
        } finally {
          await cd.detach();
        }
        const image = PNG.sync.read(bytes);
        let ink = 0;
        for (let i = 0; i < image.data.length; i += 4)
          if (
            Math.min(image.data[i], image.data[i + 1], image.data[i + 2]) < 150
          )
            ink++;
        assert.ok(
          ink > image.width * image.height * 0.005,
          `Blank actual-zoom screenshot at ${zoom}`,
        );
        const name = `methodology-actual-chrome-zoom${zoom * 100}.png`;
        fs.writeFileSync(path.join(out, name), bytes);
        report.screenshots.push({
          name,
          pixels: [image.width, image.height],
          sha256: sha(bytes),
        });
        record(
          `actual Chrome page zoom ${zoom * 100}% preserves readable methodology, navigation and screenshot pixels`,
          { ...layout, pixels: [image.width, image.height], ink },
        );
      }
    } finally {
      await zoomContext.close();
      fs.rmSync(profile, { recursive: true, force: true });
    }
    assert.deepEqual(report.errors, []);
    report.passed = true;
  } finally {
    await browser.close();
  }
}
run()
  .catch((e) => {
    report.passed = false;
    report.error = e.stack || e.message;
    process.exitCode = 1;
    console.error(e);
  })
  .finally(() => {
    report.finishedUtc = new Date().toISOString();
    report.sourceHashes = Object.fromEntries(
      ["index.html", "methodology.html", "methodology.css", "methodology.js"]
        .filter((n) => fs.existsSync(path.join(root, n)))
        .map((n) => [n, sha(fs.readFileSync(path.join(root, n)))]),
    );
    fs.writeFileSync(
      path.join(out, "methodology-browser-results.json"),
      JSON.stringify(report, null, 2) + "\n",
    );
  });
