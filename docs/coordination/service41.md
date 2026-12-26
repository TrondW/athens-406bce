# The curb under the seller return · 21 December 2026

Service41 for topography, 872c9b7 plus the [replay inputs](evidence/errands38/manifest.json). The [independent prefix](errands-reader38.md) localized two drops on return. I compared ray intersections with the actual walking sampler on the loaded scene. [Original](evidence/service41-baseline.jsonl) and [isolated bevel trial](evidence/service41-bevel.jsonl).

At row 17 tick 6,764, X −487.40764 Z −594.09223, a downward ray meets stone at 57.5409 m. The controller samples 57.3515 m. The normal Y component 0.7678 is below the ordinary 0.78 cutoff. The stone exists, but its bevel is absent from the support grid. The accepted road triangle below sits at 57.3481 m. The alternative returns 57.5496 m including the foot allowance. Row 23 repeats the same issue 147 ticks after turning. The [trial](evidence/service41-bevel.mjs) admits only upward shoulder faces on the curb mesh, excluding gutters and vertical faces, with squared normal Y at least 0.58. The UV convention comes from buildCurbWallRibbonGeometry and requires a regression check if changed.

The two other problems are distinct. Row 5 reaches the 0.735 m collision cylinder exactly one capsule radius away. Rows 15 and 17 graze the house centred at (−615.254, −493.108), also at 0.42 m. Neither is fixed by the bevel. The [private 24-row replay](evidence/service41-replay.py) changes only peak support metrics in rows 16, 17 and 23. Maximum jumps fall from 167 to 139, 211 to 182 and 211 to 161 mm. Twenty-one trips clear and three retain contact. All other recorded fields agree.

Run `node docs/coordination/evidence/service41.mjs --bevel` and omit the flag for control. Filter JSON lines starting with {"k". Run `python3 docs/coordination/evidence/service41-replay.py`. The temporary tree is automatically removed. With service41-loader.mjs preloaded via node --import all 46 tests across side-doors, tripods-ground, industrial-access and household-census passed. No production or field change. Check both directions on foot before adoption.

![Cross section](visuals/service41.png)
