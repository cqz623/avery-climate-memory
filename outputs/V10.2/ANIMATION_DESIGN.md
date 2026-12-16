# V10.2 animation design

The research sequence is **Choose a direction → Play its actual experiment → Observe the building → Read the synchronized evidence**. Explore retains the same three primary modes. Detailed location evidence is secondary; Advanced Simulation and the two research documents keep their previous interfaces.

## One player, three meanings

`explorer-playback.js` owns a single reusable controller and DOM player. Temporal frames are actual chronological years. Experimental frames are distinct executed configurations, never intermediate model identities or continuous emissions levels. Decision frames explain documented analytical stages, not an invented optimization trace.

| Sequence | Actual events in one default cycle |
|---|---:|
| Persistence annual evolution |21 years,2026–2046 |
| Pooled comparison |2 computed periods; signed Difference is1 computed comparison |
| Complete Uncertainty Research Tour |39 events:4 model +3 scenario +8 parameter +21 time +3 threshold |
| Individual model response |3 identities; each comparison summary is1 distinct frame |
| Individual scenario response |2 realizations; signed difference/membership summary is1 frame |
| Individual wetting or drying axis |3 actual coefficient configurations |
| Secondary parameter matrix |9 actual cells at the selected representative year |
| Temporal sampling |21 actual years;20 have a corresponding pooled comparator |
| Threshold response |3 actual thresholds at the selected representative year |
| Monitoring decision formation |5 documented stages |
| Monitoring classification sensitivity |3 actual boundaries |

The 39 tour events include an explicitly labeled restoration of the parameter reference. Repeated visits to the same configuration are presentation events, not additional scientific simulations. There are 57 response descriptors backed by 53 unique response arrays, plus26 comparison descriptors; those data counts are separate from tour-event counts.

## Playback policy

A research direction automatically starts one cycle after its first valid frame is loaded, then stops at the final event. Loop is off by default. Reduced motion starts paused with native stepping available. Speed0.5×/1×/2× changes dwell times, not scientific dates or values. Categorical frames change discretely. A numerical map may use a120 ms color transition between two computed endpoints, explicitly labeled visual-only; its intermediates are never counted as scientific frames. The next dwell begins only after the actual renderer returns the completed target frame.

Selecting a face, orbiting, opening local evidence and changing a display view do not restart the research cycle. Display changes preserve the actual year where its frame exists. The complete uncertainty tour runs each source's internal experiment. Manual source selection, matrix selection or timeline scrubbing exits the tour and pauses; Resume/Restart Tour are explicit actions. Standalone one-frame summaries disable meaningless playback controls and stop any existing loop. Their source-response controls remain available.

The page visibility listener suspends playback clock work while hidden. New requests distinguish requested, committed and fully rendered descriptors. Obsolete responses never replace the latest requested frame. Entering Advanced invalidates pending animation loads and color transitions; late completion cannot repaint the custom workspace or reset its camera. Reference return restores verified inputs and the original reference classification/plan.

## Architecture and state

`explorer-research.js` builds declarative episode sequences from the scientific manifest, resolves their declared display quantities, and commits mesh colors, legend, chart, statistics and interpretation together. A source configuration is authoritative for a response. Summary configurations contain only fields common to all actual source frames; they do not inherit a fictitious single model, scenario or coefficient. The old renderer's required internal configuration is explicitly marked as an adapter and is not used as scientific comparison metadata.

The data loader deduplicates in-flight requests, verifies source/area/face alignment and both compressed and uncompressed SHA-256, and caches eight raw frames. The player keeps eight bounded payload entries and preloads the next two. Shared fetches are not aborted by an obsolete consumer. No simulation worker executes for a precomputed playback frame.

## Layout and rendering

The existing left viewer/right sidebar remain. Explore uses approximately 72/28 proportions where space permits, with the retained narrow-screen stacking policy. The mode/control header, actual canvas and unified footer occupy explicit grid rows. The player sits directly beneath the changing architecture. Header and footer heights remain stable across experimental sources, and the sidebar scrolls independently.

Explore camera fitting uses actual displayed vertices and the available canvas, not geometry scaling. Its consistent three-quarter default uses azimuth145°, elevation24° and the unchanged32° perspective field of view. Explicit Reset drains pending OrbitControls deltas before fitting, then restores the original damping setting; subsequent frames cannot carry old pan/orbit velocity into the reset camera. Existing camera controls and original registration remain. Advanced retains the original fitter and scientific rendering. Numerical colors stay unlit with fixed domains: absolute0–100%, rank0–1, signed comparisons−100…+100 pp, ranges0–100 pp. Nominal regions and categorical directions are remapped only for display; selected values expose the original IDs/codes and labels.

Original V10.1 map controls remain in a secondary disclosure. Show Archived Map pauses animated research and makes the exact original controls authoritative. Long-term Visual Crossfade opens that preserved interaction directly. Archived input events run their original target handlers before the animated/archived mode handoff, preserving the slider value that triggered the change. Archived views retain their original legend, including enhanced-contrast clipping notices, and display the original documented scope rather than a synthetic single-model configuration. Return to animated research is explicit. These are retained views within the same three directions, not a fourth research mode.

Actual screenshots, viewport measurements, recordings and control tests are indexed in [MEDIA.md](MEDIA.md) and [VALIDATION.txt](VALIDATION.txt).
