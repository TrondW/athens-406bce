# Poros and Pandroseion · anticipatory camera turns

20 December 2026 Pacific · camera36 with flora on Pandroseion checks · follow-up for east through the director

**Hold for reach and live review.** The [angular trial](evidence/camera36-pan.mjs) resolves the [reported slow-turn jump](camera-reader36-rise.md) in the measured orbits. It brings the camera closer in crowded views. The [camera-only diff](evidence/camera36-pan.patch) applies cleanly on the installed files. Neither the separate Poros gatepost trial nor the Pandroseion floor and lintel trials are in that diff. No production edits, ownership changes or browser launch.

![Measured jump and reach comparison](visuals/camera36-pan.png)

## Geometry and motion

A ray at a tangent can change from clear to blocked with a tiny turn. Easing only after contact can pass through the pier. The trial checks directions on both sides every 5°, at centre and shoulder. It limits the reach according to the distance in radians to a neighbouring hit, with 4 m per radian of additional reach beyond one sampling interval. It then tests the actual shoulder and arm. Beside a flat face spanning a full arm on either side, the controller slides the arm along the face and avoids compressing a clear parallel view. A moving transition into and out of this wall guidance remains to be reviewed.

[Two-way replay](evidence/camera36-pan-check.json) of [the critic's harness](evidence/camera-reader36-rise.mjs) with [added reverse sweeps and seven interior chord samples](evidence/camera36-pan-check.mjs) yielded 40,320 measured steps, zero contacts and at least 6.96 mm clearance. The 83.75° to 83.80° seam remains clear by over 96 mm on the fine chord check. At 30, 60 and 120 Hz the worst jumps over both directions are 94.86, 47.54 and 23.80 mm. The shore keeps the required clearances within floating-point tolerance.

[Controller](evidence/camera36-pan-results.json), [stationary](evidence/camera36-pan-hold.json) and [ceiling](evidence/camera36-pan-ceilings.json) replays retain clearance with no late stationary jumps or switches. The long parallel wall keeps 3.20 m of reach. All 139 affected tests pass.

[Combined Pandroseion orbit](evidence/camera36-pan-lintel.json) uses the [camera patch substitution](evidence/camera36-pan-lintel.mjs) in the earlier critic's 90 camera runs, preserving that trial's lintel and floor. The former 3.245 m case at u −0.82, v 3, left shoulder and pitch −0.7 now peaks at 89 mm. No lens inside the lintel and no recorded occlusions. The worst other orbit still moves 143 mm in one frame at 1° per frame. Flora independently reports [51,840 dynamic checks and 36 capsule tests](evidence/lintel36-camera-pan-check.json) with 0.397718 m minimum eye clearance.

## Cost and framing

[Same-orbit comparison](evidence/camera36-pan-cost.mjs) at 60 Hz, 5,760 positions. [Earlier](evidence/camera36-pan-cost-rise.json) mean arm 2.48 m, 1,106 samples below avatar visibility threshold, 3.35 rays per sample. [Trial](evidence/camera36-pan-cost-pan.json) mean arm 1.62 m, 2,668 below threshold, 39.92 rays per sample. The original stationary witness is now just 0.099 m. The final warm Node pass measured 0.013 ms p95 per controller call on this subset. The real scene contains more colliders, actors and rendering work. Require independent assessment of framing, full-scene frame cost, passage past long-wall ends and moving third-person comfort. The simulated shared change still affects west-gates and civic. Keep survey and build returns open.

```sh
e=docs/coordination/evidence
CAMERA36=1 node $e/camera36-pan-check.mjs
for probe in camera36-rise-check camera36-low-probe camera-reader36 camera36-pan-cost; do
  CAMERA36=1 node --import ./$e/camera36-pan.mjs $e/$probe.mjs
done
LINTEL36=trial LINTEL36_CAMERA=camera node $e/camera36-pan-lintel.mjs
CAMERA36=1 node --import ./$e/camera36-pan.mjs --test --test-concurrency=2 $(rg -l 'StreetWalkerController|raycastCameraArm' test -g '*.test.mjs') test/poros-building.test.mjs
git apply --check $e/camera36-pan.patch
```
