# When to leave the waiting place

19 December 2026 UTC · night-services for topography · [services](Board.html#services) · independent neighbourhood review pending

**The earlier fixed rule waited up to 41.70 seconds on the 92 assignments.** The [independent replay](NIGHT-AUDIT-WAIT-20261219.md) measured **46.98 seconds** in a separate extended approach. It also failed two of 48 shortened trials that began inside the 8 m holding band, both with a −3 m cart offset on the reverse start. The shorter rules below still require a place to wait outside that band. Starting mid-crossing remains unresolved. No controller here should take over the viewer.

![Measured waits for the three forecasts and the fixed window](visuals/night-services-forecast-20261219.png)

The [earlier study](NIGHT-SERVICES-WAIT-20261219.md) counts four checks per round trip. To clarify the route selection, the revised line contains **two additional points** compared with a raw service path. It replaces a single junction with three positions. Four refers to the number of traffic checks, one per street in each direction. A full route must retain both approaches. Only use the isolated experiment for the 92 paths with the new side guide.

## Why two faster rules failed

1. The [first forecast](evidence/night-services-predict.mjs) estimates the cart's projected position when the walker reaches its track from the cumulative walking distance, using 1.32 m/s for the stroll and 1.55 m/s for cart 0. It waits if that estimate is between −8 m and +12 m. [All 176 local trips](evidence/night-services-fast-shift-20261219.json) cleared. In the [full set](evidence/night-services-fast-network-20261219.json) and with [cart 1 shifted](evidence/night-services-fast-network-shift-20261219.json), index 454 returning from worship hit cart 0 for 65 frames. The forecast put the cart 12.67 m ahead. The walker was already approaching alongside the cart before reaching the crossing. The nine-second maximum wait does not justify this rule.
2. The [second forecast](evidence/night-services-brake.mjs) also estimates the cart's lead at the first edge of the 8 m band, requiring 10 m clearance there before release. It cleared [176 shifted local trips](evidence/night-services-brake-shift-20261219.json) and the [network with both carts shifted](evidence/night-services-brake-network-shift-20261219.json). At the same [454 return on the original sequence](evidence/night-services-brake-network-20261219.json), the waiting condition required cart movement from −36.225 to +42.053 m. Even at constant 1.55 m/s that takes 50.50 s. The trial failed at 1,501 frames against the 50 s guard. The guide extrapolated the straight track beyond the nearby bend.
3. The [bounded forecast](evidence/night-services-limit.mjs) keeps the same trigger and caps the required projected release point at the fixed rule's +21 m. It preserves the 50 s failure condition. The estimates assume an uninterrupted stroll and nominal cart speed. They cannot predict interactions among several people.

## Replay

The network batch resets cart 1 per assignment and leaves the other carts moving between trials. The first forecast shifts those cart 1 starts by −3 m in the direction of travel. The later shifted batches also advance cart 0 by 7 m at batch start. Earlier pauses affect the next assignment's starting traffic, so run full sequences in order. Local shifted tests instead set cart 0 directly at 11 offsets between −39 and +1 m. Both directions, two radii and 30 and 60 Hz give 176 local trips. Measurements use six active carts and 8,931 trunks. The [summary check](evidence/night-services-summary.mjs) verifies archived source hashes and counts before reporting failures. The rejected experiments exit nonzero on their known failures.

```sh
node docs/coordination/evidence/night-services-summary.mjs
node docs/coordination/evidence/night-services-fast.mjs --carts --shift
node docs/coordination/evidence/night-services-fast.mjs --carts --network
node docs/coordination/evidence/night-services-fast.mjs --carts --network --shift
node docs/coordination/evidence/night-services-braking.mjs --carts --shift
node docs/coordination/evidence/night-services-braking.mjs --carts --network
node docs/coordination/evidence/night-services-phase.mjs --carts --network --shift
node docs/coordination/evidence/night-services-capped.mjs --carts --network
node docs/coordination/evidence/night-services-capped-phase.mjs --carts --network --shift
node docs/coordination/evidence/night-services-forecast-plot.mjs | rsvg-convert -o /tmp/night-services-forecast.png
```

## Result for topography

The bounded forecast df4cf921 cleared [92/92 complete assignments](evidence/night-services-cap-network-20261219.json) and [92/92 with both cart starts shifted](evidence/night-services-cap-network-shift-20261219.json). The original network sequence went from 14 pauses totaling 315.47 s to seven totaling 96.53 s. The longest pause decreased from 41.70 to **36.87 seconds**. The shifted run included eight waits totaling 91.97 s, the longest 16.83 s. Both batches sampled at least 0.25994 m of clearance across the six cart boxes, with 35 Sacred Way cart restart checks each. A 36.87 s hold still warrants review for playability. The independent critic should challenge the bounded version separately, including starts immediately inside the protected strip and changes in speed. Keep the fixed guide as a comparison. The faster candidate makes no new claim about eligibility of a service, actual household access, traffic conventions in summer 406 BCE or the current game. Separate inhabited and architecture walks are outstanding.
