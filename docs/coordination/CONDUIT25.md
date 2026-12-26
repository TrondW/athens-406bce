# Kollytos valley • where the earlier supply could run

19 December 2026 Pacific · conduit25 for topography · hills-kollytos-conduit/build · 7e937dd with local changes

**Keep the street intact.** [This research mesh](evidence/conduit25.mjs) represents a buried search strip only. It is hidden and detached from the city. No water point, household right, flow, shaft, gravity grade, pipe dimensions, surface alteration, planting, lighting or collision change follows. The [inherited hold](evidence/holds25.json) stands.

![Profile through the fitted valley road and trial strip](visuals/conduit25.png)

## Why a search strip

Patric-Alexander Kreuz, “Neighbourhood Dynamics, Neighbourhood Character and the Persistence of Shared Infrastructure,” 2023, [p. 40, fig. 3, nn. 32–38](https://www.degruyterbrill.com/document/doi/10.1515/9783111248097-003/pdf?licenseType=open-access#page=6), DOI 10.1515/9783111248097-003. Kreuz reports Tölle-Kastenbein's interpretation of a sixth-century BCE predecessor under the main street. Most surviving conduits and the local fountain belong to later phases. Summer 406 BCE use and position remain unproven. Do not expose the fourth-century network, basin chain or later sewer, connect the Pnyx-side supply, or assign r9–r11 and undated vats to households.

The [survey](../../data/survey/hills.json) repeats three points of the [stenopos road](../../src/city/district-streets.js), (−494, −11), (−466, 16), (−427, 60). This shared model assumption cannot independently confirm placement. Retain 40 m area uncertainty. The trial samples only the inner 3 m of the modeled 3.8 m street, over 97.694 m. At each of 197 stations the top is 1 m below the lowest of five paired terrain and DEM samples. The 1 m trial thickness and all offsets are chosen diagnostics. Terrain dips before rising, so this profile gives no ancient hydraulic grade.

## Reproduce and challenge

From the repository root with local terrain, run `node docs/coordination/evidence/conduit25.mjs` and `node --test docs/coordination/evidence/conduit25.test.mjs test/street-grid.test.mjs test/reconstruction.test.mjs`. [Measurements and hashes](evidence/conduit25.json) cover 1,572 triangles. Fifteen barycentric samples per triangle give 0.9987 m minimum cover against both the DEM and rendered terrain interpolation, and maximum 1.50002 m offset from the road axis rounded up. These are sampled bounds.

Seven inferred [path](../../src/city/residential-paths.js) indices (3044, 3098, 3099, 3172, 3201, 3362, 3396) overlap the strip in projection by 0.26–0.43 m using half widths and ≤0.1 m path steps. These are potential conflicts for any future surface opening. No physical contact or service access is established. The 19 targeted tests and desk check passed. Independent neighbourhood review, a separately registered early section and invert, and any eventual D09 matched live walks and traffic checks remain open. No browser or bake used.
