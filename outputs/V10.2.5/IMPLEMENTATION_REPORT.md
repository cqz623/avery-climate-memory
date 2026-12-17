# V10.2.5 implementation report

V10.2.5 simplifies the existing interface into three clear control levels, removes repeated state labels and refines the hidden help system. It keeps the building, research question and current result visually ahead of control chrome.

Development starts from the latest merged V10.2.4 main revision, `1ecdd8529137e2d957930acabe8ca05b1473c838`, after verifying PR #22 was merged. The feature branch is `feature/v10-2-5-hierarchy-tooltips`. This release is prepared for pull-request review without automatic merge or deployment.

## Three control levels

The existing 01 Persistence, 02 Uncertainty and 03 Monitoring modes remain the strongest navigation. Inside Uncertainty, Climate Model, Scenario, Parameters, Time and Threshold form a quieter secondary row. Active local controls sit in a separate `.v102-local-controls` row beneath it.

Main modes, source tabs and local controls now use different text weights, spacing, underlines and border treatments. Local dropdowns keep their accessible names while redundant visible captions such as Map and Investigation are hidden. Period and Year remain short contextual labels where space permits. Narrow-screen controls use reserved help-icon space and responsive wrapping rather than equally weighted boxes.

This reorganizes presentation only. The existing independent source sequences, Wetting/Drying playback, supported configurations, manual pause behavior, final-frame stopping, local progress, Loop and Restart remain unchanged.

## Secondary actions

Advanced simulation is the only persistent top-right action. Its lighter styling identifies it as a route to the existing technical interface.

Reset view moves to a compact, keyboard-accessible circular icon inside the viewer, `#v102ResetView`. Its existing camera-reset callback is retained.

Return to reference, `#v101ReturnReference`, is placed with local controls and appears only when there is something to restore: an archived map, custom monitoring plan or custom spatial input. Selecting another valid model, year or scenario does not by itself show a reset-to-reference action. The existing Advanced navigation return remains available.

## A quieter research panel

The panel keeps one visible main question and its essential explanation. The context label is shortened to the current mode and source, without repeating step numbers. A normal research-status message remains available to assistive technology but no longer competes with the question; genuine error status remains visible.

Redundant experiment and generic Key findings headings are suppressed. Meaningful candidate and scientific labels remain. The current-result card shows the active factor—such as model, year, scenario or coefficient—instead of repeating the full frame string from the legend and playback dock. Full configuration and exact values remain in the original title attributes and disclosure.

Monitoring retains its documented decision diagram, original four-purpose graphic and actual 2/2/1/1 candidate allocation. The purpose graphic remains open consistently through all five decision stages. Duplicate allocation rows are placed in the closed `#v1025AllocationDetails` disclosure; no count, category, eligibility rule or candidate location is removed.

Each view has a concise visible takeaway. The original full-precision interpretation is retained in its title and in `#v1025FullInterpretation` inside the existing scientific-limitations disclosure. The shorter display text does not replace the scientific helper or its values. Existing qualifications distinguish modeled persistence from measured moisture, scenario realizations from an isolated forcing effect, and computational candidates from verified field installations.

The floating playback dock retains its complete existing code, text, controls and local progress. Only its visual weight is reduced through CSS. No full-width bottom strip is introduced.

## Hidden annotation redesign

Question marks become small neutral circular `i` markers. The shared annotation card has softer corners, a restrained border, subtle shadow and compact readable spacing. Markers align with reserved control space, with the dropdown arrow left accessible.

Only the active mode, source and parameter axis show their corresponding control-definition marker. Duplicate instances of the same visible concept share a marker. Other definitions remain discoverable by selecting their relevant context or opening the existing disclosure. All 45 original explanation entries remain byte-exact.

Hover, pointer leave, keyboard focus, blur, click, Escape, outside action and touch behavior are retained. Annotations remain hidden initially and outside normal layout flow. The visibility checks exclude hidden hierarchy labels, offscreen content and closed-disclosure descendants. [TOOLTIP_REDESIGN.md](TOOLTIP_REDESIGN.md) describes the marker, card, interaction and catalog-preservation details.

## Changed presentation files

| Existing file | Change |
| --- | --- |
| `explorer-research.js` | Group secondary tabs and local controls; quiet redundant visible captions while retaining accessible labels |
| `explorer-ui-v102.js` | Rehome Reset view and contextual Return to reference; keep only Advanced simulation in persistent actions |
| `explorer-research-panel.js` | Condense displayed context, frame caption and takeaway; retain full metadata and interpretation; disclose duplicate allocation rows |
| `explorer-v102.css` | Distinguish the three levels, refine actions and responsive control layout, quiet normal status and dock styling |
| `explorer-research-panel.css` | Reduce repeated-heading emphasis and improve result/question/takeaway hierarchy |
| `explorer-help.js` | Consolidate relevant markers and align them with controls without changing the 45-entry catalog |
| `explorer-help.css` | Refine the information markers and floating annotation cards |

No change is required to `index.html`, the static builder, playback engine, rendering/registration bridge, context module, candidate-label module or scientific data. The site continues using its existing static assets and GitHub Pages repository-subpath loading, with no new runtime dependency, backend or API key.

## Scientific preservation and validation boundary

The refinement does not change scientific inputs or formulas, Avery or surrounding geometry, original face IDs and areas, climate records, annual or uncertainty arrays, monitoring classifications, candidate coordinates, exports or chart data. The original scientific planner, map resolver, chart axes/data attributes, playback implementation and Advanced Simulation functionality are retained. Research Findings, Methodology and detailed selected-face evidence remain available.

No new research experiment, bulk simulation or scientific-array generation is performed. Node/static checks execute no scientific worker. The original selected-face interaction path remains available and can invoke its unchanged history worker during native interaction checks.

The complete help catalog was compared byte-for-byte with the merged baseline, and `node --check explorer-help.js` passed. Broader executed Node, native interaction, actual-pixel, before/after hierarchy and responsive outcomes are recorded in [VALIDATION.txt](VALIDATION.txt). [HIERARCHY_REFINEMENT.md](HIERARCHY_REFINEMENT.md) records the structured interface review, while [MEDIA.md](MEDIA.md) indexes actual screenshots. Source preservation does not by itself establish visual or accessibility behavior; no formal participant usability study is claimed.

Final executed validation:104 Node tests,65 main native checks and four supplemental Advanced/detail checks passed. All64 complete frames retain all29,468 original values exactly; all nine cycles have zero measured dock/loading/critical-anchor displacement. Final media include84 main and two detail screenshots. WebKit launch was attempted but failed before page creation; no WebKit pass is claimed.
