# Continuous bearing across the four Eridanos portal caps

20 December 2026 Pacific · gate36 · neighbourhood advisory for east on path-clearance · 87fd175 on Athena · isolated trial

The [trial patch](evidence/gate36.patch) keeps the raised support on the 80 coping stones above the channel mouths. The bridge and coping vertex positions retain their original SHA-256 values. The [blanket lift](GATE34.md) changed unrelated parapets and still missed steep joint bevels. The patch records two upward triangles on each cap, derived from its centre, width, depth, top and rotation when the stone is created. These enter the existing support grid once with the 1.95 m limit. The original visible faces and all other support limits stay unchanged. There is no extra render mesh.

![Cap bearing before and after in the isolated sampler](visuals/gate36.png)

A sandal spans the tiny seams in this model. The support plane is a contact approximation, not an excavated surface. The exact four-way corners of the rounded blocks have a small aperture. Of 252 centre and seam probes, 204 first hit the cap mesh and 48 see the lower stone through a corner. Where a cap is present its highest ray hit is within 15 mm of the nominal plane. At the witness from GATE34, X −414.0347297, Z −552.5602169, the bevel is at 58.097324 m. The old support returned 57.670075 m. The new plane gives 58.112076 m. The original underside witness and the second witness in [ALLEY34](ALLEY34.md) also recover their upper surface.

## Results

The [replay](evidence/gate36-probe.mjs) compares unmodified and trial support with common geometry and the same prepared collision world. Wheel probes bypass ankle sampling. The static capsule radius is 420 mm and height 1.72 m. The player runs at 60 Hz with 80 mm turn tolerance. All [rows](evidence/gate36.json) preserve the original and trial values, including failures.

| Mouth X (m) | Original over 40 mm below nominal plane, out of 63 | Trial | Original over 40 mm below first ray hit |
|---:|---:|---:|---:|
| −414 | 63 | 0 | 62 |
| −437.2 | 43 | 0 | 31 |
| −318 | 43 | 0 | 31 |
| −470 | 47 | 0 | 35 |

All 252 centre and joint positions, 192 probes displaced 1 mm each way from four-way corners, and 144 positions at the margins returned the cap elevation to within 0.01 mm in both modes. None had a static collision at that elevation. Wheel heights at 120 exterior controls and all 5,088 off-footprint projected triangle centroids were unchanged. Of 13,728 coping centroids, 8,416 changed in the portal footprints. The largest difference was 1.784 m at a cap edge.

Across seven transverse lines per portal and nine lengthwise lines inset about half a metre from the ends, 128 out-and-back tests returned without air, collision or vertical step. The original also completed these runs, with steps up to 98 mm and an artificially low floor. The trial restores the actual standing plane.

**Keep approach and edge holds.** Of 80 lengthwise stress trips with turns only 210–250 mm from the end, 40 left the stone during the turn. At the first mouth the 1.96 m test can continue 2.275 m before reversing, 104 mm beyond the lip. Neither moving the cap nor extending support into open water is justified. All 24 side and rear attempts failed to return, with ledge contacts. Only two of eight open-side attempts returned, both with air. These are forced spawns and stress probes. They do not establish a public crossing or safe access to water. No population, delivery, cart or independent scene acceptance. Retain the bakery, occupied paths and all other [owner obligations](PATHFRESH19.md).

## Reproduce

Run from the project root with the local terrain. All six regression tests and 20 affected checks passed under the trial. Source hash prefixes are eridanos-masonry 9f623927 → cbc7b3ea, athens_roads 40863a5e → 600334be, crowds a56698ac → 6616833c. No production edits by gate36. Recheck any crowd, path or traffic manifests before integration. The coordinator owns live Chrome and separate independent review.

```sh
node docs/coordination/evidence/gate36.mjs
git apply --check docs/coordination/evidence/gate36.patch
node --test docs/coordination/evidence/gate36.test.mjs
GATE36=trial node --import ./docs/coordination/evidence/gate36.mjs --test --test-concurrency=1 test/{eridanos-footbridge,riverbank,residential-paths}.test.mjs
python3 docs/coordination/evidence/gate36-plot.py
```
