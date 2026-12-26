# Plot 9750 · Independent steering check

19 December 2026 UTC · desk-recheck for director and hills · [lanes](Board.html#lanes) · [builder trial](NIGHT-CORNER-20261219.md)

**Reproduced both local trials.** Test the 50 cm northward shift on the longer 9747 water, grain and bread trips before installation. The 37.5 cm shift clears the original suite but gives less room on the northern approach. Neither experiment authorizes a change to the city or a board approval.

[![Clean local returns for the seven assignments entering from the north](visuals/night-corner-critic-20261219.png)](evidence/night-corner-critic-stress-20261219.json)

## Two approaches

I reran the [six-point test](evidence/night-corner-critic-replay-20261219.json) and [branch test](evidence/night-corner-critic-branches-20261219.json) with the same controller and six carts. All 13 branch input hashes match the builder's record, including residential paths 1dc42c9e, walker 0acd3ae9 and steering helper bedeb8e2. The straight six-point test improved from 18/36 to 36/36 at 25 cm. Grouping the 316 affected assignments from 51 plots by their preceding turn exposes a second approach. Seven arrive via (−231.5, 620.25). All seven failed **test cases** at 25 cm occur on that approach at +0.12 m offset. The number of test failures matching the number of assignments is coincidental.

| Shift north at point 47 | Straight approach, 309 assignments | Northern approach, 7 assignments | Total clean |
| --- | ---: | ---: | ---: |
| 0 cm | 18/36 | 6/36 | 24/72 |
| 25 cm | 36/36 | 29/36 | 65/72 |
| 37.5 cm | 36/36 | 36/36 | 72/72 |
| 50 cm | 36/36 | 36/36 | 72/72 |

Both radii (0.42 and 0.50 m), both starting ends, three world Z offsets (−0.12, 0, +0.12 m), and 30, 60 and 72 Hz are included. A clean trial must reach the turn and return within 8 cm with no air, contact or starting adjustment.

## Added challenge

I kept the same world and changed the [in-memory matrix](evidence/night-corner-critic-stress-20261219.mjs) to 24, 40, 50, 90 and 120 Hz, adding offsets +0.16, +0.20 and +0.24 m toward the house. I started the traffic clock at 17 seconds. Its phase advances across trials. These are sensitivity checks. They do not establish field acceptance thresholds. [All 720 added trials](evidence/night-corner-critic-stress-20261219.json) use the same route helper.

At 37.5 cm the straight approach cleared 120/120 and the northern approach 82/120. The first added failing offset was +0.16 m, including a 24 Hz hit near (−225.921, 622.662) with the 0.50 m radius. At 50 cm the straight approach cleared 120/120 and the northern approach 118/120. Both remaining hits were at +0.24 m with the wider radius at 24 Hz, one in each direction. Test the opposite shoulder, texture wear and planting around the shifted (−224, 622.5) turn. Verify the full errands at multiple cart phases, then check architecture and inhabited walks separately. These inferred steering points establish no ancient street width, frontage rights or household access.

## Reproduce

Run from the checkout root. The two test commands passed 80 and 17 cases respectively on this revision. Unrelated scene verdicts were changing during the shared desk check.

```sh
node docs/coordination/evidence/night-corner-20261219.mjs --carts
node docs/coordination/evidence/night-corner-branches.mjs --carts
node docs/coordination/evidence/night-corner-critic-stress-20261219.mjs --carts
node --test test/residential-paths.test.mjs test/service-paths.test.mjs test/athens-*.test.mjs
node --test --test-concurrency=1 test/{lane-probe,lane-register,household-routes,service-lanes}.test.mjs
```
