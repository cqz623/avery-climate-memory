# V10.2.4 independent research playback

The primary Uncertainty interaction uses one original source-local sequence at a time. No new scientific frames or simulations are created. The archived 39-event sequence and its historical evidence remain available in the unchanged planner and engine API; the primary interface does not initiate that sequence or expose Tour, Resume Tour or Restart Tour controls.

## Local sequences

| Experiment | Actual frame order | Held conditions and scope |
| --- | --- | --- |
| Climate Model | ACCESS-CM2 → MRI-ESM2-0 → MIROC6 | Selected SSP and archived pooled period; original solar, response coefficients and threshold |
| Scenario | SSP2-4.5 → SSP5-8.5 | Selected climate model and archived pooled period; original solar, response coefficients and threshold |
| Wetting α | 0.10 → 0.15 → 0.20 | β0.20, selected supported representative year, original primary climate case and θ0.40 |
| Drying β | 0.15 → 0.20 → 0.25 | α0.15, selected supported representative year, original primary climate case and θ0.40 |
| Time | 2026 → 2027 → … → 2046 | Original annual source arrays and corresponding archived pooled windows; 2036 has 366 days and no pooled comparator |
| Threshold | 0.30 → 0.40 → 0.50 | Selected supported representative year; same original modeled daily response and coefficients |

The frame identities, scientific configurations, dwell durations, summary descriptors and source arrays come from the existing V10.2 manifest. The original source-local sequence planner and scientific map resolver are preserved. Individual response sequences remain separate from manual model spread, direction, membership, scenario difference and parameter/threshold range maps. Summaries remain exact declared comparison frames; they do not launch unrelated experiments.

## Engine behavior

Explicit source or wetting/drying selection requests index zero of that local sequence with `autoplay: true`. The engine loads the actual first frame before starting automatic playback and waits for its committed rendering before scheduling the next frame. Repeated explicit selection can start the selected experiment even after the Uncertainty direction has already been visited. The existing `autoplay: 'first-entry'` option remains available for the unchanged Persistence and Monitoring entry behavior.

At the last local frame, the engine finishes after that frame’s dwell, removes its timer and remains on the same source and configuration. No next-source callback exists in the local engine lifecycle. Loop returns only to the current sequence’s first frame. Restart uses only that sequence. Manual slider input, Previous and Next pause playback. Manual configuration or comparison-view replacement can load the relevant sequence paused without entering another source.

Sequence replacement cancels its timer, advances the request serial, aborts old cached load signals and clears that sequence cache. A consumer that cannot abort an underlying shared download may finish it for the existing data cache; its obsolete load or rendering completion cannot commit or schedule a frame in the replacement experiment. Displayed scientific evidence stays committed until a valid replacement frame is available. This separates cancellation of presentation intent from modification of scientific data.

Reduced-motion preference suppresses automatic source entry. Explicit Play remains available, and changing the preference to reduced motion pauses an active sequence. Hidden-page suspension, visible dwell accounting, speeds 0.5×/1×/2×, local loop and existing error/retry behavior remain available.

The five sources are compact, directly selectable secondary tabs with keyboard navigation. The Parameters source adds compact Wetting α / Drying β tabs. Explicit source or axis selection starts only that experiment. Changing a scenario, climate model, representative year or map view pauses and updates the relevant active experiment; manual chart-year selection also stays paused.

The floating dock shows the active source (or Wetting α / Drying β), its actual configuration label and local position/count. Default control creation omits legacy tour action nodes. The optional `allowLegacyTourControls: true` preserves those component controls for historical callers; it is not enabled by primary Explore. The underlying `startTour`, `resumeTour` and `restartTour` API is retained for archival compatibility.

## Preservation boundaries

Persistence retains its actual 21-year sequence, absolute/rank/change views and pooled comparison. Monitoring retains five coherent decision-formation stages and its three classification-sensitivity frames. The original nine-cell parameter matrix remains a secondary manual exploration. Selecting a matrix cell opens exactly that supported combination as a paused, single-frame inspection. Its panel shows the actual matrix and explicitly identifies the two varied assumptions; it does not start a nine-cell animation or show unrelated one-factor bars. The dock says “Matrix cell inspection · choose Wetting or Drying for playback.” Selecting a one-factor tab returns to the corresponding three-frame sequence. No candidate, camera or analytical face is moved.

No new research experiment, bulk simulation or scientific-array builder was executed for this refinement. Playback reads existing arrays and descriptors only. Node/static checks execute no scientific worker; native selection checks retain the original interactive single-face history path, which may invoke the unchanged worker. Full-face accuracy, camera/selection continuity, actual pixel rendering and native interaction evidence are documented separately in the final validation report.

## Executed focused Node validation

Command:

```sh
node --test --test-concurrency=1 tests/v1024-independent-playback.test.cjs tests/v102-playback.test.cjs tests/v102-research-maps.test.cjs
```

Result: **56 tests passed**, zero failures/cancellations/skips, 1299.961667 ms. This includes 25 new local scheduling/configuration tests and 31 existing engine/map tests. The new tests exercise each of the six local experiments, exact original descriptor order and held parameters, stop beyond completion, repeat entry, local loop/restart/manual scrubbing, delayed load and render cancellation, reduced motion, manual configuration pause, summary availability and archived sequence preservation. The scheduling tests use a deterministic clock and real manifest descriptors; they do not claim browser rendering coverage or synthesize scientific vectors. Existing map tests compare original full-face vectors and scopes without running a scientific simulation.

The native browser run, actual-pixel tests, recordings and any remaining limitations are reported in [VALIDATION.txt](VALIDATION.txt) and [MEDIA.md](MEDIA.md). These are distinct from the deterministic scheduling checks.

Final native acceptance completed: all six local cycles (35 frames), preserved annual21 and Monitoring5+3, totaling64 exact full-face frames. Each local cycle was observed for1800ms after completion without a source change; local restart/loop/scrub, delayed stale requests, rapid switching and reduced motion passed. See VALIDATION.txt for65 main native checks and supplemental outcomes.
