# Fire in motion after the Helium material change

21 December 2026 UTC · Flame61 for olea · WebGL 2 · independent review by Flame60

## Comparison

[Full-size camp before](visuals/flame61-20261221-before.jpg) and [current camp](visuals/flame61-20261221-quiet.jpg) show the Long Walls pot at hour 18.9. These 1440 × 810 JPEGs preserve the original frame at 4:4:4. Unedited PNGs, WebM walks, receipts and telemetry remain local in `out/flame61-1797883668502/{before,quiet,living}`. The [summary](evidence/flame61-20261221.json) records every digest, camera and measured leg. Run `node docs/coordination/evidence/flame61-check.mjs out/flame61-1797883668502` to verify the files, including decoded clip dimensions and frame counts.

The [launcher](evidence/flame61.mjs) ran [fire406](../../tools/fire406.js) in foreground Chrome 159. It deferred writes until each trial ended. The first run restored only the archived pre-OpenEmber adapter pair from `out/fire406/before` in a temporary server root. The [input record](evidence/flame61-20261221.sha256) distinguishes d6efe1ce and addf9f8d from ab16206e and a134cf30. Both used 9325564a for the finish shader. The previous acceptance used 6f9a4850 and 8f1df7f0. That intermediate brazier was unavailable. This comparison cannot isolate the Helium edit alone.

The full quiet run began loading at 20:12:02 UTC. At 20:12:07 the material and sculpture files changed to reduce ground lichen on Acropolis votive plinths (2f1b67f). The precise version fetched in that load is uncertain. Neither file controls the fire mapping. Exclude plinths, overall image differences and scene timing from any attribution to fire. All [fire pins](evidence/flame61-20261221.sha256) remained unchanged at the three receipts.

## Direct observations

- The old flame shines through the open pot. In current quiet and living replays the opening stays dark, the flame tips approach the underside and the ring has an ash edge. In the first tripod replay the old bright fork fills the rim. The current dusk flame opens into folds with moving gaps. Faint horizontal lines were visible near a tip in the quiet pass. The far wall cups read as separate small flames.
- The great altar shows three locally glowing areas. Coals fade toward the outer edge as the view shifts. Follow the nearer edge on the short terrace turn only. The [earlier ledge hazard](FIRE406-FIELD.md) still limits longer routes. The wick, shrine and outdoor flames remain visually different at the recorded distance.
- The oven plume thins against a pale cloud. In the Agora a diffuse wisp travels above the roofline. A passing resident crosses the populated foreground. No claim about historic fuel, specific operating kilns or simultaneous lighting changes the [original scope](FIRE406-FIELD.md). There were no source, placement, bake or reconstruction edits.

## First field run

The nine routes were summit 15, blue 19.25, temple 14, terrace 17.8, torch 19, pot 18.9, shrine 18.3, oven 14 and cense 15. Each had a 3.5 s walk, 2.25 s still and 2.35 s return before a separate encoded replay. Measurements use the unencoded windows. Movement uses the original strafe timings, so slow frames change actual distance. The baseline blue return covered 1.9 m against 3.0 m current. The script shortens the measured terrace return only. Replay has no ground telemetry.

| Mode | Boot s | Windows ≥30 fps and ≤100 ms peak | Min fps | Worst p95 ms | Peak ms | Hidden events |
|---|---:|---:|---:|---:|---:|---:|
| Original quiet | 22.8 | 10/27 | 10.3 | 350 | 666.7 | 0 |
| Current quiet | 24.6 | 13/27 | 15.5 | 100 | 133.4 | 1 |
| Current people and animals | 21.1 | 5/27 | 11.3 | 149.5 | 200.1 | 0 |

Every view started visible. All sampled walks stayed grounded. The canvas and 27 decoded videos were 1440 × 810. Internal scale reached two thirds in each mode. Each WebGL read returned 0 with a live context. No reported GPU errors or failed resource entries. The observed console error and warning lists at the end of the quiet incense recording and at living completion were empty. The resource list lacked a direct temperature entry. It cannot prove which field loaded. The unlocated quiet visibility event rules out that run for acceptance timing.

The quiet volume mask covered 42 batches and remained stable in all four controls. Blue off/on averaged 26.2/26.2 fps with peaks 83.3/133.3 ms. Pot averaged 35.8/35.5 with peaks 50.0/50.1 ms. The blue hitch merits repeat. All timing holds remain. These measurements cannot establish a performance win or certify the city.
