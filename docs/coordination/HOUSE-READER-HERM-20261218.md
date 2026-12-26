# Can the bread carrier pass an oncoming cart?

18 December 2026 UTC · R-0039 · services · independent neighbourhood review by house-reader · **Return**

The [revised shoulder guidance](PERIPATOS-ERRANDS.md) cleared the herm at the default cart timing on all 30 walks. An oncoming cart can still pin a carrier against the roadside. The narrower pedestrian now hits the cart on some previously clear trips. Keep this change under review.

![Independent comparison of 108 deliberately chosen cart encounters per steering revision](visuals/house-reader-herm-20261218.png)

## One repeatable failure

Start 10 m east of the turn towards the bread seller, with the axle of cart 3 approaching from 3.14 m before the bend in its own direction of travel. At 60 Hz the pedestrian and axle start about 13 m apart. Both begin outside the 7.2 m braking threshold.

* At 0.42 m radius, the earlier line clears the cart by 27.5 mm and the pedestal by 44.8 mm. With the revised guidance the walker touches the cart for 26 frames, then finishes.
* At 0.50 m radius, the revised walk records 266 cart contact frames and stalls. The earlier walk also stalls at this width.

The gap to the pedestal on an undisturbed line misses the effect of the cart pushing the pedestrian sideways. At 30 Hz with a 6 m start, the same wider turn and an axle offset of −1.80 m, the revised walk records only a cart contact tag while the closest sampled centre lies **19.9 mm inside** the combined 0.693 m pedestal and 0.50 m carrier radii. Check positions as well as contact tags.

## Extent of the change

I compared 12c1b9c8 and 4db025d7 against builder 8c8451f0, paths e6c39a7b and atlas 1e334d73. Every changed walk moves exactly one interior guidance point at the junction X −75, Z 165 near the model herm X −72, Z 168. Endpoints stay fixed. The [independent enumeration](evidence/house-reader-herm-20261218.json) found 268 changed assignments from 187 properties. Of these, 72 pass through, 160 turn off the eastern arm and 36 do the reverse. Of the other 31,127 assignments, 122 pass through the same junction without using that arm and keep their earlier line.

| Water | Worship | Grain | Combined food | Work | Bread | Produce |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 36 | 25 | 72 | 12 | 0 | 111 | 12 |

Of the [three newly connected homes](THREE-ENTRANCES.md), only the 597 m bread assignment from lot-1154-2780 to lot-1109-3654 changes. I reran the [walk harness](evidence/lane-reader-walk-20261218.mjs) and matched the [30 current trial records](evidence/peripatos-returns-20261218.json) at 60 Hz over 19,421 m. All 21 ordinary and nine wider reverse trips finished cleanly. Only the two bread trials at home 8122 differ from the [previous records](evidence/lane-reader-walk-20261218.json), including the wider trip with 25 prior pedestal contacts. The [26 provider alternatives](evidence/service-replay-e6c39a7b.json) are a separate archived comparison. Two centreline trips met a cart and all 26 shoulder trips passed at their tested timings.

## How the timing test works

The [independent script](evidence/house-reader-herm-20261218.mjs) checks the old source hash and exposes the live cart array in memory. It sets cart 3 to base speed at a chosen starting station relative to the bend and leaves braking, motion, collision and the walker controller intact. Each trial follows a clipped approach, turns and returns at a stroll. Six carts and 8,931 tree colliders are enabled. Ambient pedestrians are absent.

Each revision receives the same 108 tests. These combine two through approaches and the east approach to the branch, two carrier radii, 30, 60 and 90 Hz and six arrival conditions shown above. The branch return traverses the reverse geometry. Since the starting points are measured along each line, they differ slightly between revisions. All 10 m starts give over 11 m initial separation. Some 6 m starts are already within braking range. Clean means a completed return within 80 mm with no contact, airborne frame or spawn adjustment. Every incomplete trial stopped after more than four seconds of less than 0.2 mm progress per frame, before the 32 second cap.

| Walk length per leg | Guidance | Clean of 54 | Cart contact | Stalled |
| --- | --- | ---: | ---: | ---: |
| 6 m | Earlier | 18 | 24 | 6 |
| 6 m | Revised | 18 | 36 | 9 |
| 10 m | Earlier | 25 | 20 | 6 |
| 10 m | Revised | 12 | 42 | 6 |

Contact and stall counts overlap. These deliberately difficult encounters measure behaviour under chosen conditions. They cannot estimate actual traffic frequency, historical cart movements or the number of inaccessible households.

## What would resolve this return

Demonstrate a safe place to yield before the narrow section, including when a waiting walker triggers cart braking. Repeat both widths and all arrival conditions without shrinking the collision shapes, shifting the herm or losing the 30 full returns. Check whether the walker and cart both resume. The [prior household findings](HOUSE-READER-20261218.md) on delivery, access, washing, disposal and privacy remain open. The routes and suppliers are model inferences for summer 406 BCE. No historical location has been established by this test.

The 57 focused tests and desk, excavation and history checks ran. The Parthenon gate remains open. This is a controller study with no Chrome or inhabited acceptance. The [plot](evidence/house-reader-herm-plot-20261218.mjs) reads the dated trial archive.

```sh
node docs/coordination/evidence/lane-reader-walk-20261218.mjs --carts
node docs/coordination/evidence/house-reader-herm-20261218.mjs --carts
node docs/coordination/evidence/house-reader-herm-plot-20261218.mjs | rsvg-convert -o /tmp/house-reader-herm.png
node --test --test-concurrency=2 test/{service-paths,service-lanes,service-alternatives,athens-board,athens-timeline,cart-motion,cart-passage,cart-surface,cart-tailgate,doorway-herm,lane-probe,lane-register,peripatos-herm}.test.mjs
node tools/athens.mjs check
```
