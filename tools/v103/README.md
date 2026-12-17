# V10.3 validation tools

The committed website remains static GitHub Pages content. These optional developer checks require no website backend, API key or new build system. Run commands from the repository root. Preserve the baseline Git object `d49c139d61aba6e660a94a9035d3d10a8b92a08c` for before/after and preservation comparisons.

## Source and palette checks

Use Node with built-in `node:test` and `fetch` support (Node 18 or later):

```sh
node --test tests/v103-palette.test.cjs
node tools/v103/palette-validation.cjs
node tools/v103/audit-domains.cjs
node tools/v103/audit-accessibility.cjs
node tools/v103/audit-preservation.cjs
```

`palette-validation.cjs` writes deterministic display fixtures under `validation/v10.3/palettes/`; it does not generate scientific data. `audit-domains.cjs` compares existing cached map values, domains, units, category remaps, masks, original areas and entities against the baseline. `audit-preservation.cjs` checks baseline tracked files and reviewed display adapters. Its final approval pins are maintained by the independent source review rather than automatically approved by a test run.

## Actual browser screenshots

Prerequisites: Python 3, installed Google Chrome, and the existing development-only `playwright` and `pngjs` modules. The development workspace keeps those modules in the sibling `test-tools/node_modules` directory; they are not website dependencies and are not copied into the repository. If your module location differs, set `NODE_PATH` accordingly. The harness also accepts absolute module locations through `PLAYWRIGHT_REAL_MODULE` and `PNG_MODULE`.

Start the optional static server in a separate terminal:

```sh
python3 tools/v103/serve.py --port 8789
```

It serves the checkout's parent directory so the site is tested at the repository subpath `/avery-climate-memory/`. If the checkout directory or port differs, set `BASE_URL` to the actual URL. The server is solely for local static testing.

On macOS, the main harness defaults to the standard installed Chrome application. Set `CHROME_PATH` for another installation. For example, when the sibling development modules are present:

```sh
NODE_PATH=../test-tools/node_modules \
V103_GROUPS=palette \
V103_OUTPUT=validation/v10.3/local-palette \
node tests/v103-native.cjs after
```

This runs the ten actual WebGL value-to-color/legend views and browser color-vision diagnostics. It samples existing visible original faces and actual screenshots, without substituting scientific values or geometry. Use a separate local output directory to preserve the reviewed release evidence.

Run the full native acceptance group or reproduce the original baseline captures with:

```sh
NODE_PATH=../test-tools/node_modules \
V103_OUTPUT=validation/v10.3/local-after \
node tests/v103-native.cjs after

NODE_PATH=../test-tools/node_modules \
V103_OUTPUT=validation/v10.3/local-before \
node tests/v103-native.cjs before
```

The full group covers actual element positions, screenshots, playback, controls, help, context, charts, layouts, loading and original scientific values. Before-mode routes the immutable baseline source into the browser; it does not replace working files. Native reports include source hashes, screenshot hashes and measurements. Optional supplemental checks are `tests/v103-details.cjs`, `tests/v103-integration.cjs` and `tests/v103-recordings.cjs` and `tests/v103-temporal-layout.cjs`; these use the existing macOS Chrome path and write their named release-evidence locations. The recordings check requires Playwright's available recording support and captures real controls and timers.

`check-webkit.cjs` reports whether an already-installed Playwright WebKit can launch. It does not install browsers or change Safari settings. A launch failure is a documented limitation, not a Safari rendering pass. `verify-evidence.cjs` is the final release guard: run it only after the named final reports, videos and independent review pins exist; it verifies that their tested source/media hashes still match.

The optional publication generator remains `node tools/publication/build.cjs`. It uses the existing pipeline plus the V10.3 asset adapter. Ordinary viewing and GitHub Pages deployment use the committed static files and need no generation step. Do not run scientific experiment or array builders to validate a presentation-only change.

Native measurement details: palette changes intentionally replace old live RGB bytes; scientific vectors and original domains are compared exactly. The independent color assertion interpolates the approved stops separately from the production sampler and checks actual original-face vertex colors plus same-location screenshot pixels. Antialiased edge samples are excluded from flat-color assertions. Archived source figures are never recolored.

Architecture isolation temporarily hides the existing ground/context and substitutes black unlit materials on the original building in the test browser only. It preserves geometry/camera, restores materials and disposes temporary materials in `finally`, then measures near-black raster pixels. Normal screenshots and recordings show production materials. This diagnostic is not a new scientific map. The matched baseline matrix prevents a larger heading from silently reducing actual architectural visibility.

The final default after groups exclude the inherited V10.2.5 heading-size reduction assertion because V10.3 explicitly changes the typography. Actual control positions, target visibility, overflow, numeric-value-column widths, chart anchors, loading stability and all 64 protected scientific playback frames are measured instead. Viewport/DPR/touch/color-vision emulation is not testing on physical devices or a formal usability study.

After fixing the original 2036 unavailable-comparator layout regression, run the focused temporal guard and generate the final summary:

```sh
NODE_PATH=../test-tools/node_modules node tests/v103-temporal-layout.cjs
node tools/v103/summarize.cjs
```

The temporal guard scrubs all 21 actual years at 1440px, 768px and 390px (63 viewport/frame cases), asserts exact original-face values and zero committed-anchor displacement, and records its frozen runtime hashes in `validation/v10.3/temporal-layout.json`. The release guard checks those hashes too. The summary command aggregates existing completed reports; it does not run or manufacture scientific experiments.
