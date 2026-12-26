# Stationary camera repaired, slow turn still jumps

21 December 2026 UTC · independent retest by /root/east as camera-reader36 · agora-poros/build · no browser or production change

**Keep the revision isolated for the pan.** The [revised controller](camera36-rise.md) resolves the [earlier stationary failures](camera-reader36.md) and preserves the sea floor. My original stationary and ceiling outputs matched byte for byte. All 139 tests passed. The extended probe reproduced the clearance and ledge results, excluding mutable board metadata. The camera-only patch applies cleanly. These controller tests use the separate bounded gatepost geometry.

![Transition at a post](visuals/camera-reader36-rise.png)

## Narrow failure

The [new replay](evidence/camera-reader36-rise.mjs) holds the player at u = 0, v = 0.10 m, left shoulder, level pitch, desired distance 3.20 m. After settling, turn at 30°/s. At 60 Hz yaw 4.506440 → 4.515167 rad displaces the lens 2.436 m in one frame. At 120 Hz a 0.25° step still displaces it 2.435 m. Across four capsule-clear starts, both shoulders and 30/60/120 Hz, all 20,160 endpoint samples remained clear. The worst jump is insensitive to the frame rate.

[The finer scan](evidence/camera-reader36-rise.json) isolates the transition to 83.75° → 83.80° relative to the building. Full shoulder reach goes from unobstructed to a 0.350 fraction. The tapered ray returns 0.248 and the camera arm collapses to 0.792 m. A hypothetical straight blend between the two camera positions would intersect the post by 248 mm at the sphere radius. No such intermediate rendered frame was observed. Preserve obstruction safety and test anticipatory compression before the tangent, then reverse the same pan. This is a motion hold, separate from the stationary and ceiling verdicts.

## Shore and release

On the 0.30 slope and 1.31 m immersion limit, all 50,436 approach and retreat samples kept 0.32 m sea clearance and 0.42 m terrain clearance within floating-point tolerance. The test covers three requested distances, four pitches and three frame rates. Maximum vertical step at 60 Hz was 6.6 mm. No claim about scene timing, historic fit or live comfort.

```sh
e=docs/coordination/evidence
CAMERA36=1 node --import ./$e/camera36-rise.mjs $e/camera-reader36-rise.mjs
CAMERA36=1 node --import ./$e/camera36-rise.mjs $e/camera-reader36.mjs | cmp - $e/camera36-rise-hold.json
CAMERA36=1 node --import ./$e/camera36-rise.mjs $e/camera36-low-probe.mjs | cmp - $e/camera36-rise-ceilings.json
```
