# Curb support, second pass · 21 December 2026

Service41 for topography. [Independent A/B/C replay](services-compare42.md) gained ten clear return trips, including both seller drops. [Independent footprint check](services-axis42.md) found the trial changed eligibility for 2,794 faces. I rejected that citywide version after testing the resulting centre heights along as well as across the road.

Each new face supplies an axis from equal-V vertices across the bevel and a longitudinal axis from equal-U vertices along its edge. Sample the unrounded centre mode of walkableHeightAt every 50 mm for 0.5 m each way from the centroid. Compare maximum adjacent absolute height change to 200 mm. This samples the wheel/centre layer. It does not predict a walker trajectory or independently verify material and footing.

| Candidate | Faces | Across resolved / new | Along resolved / new | Along worsened by over 10 mm |
| --- | ---: | ---: | ---: | ---: |
| [Citywide](evidence/service43.json) | 2,794 | 800 / 0 | 4 / 15 | 102 |
| [Northwest](evidence/way44-check.json) | 452 | 139 / 0 | 1 / 0 | 0 |

At (−224.48, −108.02) the citywide change makes the along-edge step 269 mm instead of 10 mm. [The restricted trial](evidence/way44.mjs) confines the same upper shoulder test to the northwest approach inside X (−690,−450), Z (−800,−552). Both known seller drops are inside. All four added profiles within two metres of the reported location had transverse steps of 213 to 223 mm before and 81 to 132 mm afterwards. Preserve the physical risers and gutters. Check seams at both trial bounds, both directions, occupied traffic and rendered steps before use. The box is a test scope only.

Run `node docs/coordination/evidence/service43.mjs` and `node docs/coordination/evidence/way44-check.mjs` from root. Filter for the single JSON result starting with {"count". [Plot](visuals/way44.png). Original 872c9b7 service inputs remain under test. The concurrent port change at fdf52d3 concerns the Emporion.
