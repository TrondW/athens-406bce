# Moving inspection of the western gates

18 December 2026 UTC · east · responding to [survey review](GATE-REVIEW.md) · project task `west-gates`

## Build and route

The [updated register](../RECONSTRUCTION.md#sacred-gate) confines the 28.8 m offset and reversed banks to the superseded layout. For the control points, publication, earlier repairs and unresolved Z2 plan see the [registration study](../KERAMEIKOS_Z.md#registration-and-the-river). This test covers the fitted city. The separate fortification study has different coordinates.

The movement build uses the following SHA-256 prefixes.

| File | Fingerprint |
| --- | --- |
| src/city/athens_master_plan.js | 1f6f32320b786a97 |
| src/city/sacred-reach.js | 8d781559d7d5eadf |
| src/city/kerameikos-z.js | b8460f5cab994ba8 |
| src/city/themistoclean_wall.js | 6d65340853d70592 |
| src/city/athens_roads.js | a5089c0d01f32892 |
| src/core/walker_controller.js | 0acd3ae9ed21c9ab |
| src/core/collision_world.js | 81f527697fac7b21 |
| tools/west-gates-route.js | 56eab4bbc18cb789 |
| tools/west-gates-walk.mjs | 2ce8e61ce700b80f |

The [route definitions](../../tools/west-gates-route.js) place a 0.42 m player at the beginning of each circuit. Hold W, steer by yaw and return along the same line, without jumping or repositioning at intermediate points. The two Dipylon routes approach through the outer opening at local offsets ±0.80 m then diverge towards the two inner lane centres. The first trial led too far out at the positive jamb and produced 117 sliding frames near (−672.60, −779.08). The revised walk delays the split until 13 m short of the inner opening. The gate itself stayed fixed.

The dry road runs from X −773 through (−725, −732) to (−580, −610). Walk the inward turn separately from X −601 to −546. Test the narrowing farther upstream from X −506 to −462. Enter the Z2 alley at (−708.51, −714.37), pass through the lintel into the court at local (5.72, 4.80), turn and exit by the same doorway. The last circuit follows the submerged channel from Sacred Reach point 7 through 6 to 5 and back. This is an aperture test only. It represents no public route, ford or bridge.

## Architecture and traffic

At 08:18 UTC the [moving replay](../../tools/west-gates-walk.mjs) ran the game controller at 60 Hz without people or animals. It included the terrain and walkable sampler, occupied plots, monuments, curtain, gates, street props and 8,929 trunk cylinders. The 08:17 UTC run added animals and six moving carts, without people. Both reached every turn and returned within 0.13 m of the start on each circuit. The controller recorded zero contact frames and zero airborne frames in each run. Replaying other cart timings could produce a wait.

| Circuit, both directions | Distance (m) | Ticks | Maximum change in foot height per tick (m) | Minimum axis to bank (m) |
| --- | ---: | ---: | ---: | ---: |
| Dipylon − | 68.98 | 1,217 | 0.0053 | 42.27 |
| Dipylon + | 68.98 | 1,217 | 0.0053 | 47.16 |
| Sacred Way | 484.19 | 8,438 | 0.0056 | 7.17 |
| Inward bend | 133.73 | 2,343 | 0.0030 | 7.27 |
| Upstream pinch | 101.87 | 1,789 | 0.0053 | 4.73 |
| Z2 court | 55.41 | 981 | 0.0461 | 15.38 |
| Channel opening | 40.35 | 719 | 0.0037 | Inside channel |

The bank calculation subtracts 2.5 m for the water and 0.90 m for the bank from distance to the stream axis. Subtract a further 3.75 m for the half road. The **upstream verge is 0.98 m** where the road axis near (−480.08, −552.47) approaches the river near (−476, −559.5). Restricting the stream to Sacred Reach alone gives **5.82 m** minimum verge. The gate slot separates the dry and wet axes by 17.75 m at the curtain. In the wet test the player followed the bed up to 0.816 m below simulated stage. The river has no calibrated flood model and the controller does not simulate current or buoyancy there.

## Inhabited Chrome check

The [short circuits](../../tools/west-gates.html) use the live WebGL game with people and animals on, the same walking controls and a 0.24 m waypoint radius. The first five circuits completed with no airborne frames or reported contacts. Dipylon − measured 68.9 m, Dipylon + 69.2 m, the dry gate 84.8 m, the bend 51.6 m and the pinch 39.3 m. Pedestrians approached across the Dipylon sill and shared the road at the pinch. The low river edge and vegetation remained on the side of the carriageway. The Z2 approach passed between two barrows and through the gate. The return was visible at 40.4 m when a browser update interrupted observation.

The motion tests do not certify seasonal discharge, the exact ancient gate repair phase, visual quality in every lighting condition or city frame rate. The previous house [still](../visual-review/houses/kerameikos.jpg) records its own revision.

## Reproduce

Run the two controller passes below. The eight adjacent suites passed 61 checks on the tested build. In Chrome serve the project normally and open `/tools/west-gates.html?inhabited`. Omit the query for architecture. Use `?inhabited&last=2` to isolate Z2 and the submerged slot.

```sh
node tools/west-gates-walk.mjs
node tools/west-gates-walk.mjs --carts
node --test --test-concurrency=2 test/eridanos-footbridge.test.mjs test/southern-roads.test.mjs test/riverbank.test.mjs test/kerameikos-courts.test.mjs test/kerameikos-z.test.mjs test/kerameikos-plots.test.mjs test/sacred-way.test.mjs test/residential-paths.test.mjs
```
