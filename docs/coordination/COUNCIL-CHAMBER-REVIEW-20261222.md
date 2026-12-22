# Bench row ends and the council chamber (D31), 22 December 2026

Independent critic. Working tree: `council-chamber.js` 27666d2e05f5, `kolonos-benches.js` 864513194903, `collision_world.js` c2370635aac5.

| Point | Verdict |
|---|---|
| 1. Bench row ends | **PASS** |
| 2a. Chamber measurements and exclusions | **PASS** |
| 2b. Chamber labels | **RETURN** (minor) |
| 2c. Chamber appearance | **RETURN** |
| 2d. Chamber walking | **RETURN** (serious) |

## 1. Bench row ends: PASS
- Nine standing views (one other fell inside the Stoa and was discarded). The bank meets each tread. No dark earth face, overhang or see-through gap.
- Real walking across both ends and along rows 1 and 3 from outside: every trial got through; largest step in a frame 0.21 m.
- Minor, not blocking: a thin dark seam crosses the earth at each tread where `strip` meets the bank (s=0 and 38.5). The bank has a faceted sawtooth profile, and each block end shows as a stone triangle.

## 2a. Measurements and exclusions: PASS (model / pl. VIII)
- Columns apart 6.04 / 6.04. To end walls 7.08 / 7.04. To side walls 2.29 / 2.30.
- Inner plan 15.60 x 20.20 / 15.62 x 20.12. Wall 0.65 / 0.64.
- Door centres 6.56 east of the axis / about 6.7 (scaled), in the end walls of the 2.22 m east passage (p. 150). Clear width 2.04.
- 535 places on three sides facing east. Straight timber rows suit p. 150.
- No curved marble seats, south porch, propylon or paintings. Nothing later than 406 seen.

## 2b. Labels: RETURN (minor)
- D31.4 says "Thompson allowed twelve rows of about 0.62 m for just over 500". On p. 151 that is his **later-period** curved marble plan (pl. VIII), not the timber seats of 406.
- D31.2 lists "foundations for a passage ... and for the walls that held the wings" as recorded. What is recorded is an inner bedding and interior foundations (pp. 145-146). Their use is Thompson's inference (p. 148).
- D31.4 omits the stepped form of the wing walls and their caps, both ours.
- Altar, rail, platform, column order and row rise are correctly marked conjectural. The simplified wall and floor are stated.

## 2c. Appearance: RETURN
1. **Every wing-wall cap floats 4 cm.** In `chamberMeshes` the wall body tops out at `w.h-.12` but the cap's underside is `w.h-.08`. A shadowed slot shows under each of the 18 caps, plainly from both doors and the passage.
2. Full-height warm light strips stand in corners of the chamber with no window that would cast them. Probably a shadow leak; I did not prove the cause.

Otherwise: ceiling closed, no ground or plants inside, treads and benches sit, capitals meet the beams.

## 2d. Walking: RETURN
Real `W`-key walking in the live page. Both doors, the gate, floor, both corner stairs, the top row and the way back work. Columns block. But:

| Trial (hall x,z) | Result |
|---|---|
| Rail, (6.8,1.7) heading west | Walks through to x = -0.05 |
| Rail at z = -1.7 heading east | Walks through |
| Benches, west / south / north | Walks through every row to the top |
| Altar, table | Walks through both |

**Cause.** `collision_world.js` sets `gy = heightAt(centre)` = 58.50, but `buildCouncilHall` lifts the floor to 59.46. All chamber colliders sit **0.96 m low**, so bench tops (+0.42), rail (+0.94), altar (+0.80) and table (+0.72) are under the walker's feet and are skipped. Low wing-wall segments are affected too. Columns and tall walls still block only because they are tall.

`test/council.test.mjs` passes because it only asserts that the route is **not** blocked.

**Retest.** Put the colliders on the hall's real floor. Add assertions that rail, benches, altar and table stop a walker. Then rerun both stairs and the top row, since solid benches may narrow them.

## Checks
- `council.test.mjs` and `kolonos-benches.test.mjs`: 17/17.
- Views: both doors outside and in, floor, top row, a north and a south corner aisle, rail, columns, ceiling, wings.

## Not verified
- Other hours, frame rate, the full suite, jumping as a way past the colliders (moot while they are not hit).
- Pls. VI-VII were seen only as thumbnails; Agora XIV pp. 31-34 and the ancient authors were not reread.
- The older council house. No timeline post or board verdict, since the brief allows only this file.

## Recheck of the returned points, 22 December 2026

Tree: `council-chamber.js` da4a831b8c19, `collision_world.js` b714e1635582, `gl-irradiance.js` 24c6dad970a6 (key `athens-gi-7`, loaded after the late edit).

| Point | Verdict |
|---|---|
| 1. Labels (D31) | **PASS**, one small omission |
| 2. Wing-wall caps | **PASS** |
| 3. Corner light strips | **PASS** |
| 4. Collision | **RETURN**: walking along the rows. The rest passes |

**1. Labels.** The twelve rows are now given to the later marble phase, and the passage and seat ends to Thompson's inference (p. 148). Page correction: you are right, the twelve rows are on **p. 160**. My "p. 151" above was wrong. Still missing from D31.4: the stepped wing walls and caps are ours.

**2. Caps.** The body top now equals the cap underside (`w.h-.08`). No slot in the views from the south door side.

**3. Light.** The full-height strips are gone from all four corners, the wall tops and the floor. Thresholds show no lighting seam. From outside, both door views differ from the earlier captures by 1-4 grey levels in 255 (mean). Four other outside views look normal. One tiny jagged sunlit sliver remains high in the north-east corner, apparently a shadow-map leak (not proven).

**4. Collision.** Real `W`-key walking:
- Pass: rail both ways (also with jumps), altar, table, first benches west, south and north, wing walls at five places on the south and two on the north, both corner stairs up and down, the top row, both doors in and out, gate and platform.
- Columns block. Jumping still clears a bench, which I do not count against it.
- **Fail: the walker sticks on several treads.** From (-7.08,3.02) heading east, and along row 2, it did not move at all. Along row 7 it stopped after 2 m.
- Cause: the bench one row down has its top at exactly `feet + 0.20`, the skip limit in `resolveCapsule`. Floating-point rounding (about 1e-8 m) then decides whether it blocks.
- Sweep with the live floor sampler and collision code, share of each tread line that is free: rows 3 and 9 fully; rows 5 and 6 nearly; row 1 8-34%; row 2 0-18%; rows 4, 7 and 8 0%. So D31.4's "a visitor can walk between them" does not hold.
- Suggested fix: bench collider top `b.y+c.seat-.01`. Add a test that walks along every row, on west and wings, with the sampled floor height. Retest the stairs.

**Checks.** `council.test.mjs` 14/14. It does not cover walking along a row.

**Not verified.** Other hours, frame rate, full suite, WebGPU, the light field away from this hall, before-and-after comparison of the other outside views, Agora XIV. Wing caps on the north side were not viewed from the north door side.
