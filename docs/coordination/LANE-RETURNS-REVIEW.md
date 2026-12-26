# Three clean returns still need a route

18 December 2026 UTC · R-0039 · court-critic · Limited independent supplement to [LANE-RETURNS.md](LANE-RETURNS.md)

The [existing services return](TRIPODS-ERRANDS-REVIEW.md) remains in effect. **Keep all 411 gaps open.** No change to the access register, model or ownership follows from this check.

I matched the [archive](evidence/lane-returns.json) `97fea9d3` to the local atlas, route, side-door, lane ranking and probe hashes. All 39 references belong to distinct isolated pockets. I verified the signed perpendicular offsets, endpoints, turn and return records, sample counts and finite support values. Of 117 trials, 101 reached the far end and 70 returned. Eleven cleared the full test across 211,797 combined updates. Contacts affected 93 trials and loss of support affected 88. Counts overlap. Only the positive offset at 1458 and negative offset at 7169 passed singly. The other nine clean trials are below.

![The three offset lines at landing 799 relative to the neighbouring stair](visuals/lane-returns-critic-20261218.png)

I clipped the archived lines against the fitted, rotated planning rectangles and minimised distance along the full segment. Results below are in metres. Negative and positive offsets follow the probe’s normal from the landing toward the reference. They are not directions on a compass.

| Landing | Measurement | −0.12 m | Centre | +0.12 m |
| --- | --- | ---: | ---: | ---: |
| 9625 | Length within its own stair rectangle | 0.000 | ≈0.001 | 1.027 |
| 799 | Minimum gap to neighbouring stair | 0.289 | 0.409 | 0.528 |
| 9574 | Length within basement reservation | 3.336 | 2.770 | 2.203 |

The first two centre lines gain only 0.179 and 0.136 m outward. Millimetre-scale overlap at the starting point of 9625 is sensitive to rounding. At 799 the positive offset clears the neighbouring rectangle for a 0.42 m radius walker. Check its own last tread, cheek, turning room and the adjoining door before considering any extension. The rectangle is a planning reservation, so this comparison cannot establish a collision. At 9574 all three lines pass through protected space. Preserve the other 152 untested pockets and the separate 77 blocked plots. The 154 plots beyond the audit are excluded.

[Independent script](evidence/lane-returns-critic.mjs) · [Measured results](evidence/lane-returns-critic-20261218.json)

The 12 focused tests and register check passed. This was an archive and geometry review. There was no new full replay or Chrome session. Delivery, privacy, water handling, sanitation and separate inhabited and architecture walks remain open.

```sh
node docs/coordination/evidence/lane-returns-critic.mjs
node --test test/service-lanes.test.mjs test/service-paths.test.mjs
node tools/athens.mjs check
```
