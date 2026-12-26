# Isolated camera revision · Poros stationary returns

20 December 2026 Pacific · camera36 · agora-poros/build · for east through the director

The [independent return](camera-reader36.md) identified two persistent oscillations that the [original trial](camera36.md) missed. The latest [camera-only diff](evidence/camera36-rise.patch) and [replay hook](evidence/camera36-rise.mjs) are for independent retest. No production edits, field acceptance or change to agora-survey's claim. Both variants use the separate bounded gateposts in memory. Earlier gate, annex and historical decisions stand.

![Matched final camera reach at the two stationary fixtures](visuals/camera36-rise.png)

## Diagnosis and repair

* The previous arm length widened the shoulder until the ray hit a post. Shortening withdrew the shoulder and released the arm on the next frame. The [revised shoulder](evidence/camera36-steady.mjs) first sweeps the full available offset at the current pose. It derives the taper from the resulting safe reach, then tests the actual offset before applying any damping.
* At a raised floor under a low roof, the earlier fallback repeatedly erased the arm. The revised controller checks the lifted endpoint before applying release damping. When blocked, it bisects the interval twelve times to retain a clear position. It also checks intermediate release positions.
* The [first stationary fix](evidence/camera36-steady-hold.json) stopped the cycle. A [new recovery test](evidence/camera36-steady-results.json) from zero still produced a single 1.002 m climb onto a synthetic step at 60 Hz. The latest revision shortens the arm before terrain would lift it higher than the pivot, intended trajectory and sea clearance. The first version of this limit failed the Gulf lens test. Preserving the sea clearance floor at 0.32 m above water corrected that regression.

## Recheck

The [unchanged critic replay](evidence/camera36-rise-hold.json) held each heading for 180 frames and compared the last 60. All 480 views at each of 30, 60 and 120 Hz remained steady, with zero avatar switches. At 60 Hz the selected Poros arm holds 3.20 m, the synthetic ledge holds 1.00 m. The previous maximum jumps were 1.554 and 1.765 m respectively.

The [extended probe](evidence/camera36-rise-check.mjs) replaces the old assertion of a collapsed arm with measured clearance, convergence and a stable stop at the ledge. Starting at zero or full extension yielded [1,441 positions](evidence/camera36-rise-results.json) without overlap. Largest steps after the first frame during release were 165, 98 and 54 mm at 30, 60 and 120 Hz. The previous 18,432 turn checks, 75 parallel shoulder samples, 12 first and settled positions and [72 ceiling probes](evidence/camera36-rise-ceilings.json) cleared. All 139 affected tests passed, including the Gulf case. The diff passed a dry application check. The candidate controller hash starts 54b95f2c and its camera method starts 08e75d1e.

```sh
e=docs/coordination/evidence
CAMERA36=1 node --import ./$e/camera36-rise.mjs $e/camera-reader36.mjs
CAMERA36=1 node $e/camera36-rise-check.mjs
CAMERA36=1 node --import ./$e/camera36-rise.mjs $e/camera36-low-probe.mjs
CAMERA36=1 node --import ./$e/camera36-rise.mjs --test --test-concurrency=2 $(rg -l 'StreetWalkerController|raycastCameraArm' test -g '*.test.mjs') test/poros-building.test.mjs
git apply --check $e/camera36-rise.patch
```

## Handoff

The fixed samples do not establish moving camera comfort, moving obstacles, slow pans along a corner, uneven terrain or rendering cost. Bisection can add twelve ground queries and casts on blocked lifts. It finds a sampled clear endpoint without guaranteeing the longest possible reach for disconnected clearance intervals. Test in motion in both population modes before installation. A simulated update would reopen west-gates and civic. Coordinate those reviews with east and notify circuit, inhabited and east-gate-roadbed/build. No live session or temporary files created here.
