# Walking from a household to the street

The [access generator](../pipeline/residential-paths.mjs) tests an inference about the fitted city. Householders need a feasible way out. Sparse excavated street sections cannot tell us the exact routes they used. Paths appear as wear on the ground. No new archaeological street, gate or boundary follows from a routing result.

## Scope of the check

Count each plot once if it has a front landing inside the model wall. A plot can contain several doors. The first choice is any connected front door. A rear door is eligible if all fronts fail. The [side-entry study](../pipeline/side-entries.mjs) considers one service entry only where both fail. It is restricted to the procedural neighbourhoods. It cannot alter the walls or entrances of a separately reconstructed excavation.

| Result for the fitted plan | Plots |
| --- | ---: |
| Front connection | 3,836 |
| Rear connection | 475 |
| Side connection | 180 |
| Landing on isolated ground | 329 |
| No acceptable start from any front | 71 |
| **Total** | **4,891** |

**4,491 of 4,891 plots** have a route. The 5,304 generated traces include 1,676 runs drawn at the wider shared width. Another 71 landings start on a street or on a shared line. Route lengths follow all successive branches from the sampled start to the receiving street. They exclude the climb up a household stair and the short apron between its lowest tread and the first sample. Counting traces as households would count some frontages several times. Another 154 plots fall outside the audit.

## How an entrance is chosen

1. Rasterise free ground at 0.25 m intervals. Protect the court and street reservations, retaining walls, camp, grave and kiln footprints, stair cheeks, channel edges, drain, civic exclusions, curtain and actual gate colliders. Keep the additional reservation over the northern Agora block.
2. Work outwards from street edges. Penalise steep ground and proximity to walls. A path cannot climb more than 0.46 m per horizontal metre. The minimum clearance for the walking centreline is 0.38 m. These are simulation values.
3. At a tight diagonal, test [straight connections](../pipeline/narrow-passages.mjs) of up to 1.75 m across the intervening samples. Clip the swept disc against oriented wall faces and their rounded corners, and check elevation along the link. A straightened line near a pinch retains the previously tested graph edges.
4. Consider clear exits from the last tread, including its sides. Select among front and rear entries before reusing an existing side gate or testing a closed timber leaf against the solid side wall of an infill building. Screen the full panel against projecting windows and other fittings. Protect working approaches before reserving any new stair. Rerun the entire route calculation including those stair footprints.
5. Reduce the cost of shared sections, then keep every joining point in the final traces. Check the resulting graph for cycles and duplicate exits. [The regression suite](../test/residential-paths.test.mjs) checks clearance continuously along every segment and exercises the runtime static capsule in both directions.

Of the 180 side entrances, six use existing courtyard gates. The 174 added leaves are fitted exterior details on closed buildings. No new interior is implied. A total of 126 side entries use short steps, with 0.325 m treads and a maximum proposed rise of 0.206 m. There is no evidence for a specific secondary door on any of these plots.

## Local connections and movement · 18 December 2026 UTC

The [subgrid search](../pipeline/clearance-links.mjs) tests short connections over open ground between existing graph edges. A narrow bend beside an existing stair and retaining wall west of the Hill of the Nymphs connected 28 previously unserved plots, bringing the earlier export to 4,480 served plots. The 25-plot cluster near (−867, −191) no longer appears at the head of the unresolved list. No property moved and all service entrances stayed fixed. The paths depict wear from foot traffic. They supply no evidence of new public streets or rights of access.

The 0.38 m disc is the planning minimum. The moving player uses a 0.42 m radius. The [turn adjustment](../pipeline/walking-clearance.mjs) checks 0.4202 m against occupied footprints and 0.3802 m against additional planning reservations. Where a corner needs ordinary wall sliding the solver reports it. The [walking study](coordination/PATH-WALK.md) records the narrow turn at (224.275, 342.25), including a 13.9 mm correction. This is why the graph minimum alone cannot prove unobstructed motion.

