# Surrounding context model — V10.2.3

The Explore workspace reuses the surrounding study geometry already embedded in the application. It adds no invented neighboring buildings, geographic data, analytical faces, or model downloads. Avery remains the only object carrying the scientific color map.

## Source inventory and identifiers

The inventory was inspected before implementation: the embedded `index.html#geomData` block, `avery_spatial_data.json`, original `refMesh()` / `displayPoint()` / `updateLayers()` code, the existing ground-plane construction, research results, and the repository's available model assets. No separate OBJ, GLTF, GLB, 3DM, PLY, STL, or GeoJSON study asset is present. An actual surrounding context mesh is already available as `geomData.context`, so a synthetic block model would duplicate or replace better existing information.

The source is the merged PR #20 main revision `cc592b59b9396748103f32af51a4f9918a9d813a`. These source identifiers are retained:

| Identifier | Contents | Vertices | Source triangles |
| --- | --- | ---: | ---: |
| `index.html#geomData.avery` | Existing non-analytical Avery architectural reference | 77,798 | 81,220 |
| `index.html#geomData.details` | Existing Avery architectural details | 288 | 432 |
| `index.html#geomData.context` | Existing aggregate surrounding study geometry | 54,839 | 69,511 |
| `avery_spatial_data.json` | Original separate analytical mesh | 106,318 | 47,382 |

The analytical mesh retains its 29,468 original face IDs and mesh identifier `f2725034ffdfb62b6094e287871243c3b61a14016ec83ee6c8d1d603e77a644c`. Context has no analytical face IDs, metrics, monitoring classifications, or data bindings. The aggregate context asset contains no named neighboring-building IDs; no building names or new geographic identity are inferred.

Source integrity:

| Bytes | SHA-256 |
| --- | --- |
| Entire unchanged `geomData` JSON block text | `7ab418a2ce228bc2fff3f5e326df7f322ab69130d02fdd4bbe43e5176da2d267` |
| Decoded `geomData.context.v` bytes | `48f4625afe1753e0afb4f874d7e1ee2f2f6673e6b1728f3ab3ccf012590d5e81` |
| Decoded `geomData.context.f` bytes | `199771fe02cb50bb6cf0f7a00536daf9fe63fa535c547cea282ceeb5dd408611` |

## Coordinates, registration and orientation

The existing study uses feet and Rhino's Z-up coordinates. The packed reference/context positions are signed Int16 values multiplied by the unchanged `geomData.quant_ft = 0.05`. They already occupy the display frame associated with the existing source origin `[97.8, -7.4, 0]` feet. No additional transform, inferred street rotation, north correction, scale, or translation is applied to context.

The unchanged original analytical registration rotates counterclockwise about world Z by `+0.831664°`, translates by `[-6.97125225, 0.00972549, 0.083333333333]` feet, then subtracts the existing source origin for display. This remains entirely in the original `displayPoint()` path. Context already shares the registered reference frame and must not receive that analytical registration a second time. Context's object position stays `[0, 0, 0]`, quaternion `[0, 0, 0, 1]`, and scale `[1, 1, 1]`.

Decoded context extents are X `−732.20…420.00`, Y `−463.85…756.45`, Z `−21.60…205.60` feet. Existing Avery reference extents are X `−65.80…65.90`, Y `−85.00…84.95`, Z `0…84.55` feet. These are source-axis coordinates, not independently verified geographic east/north coordinates. The existing nominal façade orientation groups remain unchanged; no new compass annotation is introduced.

## Existing ground fix retained

The original `refMesh(G.context, ..., true)` display construction excludes the 902 source triangles whose three quantized Z coordinates are all zero. It displays the remaining 68,609 triangles, preventing overlapping coplanar grade surfaces from flickering. The source index array is unchanged.

The original ground remains a 64-segment `THREE.CircleGeometry` with radius 1,400 feet at Z `−0.15` feet, using its original muted `#ece9e1` material. No second ground plane is added and the grade exclusion is neither removed nor duplicated.

## Explore presentation and interaction

`explorer-context.js` changes only the presentation of the existing `context` and `ground` objects. Context masses use muted, opaque, unlit `#dfddd6`; existing edges use `#cbc8bf`. No scientific palette or vertex colors are copied to these objects.

Ground renders first (`renderOrder = −30`). Context masses and edges follow (`−20` and `−19`) without writing depth. Avery's existing architectural and analytical rendering then proceeds unchanged. This ensures foreground surroundings cannot cover the scientific map or blend a translucent tint over it. Context remains simplified and visually secondary while retaining the original study silhouettes and alignments.

Surroundings are visible by default throughout Explore, including Persistence, Uncertainty and Monitoring. They move with the existing scene and camera. Their raycast functions are disabled during Explore; the original Avery-only / candidate-only pick and hover paths also remain unchanged. They have no face selection, hover values, monitoring markers, or analytical legend entries.

The feature does not include context or ground in the building camera fit. The existing Avery framing, floating playback dock inset, camera controls, drawing-buffer sizing, DPR handling, renderer passes, and analytical material are unchanged.

## Advanced restoration and verification boundary

The entire previous `tools/v102/explorer-bridge.js` remains an identical prefix. A separately marked `V1023_SURROUNDING_CONTEXT` addition synchronizes the new presentation after the original `updateLayers()` and workspace changes. It does not replace original scientific, color, frame, fit, or worker paths.

Entering Advanced restores the exact original material objects, render order and raycast properties; original `updateLayers()` retains control of visibility and the existing Advanced context checkbox. The Explore default does not change that checkbox or the user's stored Advanced layer preferences. No geometry is cloned, regenerated, scaled, transformed, or disposed by this feature. Only temporary presentation materials are disposed.

`AverySurroundingContext.getSnapshot()` exposes display diagnostics for native validation: source ID, visibility, geometry counts, transform, material colors/depth behavior and picking exclusion. It supplies no analytical results. Native browser validation and scientific source-preservation results are reported separately in this release's validation artifacts.

## Limitations

The embedded surroundings provide spatial orientation, not a new survey, cadastral record or current city model. Their individual building names, acquisition date, geographic north alignment and original upstream authoring files are not present in this repository. Context should not be used to infer real clearance, access, physical shading, wind shelter, material condition, or measured exposure. Its geometry is not fed back into the existing climate-response calculations.

The preserved camera frames Avery rather than the full surroundings. Nearby context may be cropped at the canvas edge, especially on narrow displays, and distant context can be revealed by normal orbit/zoom interaction. The muted flat treatment intentionally omits detailed context shading; it is a spatial backdrop to the unchanged analytical building.
