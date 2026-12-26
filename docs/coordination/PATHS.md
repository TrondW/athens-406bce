# Residential path check · 2026-12-17

**Task `path-clearance` remains open.** Diagnostic by `city_life` for the [neighbourhood critic](CRITICS.md#neighbourhood). Two isolated snapshots used Node v25.1.0, the imported project modules and links to the existing dependencies and terrain. The diagnostic wrote no live generator, route, report, atlas or test files. Other agents changed the layout during the investigation.

## Finding

The stale [route export](../../src/city/residential-paths.js) failed both [tests](../../test/residential-paths.test.mjs). It reused a rear entry and crossed camp fabric near X/Z (9.46, 628.50) and (402.12, 417.13). Minimum clearance was zero. Rebuilding with the first [generator](../../pipeline/residential-paths.mjs) corrected those three defects, but a straightened segment at X −712.5, Z −30 to −25.75 cut the corner of a rotated house centred at (−719.215, −23.993). The sampled gap was 0.372821 m. The graph respected [blocked directions](../../src/city/access-paths.js) that the smoothing pass ignored.

**Remedy.** Preserve the tested graph steps where a shortcut touches a tight corner. A private trial rejecting shortcuts near blocked edges passed both tests. The layout owner independently added a conservative check in `clear(a,b)` for cells marked 4. Keep that change. No extra patch or relaxation of the 0.38 m floor is indicated.

## Reproduction

Run in an isolated copy, or coordinate a single export with the layout owner. The generator rewrites the route module and local report. If the first test run fails, retain its output and continue with the regeneration.

```sh
node --version
shasum -a 256 pipeline/residential-paths.mjs src/city/access-paths.js src/city/long-wall-camp.js src/city/athens_neighborhoods.js test/residential-paths.test.mjs src/city/residential-paths.js
node --test --test-reporter=spec test/residential-paths.test.mjs
node pipeline/residential-paths.mjs
node --test --test-reporter=spec test/residential-paths.test.mjs
shasum -a 256 src/city/residential-paths.js out/reconstruction/residential-paths.json
```

| SHA-256 prefix | First snapshot | Second snapshot |
| --- | --- | --- |
| Generator | `6919a08740861bb3` | `d0a089357bfaf6cc` |
| Input export | `d125463a2118172e` | `ebf856e5fbba1935` |
| Regenerated export | `8ab9739363c9d97c` | `88025ab8975b9feb` |
| Local report | `e6c64420c3d580ee` | `87f0e4b743b2603d` |
| Tests passing before → after | 0/2 → 1/2 | 1/2 → 2/2 |

Second snapshot prefixes for the access helper, camp, neighbourhoods and tests were `a9ad94f110789a73`, `3f2c6182fa0d72a5`, `9439d42a03650f79` and `c118faf68d2eda3c`. Its regenerated export and report matched the subsequent live files byte for byte. A separate replay measured minimum clearance **0.380246 m** and maximum segment grade **0.395807** against a limit of 0.461. The smallest margin occurred near (−814, −110.25). A separate continuous segment check against oriented obstacle rectangles found no breach across 19,905 segments.

## Hand off to the layout owner

At the second snapshot, 3,730 front connections and 474 rear connections left **687 of 4,891** eligible plots without routes. Of those, 158 had every front blocked. There were 4,999 traces, including 1,611 shared paths, plus 61 direct landings. Reconcile the [prose](../RECONSTRUCTION.md#from-a-road-to-a-door), [atlas](../Reconstruction.html) and report with the settled revision. Recheck the hashes after any layout edit. Walk the two camp sites, house corner and tightest margin in both directions with final props and traffic. Record the observed outcome and evidence before independent review. Static clearance alone cannot establish a playable route.
