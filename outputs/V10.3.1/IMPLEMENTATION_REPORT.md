# V10.3.1 — Layout and interaction refinement

V10.3.1 separates the existing research navigation, scientific legend and playback controls into a quieter composition. It retains the V10.3 white/cyan/pink identity, scientific workflow, datasets and data-to-color mappings.

## Baseline

PR [#24](https://github.com/cqz623/avery-climate-memory/pull/24) was merged before development. This branch starts from latest main `ccbe02fbe4b9591488b12265e43d18cc3bea8add`; its Git tree is identical to the actual V10.3 implementation `23360c8a1e058e473b55bc7b3c9f30e7734e4cd4`. The previous V10.3 source, validation records and screenshots were inspected. The older deployed presentation was not used as the development baseline.

## Composition

The three primary stages use a shared horizontal group, 38px controls, subordinate stage numbers, 12px desktop spacing and restrained 8px corners. Contextual source tabs and labeled selectors occupy the next level. The visible captions clarify Temporal View and Display Mode while original accessible names, option values and callbacks remain intact. Selectors wrap on narrow screens, with their text, information target and native arrow given separate space. The toolbar follows actual content rather than fixed empty header rows. Advanced Simulation remains the only action in its upper-right group.

The scientific legend is a child of the actual 3D viewer. Gradients, endpoints and palette definitions are unchanged. Its compact closed state leaves the fitted architecture clear. Full labels, original units, model qualifications, structural-zero explanation and enhanced-scale clipping notice remain in the existing expandable scope. Four known long unit labels use conventional collapsed abbreviations (`%`, `rank`, `cases`); the exact original units remain in the scientific configuration, hover title and visible expanded text. Unknown units are left unchanged. Expanded scope is a user-requested annotation; opening it does not change the camera or scientific scene.

The floating controller uses three rows: committed frame information, a full-width discrete timeline, and grouped controls. Transport stays on the left; speed and Loop stay on the right. The desktop target is 680×108px, with 18px horizontal padding, a moderate 14px radius and 20px bottom clearance. Mobile keeps the same hierarchy with responsive width and padding. Secondary transport controls lose the competing circular outlines; the main Play/Pause control remains cyan and the thumb pink. No calendar markers are invented for experimental or monitoring sequences.

Routine playback status is no longer a persistent extra line. A compact native information disclosure shows the exact existing status text for mouse, keyboard and touch users. It closes on Escape, outside interaction, an offscreen trigger or a true error, and its panel is constrained to the viewport. Genuine errors remain separately visible and announced through the original live status element. The new disclosure listeners are removed with the existing component lifecycle. Playback scheduling, source completion, caching, cancellation and scientific frame commits are unchanged.

The main title retains its editorial prominence within a shorter header. Sidebar margins and section spacing are tightened while the principal scientific number, full findings and chart data remain intact. The existing Time-card reserve is preserved so the unavailable 2036 comparator does not shift chart anchors. Information targets share a neutral outline and cyan focus/hover treatment. The original explanation catalog and its mouse/keyboard/touch implementation remain intact.

## Responsive and rendering decisions

The original Three.js renderer, DPR handling, camera fitting and registration code are unchanged. Layout tests use actual rendered architecture masks and element hit targets. Narrow dropdown padding is based on the native arrow's reserved width; all six uncertainty sources fit the same tablet row budget without shrinking their type or triggering source-change camera refits. On mobile the 500px viewer remains a useful standalone field above the stacked research panel.

Legend positions are adjusted at the measured laptop widths to clear real roof pixels. These are interface-placement changes, not geometry scaling, camera zoom compensation, a new canvas or a scientific rescaling. The responsive sidebar and its independent scrolling remain in place.

## Changed files

| Files | Purpose |
| --- | --- |
| `layout-refinement.css` | Final Explore-only layout, spacing, hierarchy, three-row controller, responsive legend and information treatments |
| `explorer-playback.js` | Wrap existing native controls into transport/settings groups; expose original status through an accessible disclosure; preserve engine and callbacks |
| `explorer-research.js` | Visible selector captions; compact legend metadata and existing qualification reparenting |
| `explorer-spatial.js` | Archived legend layout, exact-unit disclosure and existing structural/clipping qualification reparenting |
| `explorer-ui-v102.js` | Reparent the existing legend and player into the existing viewer |
| `tools/publication/build.cjs`, `tools/v1031/build-site.cjs`, `index.html` | Add one optional static stylesheet after the preserved V10.3 assets |
| `tests/v1031*.cjs`, `tools/v1031/`, `validation/v10.3.1/` | Reuse V10.3 regression coverage and add measured layout/interaction evidence |
| `outputs/V10.3.1/` | Implementation, scientific preservation, independent review, validation and media index |

The original V10.3 stylesheet, palette registry, source spatial JSON, six climate datasets, face IDs/areas, geometry, environmental context, scientific engines, experiments, classifications, monitoring anchors, exports and archived research images remain unchanged. Findings and Methodology keep their V10.3 assets and original content.

See [VALIDATION.txt](VALIDATION.txt) for executed checks and limitations, [SCIENTIFIC_PRESERVATION.md](SCIENTIFIC_PRESERVATION.md) for exact preservation boundaries, [REVIEW.md](REVIEW.md) for independent review and [MEDIA.md](MEDIA.md) for matched screenshots and the actual interaction recording. This development version is for pull-request review; it does not merge or deploy automatically.