A second pass around the Peripatos avoids four stops at the retaining faces. It changes 21 traces and 45 lengths, reducing the shared count by one. The set of connected plots is unchanged.

The [initial review](coordination/PATH-REVIEW.md) sampled 386 traces meeting trunks. Flora's continuous calculation found one more, on the former trace 1161 near (336.32, −496.57). The brief contact lay between samples. The current [planting reserve](../src/world/house-clearance.js) checks the whole worn width before placement. The final walking study distinguishes contacts with trunks from other obstacles.

## Two pairs of opposing flights

The [initial apron review](coordination/FACING-LANDING-REVIEW.md) found that two existing approaches passed within the player radius of the opposite stair reservation. Shortening [four model flights](coordination/PATH-FACING-STAIRS.md) retained the upper door positions and opened space below the last tread. The [fitted approaches](../pipeline/facing-aprons.mjs) test a 0.548 m radius along the new 1.08 m strips, with ground samples at most 40 mm apart. Their ends coincide with the original walking graph. The links are inferred, with no public passage through a private household.

| Landing | New trace | Receiving wear | Distance from first wear point to street |
| --- | ---: | --- | ---: |
| 799, Skambonidai | 426 | Outside rear landing 720 at (27.5, −701.5) | 268.60 m |
| 9625, Kollytos | 4855 | Outside front landing 9714 at (−33, 535.5) | 326.25 m |
| 9715, Kollytos | 4910 | Turn below 9625 at (−31.54, 535.964) | 332.37 m |

Landing 9715 is a second front of the plot already connected at 9714. Three new traces therefore serve two additional plots. The other 5,292 routes retain their landing IDs, centres, widths, vertices and distances. All direct starts and secondary doors remain in place. At those secondary entrances the [stone joint study](coordination/PATH-SERVICE-STAIRS.md) distinguishes the closed timber door from the walking surface of the sill and treads.

## Three approaches from formerly isolated doors

The [stair study](coordination/LANE-PROBE.md) tested five shorter flights at three lane mouths. Each upper position stays fixed. Two pairs face one another. At 6978 a person descending the turning flight can now double back along its west cheek to the lane from 7069. These changes leave all 5,295 earlier paths in place. The model adds three connections and seven possible errands from each door. Neither the routes nor access through these plots can be inferred from the excavated street plan alone.

| Landing | Current trace | Junction with earlier wear | Distance from first wear point to street |
| --- | ---: | --- | ---: |
| 1458 | 786 | Start of 1460 at (−640.25, −606.75) | 43.69 m |
| 8122 | 4081 | Start of 8028 at (125.5, 274.5) | 104.67 m |
| 6978 | 3529 | Turn below 7069 at (−674.5, 146) | 407.56 m |

## Six previously blocked fronts

The [blocked stair study](coordination/BLOCKED-FITS.md) led to six shorter flights at the same upper positions. They feed existing walking lines at the vertices below. This preserves the earlier 5,298 paths, all side doors and all 71 direct starts. Nineteen modeled errands now reach a different workshop.

| Landing | Current trace | Receiving landing and vertex, counting from zero | Solver distance to street |
| --- | ---: | --- | ---: |
| 1349, textiles | 736 | 1125 at vertex 64 | 126.70 m |
| 1538, pottery | 833 | 1446 at vertex 1 | 192.20 m |
| 7497, home | 3797 | 7494 at vertex 10 | 39.77 m |
| 8576, leather | 4291 | 8500 at vertex 2 | 60.60 m |
| 8624, home | 4313 | 10581 at vertex 2 | 908.87 m |
| 9747, home | 4926 | 9692 at vertex 15 | 522.16 m |

For 1349 and 799, the solver reaches the eastern Eridanos bridge in plan before a walker can climb to the road. Follow the [lower bank turn](../src/city/east-bank-walk.js) on foot. From the first wear point it takes 139.07 m from 1349 and 280.96 m from 799. The [six street returns](coordination/PATH-SIX-RETURNS.md) verified the centreline at a stroll. Testing 120 mm to one side reproduced 78 existing contacts over three narrow stretches. A successful route does not imply room for two people or an unobstructed loaded journey.

