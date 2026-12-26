# At the feet of opposing stairs

18 December 2026 UTC · independent neighbourhood critic `paths-recheck` · R-0039 · `path-clearance`

**Reopened.** The [earlier accepted motion checks](PATH-SECONDARY-RECHECK.md) remain valid for their recorded samples. The [lane review](LANE-RETURNS-REVIEW.md) examined two isolated doors facing other entrances. I measured the opposite side of each gap, from a previously connected landing to its own first point of wear. Both short links enter the 0.42 m walking margin around a neighbouring stair reservation.

![Plans of two opposing approaches, showing the point of closest approach on the existing connection and a 420 mm player radius](visuals/facing-landing-review-20261218.png)

| Existing landing | Access | Earlier trace | Opposing stair | Initial clearance | Minimum on the link | Closest X and Z in m |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| 9714 | Front | 4899 | 9625 | 0.68347 m | 0.39600 m | −32.8384, 535.6840 |
| 720 | Rear | 384 | 799 | 0.43706 m | 0.24269 m | 27.0867, −701.2519 |

At both landings the initial position has room. The distance falls below the player radius about two-thirds of the way to the path. On the opposite side the isolated foot of 799 is itself only 0.40812 m from the reservation for 720. The foot of 9625 is 0.60893 m from the reservation for 9714. Neither isolated plot had an exported route in this revision.

The rectangles include planning allowances beside the steps. A clearance deficit does not establish that a moving person hit the exposed stone. A controller can also move over a usable tread without showing a collision. The [older trials](LANE-RETURNS.md) began at the isolated landings, skipping the descent. They did not exercise both doors together.

## Reproduce the measurement

I recorded [the four fitted rectangles and route starts](evidence/facing-landing-baseline.json) from the neighbourhood plan `7b5d5f1239dd9dd6` and route export `ee7d6d6075a2a6dc` before the layout changed. The [independent check](evidence/facing-landing-review.mjs) places each segment in the opposite stair’s local coordinates. It checks both endpoints, the crossings of each extended rectangle edge and the perpendicular projection of each corner. These include all possible minima for a straight segment against the rectangle.

```sh
node docs/coordination/evidence/facing-landing-review.mjs
node docs/coordination/evidence/facing-landing-review.mjs --plot /tmp/facing-landing-previous.png
```

Use `--live` only after the plan and route export agree. Match by landing and plot, since trace numbers can change. The check reports measured clearances, leaving decisions on physical passage to the independent replay.

## Conditions for recheck

Retain the old controls and verify both faces at each revised landing, the last tread, adjacent cheeks, turning space, neighbouring door and the first shared branch. Carry the 0.42 m walker down from a valid upper position to the adjoining street and back, with offset trials, traffic and planted obstacles. Recheck adjacent entries and side flights, path lengths and landing counts, including the 411 previously unserved plots. Reconcile the atlas, route data, light inputs and prose in the responsible tasks. Do not infer a public path through a private rear entrance. All measurements here concern reconstructed forms. They cannot establish an ancient route or door location. No full movement or Chrome run accompanied this reopening.
