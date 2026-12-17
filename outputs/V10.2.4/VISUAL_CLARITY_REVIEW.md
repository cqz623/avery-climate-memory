# V10.2.4 visual clarity and first-time readability review

This is a structured implementation review of actual browser captures and source behavior, not a formal usability study. No participant task timings, comprehension scores or screen-reader speech results are claimed. The review compared merged-main captures with the three-mode, six-experiment, explanation and narrow-screen captures, then checked final V4 Time, 2036, matrix, Monitoring, narrow-screen and two camera-orbit presentations.

[MEDIA.md](MEDIA.md) indexes the actual before/after images and recordings. [VALIDATION.txt](VALIDATION.txt) records the executed interaction, pixel and playback checks separately from these visual observations.

## First-time-user questions

| Review question | Actual observation |
| --- | --- |
| Can Persistence be understood without a tooltip? | The visible sentence explains that colors represent the share of simulated days at or above the modeled wet-day threshold and explicitly distinguishes this from measured masonry moisture. The current annual percentage is prominent, with a separate percentage-point change and year. The actual annual line chart and pooled-period labels remain visible. |
| Is the changing assumption clear in each Uncertainty experiment? | Five visible source tabs replace the primary tour action. Model and Scenario views state what varies and what stays fixed. Wetting and Drying have separate compact tabs and state the opposite fixed coefficient. Time explains annual versus matching-pool evidence and the 2036 exception. Threshold states that day classification changes on the same modeled response history. |
| Can an individual response be distinguished from disagreement? | The map selector says Individual response, and its legend identifies wet-day share. Existing spread, difference, direction and membership views retain their own labels and units. Comparison-map labels do not turn response-chart bars into disagreement measures; the chart caption distinguishes them. Time2036 retains an actual annual response with no invented comparison. |
| Is the purpose of the six monitoring locations understandable? | The existing 29,468 → 1,136 → 626 → 6 diagram names different analytical entities. A compact purpose graphic explains the four monitoring roles and original 2/2/1/1 allocation. The six numbered annotations correspond to the same archived face IDs and category colors. Visible copy states that every candidate needs on-site verification. |
| Can the research be followed with few interactions? | Selecting a source exposes its own compact local progress and controls. The default non-reduced-motion path plays that selected experiment, then stays there. Reduced-motion users have explicit Play and stepping controls. The complete-tour/resume/restart actions are absent from primary navigation. Tooltips remain optional deeper help rather than the only explanation of the research question. |

These observations describe what the interface presents. They do not establish how a representative sample of first-time users would interpret it.

## Architecture and surrounding context

Avery remains the large, central analytical subject. Its mapped façades retain their scientific colors. The original non-analyzed architectural surfaces remain neutral, while the existing neighboring masses and edges use lighter neutral display colors. The ground and immediate context still establish spatial setting without a second analytical palette.

The final desktop and 390px captures show all six candidate numbers with contrasting white centers, original purpose-colored rings and thin leaders. Nearby labels use screen-space offsets while the source anchors and original WebGL markers stay fixed. This separates the proposals from both architectural surfaces and neighboring geometry without moving scientific locations.

No new surroundings, street labels, site boundaries or photographic textures are invented. No transparency stack is added. Context remains non-selectable in Explore, and the original Advanced context behavior is retained.

## Scientific colors and chart communication

The absolute persistence map remains on its original 0–100% domain. Its archived building-wide means occupy a narrower range; retaining the fixed scale avoids implying stronger variation than the data support. Relative Rank remains available for spatial contrast and is labeled as rank rather than wet-day percentage. The original zero-mechanism and non-analyzed treatments remain separate.

Signed change maps retain their original symmetric zero-centered scale and blue/white/red meaning. Small numerical differences can therefore look pale; the displayed percentage-point results and chart values provide the magnitude without asserting physical significance. No independent per-frame rescaling or new clipping rule is introduced.

Response charts identify the actual compared configurations and highlight the active response. The Time chart instead labels year, upper-20% overlap with the matching pool, and the vertical active-year marker. Its 2036 comparator gap remains explicit. The secondary parameter matrix labels α columns and β rows; selecting a cell is a paused inspection of one existing configuration, not a competing nine-frame primary animation.

Monitoring map colors, category-area segments, purpose-graphic borders, candidate rings and candidate-list accents use the same original category definitions. Colors identify monitoring purposes rather than a new ordered risk score.

## Right-panel hierarchy

