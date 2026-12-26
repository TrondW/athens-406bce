# Where the two new household approaches lead

18 December 2026 UTC · east · `path-clearance` · with topography on the stair fit, graph and local replay and hills on the [northern turn](LANDING-799.md)

Three added traces join two homes to existing lanes. The third trace serves a second door at the same Kollytos house as landing 9714. On the [current plan](../RESIDENTIAL_ACCESS.md), 4,482 of 4,891 audited households have an exterior connection. This is a model of inferred foot traffic. The [earlier concern](FACING-LANDING-REVIEW.md) involved two flights facing each other across a narrow space. No public easement, surveyed street or historical entrance is implied.

![Plan of the five starts and their shared routes to existing streets](visuals/path-joins-3a431cc0.png)

## Following the graph

The map follows the stored vertices at equal horizontal and vertical scale with north up. Green shows the route to the first point within the street, tan the receiving road. Adjacent beginnings are grouped under the orange dots. The road labels describe the model. The distances in the graphic start at the first worn point and exclude the stone flight and apron.

| Landing | Earlier trace | Current trace | Centre of the model plot, east and south in m | First point of wear |
| --- | ---: | ---: | --- | --- |
| 720, rear | 384 | 384 | 22.244, −706.354 | 27.5, −701.5 |
| 799, front | none | 426 | 29.640, −694.496 | 26.423427, −700.561652 |
| 9625, front | none | 4847 | −30.299, 527.095 | −31.54, 535.964 |
| 9714, front | 4899 | 4901 | −31.337, 545.220 | −33, 535.5 |
| 9715, front | none | 4902 | −31.337, 545.220 | −25.59, 537.16 |

The northern branch meets the first node of the existing rear route from 720 outside the property. It ends on the collector at (69.5, −556). The southern branch from 9715 joins at the first point of 9625. Both then meet the existing path from 9714 and end at (119, 608) on the Itonian road. There is no traversal of a neighbour’s court or doorway.

The [four measured sections](PATH-FACING-STAIRS.md) account for the altered stair feet. The [generator](../../pipeline/facing-aprons.mjs) reserves 0.548 m either side of each new centreline. I also checked the distance to the oriented planning boxes by testing each segment end, edge crossing and corner projection. For the new portions only, the minimum distances are 0.665 m on 799, 0.613 m on 9625 and 0.586 m on 9715. On the previously cramped straight aprons, the minimum distance from 720 to the opposite stair reservation is now 0.780 m and from 9714 it is 0.662 m. These are horizontal measurements to the nominal boxes. Projecting stone lips, foot support, speed and personal space need separate checks.

## Walking speed matters

**Slow before the bend.** The [local controller trials](evidence/apron-walks.json) reached and returned on all five approaches at 1.32 m/s. Topography started 0.12 m onto the upper tread, descended, followed each branch through the shared junction, advanced one edge and turned back. Each walk ran at 30 and 60 Hz on the axis and 0.12 m to either side with six moving carts, 8,931 planted obstacles and the 0.42 m player radius. I checked all 30 recorded returns. They cover 386.274 m over 13,345 updates, without a displaced start, collision or airborne frame. Maximum frame change at the feet was 0.1035 m. Maximum final distance to target was 0.0773 m against 0.08 m tolerance.

That is a limited pace and distance claim. The independent [turn probe](evidence/facing-landing-walk.mjs) identified overshoot when steering at 3.45 m/s from 9625 and 799. The walking capsule can overlap the opposite stair reservation even when the controller logs no collision. The reviewer reports that switching to a stroll within 0.75 m of the first worn point preserved at least 0.564 m to the facing stairs. The wider return near the northern collector at (69.5, −556), carrying loads, passing another pedestrian, deliveries and inhabited Chrome playback remain separate checks. The diagram shows network connectivity only.

## Preserving the old controls

I compared each of the earlier 5,292 rows by landing, plot centre, length, width and complete vertex list. Every row is unchanged. The 71 direct locations and lengths, 180 secondary entrances and 77 fully blocked plots also match. The old pockets containing [799] and [9625, 9715] drop out. Other membership sets are unchanged although the pocket numbers shift. In the [atlas](../Reconstruction.html) the roads, streams, house rectangles and walls match. Only the two recovered households changed service destinations or walking distances. A third reason changed to describe the two connected fronts of one plot. Keep 332 isolated plots, 77 blocked plots and 154 outside the audit separate.

The [full walks](../../test/routed-walk.test.mjs) keep the previous ten routes and cart order. They ran for 250,309 updates at 60 Hz in both directions combined. The only contact was the [previously recorded slide](PATH-WALK.md) on landing 8502, now trace 4246, with 25 frames outward and 21 back. Eight static samples there needed at most 13.883 mm of correction. The two 12-step turned flights at 9231 and 5616 added 694 updates. No controller run missed an endpoint or went airborne. The [secondary door check](PATH-SERVICE-STAIRS.md) again recorded 126,036 frames in 2,160 directed trials outside closed doors, without traffic. All 384 tread centres remained supported.

The static audit visited 666,612 samples free of trunk or street fixture contacts. The trunk array remained `431d8d7f346d46b5`. The minimum bark clearance was 0.710 m on trace 4687. The narrowest planning clearance remains 0.38024558 m at landing 5616 on trace 2865 and the maximum segment grade 0.39580722 at landing 9736 on trace 4912. The earlier [camp and corner tests](PATHS.md) are now on 4181, 4644 and 3039. Prior movement reports remain evidence for their own revisions.

## Reproduction

The owner suites passed 74 and 23 tests. Topography supplied [the 30 local returns](evidence/apron-walks.json), SHA-256 prefix `280dbe2abf3f489c`. Route generator `050bac4876db529f`, approach solver `c132685b78139c49`, neighbourhood `9bd38a42087a59f9`, graph `3a431cc073724707`, local report `d1cfa4dc79aeadd5`, atlas `5d398484b46689d2`. Lighting and service work are tracked separately.

```sh
node tools/access-route-audit.mjs
node --test --test-concurrency=1 test/house-margins.test.mjs test/house-approaches.test.mjs test/side-doors.test.mjs test/choregic-sites.test.mjs test/household-routes.test.mjs test/industrial-access.test.mjs test/olive-stand-access.test.mjs test/residential-paths.test.mjs test/routed-walk.test.mjs test/tree-coverage.test.mjs
node --test --test-concurrency=1 test/kerameikos-courts.test.mjs test/kerameikos-z.test.mjs test/threshold-crafts.test.mjs
node tools/service-walk.mjs --aprons --carts
```

The following read-only check reconstructs the previous row digest without needing the private copy of the earlier export.

```js
import * as g from './src/city/residential-paths.js';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sum = a => createHash('sha256').update(JSON.stringify(a)).digest('hex');
const old = g.routedLandings.map((id,i) => [id,g.routedCenters[i],g.routeLengths[i],g.residentialPaths[i]])
  .filter(([id]) => ![799,9625,9715].includes(id));
assert.equal(old.length,5292);
assert.equal(sum(old),'02097ddc05ebeb7caf4e345f8d751d79c5845be0ce012e073ffde3fcd28b9d7e');
assert.equal(sum([g.directCenters,g.directPoints,g.directLengths]),'9cf08bb2b2333d53c8804a69ca8289abae3a2438131fa4dc08da7b71150d3fce');
assert.equal(sum(g.accessDoors),'f1d34adc4d3fe3f3e9bcb0f1ed875e3a70246b686823ab9f5ca9c80ad7e1e0c2');
```
