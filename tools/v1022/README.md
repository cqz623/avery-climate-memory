# Native V10.2.2 verification

Run the optional static server from this checkout:

```sh
python3 tools/v1022/serve.py --port 8785
```

Then use the installed Chrome with the existing sibling test dependencies:

```sh
NODE_PATH=../test-tools/node_modules node tests/v1022-native.cjs before
NODE_PATH=../test-tools/node_modules node tests/v1022-native.cjs after
```

`before` overlays all presentation source responses from immutable merged-main commit `7420b22417d532d440cff830d9944829e67e380d`. Scientific responses are served directly from their preserved authoritative files. `after` snapshots the working runtime files at invocation. Both add only test observation hooks to the HTML response. No scientific source or production runtime file is edited by these tests.

The three mode screenshots use the same desktop viewport, DPR, and scientific frames in both stages. Separate silhouettes hide UI, ground and surrounding context only for actual architecture-pixel measurement. The desktop after measurement must retain at least the baseline architecture width and height (2 CSS-pixel raster tolerance) with original mesh scale `[1,1,1]`.

After verification observes all 21 annual frames, 39 uncertainty tour frames, five decision frames and three sensitivity frames with real timers and real controls. Each completed frame's full 29,468-value vector is hashed against independently decoded original scientific expectations in `tools/v1021/source-expectations.cjs`. Labels, chart markers and source values are checked at the same committed frame. Focused source/view/configuration checks, genuine response failure/retry, held-response layout, selection, matrix callbacks, keyboard navigation, original-plan JSON/CSV exports, native DPR1/2 raster sizes, and desktop/laptop/tablet/mobile layouts are also covered.

Use `V1022_GROUPS=media,playback,layout,interactions,loading` to choose focused groups, and `V1022_OUTPUT=/absolute/path` for a diagnostic output directory. The default after run writes the complete authoritative report to `validation/v10.2.2/after/results.json`; partial runs should use a separate diagnostic directory.

The short WebM is an actual complete annual sequence in Chrome at 2× speed. It is not a synthesized demonstration.
