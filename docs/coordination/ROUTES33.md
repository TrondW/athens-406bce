# South Street and the four raised landings

20 December 2026 Pacific · routes33 for agora-survey, east, topography and roads-survey · working tree over 87fd175 · agora-south-road/locate and both side lanes

**Keep the grade return open.** The [dense road](NIGHT-SECTION-DENSE-20261219.md) can meet all four closed entrances if the entire [house block](../../src/city/areopagus-block.js), including the existing stone steps, rises together by 1.15 m. This numerical counterexample to a general impossibility leaves the [fixed-step bound](SILLCHECK19.md) intact. It also exposes a serious support problem. Raising the floors without new backing would leave up to 3.481 m between the underside of the earthen slab and current ground.

![Model lane sections](visuals/routes33.png)

## Where to reconnect the lanes

Use metres east, up and south from the project origin (37.9715 N, 23.7267 E, zero elevation). The [model axes](../../src/city/district-streets.js) turn 10.5° south of east for U. V runs uphill on the side lanes. Preserve the street axis V 13, half-width 3 and flat transverse main section, as well as the [horizontal uncertainty](ROADPLAN31.md). Retain the trial's reconstructed +1.05/+4.06 m above the stylobate at the ends. The 3,201-station replay still sets stylobate Y at 63.26534 m, lowering the hall 4.880 m and requiring up to 2.228 m adjustment on its sampled front and road. Neither the datum nor the lift is a measured ancient level.

| Join V | NW minimum lift | SE maximum lift | Observation |
|---:|---:|---:|---|
| 38.0 | 1.14333 m | 1.11717 m | Empty interval by 26 mm even before testing steepness. |
| 38.5 | 1.14333 m | 1.22746 m | A 1.15 m lift works at all 602 sampled tie points. |
| 40.0 | 1.14333 m | 1.55847 m | Matching the bend imports a 58% cross-slope across the first 10 mm of the eastern lane's western edge, only a 5.8 mm change. |

The lower and upper limits assume only minimum longitudinal rise, the specified landing sections and shared vertical translation. At each X offset from −1.5 to 1.5 m at 10 mm intervals, start V 16 at the dense mouth height plus 1% times X west or 5.5% times X east. Require at least 1% longitudinal rise. Subtract the first unraised landing height from the mouth plus that minimum climb to obtain the lower bound. Reverse the operation from the installed gravel ray at the join to the second landing for the upper bound. Intersect over both lanes. No general feasibility outside these constraints follows.

## Landing and ground tests

For each landing, measure the step increment from stone tops. At the outer toe, 0.448 m from the lane axis, set gravel one increment below the translated lowest tread. Over V ±0.755 m raise gravel 1% uphill and 1% toward the house. Connect consecutive boundaries with grade ramping linearly from 1% for 0.5 m to a constant rate and back over the last 0.5 m. The integral fixes that rate at 1% plus the excess rise divided by run minus 0.5 m. Preserve the closed doors, tread count, 1.06 m collision footprint and nominal 1.94 m bypass. This trial does not regenerate steps from a new terrain sampler.

- At V 38.5 join, 151 samples per step at 10 mm spacing across the centred 1.50 m, 2 mm inside the toe, give NW 150–165, SW 164–179, NE 157–172 and SE 161–176 mm first rises. The upper rises remain 157–171 mm by rigid translation.
- Along the two lanes the peak longitudinal grades are 21.70% west and 22.21% east. Sampled transverse gradients reach 8.61% and 12.56% near the southern join. A hypothetical 5.5% cap on the entire cross section would fail. The join matches heights only. The trial falls north toward South Street along every strip and away from the walls at the landings. Transverse flow, the outlet beyond the junction and the installed bend remain unresolved.
- The 10 × 100 mm grid, 68,026 points per lane, needs up to 1.966 m west and 1.870 m east from current core soil to trial gravel top. The floor check samples each rectangular footprint 100 mm inside its edges at 100 mm pitch. The 280 mm slab underside relative to existing soil spans −0.164 to +2.301 m west and +0.481 to +3.481 m east. These are model differences before any bedding or retaining work.

[Thompson 1968, pp. 44–46, fig. 2 and pp. 56–58](https://www.ascsa.edu.gr/uploads/media/hesperia/147537.pdf#page=10) and [Thompson 1959, pp. 99–102, pls. 16–17](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=9) support comparing restored relative levels, lanes, local steps and gravel. The mixed plan and fourth-century restoration do not date these doors, their levels or a working drain to summer 406 BCE. Omit later gutter, aqueduct and stair barriers. Keep [frontage uncertainty](SECTION-WITNESS-20261219.md), [western enclosure gap](SECTION20.md), Mint clearance, western pipe trench and eastern drain phases separate.

**Next.** Test a coupled pedestal and retaining section at the east block and the rear of the stoa, including the lane edge beyond V 38.5. Require support under the floors, continuous runoff, actual collision and occupied approaches in both directions before reconsidering installation. No scene, terrain, bake, live walk or approval here.

[Probe](evidence/routes33.mjs) · [output and hashes](evidence/routes33.json) · [checks](evidence/routes33.test.mjs) · [plot](evidence/routes33-plot.py). The 46 tests passed from the project root.

```sh
node --test --test-concurrency=2 docs/coordination/evidence/routes33.test.mjs test/{agora-quarters,agora-drain-approaches,south-stoa,reconstruction}.test.mjs
node tools/athens.mjs check
```
