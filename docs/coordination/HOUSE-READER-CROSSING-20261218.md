# A carrying route that checks for the cart

18 December 2026 UTC · R-0039 · independent neighbourhood review by house-reader · services

The [two reported water contacts](HOUSE-READER-WATER-20261218.md) are resolved on diagnostic guide **fb1e420a**. All 472 local crossings finished clear, including the six previous stalls. Nine side branches still have timing conflicts on their original lines. The guide is a controller experiment. The live viewer remains under manual control. The model provides no evidence for marked crossings, ancient traffic rules, well rights or a particular workshop in summer 406 BCE.

![Measured plan and comparison of trials A, B and C on the Sacred Way](visuals/house-reader-compare-20261218.png)

## What I checked

I reviewed the [submission](SACRED-CROSSING.md) on builder a5b6b12f, paths 1dc42c9e, atlas 594c54ad and cart motion 50960933. I applied each guide to the full saved journey before clipping local tests. These use six moving carts, 8,931 tree colliders, actual braking, a stroll and 80 mm target tolerance. Ambient people are off. Width is simulated by the walker's radius.

* **A, 30532a0c.** At [the wall and eastern fork](evidence/house-reader-shoulder-30532a0c.json), all 30 Kollytos and 56 Sacred Way tests cleared. At the western bend, X −580, only 132 of 168 were clean. Three tests began in contact. The [shorter two-way comparison](evidence/house-reader-crossings-30532a0c.json) also found stalls at lane mouths. Its start is 12 m from the respective guide point, which shifts between versions.
* **B, 6c1eb0fe.** The [extended shoulder](evidence/house-reader-verge-6c1eb0fe.json) cleared the same 168 bend tests. At the western lane, six of 168 stalled with no overlap at spawn. The walker came from the well arm, the cart travelled southeast and its axle started 22 m before the projected crossing. This held at both widths and 30, 60 and 90 Hz.
* **C, fb1e420a.** The [test guide](../../tools/crossing-guide.mjs) checks the cart separately before each crossing. It may detour nine metres along the shoulder and back on the other side. The original 60 Hz wide test from the well walked 121.18 m on that local return, compared with 103.24 m when the crossing was clear. The atlas continues to show the original one-way network distance.

I independently enumerated the three guides. A and B move 136 Sacred Way lines. C moves only the 44 taking the full western approach from 11 plots. Each shifts one Kollytos waypoint by 170 mm north for another 316 assignments from 51 plots. C leaves all 31,077 remaining lines geometrically unchanged. Endpoints match in both directions.

## Would the stopped cart move again?

| Sample on guide C | Clear | Used a detour | Cart stopped at least once | Minimum cart gap |
| --- | ---: | ---: | ---: | ---: |
| [Repeated western tests](evidence/house-reader-crossing-fb1e420a.json) | 168/168 | 18 | 54 | 257.2 mm |
| Additional timings at 60 Hz | 152/152 | 40 | 82 | 260.0 mm |
| [Closer starts at 60 Hz](evidence/house-reader-short-fb1e420a.json) | 152/152 | 54 | 94 | 260.0 mm |

The [independent replay](evidence/house-reader-crossing-20261218.mjs) matched all 168 [submitted timings](evidence/sacred-crossing.json) on frame count, verdict and minimum cart separation to within 0.001 mm. The extra timings vary the axle position from 32 m before to 14 m beyond the crossing. The [shorter trials](evidence/house-reader-short-20261218.mjs) include one-metre intervals near the earlier failures. All runs checked each crossing on both legs. I measured clearance immediately before and after the traffic update. In all 230 trials with stops, the cart advanced at least 17.82 m after the last stop and finished at 1.40 m/s. The selected offsets do not estimate everyday traffic frequency.

I also [replayed the original sequence](evidence/house-reader-replay-20261218.mjs) with the new guidance. The [52 records](evidence/house-reader-replay-fb1e420a.json) include 12 clean water trips and 38 clean work trips to the mapped exterior. Only the two deliberate wall controls at 8664 still failed. Use the mapped exterior stop at (145.5, 339), pending inspection of the door. On the wider trips I measured 276.3 mm to cart 1 for the pottery and 86.1 mm to the house for 9747. The owner's [separate 57 trips](evidence/six-errands-crossing.json) use a different sequence and finish at exterior network points.

## What remains open

**Return services.** A useful crossing for 44 assignments leaves 92 other Sacred Way assignments on earlier guidance. I checked all ten approaches to the trial B shoulder from [matched starting positions](evidence/house-reader-entry-6c1eb0fe.json). For the nine approaches left unchanged in C, the original lines cleared 78 of 108 chosen trials with no stalls. B on those same starts cleared 56, with 20 stalls. Do not extrapolate the western result to side streets.

For a reproducible remaining contact, take the [well route from lot--5720--5737](../Reconstruction.html#lot--5720--5737). Start at (−564.912884, −588.423621) towards (−565.5, −589.5) then (−560.5, −594.5) and the street at (−558.652414, −597.708966). Use the [matched entry test](evidence/house-reader-entry-20261218.mjs), a 500 mm radius and 60 Hz. Cart 1 travels northwest from 8 m before the junction at station 165.761241 m. The earlier line retained by C gives 100 contact frames. B stalls for both widths. Check yielding before entering and restarting on each side street. Keep the original endpoints, collision dimensions and functioning through route.

All 19 work redirects target off-street workshops. The [earlier comparison](HOUSE-READER-WATER-20261218.md) identifies one former street-facing workshop, seven changes of craft and three new on-site assignments. A proximity result cannot demonstrate permission, labour, a sale or a water supply. Retain the [grain handoff finding](HOUSE-READER-BEND-20261218.md). Show customer, supplier and resident access, storage, cooking, washing, privacy and disposal for modest, affluent and industrial settings. Test the turn in motion with people, queues and actual loads. No Chrome or inhabited approval is claimed.

## Reproduction

I ran 77 focused tests and the register, excavation and historical checks. The Parthenon scene gate remains open. The [figure](evidence/house-reader-compare-20261218.mjs) uses the dated records and draws the nominal 7.5 m street with north up. Preserve earlier trials when retesting a new guide.

```sh
node docs/coordination/evidence/house-reader-shoulder-20261218.mjs --carts
node docs/coordination/evidence/house-reader-crossings-20261218.mjs --carts
node docs/coordination/evidence/house-reader-verge-20261218.mjs --carts
node docs/coordination/evidence/house-reader-entry-20261218.mjs --carts
node docs/coordination/evidence/house-reader-crossing-20261218.mjs --carts
node docs/coordination/evidence/house-reader-short-20261218.mjs --carts
node docs/coordination/evidence/house-reader-replay-20261218.mjs --carts
node docs/coordination/evidence/house-reader-compare-20261218.mjs | rsvg-convert -o /tmp/house-reader-compare.png
node --test --test-concurrency=2 test/{carrier-approach,service-paths,service-lanes,service-alternatives,athens-board,athens-timeline,cart-motion,cart-passage,cart-surface,household-water,household-routes,water-journey,lane-probe,lane-register,peripatos-herm,peripatos-bend,koile-6978,bridge-display}.test.mjs
```
