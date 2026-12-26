# Services · three largest control peaks · 21 Dec 2026

Replayed rows from [through60-control.jsonl](evidence/through60-control.jsonl) using the service55 hooks, original start tick and original controller. Earlier cart history is absent. Both endpoint support heights and the second endpoint position match exactly on all three. [Trace](evidence/site61.json) includes 29 ticks and 41 barycentric samples across the selected interval. The highest upward face is a geometry measurement before the normal test. Centre support uses the uncached wheel query. Pedestrian support adds ankle sampling. Smoothed feet moved only +40, −64 and +45 mm respectively.

|Trip · tick|Pedestrian Δ mm|Centre Δ mm|Highest face Δ mm|Face transition (mesh triangle index)|
|---|---:|---:|---:|---|
|232 · 1551|+244|+235|+35|Koile road 2803 under stair shoulder 26147/6 to stair top 26145|
|187 · 521|−233|−232|−41|Panathenaic curb 1511 to terrain under 1512/3 above road 431|
|209 · 5933|+205|+205|+6|Panathenaic road 7129 below curb 4642 to curb top 4641|

All missed strips have U values .66 to .76. Their up normals .5084, .7680, .7654 miss the .78 threshold. Only the latter two meet the prior .58 squared exception outside its existing spatial extent. Scope new trials to the affected strips. Check for moving the jump to the lower edge and new crossings in either direction before wider replays. No geometry, controller or policy changed. No field verdict or release.

Run from repository root with `node docs/coordination/evidence/site61.mjs` and compare stdout with the saved trace. [Plot](evidence/site61.py) reads the saved JSON. Household census and service paths passed 14 tests. Desk check verified 1482 posts and flagged unrelated relief for recheck. Services stays open for owner and independent review.
