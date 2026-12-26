# Kerameikos turn · trial B

21 December 2026 · agora38 for topography · [baseline](ERRANDS38.md) · [obstacle inspection](evidence/service41.jsonl)

**One isolated source correction clears the house contact on both tested errands.** Keep the route graph, parcel, doorway, collision envelope, assignments, turn tolerance and all other steering intact. The observed contact is at the rounded corner of lot--6153--4931. The controller begins turning toward its next target within 170 mm. Thus an exact static centreline check alone cannot certify the moving 420 mm capsule.

![Turn and sampled clearances](visuals/fit-b41.png)

## Source and effects

Use the vertical branch of [the trial](evidence/turn-b41.mjs) after centreline refinement in [the generator](../../pipeline/walking-clearance.mjs) before [export](../../pipeline/residential-paths.mjs). Revalidate both edges with clear, protect all landings, and abort on changed adjacency. The trial emulates the output in memory. At route 5294, point 56 between (−617.52, −501.015) and (−617, −501.5), replace (−617.25, −501.25) with (−617.25, −501.286). The index is for reproduction only. Gate any adoption on the actual three coordinates and a unique match. Regenerate the atlas and lane evidence together. Nothing installed here.

The [source replay](evidence/fit-b41.mjs) rebuilds serviceRoutes after injecting the one change before scene construction. [Results](evidence/fit-b41-vertical.jsonl) show one change among 23,794 graph points, index 4007. All 35,315 assignments, starts, onward links and advertised distances match. Of those assignments, 180 use the revised point. Test all affected walks before broad adoption. The [25 mm reflection](evidence/fit-b41.jsonl) gives similar clearance but reorders nine unrelated graph points. The [initial steering sweep](evidence/service-b41.mjs) and [results](evidence/service-b41.jsonl) explain the sensitivity. A tool-only walking adjustment would leave both the game and the saved graph unchanged.

The game uses this trace in [soil wear](../../src/city/house-approaches.js) and [the map](../../src/ui/athens_map_overlay.js). Testing the residential traces on the 3072² production raster changes three local wear texels by at most 6/255. This excludes other masks and makes no claim of visible change. Manual player movement stays unrestricted. The two corrected edges clear the 32,262 source reservations tested, with a maximum model grade of 2.0115%. No historical placement, new road or widening follows.

## Limits and reproduction

At the original start ticks, six carts, no people and normal controls, rows 15 and 17 change from four house contacts each to none. Within 0.8 m of the old contact the sampled extra margins are 11.38 mm out and 18.20 mm back. Return distances are 0.157 m. Total ticks remain 14,798 and 13,233. Row 17 still shows 210.65 mm of support change at tick 6,764. These isolated starts do not reproduce the entire prior traffic history. Require continuous combined replay and live architecture and inhabited walks before any service verdict.

Run node docs/coordination/evidence/fit-b41.mjs --vertical and retain lines beginning with a JSON changed, affected or row key. Omit --vertical to compare reflection. Run node --test --test-concurrency=1 docs/coordination/evidence/turn-b41.test.mjs test/{household-census,service-paths,service-lanes}.test.mjs. All 20 tests passed. [Tests](evidence/turn-b41.test.mjs) · [plot](evidence/fit-b41.py). SHA-256 prefixes for residential paths, atlas, household routes and pedestrian steering are 1dc42c9e, 98bae423, 5a3ce18c and 4db025d7.
