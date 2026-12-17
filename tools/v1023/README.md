# V10.2.3 validation tools

Run commands from the repository root. The website does not depend on this directory or its validation server.

## Requirements

The recorded run used Node.js 24.16.0, Python 3.14, and the installed Google Chrome 159.0.8154.107 executable:

```text
/Applications/Google Chrome.app/Contents/MacOS/Google Chrome
```

Playwright and pngjs were already available in the sibling test-tools directory. Set the module paths to that existing installation; no browser download is needed:

```sh
export PLAYWRIGHT_REAL_MODULE="$(cd ../test-tools/node_modules/playwright && pwd)"
export PNG_MODULE="$(cd ../test-tools/node_modules/pngjs && pwd)"
```

The recorded dependencies came from that sibling installation. The harness also accepts normally resolvable `playwright` and `pngjs` packages when the environment variables are omitted. `CHROME_PATH` overrides the installed executable for `tests/v1023-native.cjs`; the supplemental diagnostic/integration scripts use the recorded macOS executable path explicitly.

## Reproduction

Start the loopback-only static server in one terminal:

```sh
python3 tools/v1023/serve.py --port 8786
```

Keep it running while executing the following commands in another terminal, with the dependency environment variables above set:

```sh
node tests/v1023-native.cjs before
node tests/v1023-native.cjs after
node tests/v1023-integration.cjs
```

The default base URL is `http://127.0.0.1:8786/avery-climate-memory/`. `BASE_URL` can override it; the URL must end in `/` and serve the checkout using the same relative asset paths. The server serves the repository's parent directory, so the `avery-climate-memory/` path is intentional.

`before` writes `validation/v10.2.3/before/`; `after` writes `validation/v10.2.3/after/`. `V1023_OUTPUT` can direct the native suite into a separate directory. For a targeted rerun, set a comma-separated `V1023_GROUPS` value. Available groups are `media`, `help`, `context`, `playback`, `layout`, `interactions`, and `loading`; the normal after run executes all seven. The supplemental integration script writes `validation/v10.2.3/integration.json` and exercises actual Advanced/Explore navigation and legacy context controls.

The static preservation audit is separate:

```sh
V1023_AUDIT_FINAL=1 node tools/v1023/audit-preservation.cjs
```

Its final source pins must match the current runtime before accepting evidence. `validation/v10.2.3/source-guard.json` records the final comparison of tested runtime hashes, reviewed source pins, and media hashes. It is acceptance evidence, not an additional executable test command.

## Method

`browser.cjs` launches the installed Chrome through Playwright and routes runtime responses only to freeze a coherent source snapshot and append observation hooks. The before snapshot uses `git show` at merged-main commit `cc592b59b9396748103f32af51a4f9918a9d813a` (merged PR #20), so concurrent working-tree changes cannot alter the baseline. The after snapshot reads current runtime files when the process starts. The reports record SHA256 source hashes for both stages.

The HTML hook reads the actual analytical vector, original geometry and triangle-to-face mapping, scene materials, camera, DOM chart values and layout positions. It does not replace the production scientific engine, datasets, map computation, controls, exports, playback timers or geometry. Source expectations independently decode the archived binary arrays through `tools/v1021/source-expectations.cjs`. Every completed frame in the 21-year annual cycle, 39-frame uncertainty tour, five-step monitoring decision cycle and three-step sensitivity cycle is compared against those expectations across all 29,468 analytical faces.

Two intentional response interventions belong only to the loading group: holding one real response tests retention of the last committed evidence, and returning one temporary 404 tests the visible error and native retry path. All other scientific responses remain production data. Runtime routing disables the browser HTTP cache; this suite makes no claim to measure production HTTP-cache performance.

For architecture-only pixel measurements, the harness temporarily hides surrounding context, ground and UI overlays in the browser, then restores them. Normal screenshots preserve the production presentation. Separate with/without-context canvas comparisons verify that the surrounding masses contribute visible pixels without changing interior Avery pixels.

## Native and emulated scope

The tests execute real installed Chrome in headless mode, using actual browser hover, pointer click, focus, Tab, Escape, native selects, checkbox actions, face picking, downloads and production timers. The WebM records actual complete annual playback, not a synthetic animation.

The viewport/DPR matrix is 1440×900, 1280×800, 768×900 and 390×844, each at DPR1 and DPR2, across all three research modes. Viewport size, DPR, reduced-motion preference and touch/mobile characteristics are browser-context emulation. Touch events are actual Chrome touch-event emulation; the run does not establish behavior on physical iOS/Android hardware or in Safari/Firefox.

The final native run keyboard-focused all 30 required concept/guidance/chart/plan keys and 36 distinct keys overall. The 45-entry catalog was separately source-reviewed; the reports do not claim that every optional catalog entry received an individual native interaction test.

## Final evidence and diagnostics

The authoritative final native report is `validation/v10.2.3/after/results.json`: 42 checks, 68 completed scientific cycle frames, 2,099 native animation samples, 49 final screenshots, one 8.92-second WebM, and no page errors. `VALIDATION.txt` summarizes the exact scope, preserved geometry, context pixels, interactions, responsive behavior, source guards and Advanced restoration. `review.json` is the finalized static scientific-preservation review, and `integration.json` records the supplemental native Advanced/Explore check.

Earlier `smoke*`, `v2-layout`, and `full-harness-focus-diagnostic.json` files are diagnostic attempts, not final acceptance reports. `ATTEMPTS.md` explains corrected harness assumptions and the genuine closed-details visibility defect found during visual review. `mobile-diagnostic.json` and `.png` retain the original orphan-badge evidence. `tests/v1023-mobile-diagnostic.cjs` is a historical diagnostic reproduction, not a required acceptance check; with the fixed runtime it will overwrite that diagnostic output with current behavior.

## Cleanup

Stop the owned server with Ctrl-C in its terminal after all browser checks finish. The native scripts close their browser contexts and Chrome processes in `finally` blocks on success or failure. Do not terminate unrelated user Chrome sessions.

To check that the task's loopback server has stopped:

```sh
lsof -n -iTCP:8786 -sTCP:LISTEN
```

No output means no listener remains on that port. The recorded final run closed all task browsers and stopped its owned server. No merge or deployment is part of these commands.
