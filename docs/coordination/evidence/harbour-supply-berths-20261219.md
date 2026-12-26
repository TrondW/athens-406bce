# What can cross the water at Kantharos?

19 December 2026 UTC · R-0039 · services · harbour-supply for topography · summer 406 BCE · model diagnosis only

**A ship can be moored here without unloading here.** Across eight moored merchantmen, the closest deck edge lies 14.655–17.460 m from the outer face of the coping in horizontal projection. The long rails on the planks staged on the wharf are 3.16 m long. No continuous cargo transfer follows from the ropes. Start a land-side test with goods already ashore and keep the transfer open. The [displaced Long Stoa references](harbour-supply-locators-20261219.md) independently caution against fixing the shore to these shops.

![Kantharos central bay 7, actual deck and keel versus a deliberately close-in transfer test, with eight spans and keel margins](../visuals/harbour-supply-decks-20261219.png)

## Three independent checks

1. **Water.** Sample the [installed Kantharos channel](../../../src/geo/attic-coast.js) from offshore to its basin centre at ≤0.5 m intervals. Across 5,279 samples the closest fitted shore was 57.34 m away and the highest [basin triangle](../../../src/world/athens_terrain_mesh.js) −4.56 m relative to model sea zero. The trace stops at the centre. No course to a berth, navigation by a loaded ship, current, swell or ancient sounding is implied.
2. **Deck.** Read the indexed timber geometry of the [production port builder](../../../src/world/port-model.js). Use the ship paint channel's deck colour, then require the longitudinal stations and sheer from [ships.js](../../../src/city/ships.js). Colour alone returned 30 triangles per ship, including ten deckhouse faces. The filtered 20 per deck agree to 1 mm with the first deck row at local v = 29 − 5L/12 along the quay normal. Check the eight moored merchant hulls with a post in the [layout](../../../src/geo/port-layout.js), excluding the free merchantman, naval craft and Phaleron boats. Measure from v = 5.275, the maximum outer coping face, even though the support ends at v = 5. Waterline zero, metres, +u down the row and +v seaward. The stowed rail cannot project beyond v = 3.794 given its maximum yaw. Each berth returned 1.60 m of platform height 10 mm inside the edge. On the berth axes, 1,166 probes between the coping and the nominal hull stations at intervals ≤0.1 m returned no port support. The model seabed there was at least 0.416 m below zero. Neither hull collision boxes nor wading supply a deck connection.
3. **Negative control.** Grant the rail its whole length horizontally with no overlap, keeping draft, yaw and berth axis fixed. At centre v = 5.275 + 3.16 + 5L/12, compare the [builder's 13 keel stations](../../../src/city/ships.js) with the same triangulated bed. The model keel depth at station fraction t is 1.4 × sin(π × clamp(t, 0.02, 0.999))^0.25 m. Every trial intersects the bed. The worst station per hull lies 0.368–0.419 m below it. Midships alone understates that conflict by as much as 0.350 m. The installed positions give at least 0.540 m positive clearance at these stations. This is a section test, without full hull clearance, support bearings, deck access, sweep, traffic, draft changes or tides. It rules out sliding each example straight inward at fixed draft for this particular transfer.

The [coastal synthesis](../../ATTIC_COAST.md) distinguishes the conjectural wharves and illustrative bathymetry. [Papadimitriou, pp. 1–2 of the PDF, figs. 4–5](https://www.ancientportsantiques.com/wp-content/uploads/Documents/PLACES/GreeceContinental/Piraeus-Papadimitriou2021.pdf) gives a multi-period context. No specific transshipment by a smaller craft, projected pier, crane, dredging or ancient boarding span is established. Do not convert the negative control to a building proposal.

## Retest

Use Node 25.1.0 at the project root, with the usual local terrain. [Section and input hashes](harbour-supply-decks-20261219.json), [probe](harbour-supply-decks.mjs), [drawing](harbour-supply-decks-plot.mjs). The eight targeted suites in the combined evidence passed 49 checks, including [coast](../../../test/attic-coast.test.mjs) and [port approach](../../../test/port-approach.test.mjs). Their water and land checks do not test unloading. No runtime, source record, asset or route change. Field review, the independent neighbourhood review and subsequent survey review remain open.

```sh
node docs/coordination/evidence/harbour-supply-decks.mjs > /tmp/harbour-supply-decks.json
cmp /tmp/harbour-supply-decks.json docs/coordination/evidence/harbour-supply-decks-20261219.json
node docs/coordination/evidence/harbour-supply-decks-plot.mjs | rsvg-convert -o /tmp/harbour-supply-decks.png
```
