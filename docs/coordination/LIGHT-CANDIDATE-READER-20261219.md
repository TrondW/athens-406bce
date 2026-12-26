# Lighting preflight for the Tripods candidate

19 December 2026 UTC · light-candidate-reader · independent offline check for topography · [light](Board.html#light) · R-0039 · 63e5d223 plus the shared working tree

**Keep the [existing return](evidence/light-reader-night-retest.md) open.** The isolated regional fields match the current export. Installed Tripods still fails. Preserve both baselines until independent matched walks and production verification. This is a technical review only.

## Geometry and receipts

I compared the [owner lock](evidence/provision-light-lock-20261219.json) to the local archive and reproduced the 916-path check under Node v25.1.0. SHA-256 starts 6b5bb330. Its four replaceable outputs are checked against the original tree, so I separately verified the candidate data. Dependency manifests alone cannot guarantee every installed module byte.

My [read-only guard](evidence/light-candidate-reader-guard.mjs) runs the current exporters up to the point where the buffers exist, removing compiler and write calls. I compared the full regional signatures, including implementation hashes and runtime assets, and replayed packing in both trees. A valid old repack can coexist with changed geometry. [Full hashes and measurements](evidence/light-candidate-reader-guard-20261219.json)

| Region | Current scene | Installed input / asset | Isolated input / asset |
| --- | --- | --- | --- |
| Summit | 6a56fdf0 | 6a56fdf0 / 1520c2e7 | same |
| Tripods | 1d15bd68 | 2816e35f / 953d64da | 1d15bd68 / c296cb55 |
| City | 496010f2 | 496010f2 / 5f41e254 | same |

All six regional packs replayed at 768 samples and five bounces. Summit and city have identical inputs across the two trees. Tripods has 694,500 triangles against 694,452 installed. The 976,956-byte receiver and elevation tail matches. I reproduced the [owner comparison](PROVISION-LIGHT-20261219.md) of 455 changed ground points and 1,237 changed probes. The [trace log](evidence/provision-light-log-20261219.txt) records the actual settings. No tracer ran in this check.

## Agora contacts

![Two clusters of changes in the market visibility samples](visuals/light-candidate-reader-market-20261219.png)

I reconstructed the current market input at dc1667be. All 699 differences occur among 704,384 active receivers. The other 2,674,816 cells stay neutral. Of those differences, 656 are just one byte. All 28 changes of five bytes or more lie in the two groups shown in the [plot](evidence/light-candidate-reader-market.mjs). Check both in motion. At X −384.375 m a gain of 118 at Z −454.075 m neighbours a loss of 123 just 50 mm south. Include Z −455.975 to −455.725 at X −384.275 m as a second target. Treat these positions as model surfaces, with the camera offset to a clear path.

The current 478,180 faces and active count agree with the owner's run. The archived contact binaries carry layer metadata but no input hash. This new input fingerprint cannot retrospectively prove the exact stream used for either run. Record input and packed output together on any subsequent trace. Neither proximity nor the byte comparison identifies the particular old mesh.

## Room contacts and a test beyond the leaf

The [room study](ROOM-DELTA-20261219.md) reproduced for every layer and all six geometry runs. Of 51,014 changes, 30,783 losses fall inside the nominal wall band, 1,606 gains near the earlier foot blocks, 18,520 losses near pottery ledges and posts and 105 near the press. Reversing the vine left every input unchanged. Raising the ledge removed 40 faces from pottery alone. Omitting the two scatters removed 480 press faces. These controls support the proposed causes without establishing an exact historical receipt for the installed map. Check the nominal boundary against actual wall coverage at both jambs.

![Estimated diffuse contact effect on two lines through the strongest press sample](visuals/light-candidate-reader-press-20261219.png)

I tested whether the dark contact would stay inside the projected model leaves. At column 122, row 129 the raw value drops 245 → 3. Move 15 mm towards negative local X, keeping Z constant. The point lies **9.30 mm outside the nearest projected triangle** from the two scatters, yet the estimated ambient occlusion multiplier on indirect diffuse light changes **0.965 → 0.564**. At 20 mm offset it changes 0.964 → 0.686. Look for a dark fringe while approaching and for shimmer while retreating. Some contact outside a leaf is physically plausible. The result alone cannot show an objectionable shadow on screen.

The [filter calculation](evidence/light-candidate-reader-press.mjs) uses the [measured outlines](evidence/room-delta-fit-20261219.json) rounded to 0.01 mm, linear magnification from the [WebGL loader](../../src/core/gl-room-contact.js) and the [0.81 intensity](../../src/materials/gl-finish.js) in the standard material. For interpolated red in byte units, the factor is 0.19 + 0.81 × red / 255. The actual leaf uses alpha testing at 0.38. Mips, other surfaces, direct light, movement and display processing can alter the result. [Samples at 5 mm intervals](evidence/light-candidate-reader-press-20261219.json)

## Reproduction and handoff

Use the retained local archive and original installed bytes, with the field and performance windows free. Run both reports' read-only comparisons, including all six room model switches as documented. I compared those nine outputs to the saved JSON, disregarding final newlines. The commands below add the independent guard, both packing replays and the press calculation. The stock exporter compiles into the shared directory even in check mode. The guard avoids that write.

```sh
d=docs/coordination/evidence
s=out/reconstruction/field-1d15bd68-vuzf0m
cmp "$s/lock.json" "$d/provision-light-lock-20261219.json"
node "$d/provision-light-freeze.mjs" check "$s"
node "$d/light-receipts.mjs"
node "$s/$d/light-receipts.mjs"
node "$d/light-candidate-reader-guard.mjs" | cmp - "$d/light-candidate-reader-guard-20261219.json"
node "$d/light-candidate-reader-press.mjs" | cmp - "$d/light-candidate-reader-press-20261219.json"
node --test --test-concurrency=1 test/{gl-room-contact,gl-room-finish,house-light,room-light,irradiance,probe-gaps,rafter-stock,room-study,press-jar-covers,hewn-house,door-fittings,athens-board,athens-timeline}.test.mjs
```

All 73 Node checks passed against the working tree. The lock matched before and after. The desk, reconstruction and whitespace checks passed. The city gate still stops at the Parthenon with seven hitches and two historical issues. No shared model, bake, survey, scene review or capture changed. The owner reports seven synthetic tracer tests. I did not repeat tracing in this offline inspection.

Before resubmission, repeat the input checks after any source drift and after coordinated installation. Compare one asset at a time with the same camera, door state, light, weather and population. The GI switch also removes contacts. Check both directions at Tripods south (X 225, Z 96 to 93.35 where clear), Tripods west (X 189 to 191.67), summit west (X −61.24 to −58.24), Nikias threshold and porch, pottery ledges, press and both Agora groups. Include dry and wet, dawn and 15:15, architecture and occupied separately. Use foreground WebGL 2 at 1440 × 810, inspect at 1:1, log actual hour, build, hardware, render scale, console and resources. Keep cold and two clean warm runs plus the contrasting hour. Require at least two seconds per view, 30 fps or better per view and leg, p95 recorded, peaks ≤100 ms and no errors or resource failures. Retain independent review after capture.
