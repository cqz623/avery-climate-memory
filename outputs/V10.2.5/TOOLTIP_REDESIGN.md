# V10.2.5 tooltip redesign

The help system now uses small neutral information markers and softer floating annotation cards. It keeps the existing explanations hidden until requested and reduces the number of icons shown at once.

## Marker appearance and alignment

The visible question mark is replaced by a lowercase `i` inside a restrained circular outline. The visible circle is 12px on desktop and 14px on narrow screens; the transparent interactive area is 18px and 22px respectively. Text, outline and hover colors use quiet neutral tones. Keyboard focus receives a clear outline.

Control markers sit vertically centered in the reserved space at the right of an active button. Select markers sit before the dropdown arrow, leaving its action area accessible. The surrounding control styles reserve that space, so annotations do not cover the final letters of the selected label. Inline definitions align to the final visible text line. Markers remain in their own fixed layer and do not add content to the layout.

## Less simultaneous help chrome

- Only the active main mode has a mode-definition marker. Selecting another mode reveals its corresponding definition.
- Only the active uncertainty source has a source-definition marker. Each of the five sources remains independently discoverable through its existing tab.
- Only the active Wetting or Drying axis has its definition marker.
- Repeated visible instances of the same help key share one marker. This removes duplicate direction-finding annotations and the duplicate Time/source comparison annotation.
- The main question retains its distinct “What am I looking at?” guidance. Chart, finding, monitoring-category and candidate-plan explanations remain available in their relevant visible content or disclosure.

This changes how many annotations are visible at once, rather than deleting definitions. All 45 original catalog entries, including their titles, meanings and scientific qualifications, remain byte-exact. The catalog block SHA256 is `07bdc60e78c50e7e32775ac67aca272de688038140b2d56cfa4890170d2752ba`.

## Annotation cards

One shared card presents the requested title and two short explanatory paragraphs. It uses an off-white surface, restrained border, 9px rounded corners and a soft shadow. Its 294px width is constrained by the available viewport; compact typography and spacing preserve readability.

The placement algorithm first favors a position that leaves its own trigger clear, then minimizes overlap with the main controls, playback dock and scientific charts. Long cards are limited to the larger available space above or below the trigger and remain scrollable. Candidate positions also include free areas beyond protected-control edges, allowing a bottom-of-screen annotation to sit above the dock rather than covering the initiating touch target. The placement protects the rehomed Reset view control and contextual reference action. Cards overlay the page without pushing content or changing chart dimensions. No animation, loading banner, persistent explanation panel or modal is introduced.

## Preserved interaction

Hover, keyboard focus and click reveal the annotation. Pointer leave, blur, Escape or an outside action dismiss it. Touch can reveal and dismiss it using the existing pointer interactions. The card remains hoverable while the pointer moves from its marker to the text.

The original `aria-label`, expanded state, described-by relationship, shared tooltip role and keyboard behavior remain. A marker is still a native button; it does not change scientific state or intercept the underlying canvas selection. No new focus trap is introduced.

The existing visibility checks continue to exclude offscreen content and closed-disclosure descendants. The checks also reject explicitly hidden or visually suppressed hierarchy headings, preventing orphan markers after redundant labels are removed. Help still hides outside Explore, and the existing observer/listener cleanup remains.

## Scope and validation

Only `explorer-help.js` and `explorer-help.css` implement these changes. No scientific dataset, worker, formula, geometry, face value, chart data or export is touched. The help module reads existing labels, selected values and bounds; it writes only its own annotation layer.

Executed static checks: `node --check explorer-help.js` passed, and the complete 45-entry catalog block was compared byte-for-byte with merged V10.2.4 main `1ecdd8529137e2d957930acabe8ca05b1473c838`.

Actual native interaction, screenshot, marker-count, layout and responsive results are recorded separately in `VALIDATION.txt` and `MEDIA.md`. The static checks above do not substitute for browser rendering or an assistive-technology study.

A targeted native Chrome smoke run (`validation/v10.2.5/final-smoke/results.json`) passed all 30 required definitions and actually focused 36 distinct entries. It exercised hover/leave, focus/blur, Tab, click and Escape in all three desktop modes, plus a real emulated-touch `Locator.tap` on the bottom-of-screen overview marker at 390px and an outside dismissal. The earlier own-trigger interception was corrected through annotation placement rather than a forced click or a waived assertion. Full-run coverage and limitations remain in the authoritative final validation record.
