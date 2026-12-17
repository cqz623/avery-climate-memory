# V10.2.5 hierarchy refinement

V10.2.5 is a presentation-only refinement of merged PR #22, main `1ecdd8529137e2d957930acabe8ca05b1473c838`. It keeps the existing research questions, scientific results and independent experiment playback. This is an observational interface review, not a formal participant usability study.

## Observed baseline

The reviewer inspected the actual immutable-baseline Chrome captures in [the before evidence](../../validation/v10.2.5/before/results.json). In Climate Model and Persistence, the same full configuration appears in the legend, current-result card and playback dock. The sidebar repeats mode, source and step in its context line, then repeats the experiment name above the chart. Main and source tabs use similarly boxed controls and active underlines. Reset view, Return to Reference and Advanced simulation compete in the same toolbar. Question-mark badges and repeated findings headings add emphasis without adding distinct research information. These were presentation issues, not scientific-data errors.

## Three visible levels

| Level | Presentation | Retained behavior |
| --- | --- | --- |
| Main mode | 01 Persistence / 02 Uncertainty / 03 Monitoring have the largest navigation text and strongest active underline. | Original main-mode callbacks and research state. |
| Active subtopic | The five Uncertainty sources form a separate lighter row with a thin underline. | Independent source selection and original local sequences. |
| Local controls | Wetting/Drying, year, period and view selectors form one quieter grouped row. Obvious captions such as Map remain accessible names without repeated visible labels. | Original values, event callbacks, keyboard names and scientific configurations. |

The desktop Uncertainty sample uses 12px main tabs, 10px secondary tabs and 9px local select text; at 390px the hierarchy is 11px / 9px / 8px. Selected modes retain stronger weight than selected sources. Borders and backgrounds are quieter rather than promoted into additional panels. Controls with info markers reserve space for their separate help target; controls without a help target use less unused right padding.

## Fewer repeated titles and labels

The right panel now has one short context line, one question, one concise explanation, a current result, the actual chart and a clear takeaway. Repeated experiment, Key findings and pooled-comparison headings are removed from visual flow. Chart axes, SVG accessible titles, raw values and callbacks are retained. The current card shows the varied factor—year, model, scenario or coefficient—instead of repeating the full configuration. The complete caption remains in its title and exact configuration remains in the existing details. Monitoring does not repeat its timeline title above the already-labeled Stage value.

The existing four-purpose graphic remains visible and consistent across Monitoring decision formation. Duplicate allocation rows move into a secondary disclosure; all actual counts, rules and six candidates remain available. Full original interpretations and scientific caveats are retained in the existing limitations disclosure. Visible takeaways are concise, and retain own-experiment normalization, noncausal scenario interpretation, uncalibrated assumptions, the separate2036 case and on-site verification.

The following accepted native interface measurements exclude screen-reader-only/clipped nodes, offscreen nodes and closed-disclosure descendants. Headings in open content include the independently scrollable research panel even when it is below the initial viewport.

| Desktop measure, before → refined | Persistence | Uncertainty | Monitoring |
| --- | ---: | ---: | ---: |
| Headings in open content | 3 → 2 | 4 → 2 | 5 → 4 |
| Visible viewport headings | 3 → 2 | 4 → 2 | 4 → 4 |
| Visible help markers | 10 → 8 | 14 → 7 | 10 → 9 |
| Repeated active-frame labels | 3 → 2 | 3 → 2 | 2 → 1 |

At 390px, headings in open content decrease from 3 / 4 / 5 to 2 / 2 / 4, and visible marker counts decrease from 6 / 10 / 4 to 5 / 5 / 3. Visible repeated-frame labels remain 2 / 2 / 1. The initial viewport now includes the useful sidebar question, so its heading count increases from 1 to 2 in all three modes. This is not a claim that every viewport heading count decreases; the redundant headings decrease in the complete rendered narrative.

## Secondary actions

Advanced simulation is the sole persistent top-right action. Reset view is a compact icon inside the viewer, with its original camera-reset callback and an accessible name. Native click and Enter restore the camera while retaining the original selected face and numerical vector.

Return to reference is shown in local controls only when an archived map, custom plan or custom spatial input makes a project-reference restore relevant. A valid different model or annual frame is still normal reference research. The existing full restore function remains exact. Archived mode presents compact relevant actions instead of irrelevant animated-source controls; the existing Back-to-animated-research callback is also exact. Original detailed archived controls remain available.

## Help and actual visual review

The reviewer inspected actual desktop Climate Model, Wetting, Monitoring classification, final-candidate and open-tooltip captures, plus390px Wetting and the touch-open overview. The model remains the main subject; original scientific colors, neighboring masses and numbered candidate anchors are retained. Main, secondary and local controls are visibly distinct. Short result captions reduce repetition while questions, charts and key numbers remain readable. The rounded annotation uses neutral colors and restrained shadow; its own info trigger and the playback controls remain reachable.

Only the active mode, source and parameter axis carry their contextual marker. Repeated nearby concepts share one marker. All 45 original definitions are byte-exact and remain discoverable through their relevant active view or existing disclosures. The fixed annotation layer avoids page reflow. A native touch issue found during refinement was corrected by prioritizing the originating marker in card placement and adding positions around existing obstacles; it was not bypassed with a forced click. Narrow source controls and archived actions were checked by actual contained bounds and unobstructed hit targets.

## Scientific boundary

The finalized [source audit](../../validation/v10.2.5/review.json) compares 5,203 baseline Git files and file modes: 5,196 remain exact and only seven reviewed presentation sources change. There are no new runtime assets and no change to the complete original HTML, static builder, renderer/registration/DPR bridge, context module, candidate-label module, scientific data loader or playback engine. Nineteen protected source boundaries include the scientific planner/resolver, complete panel scientific helpers, chart data/axes/attributes/matrix functions, selected-face history, full reference restoration, original archive-return callback and JSON/CSV exports. Seven exact reviewed digests pin this implementation.

All original scientific inputs and archives remain exact: 29,468 analytical IDs/areas, six climate datasets, seven imported monitoring sites, 21 annual frames, 83 scientific frame descriptors, 1,136 regions, 626 eligible regions and the six original candidate IDs and positions. The audit runs no simulation or worker. Existing single-face history interaction can invoke its unchanged worker; it is separate from generating a new research experiment or scientific archive. Previously validated Grasshopper targets and tolerances remain in exact source and historical evidence and were not re-simulated for this UI refinement.

## Coverage and limits

The final executed browser/data-regression coverage is recorded in [VALIDATION.txt](VALIDATION.txt); [MEDIA.md](MEDIA.md) indexes the actual before/after and open-help captures. Source preservation, visual review and runtime testing are separate checks. Viewport/DPR/touch automation is not physical mobile or monitor testing. This review is not a screen-reader speech test, a participant usability study, material calibration or field validation.