## Remaining gaps

The **400 unresolved plots** account for 513 failed front doors. Among these doors 408 have an isolated landing and 105 lack an acceptable start. Some plots have several landings. Of the 468 isolated areas found across the whole plan, 187 touch at least one unresolved plot. The largest group has 16 plots centred near (−877, 13). The next two groups have 15 and 12. Check individual stair and terrace junctions in those areas before proposing a public street or private passage. The final side-entry screen recorded the following limits.

| Why no secondary entrance was selected | Plots |
| --- | ---: |
| Suitable panels faced blocked or disconnected ground | 294 |
| No suitable uninterrupted panel | 68 |
| No safe short stair at the available panel | 29 |
| Conflict with an obstacle, a working route or rising ground | 9 |

The static checks cover permanent footprints and the specified grade. The [planting test](../test/tree-coverage.test.mjs) covers proposed trunk cylinders separately. [Walking trials](coordination/PATH-WALK.md) add selected street fixtures, trunks and carts. Pedestrian timing and the other market configurations remain separate questions. The walking check ends at the sampled approach. It does not prove entry into a closed house. Some apparent gaps may represent a shared private entrance, an imprecise footprint or an overgenerous reserve. A route must not be invented through a neighbouring wall to remove the gap.

## Reproduction

Run after the terrain and neighbourhood plans have settled.

```sh
node pipeline/residential-paths.mjs
node tools/access-route-audit.mjs
node --test --test-concurrency=1 test/residential-paths.test.mjs test/house-approaches.test.mjs test/house-margins.test.mjs test/side-doors.test.mjs test/kerameikos-courts.test.mjs test/kerameikos-z.test.mjs test/tree-coverage.test.mjs test/routed-walk.test.mjs test/choregic-sites.test.mjs
```

The [generated module](../src/city/residential-paths.js) includes a reason and access class per eligible plot. The local report in `out/reconstruction/residential-paths.json` preserves the individual front observations, alternate entry, pocket identifiers and 50 m grid summaries. The SHA-256 prefixes for the counts above are `1dc42c9e1be69f0e` for the generated module and `b901c871cd39a0ef` for the report.

## Regression locations for an independent walk

The [earlier diagnostic](coordination/PATHS.md) found two intersections with camp fabric and a corner cut by smoothing. The table gives the nearest points on the new graph to those old failure coordinates. Distances here measure movement of the route relative to the old problem point. Actual clearance is tested against the entire occupied footprint.

| Old observation, east and south (m) | New centreline, east and south (m) | Landing | Trace index, starting at zero |
| --- | --- | ---: | ---: |
| 9.46, 628.50 | 9.837, 632.266 | 8381 | 4187 |
| 402.12, 417.13 | 400.995, 416.005 | 9231 | 4652 |
| −712.50, −27.70 | −712.250, −27.700 | 6002 | 3042 |

The narrowest measured clearance is 0.380246 m on trace 2868 from landing 5616 at (−814.00, −110.25) against the combined layout reservations. The steepest whole segment on trace 4920 from landing 9736 rises or falls 0.395807 m per horizontal metre between (−459.25, 553.75) and (−457.50, 557.50). The static capsule test visits every generated segment both ways, sampling at most 0.14 m apart. It includes actual fortification, gate, monument, street and house colliders. Clearance is particularly sensitive to moving the wall or refitting a stair. Trace numbers can change after regeneration. The [motion regression](../test/routed-walk.test.mjs) uses household centres and landing indices to follow these same routes.

The [street marker review](coordination/PATH-FIXTURES.md) maps the nine local shifts made after the first moving checks, preserving the 71 fitted plinths. It includes a continuous 0.42 m check over the current graph.
