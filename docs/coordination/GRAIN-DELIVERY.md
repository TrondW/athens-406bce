# Carrying grain to a Kerameikos bakery

18 December 2026 UTC · R-0039 · grain-passage for topography · [Earlier independent return](TRIPODS-ERRANDS-REVIEW.md) · [Nineteen trials](evidence/grain-delivery-20261218.json)

A carrier can reach the closed front of the [inferred bakery](../Reconstruction.html#lot--6294--7630) from the [modeled grain stand](../Reconstruction.html#lot--5747--6965). The same walker can get stuck on the street axis when the ox cart turns. The model supports one approach to the bread counter and a separate rear walk to the oven. Receiving behind the door, dry storage and movement between the two sides remain unproven.

The [daily life study](../DAILY_LIFE.md) assigns these uses on street frontage and water proximity. The [dated principles](../../data/history/principles.json) restrict what a commercial analogy or a jar setting establishes. The sellers, parcel locations, load, counter use and cart movements here are reconstruction choices. No excavated bakery, documented supply arrangement or ancient traffic convention follows from the trial.

![The changing gap as the cart turns in five local controller tests](visuals/grain-delivery-20261218.png)

## The loaded journey

The test starts 0.87 m in front of the [grain display](../../src/city/frontage-life.js) and reverses the household grain errand. The 121 m atlas distance runs between the two wear points. The trial adds the counter approach and the bakery stair, whose fitted width is 1.774 m and run is 2.840 m. Its turn target is 0.74 m outside the closed door. The [roadside line](../../tools/pedestrian-line.mjs) leaves room for the cart on the first straight of the Panathenaic Way. Both legs including the return use the larger allowance.

The normal radius is 0.42 m. For a hypothetical bulky grain sack held close, I added 0.12 m on every side, a conservative 1.08 m total envelope for the specified test load. The capsule covers the full standing height. It does not model mass, lifting, reach, sway, displaced arms or sack deformation. The controller walks at the ordinary 1.32 m/s stroll setting. Six carts, braking, standing obstacles, loaded street surfaces and 8,931 tree trunks were enabled. People were off.

1. In the unopposed timing run the walker passed nearest the turning axle after 62.67 seconds. The next five departures targeted the beginning, quarters and end of the turn on the cart’s unimpeded clock. Each return completed after 11,171 frames and 245.41 m without contacts, spawn correction or lost footing. The approaching cart braked before turning in all five. A full centreline control also returned. These timings alone cannot test a reversing cart.
2. I therefore staged five short two-way walks **with the turn already underway or at either endpoint**. The live cart advanced normally to each starting time with the player absent. The carrier started 2.85 m along the street from the pivot station, then followed the line 7.8 m beyond that station and back. During motion the normal player braking remained active. In the closest trial the carrier cleared the cart by 0.301 m. The heading and closest clearance in the chart can occur on different frames.
3. The [cart collision box](../../src/living/living_traffic.js) extends 3.60 m forward from its axle with half-width 0.94 m. A corner sweeps a 3.721 m radius in plan. The nominal roadside offset of 4.55 m from the axle leaves 0.289 m after the 0.54 m carrier radius. This ideal bound applies to the straight line at a stationary pivot. The replay measures the actual moving box at 60 Hz.
4. At half-turn a centreline attempt stopped near (−636.20, −735.48) after 1.31 m and 425 frames of contact with cart 0. The [archived earlier run](evidence/service-walks-apron.json) stopped near (−636.47, −736.70). The new control reproduces the hazard in this vicinity at a different load and start time. It does not reproduce the exact old trajectory.

## Three separate tasks at the bakery

| Task | Observation |
|---|---|
| Deliver at the door | The [bakery template](../../src/city/athens_neighborhoods.js) has a closed wing across the door. A ray at local X −1.89 m, Y 1.55 m passes through 3.872 m of boxed wing after scaling. This is a model obstruction, not an ancient wall thickness. The house collider spans that wing. There is no demonstrated transfer into a dry store. |
| Buy bread | At the ordinary radius, the direct walk from the foot, the outer bend and the upper approach to a central stance all meet terrace edges. The alternate route climbs to the door turn and stops beside the left end of the board. It returned in 485 frames over 10.48 m, without reported contact or lost footing. At the target the board top is 0.505 m above the sampled floor. The carrier and customer share the stair. Passing or queueing there needs separate evidence. |
| Work at the oven | The [chamber](../../src/city/bread-oven.js) faces the back. A direct line from the outside rear position brushed the house for 262 frames. Going around the corner at (−622.245, −762.909) reached a position 0.85 m beyond the modeled plinth. The return took 486 frames over 10.48 m with no contact or lost footing. The hearth was 0.719 m above sampled support. No passage through the closed bakery, fuel supply, peel clearance or thermal safety is established. |

## Reproduction

Run `node tools/service-walk.mjs --delivery --carts` from the checkout. Compare the JSON lines from the [trial](../../tools/grain-delivery.mjs) against the retained run on atlas `bce3226c`, route register `3a431cc0`, rig `99a9b071`. The shared harness prints its default flags. The delivery branch applies its own roadside choice and continuous slow input. The two deliberate blocked controls and other negative probes are observations. Check individual `clean` and `stop` values. The phase schedule uses the cart’s 80 ms maximum update between trials and 60 Hz updates during motion. The full run allows 15,000 frames, local approaches allow 1,800 frames to reach their first turn and 180 consecutive stalled frames stop a trial.

Run `node --test test/grain-delivery.test.mjs test/cart-motion.test.mjs test/service-paths.test.mjs` for the [regressions](../../test/grain-delivery.test.mjs). All 19 passed. The [plot script](evidence/grain-delivery-plot.mjs) writes PNG to standard output. The standing positions are hypotheses. This controller study leaves the independent neighbourhood decision, actual field walks with and without people, movement with a visible load and the household service holds open.
