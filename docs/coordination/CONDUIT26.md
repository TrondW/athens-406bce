# Kollytos valley • seven approach margins in section

19 December 2026 Pacific · conduit25 for topography · hills-kollytos-conduit/build · working tree over 7e937dd

**The seven projected overlaps have no vertical conflict with current road or ground geometry.** In [the previous study](CONDUIT25.md), a deliberately buried search strip crossed the margins of seven inferred paths in plan. The [approach renderer](../../src/city/house-approaches.js) paints wear on the ground. It adds no path solid. The [road generator](../../src/city/athens_roads.js) drapes a surface with no underlying foundation for stenopos. Leave both unchanged.

![Terrain and road clearance over the trial by path](visuals/conduit26.png)

## Section check

The [probe](evidence/conduit26.mjs) clips each candidate triangle in world coordinates to the vertical prism of each upper trial triangle. Vertex extrema of the linear height difference give the minimum over each clipped polygon, including edges. The road and terrain each cover a total projected 293.07952 m², matching the upper strip area. Across the whole trial, the tightest modeled terrain separation is **0.998394 m** and the road separation **1.066612 m**. The terrain bound refines the earlier sampled 0.998736 m. It does not describe archaeological cover.

For each original path, include every upper triangle whose plan box touches a segment box expanded by the maximum brush radius of 0.842 times the path width. This conservative neighbourhood includes more than the seven nominal margin intersections. All seven retain over 1 m terrain and over 1.073 m road clearance. The two minima need not coincide. Path IDs are indices into the hashed input. This check concerns geometry regardless of whether each landing currently passes the wear filter.

Of 143 meshes in the generated roads and waterworks group, including 4,206 instance placements, only the valley road overlaps the trial projection. No projected intersection with the Great Drain, named streams or Agora runnels. Separate household fixtures, unmapped drains, street foundation depths and soil stability are outside the test. [Results and hashes](evidence/conduit26.json) preserve the tested scope.

## Phase and handoff

P.-A. Kreuz, “Neighbourhood Dynamics, Neighbourhood Character and the Persistence of Shared Infrastructure” (2023), [p. 40, fig. 3, nn. 32–38](https://www.degruyterbrill.com/document/doi/10.1515/9783111248097-003/pdf?licenseType=open-access#page=6). The sixth-century predecessor remains a hypothesis for summer 406 BCE. The survey repeats the street controls with 40 m positional uncertainty. The later network and local fountain remain excluded. No independently registered invert, outlet, household service, flow or active use has been established. Obtain a dated section before changing the historical city. No Chrome, bake, scene change, traffic test or D09 acceptance.

Reproduce from the root with local terrain using `node docs/coordination/evidence/conduit26.mjs`. Run `node --test docs/coordination/evidence/conduit2{5,6}.test.mjs test/house-approaches.test.mjs test/agora-drain-approaches.test.mjs test/civic-water.test.mjs` in zsh. All 26 tests passed. Independent review remains open.
