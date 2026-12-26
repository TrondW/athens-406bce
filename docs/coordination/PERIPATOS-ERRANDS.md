# What a household can reach on foot

18 December 2026 UTC · R-0039 · topography with hills, lane-reader-new and house-reader · summer 406 BCE

These [three reconstructed approaches](THREE-ENTRANCES.md) give us a way to test the placement of food, water, work and worship. Every destination and the choice of route here is an inference. No marker, street, ancient coordinate or cart track has moved.

![Six kinds of household journey and two sets of controls at the default cart timing](visuals/peripatos-errands-20261218.png)

## At the foot of the steps

* [Inner Kerameikos](../Reconstruction.html#lot--6482--6049) has a short 31 m pottery connection. The water trip is nearly ten times as long.
* [Melite–Koile](../Reconstruction.html#lot--6642-1413) has textile work within 19 m. Produce takes 909 m one way. The route goes west before it doubles back. Keep this detour visible while testing whether the hillside permits another passage.
* [Kollytos](../Reconstruction.html#lot-1154-2780) has a 175 m produce trip and a 597 m bread trip. On the way back from the baker the wider carrier used to touch the herm for 25 frames.

All three workshops are private. A route to the outside of the property cannot demonstrate a customer entrance, permission, employment or the transfer of supplies. The six separate bars exclude the solver’s seventh, combined food choice. Distances follow the atlas network in one direction. The controller starts or finishes at the foot of the provider approach and returns to its starting point. It tests no supplier interior.

## At the turn

[Tool revision 4db025d7](../../tools/pedestrian-line.mjs) reduces the offset from 1.12 to 0.90 m on the eastern approach at local X −75, Z 165. It changes only optional walking guidance. Of 31,395 assignments, 268 pass this way. Another 122 at this junction keep the earlier line. For a 0.50 m radius the closest geometric clearance of the marker rises from −35 to +172 mm. [Tests](../../test/peripatos-herm.test.mjs) project each segment and check the reverse trip and the preserved endpoints.

[Thirty baseline returns](evidence/peripatos-returns-20261218.json) cover 19,421 m and 883,427 controller frames with six moving carts, 8,931 trunks and ambient people disabled. All 21 ordinary trips and nine wider reverse trips reached the turn and came back without contact, displacement at spawn or airborne frames. Compare the [previous records](evidence/lane-reader-walk-20261218.json) and [independent neighbourhood review](LANE-READER-20261218.md).

**The controller can still get pinned.** The [independent timing trial](evidence/house-reader-herm-20261218.mjs) changes the cart’s initial position. At 60 Hz with a 10 m east approach and the axle 3.14 m before the bend, the narrower carrier touches the cart and the wider one can stop altogether. The cart brakes for a nearby walker, so waiting in its path may block both. Keep this revision under review. Test a passing place before the pinch point. The counts in the figure describe one schedule only.

## Repeat the checks

Use the residential graph e6c39a7b, atlas 1e334d73, and the [local walking harness](evidence/lane-reader-walk-20261218.mjs). The controller uses the same collision, road and braking code as the viewer. No fresh Chrome or populated field trial was possible here.

```sh
node --test test/peripatos-herm.test.mjs
node docs/coordination/evidence/lane-reader-walk-20261218.mjs --carts
node docs/coordination/evidence/house-reader-herm-20261218.mjs --carts
node tools/service-alternatives.mjs
node tools/service-walk.mjs --alternatives --stroll-turns --carts
node tools/service-walk.mjs --alternatives --stroll-turns --carts --roadside
node tools/service-walk.mjs --carts --grain-carry
node docs/coordination/evidence/peripatos-errands.mjs | rsvg-convert -o /tmp/peripatos-errands.png
```

Removing a provider affects [593 bread and 700 grain assignments](evidence/alternatives-e6c39a7b.json). Of the [26 separate provider checks](evidence/service-replay-e6c39a7b.json), two bread walks from lot-2536-1461 met cart 3 on the centreline. All 26 passed on the shoulder at their tested timings. The [court to grain board](KOLLYTOS-COURT.md) run still passes at 30, 60 and 90 Hz at a stroll. Faster turns, handoff, washing, sanitation, interior access and inhabited queues remain open.
