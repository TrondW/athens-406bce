# Hold the Poros camera patch

20 December 2026 Pacific · camera-reader36 by /root/east · independent technical advisory for agora-poros/build · director assigned the review · no browser, shared model or claim changes

**Hold installation.** The [candidate](camera36.md) improves penetration and reduces the number of unstable views in this sample. The [isolated trial](evidence/camera-reader36-1.json) still produces severe jumps without any player input. These are controller results with the isolated bounded posts in both versions. No claim about the historic entrance or the installed scene follows.

![Stationary camera arm by frame](visuals/camera-reader36.png)

## Two repeatable failures

1. At Poros X/Z (−474.594207, −264.550234), Y 63.547292, local u/v (−0.81, −1), yaw 3.572689 radians, level pitch and left shoulder, the final second at 60 Hz alternates between a 0.123 and 1.672 m arm. Camera displacement in one frame reaches **1.554 m** and the avatar changes visibility 17 times. [Control](evidence/camera-reader36-0.json) also oscillates at this point, but its largest jump is 0.418 m. The shoulder taper uses the previous arm length. Recovery widens the shoulder until the ray catches the jamb and snaps in. The shorter arm withdraws the shoulder, releasing the obstruction. This cycle repeats at constant heading.
2. Hold the [existing terrain-lift test](evidence/camera36-probe.mjs) for 180 frames. The new obstruction fallback resets arm length to zero, then releases toward the same obstructed lift again. At 60 Hz it repeats a six-frame cycle with a 1.765 m jump and 19 avatar switches in the last 60 frames. The old camera stays still in this synthetic example but violates the intended clearance, so reverting the safety check is unsuitable.

## Scope and repeat test

Each rate tests 480 stationary views from ten capsule-clear positions, two shoulders and 24 headings. Hold for 180 frames with a 3.2 m requested arm. Evaluate the last 60. The flat local ground sampler and fixed feet match the [author probe](evidence/camera36-probe.mjs). The 0.10 m threshold is diagnostic here. It is not a project acceptance standard.

| Hz | Control views jumping over 0.10 m | Trial views jumping over 0.10 m | Trial views with avatar flicker |
|---:|---:|---:|---:|
|30|70|30|30|
|60|70|30|28|
|120|70|30|22|

The [camera-only diff](evidence/camera36-low.patch) applies cleanly and preserves legacy query defaults. The isolated test hook also supplies the separate bounded geometry and post plan. All 139 affected tests passed under the low hook. Existing overlap, first-turn and release tests do not require a stable position or avatar visibility after settling. The reported gate effect survives at all three rates. Keep immediate inward safety, but compute a stable shoulder and arm together and limit release by the unobstructed lifted path. Retest these steady views, overlap and ceiling fixtures, then matched live motion in both modes before considering installation. Existing build returns and survey uncertainty stand.

```sh
e=docs/coordination/evidence
for v in 0 1; do
  CAMERA36=$v node --import ./$e/camera36-low.mjs $e/camera-reader36.mjs
done
git apply --check "$e/camera36-low.patch"
CAMERA36=1 node --import ./$e/camera36-low.mjs --test --test-concurrency=1 $(rg -l 'StreetWalkerController|raycastCameraArm' test -g '*.test.mjs') test/poros-building.test.mjs
```
