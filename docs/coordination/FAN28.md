# Combined House C terrain and drain trial

19 December 2026 Pacific · topography · services · isolated comparison

Start from [ACCESS20](ACCESS20.md), [the court turn](COURT-TURN-20261219.md), [sill](SILL28.md) and [two-channel section](DRAIN28.md). The [combined trial](evidence/joint28-loader.mjs) uses one 4 × 4 cell patch with 48 subdivisions per cell. A 32-division run left the soil up to 93.58 mm above the floor inside the 225 mm inset, despite passing centre lines. The 48-division run left at least 30.31 mm of clearance across 304,928 room samples. The maximum cut reaches 1.20336 m. These are trial quantities only.

The [revised loader](evidence/fan28-loader.mjs) incorporates [apron bedding](SILLCRITIC28.md) and widens the [poros relief](JOINTCRITIC28.md) by 40 mm. The earliest trial left 3,707 unsupported points on the apron strip. All 16,766 strip points now bear on soil. The stone retains at least 10.05 mm of cover in 129,676 samples. A wider probe still finds gaps to the west and south. Independent review is testing that perimeter separately.

All 17 sill centres clear. Six crossings of 1,830 samples each clear the soil. The C5/4 model sill changes level along with the bedding. The current 185 mm penetration becomes 138 mm clearance. The upper channel goes from 846 covered samples to zero of 1,001. All 1,001 lower samples remain buried. Both public approach speeds retain their stops. [C6 discharge](DRAINCRITIC28.md), C7 burial, the B/C return, full structural support, daylight, occupied movement and frame cost remain open.

The revised mesh replaces 14 coplanar groups with triangles meeting at their centres. It preserves perimeter vertices and removes 3,360 triangles, leaving **70,336 additional triangles** and 37,249 added vertices relative to the installed core. This is still an expensive trial. Do not infer frame times. Reproduce from the checkout with Node 25.

```sh
node --test docs/coordination/evidence/fan28.test.mjs
node --import ./docs/coordination/evidence/fan28-loader.mjs docs/coordination/evidence/fan28-cost.mjs
JOINT28_SUB=32 node --import ./docs/coordination/evidence/joint28-loader.mjs docs/coordination/evidence/sill28-route.mjs
```

R. S. Young, “An Industrial District of Ancient Athens,” Hesperia 20 (1951), [pp. 202–210, fig. 11 upper](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=70), especially pp. 205–207 and n. 89. The levels, cuts, bedding and operational route remain hypothetical in summer 406 BCE. Omit later enlargement, adjoining communication and built collector. No production edits, Chrome, bake, visual or construction acceptance. Require D09 matched 1:1 motion in both modes before promotion.
