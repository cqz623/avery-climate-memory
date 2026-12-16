V10.1 independent rendering test development attempts

The final authoritative result is ../results.json (26 checks passed).

mesh-reference-ray-filter:
The initial mesh/reference nearest-ray predicate removed depth-biased analysis
surfaces that are actually visible in the native raster. The final method retains
mesh candidates, checks their exact source palette attributes, and claims native
color correspondence only for matching actual pixels. Occluded reference/detail
candidates remain listed as unmatched diagnostics. This is not a material-lighting
or scientific-vector adjustment.

closed-evidence-read:
The rendering test attempted to read a transition summary inside the closed
Spatial Evidence disclosure. It now opens that specific native disclosure as a
user would. The original transition data/text and assertions remain intact.

cdp-css-sized-dpr2:
A direct compositor call in a fixed device-emulated context returned CSS-sized
pixels even though the GL drawing buffer correctly had DPR2 dimensions. The final
fixed-viewport capture requests device pixels and explicitly checks the resulting
physical pixel dimensions; actual Chrome settings zoom uses the native surface
path in the separate workflow suite. This earlier successful report was not a
proof of native DPR2 raster dimensions and is preserved only as a diagnostic.
