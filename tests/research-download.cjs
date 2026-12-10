// Focused final-artifact check. Run after the final methodology package is built.
// This report is deliberately outside the ZIP to avoid a self-referential archive hash.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const root = path.resolve(__dirname, "..");
const out = process.env.V92_OUTPUT || path.join(root, "validation/v9.2");
const base =
  process.env.BASE_URL || "http://127.0.0.1:8765/avery-climate-memory/";
const sha = (data) => crypto.createHash("sha256").update(data).digest("hex");
const report = {
  checkedUtc: new Date().toISOString(),
  base,
  records: [],
  errors: [],
};
(async () => {
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROME_PATH ||
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    headless: true,
    args: ["--no-sandbox"],
  });
  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    page.on("pageerror", (e) => report.errors.push(e.message));
    await page.goto(new URL("findings.html", base).href, {
      waitUntil: "networkidle",
    });
    for (const relative of [
      "research/avery-v9.2-research.zip",
      "research/report.txt",
      "research/results/legacy/E1-ACCESS-CM2-ssp585-seasonal-faces.csv",
    ]) {
      const url = new URL(relative, base).href;
      const anchor = page.locator("a[download]");
      const index = await anchor.evaluateAll(
        (links, wanted) => links.findIndex((a) => a.href === wanted),
        url,
      );
      assert.ok(index >= 0, `Missing real download link ${relative}`);
      const next = page.waitForEvent("download");
      await anchor.nth(index).click();
      const download = await next;
      assert.equal(await download.failure(), null);
      const bytes = fs.readFileSync(await download.path());
      const expected = fs.readFileSync(path.join(root, relative));
      const response = await context.request.get(url);
      assert.equal(response.status(), 200);
      assert.equal(sha(bytes), sha(expected));
      assert.equal(sha(bytes), sha(await response.body()));
      assert.ok(bytes.length > 100);
      if (relative.endsWith(".zip"))
        assert.equal(bytes.subarray(0, 4).toString("hex"), "504b0304");
      report.records.push({
        name: "Final actual browser download matches committed static artifact",
        path: relative,
        suggestedFilename: download.suggestedFilename(),
        bytes: bytes.length,
        sha256: sha(bytes),
      });
    }
    assert.deepEqual(report.errors, []);
    report.passed = true;
  } finally {
    await browser.close();
  }
})()
  .catch((e) => {
    report.passed = false;
    report.error = e.stack || e.message;
    process.exitCode = 1;
  })
  .finally(() => {
    report.finishedUtc = new Date().toISOString();
    fs.mkdirSync(out, { recursive: true });
    fs.writeFileSync(
      path.join(out, "research-final-download-verification.json"),
      JSON.stringify(report, null, 2) + "\n",
    );
    console.log(JSON.stringify(report));
  });
