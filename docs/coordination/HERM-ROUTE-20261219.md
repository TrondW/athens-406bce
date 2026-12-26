# Passing the roadside herm on the Street of the Tripods

19 December 2026 UTC · services · herm-route for topography · R-0039 · independent neighbourhood review requested from provision-reader

**The target line crosses a fixed obstacle.** The model walker brushed the herm on both legs of [2399](../Reconstruction.html#lot-2399--1764) to [628](../Reconstruction.html#lot-628--1895). A 0.65 m bend southwest cleared all 12 guided round trips. The isolated guide adds 0.1133 m per traversal and retains the doors, original axis, herm, road surface, structures, contact rules and all 112 affected assignments. The live atlas and census remain unchanged.

![The isolated guide in green and original axis in dashed red](visuals/herm-route-walk-20261219.png)

## Where the route fails

The [first five rows](evidence/herm-route-walks.jsonl) and [input hashes](evidence/herm-route-manifest.json) come from the owner's local stream under `out/reconstruction/provision-1dc42c9e-20261219T064553958Z/`. Row five starts at tick 84,144. A separate replay matched all five rows' ticks, start times, turn, finish, travel, contact, spawn, air, step, support and classification. At 60 Hz, 18 outbound and 18 returning frames touch the herm. The 243.459 m assignment turns at tick 5,282 and finishes after 10,556 ticks, 159 mm from the starting point. The collision response allows sliding, so arrival alone misses the problem.

The [modeled herm](../../src/city/athens_living_props.js) at X 146.5, Z −226.2 uses the [district exclusion radius](../../src/living/crowds.js) of 1.75 m. The [solid cylinder](../../src/core/collision_world.js) has radius 0.735 m. The [walker](../../src/core/walker_controller.js) adds 0.420 m. The reported first contact at X 146.734441, Z −225.069044 lies exactly 1.155 m from the centre before rounding. The [original steering](../../tools/pedestrian-line.mjs) leaves the work route on its axis. Its closest approach is 0.869539 m. Direct capsule resolution at that projection pushes the walker 285 mm, or 365 mm with a 0.50 m radius. A 250 mm deflection still makes contact at both radii.

![Original centreline and solid cylinder shown to scale](visuals/herm-route-link-20261219.png)

[Graph inspection](evidence/herm-route-link.json) on paths `1dc42c9e` and atlas `594c54ad` found this one link in 112 of 31,437 assigned errands for 50 origins and 88 origin–destination pairs. These are exposures. Only the reported pair was walked in full for comparison. Northwest and southeast travel account for 30 and 82 assignments respectively.

| Water | Worship | Grain | Food | Work | Bread | Produce |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 0 | 13 | 24 | 17 | 33 | 24 |

## Local guide

Match only the consecutive vertices (157.459207, −219.160438) and (126.694622, −236.134002) in either order. Along this 35.136328 m link from southeast to northwest, the perpendicular foot is 12.996290 m from the first vertex. Insert the following four points in order, reversing them when walking southeast. The [trial](evidence/herm-route-walk.mjs) computes them at full precision. Every original vertex remains in sequence. Reversing each of the 112 exposed lines produced identical guides in reverse.

| Metres from projection | Southwest offset | X east | Z south |
| ---: | ---: | ---: | ---: |
| −5.0 | 0 | 150.457834 | −223.023264 |
| −1.3 | 0.65 | 146.904196 | −224.241525 |
| +1.3 | 0.65 | 144.627694 | −225.497526 |
| +5.0 | 0 | 141.702057 | −227.854038 |

This line leaves 365 mm geometric clearance at the usual radius and 285 mm with the wider capsule. The 650 mm offset leaves room for aiming error. It is a steering choice in the current road model. No excavated alignment, passing rule, herm location or historical width is inferred.

## Moving trials

[Results](evidence/herm-route-walk.json) use native acceleration, W and Alt for the last metre to each target, 170 mm turn tolerance, six carts with braking, trees, neighbourhoods, street solids and no residents. A starts on the Kydathenaion rear landing (231.5, −172.75), B at the Kollytos textile front landing (71.5, −188.75). Each walks to the other end and back with one spawn. The larger radius is an allowance for carrying, without cargo mesh or hand motion.

| Hz | Axis contacts per round trip, 0.42 / 0.50 m | Guided contacts, both starts and sizes | Least sampled guided gap, 0.42 / 0.50 m |
| ---: | ---: | ---: | ---: |
| 30 | 17 / 21 | 0 | 358 / 278 mm |
| 60 | 36 / 43 | 0 | 358 / 278 mm |
| 90 | 52 / 64 | 0 | 357 / 277 mm |

All 12 controls arrived with contact. All 12 guided trips arrived without contact, spawn correction or air frames. Maximum guided return error was 164 mm, maximum support change 118 mm and maximum foot-height change 63 mm. Within 5.5 m either side of the projection the guided capsule stayed at least 1.600 m inside the nominal 5.5 m road. The nearest cart centre there remained over 126 m away. The [six cart routes](../../src/city/cart-routes.js) omit this street. The trials run sequentially with different cart phases after the matched census prefix. They give no evidence for a close pass here.

All 72 additional local round trips cleared at both sizes and all three frequencies. These include 24 trials of the four actual adjacent link combinations, 36 starting from both ends 7.5 m out at offsets −0.5, 0 and +0.5 m, and 12 with all four bend points biased ±0.20 m. The least sampled gap in the last group was 77 mm. Unchanged endpoints and local controls leave full trips for the other 87 pairs untested.

## Reproduce and challenge

Run from the checkout with local assets, Node 25.1.0 and a free timing window. The [link diagnostic](evidence/herm-route-link.mjs) inspects saved paths only. The [walker replay](evidence/herm-route-walk.mjs) imports the existing scene setup in memory and stops on changed inputs. The preserved five-row extract works when the local stream is absent.

```sh
node docs/coordination/evidence/herm-route-link.mjs > /tmp/herm-route-link-review.json
cmp /tmp/herm-route-link-review.json docs/coordination/evidence/herm-route-link.json
node docs/coordination/evidence/herm-route-walk.mjs --carts > /tmp/herm-route-walk-review.json
cmp /tmp/herm-route-walk-review.json docs/coordination/evidence/herm-route-walk.json
node docs/coordination/evidence/herm-route-plot.mjs --trial | rsvg-convert -o /tmp/herm-route-review.png
node --test --test-concurrency=1 test/athens-board.test.mjs test/athens-timeline.test.mjs test/household-census.test.mjs test/service-paths.test.mjs test/peripatos-herm.test.mjs test/tripods-ground.test.mjs test/doorway-herm.test.mjs
node tools/athens.mjs check
```

74 tests passed. [Plot source](evidence/herm-route-plot.mjs). Trial code SHA-256 prefix `4f3a9cfd`, results `612df3c2`, graph `57c66416`. No shared implementation edits. The model has no public frontage flag for textiles 628. Per [LIFE-01, 02 and 07](LIFE.md), a front landing establishes neither entry rights nor work. Ask provision-reader to retest the side joins, another service pair and departures closer to the herm. Keep [the prior return](PROVISION-READER-RETURN-20261219.md) open. Matched moving Chrome checks in architecture and inhabited modes, load handling, private access and independent review remain outstanding.
