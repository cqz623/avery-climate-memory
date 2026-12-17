# V10.2.4 native validation

Run from the repository root. These tools are optional diagnostics; the static website needs no backend or build service.

The recorded environment uses installed Google Chrome (`/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`), Node and Python. Set paths to the existing Playwright and pngjs installation:

```sh
export PLAYWRIGHT_REAL_MODULE="$(cd ../test-tools/node_modules/playwright && pwd)"
export PNG_MODULE="$(cd ../test-tools/node_modules/pngjs && pwd)"
python3 tools/v1024/serve.py --port 8787
```

In a second terminal with the same module variables:

```sh
node tests/v1024-native.cjs before
node tests/v1024-native.cjs after
node tests/v1024-integration.cjs
node tests/v1024-details.cjs
node tools/v1024/check-webkit.cjs
node tools/v1024/verify-evidence.cjs
```

The default URL is `http://127.0.0.1:8787/avery-climate-memory/`; `BASE_URL` overrides it. The URL intentionally tests repository-subpath relative loading. `CHROME_PATH` overrides the installed Chrome executable for the main suite. `V1024_OUTPUT` redirects a run into a separate directory. `V1024_GROUPS` selects comma-separated groups: `media,help,context,playback,layout,interactions,loading`. The baseline defaults to media only; after defaults to all groups. Run diagnostic subsets into separate directories to preserve final evidence.

`browser.cjs` freezes a coherent runtime snapshot (eleven baseline files; thirteen current files including the new candidate-label assets) through response overlays. Before uses immutable `git show` at merged PR #21 commit `c54ae1476b7d8b4c22225571a0dda9d2467c21ed`; after reads the current runtime at process start. Source hashes identify the code actually tested. Observation-only HTML hooks read geometry, values, rendered state, camera, chart attributes and element positions. They do not replace scientific computations, production timers or controls. Expected vectors independently decode the original archived arrays via `tools/v1021/source-expectations.cjs`; no new research experiment or archived-array generation is performed. Native face picking and candidate selection preserve the existing selected-face history path, which may invoke the unchanged original worker for that face. These existing interactive history requests are distinct from additional research or bulk annual simulations.

The loading and race groups deliberately hold one real response or temporarily return one 404. This tests committed-evidence retention, obsolete-result rejection and native retry. Other scientific responses remain unchanged. Routing disables normal HTTP caching; the suite is not a cache-performance benchmark.

Architecture pixel isolation temporarily hides context, ground, markers/labels and other UI overlays, then restores the production presentation. Normal screenshots preserve the full interface. The with/without-context check measures actual image pixels, not only DOM rectangles. Candidate original face IDs and 3D anchor positions are read from the unchanged original marker group and compared with the baseline.

Chrome executes real hover, pointer, keyboard, native controls, exports and production animation timers. Viewport, DPR, reduced-motion and touch characteristics are browser-context emulation, not physical monitor transitions or mobile hardware. WebM files record actual browser playback, not fabricated animation. WebKit availability is checked separately; a failed launch must not be described as a passed browser test. No Safari settings or user browser windows are changed.

The authoritative final results and counts are in `validation/v10.2.4/after/results.json`, supplemental Advanced restoration in `integration.json`, and limitations/diagnostics in the corresponding `VALIDATION.txt` and `ATTEMPTS.md`. Before and after media are intentionally separate. Historical diagnostic runs are not final acceptance evidence.

Stop the owned server with Ctrl-C after validation. All native contexts and browser instances close in `finally` blocks. Never terminate unrelated user browser sessions. Check server cleanup with:

```sh
lsof -n -iTCP:8787 -sTCP:LISTEN
```

No merge or deployment is part of these commands.
