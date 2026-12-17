# Native validation attempts

`before/results.json` is the immutable merged-main baseline, pinned to `cc592b59b9396748103f32af51a4f9918a9d813a` through response overlays. `after/results.json` is the final consolidated run; its source hashes identify the tested runtime. Earlier folders are diagnostic evidence, not final acceptance reports.

- `smoke/`: first actual three-mode screenshots and context pass. The help harness originally asserted that Tab would leave no tooltip, although Tab correctly focused another help marker. The test now blurs to an ordinary control.
- `smoke-help/`: a displacement comparison incorrectly spanned keyboard navigation that normally scrolled the evidence pane. Hover/click displacement is now measured directly before each interaction.
- `smoke-help2/`: all core help interactions and touch passed. The all-concept extension later needed explicit blur/refocus when a selected option reused an already-focused help button.
- `full-harness-focus-diagnostic.json`: retained that focus-harness diagnostic. Selecting an option programmatically does not itself move keyboard focus as a native user interaction would.
- The first full scientific run passed actual 21 annual, 39 tour, 5 decision and 3 sensitivity frames. Its initial raster isolation omitted the newly introduced help overlay. Architecture-only screenshots now hide the help layer as well as other overlays.
- `v2-layout/`: all eight viewport/DPR combinations, native interactions, original exports, held-response preservation and error/retry passed. Visual review found genuine orphan badges from closed legend details: Chrome exposes nonzero descendant text rectangles even when the details are closed.
- `mobile-diagnostic.json` and `.png`: original native evidence of those closed-details orphan badges. The final runtime explicitly rejects closed-details descendants and hidden ancestors, and the final responsive regression checks the absence of orphan category badges.

Only test observation hooks are appended to served HTML. Scientific data responses, geometry, computation, playback timers, controls, and exports remain production code. Delayed/error-response checks are the two explicitly documented exceptions used to verify retained evidence and recovery.