The source question is now visible instead of being available only inside a scope disclosure. One short explanation states the changing and fixed conditions before the result. The current result uses two decimal places and stronger numerical hierarchy. Repeated configuration detail moves into Conditions & exact values; underlying means, chart attributes, titles, selected-face evidence and exports retain authoritative precision.

Questions and experiment explanations stay stable within a local sequence. Active configuration, values, chart highlights and short interpretations follow the committed frame. The original full interpretation remains available in its title and unchanged scientific helper. Source normalization and physical-calibration qualifications remain accessible through the existing scope/limitations disclosure and on-demand explanations; the scenario introduction also keeps the non-causal qualification visible.

The purpose graphic has a consistent default footprint throughout all five Monitoring decision stages. Both open and explicitly closed disclosure choices are retained across updates. The final candidate stage adds its meaningful result content while retaining the question/chart/findings anchors; it does not claim that every lower panel child has identical content or height across semantically different stages.

## Playback and hidden explanations

The floating dock remains within the viewer, with local progress such as 1 / 3, 1 / 2 or 1 / 21. Experiment and configuration labels distinguish the active sequence. Previous/Next, Play/Pause, Restart, speed and Loop remain available for meaningful multi-frame sequences. Manual summary or matrix inspection disables inapplicable playback and explains how to return to an experiment.

All 45 original definitions remain intact. Small markers reveal a single compact annotation on request, without inserting explanatory paragraphs into page flow. Actual desktop hover/focus and narrow-screen touch captures retain the calm default presentation. Marker placement follows visible content, including collapsed disclosures, rather than leaving detached badges over the model.

## Review findings addressed

The visual/source review identified and corrected three communication defects before final acceptance: a generic response/bar caption on the Time overlap chart; a comparison-map heading on the exceptional 2036 annual response; and a generic bar caption during manual matrix inspection. The final captions use the actual displayed quantity and representation.

Native layout validation also found a real panel jump when the purpose graphic opened only on the final decision stage. Keeping its default footprint consistent across stages and preserving explicit disclosure choices addresses that cause. Earlier diagnostic captures and failures remain separate from the final acceptance evidence.

## Final native evidence supporting the review

The final [installed-Chrome report](../../validation/v10.2.4/after/results.json) passes 65 checks. Nine complete playback cycles cover 64 committed scientific frames and 2,448 animation samples. Measured dock-footprint, loading and critical committed-anchor displacement are zero in those cycles. This supports stability of the tested anchors; it does not claim that semantically different lower panel content never changes height.

The with/without-context pixel check detects 22,493 surrounding-context pixels under its measurement mask, while all 281,076 compared interior Avery pixels remain identical, with maximum RGB difference zero. The mask count is a measurement of the tested view, not a count of every possible context fragment from every orientation.

All six native candidate-label clicks retain six labels, original projected anchors, original category colors and nonoverlapping label hit boxes. Actual [orbit 1](../../validation/v10.2.4/after/monitoring-candidates-orbit-1.png) and [orbit 2](../../validation/v10.2.4/after/monitoring-candidates-orbit-2.png) retain six readable labels and secondary context. Ordinary camera orbit changes the perspective; this is not a claim that every arbitrary orbit automatically reframes the whole building.

The [2036 capture](../../validation/v10.2.4/after/temporal-2036-no-comparator.png) visibly shows the annual response, 366 valid days, unavailable pooled comparator, the correct response-map heading and no fabricated overlap point. The [manual matrix capture](../../validation/v10.2.4/details/parameter-matrix-manual-cell.png) shows the actual selected cell, correct axes, paused one-frame inspection and directions back to Wetting/Drying. Both supplemental detailed-view checks pass in [details/results.json](../../validation/v10.2.4/details/results.json).

The final evidence contains 62 main screenshots, two supplemental screenshots and five actual browser recordings. The [source/media guard](../../validation/v10.2.4/source-guard.json) verifies 13 tested runtime files, 12 reviewed source pins and these media hashes. WebKit was attempted, but its installed runner crashed during launch before loading a page; there is no Safari/WebKit rendering pass for this patch.

## Remaining limits

Normal screenshots demonstrate representative views; they are not a field survey or physical validation of the study context. Browser-native viewport, DPR and touch emulation are distinct from testing every physical laptop, monitor or mobile device. Automated keyboard and ARIA checks do not establish screen-reader speech quality or human comprehension. The preserved fixed scientific scales intentionally avoid exaggerating small differences. Browser/version coverage and actual playback measurements are reported in the validation record.
