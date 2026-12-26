# Side entry visibility on the market walk

19 December 2026 Pacific • topography • working tree over 7e937dd • [hashes](evidence/pace24.sha256)

**Rejected and reverted.** In the [initial trace](evidence/pace24-market.json) every tick drew 84,216 timber triangles plus 39,864 stone and iron. The [trial](evidence/doors24.patch) routed the three opaque, stationary door meshes through existing sparse eye clipping. It reduced submitted geometry but did not establish a frame time benefit. Render, light and dependent scene owners can use the restored gl-sections.js hash 514da1ce. The trial hash was 615bfb9f. No outstanding Chrome or bake reservation.

![Matched starting position and warm approach](visuals/doors24.png)

| Apple M4 Max, WebGL 2 | Approach fps | Retreat fps | Turn fps | Door triangles / approach tick |
|---|---:|---:|---:|---:|
| Original first |26.8|28.5|24.3|124080|
| Trial first |25.3|22.4|20.0|40588|
| Original warm |27.7|25.4|26.1|124080|
| Trial warm |20.9|26.9|16.7|39710|

Reproduce only under an exclusive pacing reservation. Open [baseline](evidence/doors24.html?route=market&pass=before), save trace and close the tab. Compare with the isolated patch using pass=after. The harness samples the main camera draw counts including dwell, excluding shadow cameras. It captures the native PNG before measured movement at the same pose, scale 1, 17:45 clear. The game walker reaches the jar and returns in both runs. No GPU or page errors were logged. Three job tabs closed and absence verified separately. No standalone browser launched.

[Baseline](evidence/doors24-before.png) and [trial](evidence/doors24-after.png) are 1920 × 1080. Mean absolute RGB differences were 0.24, 0.21 and 0.18 levels. Live lighting and movement are not frozen. The [before](evidence/doors24-before.json) and [after](evidence/doors24-after.json) exports store PNGs separately. Run node --test docs/coordination/evidence/doors24.test.mjs. Also 19/19 range, section and side door tests passed with the trial. No new architecture, phase, access or habitation claim. Generated side doors remain hypothetical per src/city/access-doors.js.

One ordered pair with per-draw instrumentation cannot establish causality. Investigate CPU time in sparse selection and index uploads versus driver stalls before any further culling. Repeat without instrumentation under the full [pacing criteria](FORECOURT23.md). Summit and city-wide gates remain open.
