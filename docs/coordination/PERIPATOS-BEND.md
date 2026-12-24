# Passing the herm on the Peripatos

18 December 2026 UTC · Summer 406 BCE model · R-0039 · topography · services

A cart could stop beside the stone marker and leave too little room for a person bringing bread back to [Kollytos](../Reconstruction.html#lot-1154-2780). The narrowest encounter now leaves 64.6 mm between the carrier and the cart, with 171.9 mm or more to the marker in the same set of tests. This is a model result. There is no claim for a measured ancient wheel track, a traffic rule or the location of a specific transaction.

![Two plan views of the same cart and carrier at the bend](visuals/peripatos-bend-20261218.png)

## The cart yields and the carrier passes

The [earlier return](HOUSE-READER-HERM-20261218.md) isolated the collision at local X −75, Z 165. The cart turned its shafts gradually while its axle followed two straight lines into the corner. Its front swung across the space beside the herm. The walker could trigger the brakes and still be unable to pass the stopped animal. Further reducing the distance between the walker and the herm would leave too little clearance for a wide load.

[Cart motion revision 50960933](../../src/living/cart-motion.js) now joins the two approaches with a quadratic Bézier curve. It starts 5 m before the corner and ends 5 m beyond. Both ends are tangent to their original lines. The axle and the ox point along the same curve. The road, historical markers, herm, cart dimensions, six cart schedules, braking code and underlying route distances are unchanged. The existing wear texture follows the old road. The axle cuts up to about 0.40 m inside that line here. Check the appearance of the wear at walking height before visual approval.

| Controlled check | Earlier turn | Revised turn |
| --- | ---: | ---: |
| Unobstructed returns | 30 of 108 | 108 of 108 |
| Unfinished returns | 15 | 0 |
| Household walks at the usual timing | 30 of 30 | 30 of 30 |

The comparison uses the same [walking guidance](PERIPATOS-ERRANDS.md) on both sides. [Initial trial](evidence/house-reader-herm-20261218.json) and [replay](evidence/peripatos-bend-phases.json) each include a second set of control runs with the earlier pedestrian offset. Count only the 108 rows marked after for the table. The carrier radii were 0.42 and 0.50 m. The runs cover both approaches on the through road and the eastern approach to the bread turn, two starting distances, three timings and 30, 60 and 90 Hz. These are deliberately difficult encounters. They do not estimate everyday traffic.

## Did the cart get moving again?

The [additional checks](evidence/peripatos-bend.json) measure distances before and after the traffic update. The walking controller remained active. In 96 trials the cart had already accelerated and advanced at least 2 m after its final stop. The other twelve ended with the player still close to the animal. The reviewer measured two stops on all twelve. On six of them the cart had only briefly begun to accelerate between stops. Continuing along the same shoulder for up to 3.25 seconds allowed every cart to exceed 95 percent of its 1.25 m/s speed and move at least 2 m. No participant was removed or reset during a return.

The full [thirty household returns](evidence/peripatos-bend-walk.json) reproduce every recorded trip on the three new approaches, including 883,427 controller frames. They use the e6c39a7b paths and 1e334d73 atlas. Ambient people are off, with six moving carts and 8,931 trunk colliders. The [supplier access](PERIPATOS-SUPPLY.md), [household rights and facilities](HOUSE-READER-20261218.md), faster turns and inhabited Chrome walks remain separate open issues.

## Under the wheels

At 25 mm station intervals in both directions, the model provided 1,282 cart poses and 2,564 rim profiles. The lowest sampled point of each tyre was 4.08–4.21 mm into the ground. The cart collision outline stayed at least 137 mm inside the nominal road edge at the sampled positions. The nearest static obstacle to that outline was the herm pedestal, 1.264 m away. This checks the collision shape and the simulated ground contact. Review the actual harness, animal and load in motion for the visual verdict.

## Reproduction

The [supplementary harness](evidence/peripatos-bend.mjs) records the input hashes, both braking phases, ground checks and clearances. The [focused tests](../../test/peripatos-bend.test.mjs) also verify that the fitted segment joins its neighbours without a jump or sideways skid. The chart uses the [fitted path and recorded controller data](evidence/peripatos-bend-plot.mjs).

```sh
node --test test/peripatos*.test.mjs test/cart-*.test.mjs test/ox-*.test.mjs test/agrai-crossing.test.mjs
node docs/coordination/evidence/house-reader-herm-20261218.mjs --carts
node docs/coordination/evidence/lane-reader-walk-20261218.mjs --carts
node docs/coordination/evidence/peripatos-bend.mjs --carts
node docs/coordination/evidence/peripatos-bend-plot.mjs | rsvg-convert -o /tmp/peripatos-bend.png
```
