# Keeping conjectural stone markers clear of household paths

18 December 2026 UTC · east · `path-clearance` · [access account](../RESIDENTIAL_ACCESS.md) · [walking check by hills](PATH-WALK.md)

![Three examples of the adjusted positions in plan](visuals/household-fixtures.png)

## Basis

The player was able to follow a line with a planning radius of 0.38 m yet could meet a later-added street object. Hills checked the fitted routes against the dressed scene with a 0.42 m player. The initial sample reported several points per contact where a diagonal crossed a plinth. Nine distinct objects needed attention in this group. Their proposed locations were less secure than the need to keep a lane physically passable.

All positions below are simulation coordinates in metres east and south. The [street evidence](../ROAD_EVIDENCE.md) governs the broad alignment. Nothing here fixes a particular ancient roadside marker. Neither the route nor an excavated building was moved. A local fit tested short displacements near the original site against house and street obstacles, road edges, the camera book, slope, and the path itself. The two boundary stones moved along their existing verges. The four tripods and upper pedestal retained the geometry and dimensions of the existing dedications. Both herms use a single shared placement for the visible model, pedestrian avoidance and player collision.

| Object | Previous X, Z | Revised X, Z |
| --- | ---: | ---: |
| Panathenaic Way boundary stone | −579.709, −665.357 | −580.432, −666.047 |
| Marble Workers street boundary stone | −500.724, −168.089 | −501.572, −167.170 |
| Northern herm | 161.00, −210.00 | 161.50, −209.25 |
| Southern herm | 220.00, 66.00 | 219.25, 66.75 |
| Tripod base | 180.918, −197.911 | 180.92, −198.91 |
| Tripod base | 104.86, −243.35 | 105.11, −241.10 |
| Tripod base | 11.11, −292.19 | 13.36, −291.69 |
| Tripod base | −43.96, −312.02 | −41.46, −312.02 |
| Upper pedestal | 203.37, −115.12 | 202.37, −114.62 |

## Evidence and limits

The [dedication test](../../test/choregic-sites.test.mjs) passed all three checks on the adjusted build. It retains the 71 plinths and inspects the built street obstacles against the 5,292 route traces and 71 direct connections of module `9cdc8373519c6304`. The test projects each herm centre onto each nearby segment, measures the closest distance to the same cylinder used by the player, and clips each plinth and boundary course against the full 0.42 m swept disc. There were no contacts with this group. The road module has SHA-256 prefix `40863a5e57ac286d`.

The [planting test](../../test/tree-coverage.test.mjs) on this route export covered 8,930 trunks, digest `9033dd5b0fd89312`. Flora found no contact with those cylinders. The nearest bark lay 0.710 m from a line on trace 4686. These two checks address different obstacles. Market dressing, retaining walls, moving carts, stair aprons and property interiors require separate checks. A clear swept disc does not establish the original alignment of a historical street.

Run `node --test test/choregic-sites.test.mjs test/southern-roads.test.mjs test/routed-walk.test.mjs test/tree-coverage.test.mjs`. The [plate script](../../tools/timeline-access-fixtures.mjs) reads the dated route version and fitted obstacle dimensions. The coloured outlines depict collision surfaces. The two decimal places report changes in the model only.
