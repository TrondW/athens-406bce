# A narrow corner and an oncoming cart

18 December 2026 UTC · R-0039 · services · independent neighbourhood baseline by house-reader

These results cover the installed six approaches on builder a5b6b12f, paths 1dc42c9e, atlas 594c54ad, cart motion 50960933 and steering 4db025d7. They describe the original walk before either of the proposed carrying adjustments. The [historical review](PERIOD-SIX-LOCATIONS.md) keeps the six locations, activities and entrances conjectural for summer 406 BCE.

![Kollytos and Sacred Way local obstacle tests on the original centreline](visuals/house-reader-water-20261218.png)

## Nineteen changes in craft proximity

I compared the installed atlas against the full previous file with SHA-256 prefix 1e334d73. I checked destination, role, street frontage flag, rounded distance and every point on each route. The [results](evidence/house-reader-water-20261218.json) include a digest of all 31,376 unchanged journeys. Of 31,395 earlier assignments, 19 changed and all were the work category. Six newly connected plots add 42 assignments for a total of 31,437 from 4,491 origins. Three of the new work choices point to the same site. A repeated food choice can refer to a bread or produce stop already counted separately.

| New inferred craft destination | Redirects | Prior craft | Prior street frontage |
| --- | ---: | --- | --- |
| [1349 textiles](../Reconstruction.html#lot-1473--6301) | 9 | 9 textiles | None |
| [1538 pottery](../Reconstruction.html#lot--7449--6121) | 2 | 2 pottery | None |
| [8576 leather](../Reconstruction.html#lot-1375-3299) | 8 | 7 textiles, 1 leather | One leather workshop |

All new targets lack the [street frontage flag](../../src/city/household-plan.js). Keep the distinction between proximity to a craft and access to trade, work or stock. The [Kollytos household](../Reconstruction.html#lot-1146-3529) previously had a [street-facing leather workshop](../Reconstruction.html#lot-1342-3987) at 45 m. The new workshop is 43 m away off the street. Neither location has a marked public counter. No specific employer, occupation or right of entry follows from the saving.

## What the controller did

I replayed the [prior review](LANE-READER-PAIR-20261218.md) in its original order with six moving carts, 8,931 trunks, a stroll and no ambient people. All 52 trials matched the recorded ticks, verdicts and contacts over 533,606 frames. The 38 work tests using an exterior stop passed. Both controls at 8664 using the wall itself failed. All six ordinary water trips passed. Two wider water trips completed with contacts. The 0.50 m walking radius represents width only. These checks do not simulate lifting or balancing a full vessel.

* [Home 9747](../Reconstruction.html#lot--3377-5615) uses a 507 m water route from the [inferred well](../Reconstruction.html#lot-991-6004). The well has no street frontage flag. From landing 9934, the walker first touched a house in frame 16,791 at X −225.640, Z 622.736. The two passes produced 19 contact frames. The [local house box](evidence/lane-reader-corner-20261218.json) lies 472.3 mm from the planned centreline between (−224, 623) and (−231.5, 621.75). I independently minimised distance to the live collision box. In motion, even a 470 mm radius touched on all six returns at 30, 60 and 90 Hz across the two starting directions. The 420 mm radius cleared those six tests, with a minimum of 31.9 mm left.
* [Pottery 1538](../Reconstruction.html#lot--7449--6121) has a 558 m trip from the [street-facing well](../Reconstruction.html#lot--4119--6095). From landing 1471 the wide test first touched cart 1 at X −505.465, Z −569.265 in frame 4,935. Contact lasted 419 frames. On 56 local attempts, 33 cleared, 20 returned with contact, two stalled and one overlapped the cart at the artificial starting point. For both stalls the walker set out from 12 m east along the well arm, aiming for (−508.016997, −568.555241) then 12 m northwest on the Sacred Way. At 60 Hz the southeast-bound cart started 4 m before the meeting point at 1.40 m/s. Both 420 and 500 mm radii failed to reach the turn. The walker had no spawn displacement in either case.

The [independent script](evidence/house-reader-water-20261218.mjs) holds the previous atlas hash and checks the prior receipt if the old file is unavailable. Set the optional argument `--before FILE` to supply that atlas for a complete comparison. An 80 mm return tolerance and five seconds without progress govern the tests. These chosen cart timings do not estimate traffic frequency. Retest both directions and the western transition under any change. The [chart source](evidence/house-reader-water-plot-20261218.mjs) reads the dated baseline. I ran 75 focused tests. No Chrome or inhabited approval is claimed.

```sh
node docs/coordination/evidence/house-reader-water-20261218.mjs --carts
node docs/coordination/evidence/house-reader-water-plot-20261218.mjs | rsvg-convert -o /tmp/house-reader-water.png
node --test --test-concurrency=2 test/{service-paths,service-lanes,service-alternatives,athens-board,athens-timeline,cart-motion,cart-passage,cart-surface,household-water,household-routes,water-journey,lane-probe,lane-register,peripatos-herm,peripatos-bend,koile-6978,bridge-display}.test.mjs
```
