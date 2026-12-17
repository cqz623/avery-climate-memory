# V10.3 design system

The three user-supplied references inform the hierarchy, instrument controls and cyan/pink identity. The architectural publication reference informs large condensed headings, thin rules and a dominant building view; the instrument reference informs the compact rounded playback dock; the final cyan/pink reference supplies the color direction. The earlier blue reference is superseded. Reference images remain private and are not copied into the repository.

## Shared presentation

`research-instrument.css` is a final shared presentation layer for Explore, Research Findings and Methodology. `tools/v103/build-site.cjs` adds the same assets and edition marker to the existing pages through the existing optional publication generator. Original page bodies, research prose, figures, controls and numerical content remain in place. Static GitHub Pages hosting does not require running a build or contacting a new service.

| Role | Definition |
| --- | --- |
| Background and surfaces | Pure white `#FFFFFF`, including the Explore renderer clear/background |
| Main text | Carbon `#2A3135` |
| Active mode | Electric cyan `#04DDF0` with carbon text |
| Selected parameter and timeline thumb | Signal pink `#FEB3E2` with carbon outline/text |
| Small links and focus outlines | Dark cyan `#007C88` |
| Secondary / tertiary text | `#666666` / `#757575` |
| Rules | `#A6A6A6`, `#CCCCCC`, `#E5E5E5` |
| Secondary context | Fill `#F7F7F7`, edges `#D5D5D5` |
| Non-analysis architecture | `#F1F1F1`, detail `#E4E4E4` |

Scientific palettes have separate semantic tokens in `scientific-palettes.js`; interface accents do not define a new scientific classification. See [SCIENTIFIC_PALETTES.md](SCIENTIFIC_PALETTES.md) and [COLOR_SYSTEM.md](COLOR_SYSTEM.md).

## Hierarchy and spacing

The compact global header retains the real research question and subtitle, followed by Explore, Research Findings and Methodology. Primary research modes are cyan capsules. Experiment sources are lighter text tabs. Local selectors retain thin rounded outlines, and the current parameter is pink. Advanced Simulation is the only persistent workspace utility; Reset remains in the viewer and Return remains contextual.

Desktop retains the existing 72/28 proportional workspace and independently scrolling research sidebar. At 1100px and above the sidebar minimum remains 310px; the header consumes 90px and the research-control row 104px, preserving the established architectural field. At 768–1099px the sidebar is 300px and the control row is 166px, with its legend below the source-tab hit targets. Narrow mobile screens stack and scroll, with a 184px control row accommodating wrapped parameter selectors. Canvas sizing, DPR, camera and registration use the original implementation.

The desktop dock is capped at 680×88 CSS pixels, with a 44px capsule radius, a cyan 34px Play/Pause button, compact secondary controls, a pink timeline thumb and a native Loop switch. On narrow screens it uses the existing 104px-high stacked control arrangement. These styles retain the original engine, supported frame ranges, labels, callbacks and keyboard semantics. Speed selectors explicitly fit their grid column at tablet widths.

The right panel uses a large actual scientific number, smaller units and fixed-width value columns. The Time card reserves a stable statistics area, including the explicit unavailable comparator in 2036, without hiding or inventing a result. The editorial takeaway uses serif type. Existing disclosures retain exact configuration and interpretation text. Charts retain their original data, domains, axes, paths and interactions: response series are cyan, a temporal-overlap series is neutral carbon, nominal mixed direction is gold, and current-year markers are pink with a carbon edge. Archived figure pixels retain their historical colors.

Tooltips are white with a restrained border, clear heading and dark text. No extra help definitions, badges, decorative numbering, scientific claims or loading panels are introduced. Focus rings and the existing reduced-motion behavior remain available.

## Delivery boundaries

The original visual styles remain untouched; the shared V10.3 layer is isolated and versioned. Registry adapters change display configurations after the unchanged scientific resolvers. Advanced mode restores its original scene/context materials, while shared interface typography remains consistent. No simulation campaign, fieldwork, calibration, new dataset or monitoring location is added.

Actual dimensions, pixel checks, screenshots and recordings are indexed in [VALIDATION.txt](VALIDATION.txt) and [MEDIA.md](MEDIA.md). Browser emulation is not a physical-device or participant usability study.
