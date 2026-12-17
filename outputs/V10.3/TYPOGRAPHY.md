# V10.3 typography

The site uses local font stacks with reliable system fallbacks. It does not require an external font service, an API key or a font download. A locally installed preferred font may change the selected face; the fallback stacks are intentional. No proprietary reference font is bundled or represented as an exact match.

| Role | CSS family stack | Use |
| --- | --- | --- |
| Sans | `Inter Tight`, `Inter`, `Helvetica Neue`, Arial, sans-serif | Global question, navigation, mode tabs, labels, explanation text |
| Mono | `IBM Plex Mono`, ui-monospace, `SFMono-Regular`, Menlo, Consolas, monospace | Actual scientific values, years, IDs, playback positions, equations |
| Editorial serif | `Source Serif 4`, Georgia, serif | Existing subtitle, research takeaway, publication introduction |

The main desktop question uses 44–54px sans type inside the established compact header. Intermediate screens use a two-row header with 36px type; narrow mobile screens use 32px wrapping type. The original subtitle remains visible. Primary mode labels are 15px desktop and smaller at responsive widths; subordinate source tabs and local controls have progressively quieter emphasis.

The first real numerical value in the current evidence card uses 42px mono type on desktop, 36px at intermediate widths and 40px on narrow mobile. Its unit is separate, 14px, but the original complete text remains unchanged. Non-numeric stage labels retain ordinary text sizing rather than acquiring invented numerical emphasis. Additional facts and candidate counts retain their original values and precision.

`numericParts` splits only the existing rendered leading numeric token and suffix into `.v103-number` and `.v103-unit`. It does not parse or recompute the scientific quantity. Whitespace, signs, units, trailing text and `textContent` are retained. The current-card description/value grid reserves a stable 64% value column; native tests measure its positions and widths across committed frames separately from changing glyph ink.

Research takeaways use 17px serif text. Findings and Methodology share a 36–48px uppercase document heading, serif introductory text and mono equations/table numerals. Original article text, section order, equations and figure labels remain exact.

Carbon text on white has 13.21:1 calculated contrast. Tertiary text changes from the requested starting `#777777` to `#757575` to exceed 4.5:1 for ordinary text. Small scientific annotations and compact controls remain deliberately dense; no universal minimum touch-target or full accessibility certification is claimed. See [ACCESSIBILITY.md](ACCESSIBILITY.md).
