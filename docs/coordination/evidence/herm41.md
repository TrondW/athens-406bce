# Kydathenaion sidewalk herm · 21 Dec 2026

Roads for topography, services trial A. Isolated six-cart controller experiment, citizens disabled. No movement of the fixture, change of archaeology or claim of visual acceptance. The proposed diff lives in herm41.patch.

The crowd separation of 1.75 m gave a 0.735 m radius walking cylinder. The rendering uses a 0.96 scale square roadside plinth with 0.28 m half width at yaw −1.85 rad. At (146.5, −226.2) the new walking box uses this same placement with 0.02 m extra on each side, giving half widths of 0.2888 m. The original crowd radius, generic pedestal rules for all other markers, camera pass-through and top limit remain unchanged. The lower bound drops from ground −0.50 to ground −1 m to cover the buried foot. The collision solver ignores the bottom 0.12 and top 0.20 m. Even after these allowances the guarded interval is 86.611–90.091 m.

|Transformed geometry|Vertices|Max absolute local X / Z, m|Y interval, m|
|---|---:|---:|---:|
|Plinth and shaft|672|0.268803 / 0.268801|86.878–89.144|
|Wreath|882|0.229409 / 0.183459|88.598–88.984|
|Streamed head|3,202|0.115719 / 0.134017|89.132–89.467|

The control reproduces every value in errands38 rows 1–5. The first four trial rows match exactly. Row five from lot-2399--1764 to lot-628--1895 starts at tick 84,144 in both cases. Repeat contacts drop from 36 to zero. The trial covers 484.79 m in 10,550 ticks with no spawning displacement or airborne frames. Worst sampled step is 0.0354 m and floor jump 0.1094 m. The minimum horizontal gap between the 0.42 m walking capsule and the padded box is 0.10376 m. A 0.50 m circle on identical centres would retain 0.02376 m at this marker. This last figure is geometric only. It does not certify a carrier walk or different cart timings later in the queue.

Run from the unchanged base with Node 25. herm41.py emits the proposal and herm41.mjs loads it in memory. The harness validates the atlas against the actual errands38 manifest because the earlier lane register uses an older atlas. It keeps the path hash guard, service queue, movement code and uninterrupted cart clock. It collects only five rows and never writes to the production census. For an integrated model use --installed instead of the generator and inspect stdout separately. The isolated tests exercise the recorded box in the real resolver at each face and corner with both radii and check both replay files against the original evidence.

```
node --max-old-space-size=8192 docs/coordination/evidence/herm41.mjs --control
node --max-old-space-size=8192 docs/coordination/evidence/herm41.mjs
node --test --test-concurrency=1 docs/coordination/evidence/herm41.test.mjs test/doorway-herm.test.mjs test/peripatos-herm.test.mjs test/household-census.test.mjs
```

All ten checks passed. Full integrated replay, matched live Chrome motion checks in both modes and independent neighbourhood review remain with the services owner. Archive herm41-control.json and herm41.json retain the original source hashes, mesh measurements, collider, closest point and rows.
