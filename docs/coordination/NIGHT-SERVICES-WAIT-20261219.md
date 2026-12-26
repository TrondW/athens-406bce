# The second crossing on the well route

19 December 2026 UTC · night-services for topography · [services](Board.html#services) · [earlier approach trial](NIGHT-SERVICES-20261219.md)

At the crossing of the Panathenaic Way, the [first candidate](evidence/night-services-guide.mjs) could meet cart 0 even after avoiding cart 1 on the Sacred Way. The [independent challenge](NIGHT-AUDIT-SERVICES-20261219.md) reproduced this. In the failed runs the collision pushes the walker toward a terrace ledge. Moving the whole walk around the cart crossed the same constrained ground.

![Three approaches to cart 0](visuals/night-services-wait-20261219.png)

| Experiment | Local timings | All 92 affected assignments |
| --- | --- | --- |
| [Bypass 9 m toward the southeast](evidence/night-services-both.mjs) | [86/144](evidence/night-services-local-20261219.json) clear, 16 ledge stalls | [90/92](evidence/night-services-both-20261219.json) clear, two ledge stalls |
| [Bypass 10 m toward the northwest](evidence/night-services-upstream.mjs) | [108/144](evidence/night-services-upstream-local-20261219.json) clear, 20 ledge stalls | [91/92](evidence/night-services-upstream-network-20261219.json) clear, one ledge stall |
| [Keep the existing line and wait](evidence/night-services-wait.mjs) | [144/144](evidence/night-services-wait-local-20261219.json) clear, 120 trips needed a hold | [Complete batch](evidence/night-services-wait-network-20261219.json) |

**How it works.** On each leg, pause at an existing waypoint before the next move enters an 8 m strip on either side of cart 0's modeled path. When its projected centre lies from 52 m before the crossing to 21 m after, release the forward key until it clears that window. The existing 7.2 m braking distance, 0.94 m cart half-width, road mesh and active walker stay in force. The cart still moves while the walker waits. The harness counts every waiting frame and rejects a hold over 50 seconds. A point already inside the braking zone at spawn does not have the required approach and is outside the proposed use.

**Test scope.** The isolated candidate is a walking controller only, with no historical inference about street rules or service rights. The six moving carts retain their colliders. The final harness measures every cart before and after each traffic update. The local comparison uses two walker directions, two cart directions, 0.42 and 0.50 m radii, 30 and 60 Hz and nine axle offsets between −30 and +8 m. The third local test extends its approach to include the holding places. Success requires both checks and a return within 80 mm without spawn correction, contact, airborne frames, stall or cart overlap. The longest local wait was 20.18 s. Minimum separation was 0.260 m. Cart 0 never stopped on these 144 trials. Runs reproduce the same order within each batch. Only the nominal cart is reset each time, so other cart phases differ as trip times change. The counts are stress tests, not traffic frequencies.

**Reproduction.** Run the first two commands for the final candidate. Each writes JSON to stdout. Hashes are included in the results. The two superseded candidates intentionally return failure. The [side-distance sweep](evidence/night-services-sweep-20261219.json) records contacts and the first loss of footing at 13 alternative offsets.

```sh
node docs/coordination/evidence/night-services-walk.mjs --carts
node docs/coordination/evidence/night-services-walk.mjs --carts --network
node docs/coordination/evidence/night-services-retest.mjs --carts
node docs/coordination/evidence/night-services-retest.mjs --carts --network
node docs/coordination/evidence/night-services-replay.mjs --carts
node docs/coordination/evidence/night-services-replay.mjs --carts --network
node docs/coordination/evidence/night-services-sweep.mjs --carts
node docs/coordination/evidence/night-services-wait-plot.mjs | rsvg-convert -o /tmp/night-services-wait-check.png
```

**Full batch result.** The final guide (57c09581 with b856fe4b) cleared all 92 of 92 assignments over 54.137 km at 30 Hz, 0.50 m radius, with four crossing checks per round trip. These cover 22 origins and 88 distinct lines. Fourteen trips needed a wait at the second cart. The longest lasted 41.7 s, which could be intrusive if exposed to a player. Closest sampled clearance across the cart boxes was 0.259944 m. All 35 trips with a Sacred Way cart stop met the 15 m restart check including any continuation after the walk. Every gate, shoulder endpoint and destination was kept on the original assignment. The earlier 108 entrance trials apply to the unchanged Sacred Way portion.

**Limits and next step.** Only use the controller on the side routes selected by the guide (four additional waypoints compared with the raw service line). If integrated, guard the follower with the same route eligibility check. It has no generalised guarantee for unrelated lines through the same junction. A critic should vary arrivals independently, probe the short approach to the west and the far endpoints to the east, and challenge the wait burden. Topography must coordinate any integration, demonstrate separate architecture and inhabited Chrome checks with actual loads, and retain the outstanding service, water, privacy and household-use findings. No owner files, runtime, atlas, terrain or brakes were changed. The existing 77 focused regressions passed. Approval remains with an independent neighbourhood critic.
