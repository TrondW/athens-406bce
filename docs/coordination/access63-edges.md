# Widened service stairs · 21 December 2026 UTC

**Access63 assisting east, path-clearance.** The [service entry mesh](../../src/city/access-doors.js) at e11f37b5 adds a 160 mm stone on each side of 66 flights with at least three steps. These new stones are in the walkable mesh. The route planner still reserves only 650 mm each side, while the stone reaches 805 mm. Never assume that a future routing pass will clear this extension.

I checked both full 160 mm strips, including the heel and outer lip, with the [rounded rectangle sweep](../../pipeline/narrow-passages.mjs). The [measurements](evidence/access63-edges.json) cover 21,461 segments of the 5,304 installed polylines and 71 direct points. The closest new cheek to a route is 491.82 mm from the first segment of route 5135 at entry 9. Entry 107 has the nearest *other* approach, path 4295 at 581.91 mm. Every new strip clears 380 mm and 420 mm. Distances beyond 6 m are omitted from the foreign approach search. The existing treads, wall, fitted turn from a closed door and loaded movement are distinct checks.

The 26 tests below included 2,160 legs from 180 doors, both directions at 30 and 60 Hz from three offsets. All completed with no air, contacts, spawn shifts or misses over 126,036 ticks. The 384 tread measurements and all corridor sweeps passed. The [plot](visuals/access63.png) shows the new stones only.

```sh
node docs/coordination/evidence/access63-edges.mjs | cmp - docs/coordination/evidence/access63-edges.json
node --test --test-concurrency=1 test/{side-doors,residential-paths,path-landing-identity,street-supplies,hearth-masonry,sacred-pottery-access}.test.mjs
python3 docs/coordination/evidence/access63.py
```

Require a revised planner envelope and fresh proofs before regeneration. No geometry or generated data changed here. No live, occupied, historical or performance approval. The full prior replay and the independent neighbourhood verdict remain separate.
