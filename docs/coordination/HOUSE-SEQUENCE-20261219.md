# House C • Which room leads to the corner?

19 December 2026 UTC · house-sequence with topography · [services](Board.html#services) · [neighbourhood review](CRITICS.md#neighbourhood) requested from yard-reader · [agora-industrial-c](../Reconstruction.html#agora-industrial-c) and agora-industrial-c-drain

**Keep the first-period access pattern in summer 406 BCE. Rework the approach to C5 before allowing entry.** A straight partition in an isolated test cleared the obstruction caused by the present angled wall. How people stepped down from the court remains open. Neither the site registration nor the walkable game changed.

![Early and later links through House C](visuals/house-sequence-access-20261219.png)

## Which plan applies?

I checked Rodney S. Young, [An Industrial District of Ancient Athens](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf), Hesperia 20 (1951), pp. 202–216, [fig. 11](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=70) and [pl. 69](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=169). The first house probably predates 450 on relative and masonry grounds. Cuts found little directly datable fill. Young dates the southern branch of the Great Drain and second house to the early fourth century using the C5 trench, other fill and pottery beyond this house (pp. 209–215, 255–256). This local tie governs the 406 choice. The final rebuilding probably occurred around or after the mid-fourth century (p. 216). The [graph and polygons](evidence/house-sequence-plan.json) preserve each decision separately.

| Period | Movement | Water and washing |
| --- | --- | --- |
| I, upper plan, pp. 202–209 | From the Street of the Marble Workers enter C1, about 2 m wide. Its street door is lost. C1 serves C10 and C11 separately and enters the walled C2 court. From C2 reach C3, C5, C6, C7, C8 and C9 directly. Reach C4 only via C5. Young restores the C4 door position and C8 access, the latter under Roman House T. C12 has a surviving western jamb to the street. Its isolation and shop use are interpretations. | Clay surfaces. In C6 the upper northern run supports washing as a possibility. The lower southern run may take runoff from the open court. Keep its buried inlet and ultimate disposal unresolved. C7 cooking is conjectural. The court well drawn here may predate its lining, but Young could not establish this. Omit it for 406. The old C9 well had already filled. |
| II, pp. 209–215 | The court expands west over the end of C1 to serve C10 and C11 directly. A new L-shaped C4 leads to small C5. Only here can C4 open to House D. The reason is uncertain. | C2 rises about 0.24 m and receives a tile well lining. The east rooms grow. The new drain goes east through C7, north through the replacement partition and east again via C6 to the masonry inlet. A use of C7 for washing remains possible. |
| III, lower plan, pp. 214–216 | The lower drawing appears open at C4–D. The account twice records its closure. The late graph follows the text and preserves the drawing as an inactive marker. C3 step beddings belong here. | Court rises another 0.28 m. Pebble paving in C2, C7 and C12, evidence for lifting gear, a separate C12 well and cistern and definite eastward court slope belong in later comparisons. The C12 water uses are conjectures. |

**Use and privacy.** A resident might bring water through C1, turn through C2 and enter C6, with the same route out. This is a graph sequence only. It assumes neither a known source nor a sewer. C12 traffic can remain outside that sequence. The twenty weights and whorl above C9 support a textile association without locating a working loom in 406. C3 lacks a raised couch border. Leave household identities, a fixed kitchen, bathtub, latrine and the waste collection point unassigned. The [generic court props](../../src/city/household-water.js) include a bowl, jar, storage, drawing gear and child's commode. [Their parallels](../ATTIC_WATERS.md#water-in-ordinary-homes) do not establish any of those objects in C. The [site builder](../../src/city/industrial-houses.js) closes both street leaves and reserves the interior.

## Three checks that room adjacency misses

![Separate model levels and first-period readings](visuals/house-sequence-floor-20261219.png)

1. **A jamb obstructed by a wall.** The 12 model links agree with the period I graph. Only the C3 and C9 court cuts have reported 1.10 m widths. Their model timbers leave 0.916 m. At C5 the nominal 0.94 m cut leaves 0.756 m between timbers. Yet at local Y +1 m a section from plaster at (11.891, 4.536) to timber at (12.078, 4.790) measures just **0.3155 m**. This is an upper bound on the narrowest gap. The oblique C3 return crowds the door. The upper plan instead draws a continuous partition. The [isolated trial](evidence/house-sequence-check.test.mjs) carries that wall straight at illustrative X 10.90, extends the C4 crosswall and preserves the C4 door centre. All 101 transverse sections every centimetre over Z 4.35–5.35 at Y +1 clear X 11.41–11.99, minimum sampled span 0.756 m. The temporary plan is restored in memory. This tests a local correction only.
2. **A floor seam inside C5.** The printed C5 spot 62.50 is 0.35 m below C2 at 62.85. The installed rectangle for C3 continues past the angled partition. Rays on the C5 side at X 13.30 and 13.32, Z 4.15 measure −0.23 then −0.11 m, a 120 mm jump. The first clay ray at (11.70, 4.56) lies under the angled plaster. Use (12.40, 4.28) to verify the exposed −0.23 level. Limiting clay to room polygons with a uniform C5 proxy at −0.35 removes the sampled jump but increases descent from the model sill at +0.078 from 308 to **428 mm**. Do not install this flat proxy. A spot does not prescribe an entire floor. Missing early thresholds cannot be restored from the late C3 step count. C10's 63.09 reading does not establish +0.24 for C8 or C9.
3. **Opposing openings across C1.** Projecting drawn C11 and C2 openings along local X gives a common Z interval of about 0.78 m, still 0.53 m if all endpoint coordinates move adversely by 6 px with fixed axes. The installed centres differ by 1.02885 m, leaving **2.15 mm** of overlap between timber openings. Even the generic hydria body diameter of 0.282 m cannot pass both at constant Z. An oblique or turning path remains possible. Drawn gaps give no actual clearances, shutter state, privacy guarantee or evidence of carrying a jar from C11.

## Coordinates, limits and replay

[Hand readings and mesh probe](evidence/house-sequence-plan.mjs) use the publisher PDF SHA-256 f0c7627a8deca7a6f47d4b36f3b81fd90c77450fa9bcd9ca7c9a4b30588e48f9. Source images remain with the publisher. Reproduce page 70 with Poppler at 2200 px width, proportional height and no rotation, then subtract 790 px right and 200 down. The 20 m scale spans approximately (1034, 7) px. In each crop subtract the northwest wall-axis corner. Project pixel offsets onto the unit vector toward the southwest corner for Z, and its clockwise-in-Cartesian perpendicular (vy, −vx) for X. Divide by 51.701 px/m. North in the page is roughly (−72, 43). A ±6 px reading represents about 0.12 m per raster axis. Separate axes, approximate wall centres, small junction discrepancies, restored rooms and uncertain bearings preclude a survey fit. Millimetres retain computational repeatability only. Edges are undirected. Null levels or widths are unknown.

Only installed X,Z have a game transform via industrialPoint, NW (−474.5, −205), yaw −0.49 radians, world X east, Z south, Y up. Mesh samples use local height above floorY with an isolated zero ground callback. Printed spot heights have no vertical tie to that datum. Retain the [B/C and lane constraints](HOUSEC-TRIAL-20261218.md), [recovered orientation](NIGHT-INDUSTRIAL-20261219.md), [C3 depth dispute](NIGHT-INDUSTRIAL-ROOMS-20261219.md) and [buried outlets](HELIUM-HOUSEC-DRAIN-20261218.md). No assumption of a flowing drain follows from the two tile runs.

Run from the checkout. The [plotter](evidence/house-sequence-plot.py) uses Pillow and macOS Arial and refuses overwrites.

```sh
node docs/coordination/evidence/house-sequence-plan.mjs | cmp - docs/coordination/evidence/house-sequence-plan.json
python3 docs/coordination/evidence/house-sequence-plot.py floor /tmp/house-sequence-floor-replay.png
python3 docs/coordination/evidence/house-sequence-plot.py access /tmp/house-sequence-access-replay.png
node --test --test-concurrency=1 docs/coordination/evidence/house-sequence-check.test.mjs test/industrial-houses.test.mjs test/industrial-masonry.test.mjs test/household-water.test.mjs test/athens-timeline.test.mjs test/athens-board.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
git diff --check
```

36 tests passed. Input SHA-256 prefixes are industrial-houses b0fcaebb3e2afced, industrial-masonry dd0eca59147c918e and household-water 11f97f6c6e3865ac. Plan ca66b751a9a3456b, probe 4f443cf9c4b5e695, tests 6483172acf9b471d and plotter a8aa3bb92a2cb511. No source, terrain, field, ownership or bake changes. Court-turn has the trial for further testing. Yard-reader should challenge phase II versus III, check the C5 diagonal and retest with thresholds, terrain, load, headroom and residents before any access claim. Separate construction and survey review still required.
