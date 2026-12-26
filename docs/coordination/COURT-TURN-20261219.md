# House C, from the court to the corner room

19 December 2026 UTC · court-turn for topography · [services](Board.html#services) · [neighbourhood](CRITICS.md#neighbourhood) and [construction](CRITICS.md#construction) review pending

## A second obstruction behind the first

The [House C circulation study](evidence/house-sequence-check.test.mjs) detects a narrow court entry and a clay seam inside C5. Even if both are removed, **the installed terrain covers the next doorway**. At local X 15.09, Z 1.86 the restored C5 to C4 sill stands at +0.078 m. Terrain stands at +0.26305 m in the same frame. It covers the stone by 94–276 mm over 71 points from X 14.74 to 15.44 every centimetre, with a 185 mm difference at centre. The 3 × 3 grid at Z 1.58, 1.86 and 2.14 m gives 74–296 mm of cover. Ground also protrudes 180 and 66 mm above the clay either side of the 120 mm seam at X 13.30 and 13.32, Z 4.15. A bare building and a walk in the installed city yield different answers.

![Local terrain and stone section](visuals/court-turn-section-20261219.png)

The [probe](evidence/court-turn-grade.mjs) casts through the fitted clay and stone and compares the terrain triangles from `writeCorePoint` against `industrialSurface` within 0.01 mm. The renderer cuts the corners of 4.6875 m cells with a taper at the boundary of the plot. A shallow cut leaves the uphill rooms buried. Local Y is relative to 74.55025 m in the game. No surveyed ancient level is tied to that height. The [separate drain investigation](HELIUM-HOUSEC-DRAIN-20261218.md) identifies a related issue at the eastern outlet. The current check uses newer terrain source files, listed by hash in the JSON output.

```sh
node docs/coordination/evidence/court-turn-grade.mjs > /tmp/court-turn-grade.json
python3 docs/coordination/evidence/court-turn-grade.py /tmp/grade-unique.png < /tmp/court-turn-grade.json
```

The [plotter](evidence/court-turn-grade.py) uses Pillow and macOS Arial. The next comparison isolates the room surfaces under the unchanged roof. Keep the external fit, C6 channels, street closures, live and inhabited checks open.

## Trial for a private household route

**The room geometry admits a 600 mm test body in either direction. Keep this trial off the installed city.** The terrain covers 1,381 of 1,830 points on its centreline, including the second threshold, and the closed house still rejects the player. A smaller collision radius or an added western entrance would evade the question.

![Private route and court step test](visuals/court-turn-trial-20261219.png)

### What the drawing requires

[Young 1951, pp. 203–207 and fig. 11 upper](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=69) places C5 directly off C2 and C4 only off C5. The C4 doorway position is restored. Neither opening has the measured 1.10 m width of the C3 and C9 doors. The earthen court may have drained east through C6. Missing stone thresholds could have stopped rain. The documented step beddings are in **C3 in the third period**. There is no identified first-period C5 stair, door height, C4 floor spot or dedicated function here. The clay and the 450 mm stone bases follow pp. 207–208. Keep later paving, enlargement, inlet and C4 connection to House D excluded. Young PDF checked locally, SHA-256 `f0c7627a8deca7a6` prefix. No source raster is included.

The [house-sequence reading](evidence/house-sequence-plan.json) gives X 10.674–10.854 for the early C3 east partition, with roughly 120 mm reading uncertainty per coordinate. This places it well west of the installed kink at X 13.31. The [room-axis check](NIGHT-INDUSTRIAL-ROOMS-20261219.md) suggests a C3 depth near 6.60 m. Young's text assigns 6.60 m to east–west and 4.45 m to north–south. **This local trial leaves the conflict open.** At X 9 the installed shell still gives 5.16 m clear depth. The trial uses about 4.60 m clear across the middle of C3 and a court-front Z of 4.95 m instead of the reading near 6.46 m. This is a test of lateral fit only. Keep C3 and C9, the court taper, party walls, heights and true registration with the houses and survey owners.

### Exact changes in the isolated builder

| Component | Installed | Trial in metres, local X and Z |
| --- | --- | --- |
| C3 east axis | Ends via (13.31, 3.22) to (10.96, 4.95) | One line from (10.70, −0.7811) to (10.85, 4.95), C4 crosswall extended to (10.769125, 1.86). Widths unchanged. |
| C5 entry | Centre (11.70, 4.95), cut 0.94, jamb gap 0.756, pinch ≤0.31545 | Same centre, cut and gap. A 0.604 deep sill at +0.078 maintains a 0.09682 rise above the fitted court at centre. |
| First descent | 0.308 from sill to misplaced C3 clay, then a 0.120 rise inside C5 | Clip C3 clay to new partition. Give C5 one level at −0.350. Two intermediate treads, 0.940 wide by 0.320 deep, span Z 4.648–4.328 and 4.328–4.008 at −0.06467 and −0.20733. Three nominal drops of 0.14267. |
| C4 entry | Centre (15.09, 1.86), cut 0.90, jamb gap 0.716, sill +0.078 | Centre, cut and gap retained. Assume equal C4 and C5 floors, sill −0.272, clear height 1.94. The rear room has no public connection. |

Using 62.50 minus 62.85 on the upper plan as a flat C5 proxy is a strong assumption. The spot difference alone would worsen the drop to **428 mm**. Sharing it between three levels is an invented access detail. Keeping C4 at the installed −0.110 would make the new internal sill 162 mm *below* that floor and leave the old 188 mm rise on the other side of the old sill. Revisit the whole level sequence together.

The corner clay bed reaches −0.760 and the two partition toes −0.780. C4 and C5 share a recessed seat at −0.532 under the inner sill. The court-side seat reaches −0.350 and the approach clay deepens over the narrow strip up to Z 6.70. The C3 side of the adjoining base shows 190 mm and the C4/C5 divider shows 170 mm above the respective floors. The same C3 base shows **310 mm on the lower side**, beyond the reported general 150–200 mm range. The court retaining face is taller again. These level changes need construction review. Tests check bearing points on the new support surfaces, with the existing embedded header ends and overlapping wall returns. They cannot establish ancient bonding or certify structural capacity.

### Movement, grade and adverse cases

From (11.70, 6.25) take the 9.14 m line through (11.70, 3.30) and (15.09, 3.30) to (15.09, 0.50), then reverse. The [replay](evidence/court-turn-replay.mjs) encloses each wall, frame and roof triangle in a bounding box and tests the entire straight leg at the minimum floor through maximum floor plus 1.72 m. The resulting clearance is conservative. A timber jamb sets each doorway minimum. The 600 mm circular envelope is an illustrative resident or load test, with no claim to ancient body dimensions.

| Lateral shift on both door axes | Margin at C5 for 600 mm | Margin at C4 for 600 mm |
| --- | ---: | ---: |
| Centred | 78 mm | 58 mm |
| ±40 mm | 38 mm | 18 mm |
| ±60 mm | 18 mm | −2 mm |
| ±100 mm | −22 mm | −42 mm |

Six directed floor sweeps at centre and ±40 mm each find 1,830 clay or stone tops at intervals of at most 5 mm. The largest sampled change is 141.67 mm across bevelled steps. Intersecting both opposing faces at each bearing gives 120 checks of post feet and heads, 261 of thresholds and treads on clay, and 135 of mudbrick on stone. A 50 mm grid across the corner footprint samples terrain between −0.674 and +0.836 m. The bed reaches the low ground, but the **high ground emerges through it**. The route peaks at 719 mm of cover centrally and 730 mm on the +40 mm line. The proposed C4 sill is 535 mm under terrain at centre. Reconcile the terrace and the lane before adoption. A cut through a wall or a trench across a pan could compound the problem.

The [player](../../src/core/walker_controller.js) requires 840 mm diameter, exceeding the openings by 84 and 124 mm. All four waypoints hit unchanged private blockers in `resolveCapsule`. C1 and C12 retain closed street leaves. C clay has no production walkable flag. No gameplay, carried-object animation, turning inertia, occupied passing, illumination, performance or matched Chrome evidence is claimed.

### Reproduction and review

Run from the checkout with Node 25.1.0. The [loader](evidence/court-turn-loader.mjs) verifies the installed house hash and reconstructs the [patch](evidence/court-turn-houses.patch) in memory. Run the paired replay without a command-line loader so the installed side remains available. The [plotter](evidence/court-turn-plot.py) accepts a fresh file name.

```sh
git apply --check docs/coordination/evidence/court-turn-houses.patch
node docs/coordination/evidence/court-turn-replay.mjs > /tmp/court-turn-replay.json
python3 docs/coordination/evidence/court-turn-plot.py /tmp/court-turn-unique.png < /tmp/court-turn-replay.json
node --import ./docs/coordination/evidence/court-turn-loader.mjs --test --test-concurrency=1 test/industrial-*.test.mjs
node --import ./docs/coordination/evidence/court-turn-loader.mjs docs/coordination/evidence/fabric-reader-retest.mjs
node --test --test-concurrency=1 test/athens-board.test.mjs test/athens-timeline.test.mjs test/industrial-*.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
git diff --check
```

All 14 trial tests and 33 installed checks passed. The additional C6 probes returned zero crossings on 216 paths, 810 clay contacts and the **same terrain conflict at X 13.328 m** on the upper run. Shell, plot blockers, House D, tile roof, C6 clay pans, their bodies and poros bedding remain unchanged. The loader preserves the C6 random stream after the revised partitions. Installed house `b0fcaebb3e2afced`, masonry `dd0eca59147c918e`, trial house `facb4b0042a23b62`, patch `77f3fe6a5bcae733`, loader `cdb00aca7c1809b0`, paired probe `4474f5a1e414674d`. The JSON includes complete input hashes. No shared build source, terrain, field queue, census, atlas or bake changed.

Submitted via topography for **yard-reader** to challenge the shifted turns and hidden ground, then for agora-survey and independent construction review of C3, both sill seats and the coupled elevation problem. Retest both walks in the registered city with an agreed household body and closed public doors before any use claim.
