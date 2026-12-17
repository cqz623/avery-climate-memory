# V10.3 accessibility review

This is a focused source, color and browser-interaction review. It is not a formal WCAG conformance assessment, assistive-technology certification or participant usability study. Actual executed native-browser results are reported separately; source preservation alone is not a browser pass.

## Text and controls

The shared palette uses carbon text on white, cyan and pink surfaces. Small colored links use dark cyan rather than electric cyan. Independent sRGB luminance calculations in `tools/v103/audit-accessibility.cjs` produced:

| Foreground / background | Contrast |
| --- | --- |
| Carbon `#2A3135` / white | 13.21:1 |
| Secondary `#666666` / white | 5.74:1 |
| Tertiary `#757575` / white | 4.61:1 |
| Dark cyan `#007C88` / white | 4.95:1 |
| Carbon / electric cyan `#04DDF0` | 7.93:1 |
| Carbon / signal pink `#FEB3E2` | 8.03:1 |

The approved starting tertiary `#777777` yields 4.478:1, below the 4.5:1 normal-text threshold; V10.3 refines it to `#757575`. Electric cyan on white yields insufficient contrast for small text and is used for fills, tracks and accents with dark text/outlines. Ratios are unrounded in `validation/v10.3/accessibility-colors.json`. The [W3C contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) defines the relative-luminance calculation and 4.5:1 normal-text threshold; these particular core pairs do not certify every page state.

Focus-visible outlines use dark cyan with an offset. Playback buttons retain their original accessible names, pressed/disabled state and callbacks even when the visible text is presented as a compact icon. The slider retains its original supported frame index and `aria-valuetext`; Loop remains a native checked input with its label. Source navigation retains existing tab roles and arrow/Home/End behavior. The new shared reduced-motion rule suppresses CSS transitions/animation; the original playback engine's reduced-motion behavior remains byte-exact.

The design retains compact controls: desktop play 34px, secondary playback buttons 28px, local selectors 27px and mobile timeline 24px high. Loop's 18px switch sits in its labeled control row. Existing help targets remain 18/22px with space around them; no universal 44px-target claim is made. Small scientific annotations remain compact and their full scope/exact values remain in existing disclosures. Browser layout tests check reachability and overflow rather than inferring usability from these source dimensions.

## Scientific color interpretation

The response and nonnegative-magnitude ramps are strictly decreasing in normal-vision CIELAB L* over 257 samples of the actual encoded-channel interpolation. The registered stop lightness values are independently reproduced by the review calculation. A second independent calculation applied all three registered CVD matrices to the unrounded interpolated colors: all six ramp/simulation combinations also had zero lightness rises over 257 samples. Signed numerical zero remains white on every supported signed domain; the 129 audited signed map configurations are symmetric under their unchanged domain policies.

The palette report evaluates protanopia, deuteranopia, tritanopia and grayscale. The implementation applies the documented Machado-style matrix transforms in linear RGB before re-encoding; see the [colorspace method discussion](https://search.r-project.org/CRAN/refmans/colorspace/html/simulate_cvd.html). These are simulations, not observations from users with color-vision differences.

Important limits are retained rather than overstated:

- Some category pairs become similar under grayscale or a simulated deficiency, especially intermediate versus structural/other neutral classes. Membership “leaves” versus “upper in both” is also close in lightness. Category names and exact source codes remain essential.
- Signed directions are not reliably recoverable from grayscale alone. Signs, named reference/comparison scope, units, legend labels and selected-face numeric values remain available.
- Pale low-response values remain pale on the fixed original 0–100% domain. No automatic domain fitting is used to manufacture contrast. The original enhanced 0–50% option retains its exact clipping notice.
- White signed zero may be visually close to the white surroundings; neutral non-analytical architecture remains a different grey, and the actual scientific legend states the distinction. This does not make missing evidence zero.
- Minor sub-L* 1 reversals in some 8-bit rounded CVD previews are documented in `validation/v10.3/palettes/palette-validation.json`; normal interpolation has no reversals. Simulated appearance is not a guarantee of perceptual uniformity.

All seven original monitoring categories retain names, rules and assignments. Candidate labels 01–06, original-face IDs, purpose text and accessible selection controls supplement map colors. No ordered risk meaning is inferred from nominal category colors. Missing evidence is identified as unavailable; its fixture is explicitly separated from the real-data maps, which contain no category 6 faces in the archived monitoring map.

## Browser evidence and limits

The final installed-Chrome run (`159.0.8154.107`) passed 78 checks and captured 123 screenshots, including all 35 requested subjects and the complete 64-frame scientific cycles. `validation/v10.3/after/results.json` records the exact 23 source hashes. Supporting detail, temporal, Advanced and recording results use the same frozen sources.

Executed coverage includes native hover/leave, focus/blur, keyboard Tab, click, Escape, mobile touch/outside dismissal, arrow/Home/End source navigation, range controls, matrix and candidate callbacks, and reduced-motion behavior. All 45 help definitions remain byte-exact; **36 distinct help keys were observed and actually focused**, covering all 30 required active concepts. This is not a claim that all 45 definitions received browser interaction tests.

Thirty mode/viewport/DPR control inventories record actual target rectangles, available accessible names and overflow. Twelve narrow-screen source/parameter-axis cases verify controls receive native pointer hits. The tested viewport sizes are 1920×1080, 1440×900, 1280×800, 768×900 and 390×844 at emulated DPR 1 and 2. The timeline stays in the viewer, the sidebar remains accessible, and no tested dock covers actual building pixels. The 63 supplemental Time frames (21 years at each of 1440, 768 and 390px, DPR 2) have 0px committed-anchor displacement, including 2036's explicit unavailable comparator.

Selected-face tests inspect actual 365-day annual/daily curves, distinct cyan endpoint histories with matching readable year labels, six cyan response bars and five labeled membership indicators. The four unrelated forcing-series colors and their original blue/red/gold/green legend remain unchanged. Face 3359 at 2046-10-03 displays 0.3449286 from the actual Float32 history, 4×10⁻⁷ below the supplied 0.344929 reference and within the unchanged 5×10⁻⁷ tolerance. The whole-building full-statistic reference remains the preserved archived result, not a newly executed campaign.

Five actual browser recordings demonstrate annual playback, signed change, one independent uncertainty experiment, the monitoring sequence and navigation/supporting pages. Screenshots and analytical color fixtures are identified separately from recordings and real scientific data.

WebKit was installed and attempted but failed at launch with `Bus error: 10` (exit 138), so no Safari/WebKit pass is claimed. See `validation/v10.3/webkit-availability.json`. No screen-reader session, physical mobile-device test, physical Retina-display calibration or participant study is claimed. Viewport/DPR emulation is identified as such. Existing dense archived figures remain byte-exact historical documents; their original palette and figure-level readability are not certified by redesigning the surrounding page.
