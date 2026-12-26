# Athena on foot • two aisles and six paired views

19 December 2026 Pacific · topography following locality and contour · independent technical check by critic22 · 30a1684 plus [working files](evidence/athena23.sha256)

Both outer aisles can be traversed continuously with the installed walker. Both H07 findings remain open. This submission concerns the legibility and qualifications of the reconstruction. The performance gate still fails.

![East doorway, fifth bay and shield reverse in morning and afternoon](visuals/athena23.jpg)

## Evidence in the scene

- At the east sill the inward view frames the crest between the bronze doors. The wing separates from the background at the fifth bay, though the crest approaches the top of the frame. Morning light gives the gold folds brighter highlights. The outward turn shows much stronger shadows between the columns in the morning.
- A frontal approach shows the serpent on the viewer’s left and the shield opposite. The plinth approach crops the upper figure. From the negative-X rear the reverse of the shield is plain. Both returns expose a short straight component beside the coil. Its origin is unresolved. The model omits the long spear. The rear component is distinct from the question of a post beneath Nike. There is open space below the raised palm. Exact finger joins and the lost construction cannot be read from these images.
- [Locality’s dated source analysis](ATHENA-PERIOD.md) and [the corrected findings](../scene-reviews/parthenon.json) govern. IG I³ 458 and 460 predate summer 406 BCE. Pliny 36.18 and Pausanias 1.24.5–7 are later testimony. The KAS255 body and serpent and KAS2918 adaptation are substitutes. The Hebe model is dated 1816 and its plaster cast 1990. Keep the KAS2916 conflict explicit. The 1.924 and 2.451 m limits use different extents. Neither measures a surviving fifth-century Nike. See [the original return](ATHENA-REVIEW.md).

## Measured movement

Chrome WebGL 2, clear weather checked at both ends, 1440 × 810 CSS viewport, 1920 × 1080 canvas. Each walk starts once, turns at the sill, advances past the fifth bay, crosses behind the plinth, and returns along the outer aisle before repeating on the other side. No sampled hit tag, recorded page exception or recorded GPU error. Console spot checks returned no warnings or errors. No continuous console archive. People and animals enabled in the occupied run do not establish a close encounter.

| Run | Samples | p95 ms | Worst ms | Over 100 ms |
|---|---:|---:|---:|---:|
| [09:30 architecture](evidence/athena23-9.5-0.json) | 2893 | 51.0 | 449.1 | 22 |
| [09:30 occupied](evidence/athena23-9.5-1.json) | 2273 | 66.7 | 200.0 | 11 |
| 09:30 architecture with photos | 3084 | 50.5 | 334.4 | 7 |
| 15:15 architecture with photos | 3333 | 50.1 | 150.0 | 4 |

Critic22 confirmed both paths of about 81 m each. Fifteen of 22 architecture overruns occurred on the negative-X outer return. Peak near (−8.335, 18.545) m. The scale dropped on 1226 architecture and 1401 occupied samples. Per-loop timing omits the transition between loops. Collect isolated cold and warm timing separately. Photograph and hour-switch runs include deliberate capture overhead.

## Verification

[Four trace summaries](evidence/athena23-results.json) retain leg residuals and frame hashes. Independent walking stops differed by up to 116.4 mm between hours. A fifth run therefore stopped on the negative-X loop to make [six exact pose pairs](evidence/athena23-pairs.json) at render scale 1, including inward and outward sill views. All 12 source frames are distinct. No estimate of performance follows from that run. Added the paired option after recording the earlier traces. The file manifest identifies the final harness and working source, not a runtime asset attestation.

Use the local archive from the repository root. For a new exclusive field window the [walk page](evidence/athena23.html) accepts hour=9.5 or 15.25 and people=0 or 1. Set photos=1 for both loops, adding paired=1 for stationary comparisons at 09:30 and 15:15. Preserve the original Downloads and use a new archive for later runs.

```sh
e=docs/coordination/evidence
node "$e/athena23-verify.mjs" "$e"/athena23-9.5-?.json out/chrome-review/athena23/athena23-plates-*.json | cmp - "$e/athena23-results.json"
node "$e/athena23-paired.mjs" | cmp - "$e/athena23-pairs.json"
shasum -a 256 -c "$e/athena23.sha256"
node --test "$e/athena23.test.mjs" "$e/h07sync19.test.mjs" test/athena-*.test.mjs test/*parthenon*.test.mjs test/city-history.test.mjs
```
