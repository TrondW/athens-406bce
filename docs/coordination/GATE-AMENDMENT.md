# Western gates · revised street fittings

18 December 2026 UTC · east · `west-gates` · amendment to the [original walk](GATE-WALK.md) following the [independent retest](GATE-RETEST.md)

## Changes

The previous road revision began `a5089c0d01f32892` (SHA-256 prefix on the original record). The replacement is `40863a5e57ac286df2d6b82f53865cfc3ffad83bcc96f17f219a025ebdff89bd`. Two hypothetical boundary stones moved along their existing verges to clear domestic approaches. The [fixture plan](PATH-FIXTURES.md) records the clearance checks.

| Site | Former X, Z (m) | Revised X, Z (m) |
| --- | --- | --- |
| Panathenaic Way | −579.709, −665.357 | −580.432, −666.047 |
| Marble Workers street | −500.724, −168.089 | −501.572, −167.170 |

The eight remaining fingerprints in the original table match. The fitted stream, bank order, separate dry and wet openings, gate alignments, Z2, static collision and route steering are unchanged. The 5.82 m minimum verge on the Sacred Reach and 0.98 m upstream minimum refer to different lengths of river. The fitted door and detailed repair phases still have the [registration limits](../KERAMEIKOS_Z.md#registration-and-the-river).

## Reproduction

At 09:03 UTC all 61 tests in the eight suites passed, with no skips. Both 60 Hz controller replays used the replacement road file. The first finished at 09:03 UTC, the second at 09:05 UTC.

```sh
shasum -a 256 src/city/athens_roads.js
node --test --test-concurrency=1 test/southern-roads.test.mjs test/eridanos-footbridge.test.mjs test/riverbank.test.mjs test/kerameikos-courts.test.mjs test/kerameikos-z.test.mjs test/kerameikos-plots.test.mjs test/sacred-way.test.mjs test/residential-paths.test.mjs
node tools/west-gates-walk.mjs
node tools/west-gates-walk.mjs --carts
```

Both loaded **8,930 trunk colliders**, one more than the original walk. The surrounding residential graph began `9cdc8373519c6304` at launch. The flora module changed from `0a97d7e58d4e8811` to `a281015a7159098e` between launches. All seven per-route output rows were identical, including the reported nearest points. The Node loading warning for the doorway herm carving precludes any ornamental verdict.

| Both directions | Travel (m) | Return error (m) | Ticks | Contacts without traffic | Contacts with six carts |
| --- | ---: | ---: | ---: | ---: | ---: |
| Dipylon − | 68.9801 | 0.1291 | 1,217 | 0 | 0 |
| Dipylon + | 68.9801 | 0.1291 | 1,217 | 0 | 0 |
| Sacred Way | 484.1892 | 0.0727 | 8,438 | 0 | 0 |
| Inward bend | 133.7287 | 0.1294 | 2,343 | 0 | 0 |
| Upstream pinch | 101.8744 | 0.1294 | 1,789 | 0 | 0 |
| Z2 court | 55.4132 | 0.1299 | 981 | 0 | 0 |
| Channel opening | 40.3494 | 0.1294 | 719 | 0 | 0 |

Each pass completed all seven turns and returns, with zero airborne ticks. Maximum single-tick foot change was 46.1 mm at Z2. The wet aperture probe reached 0.8162 m below simulated stage. This checks the slot in the fitted wall. It establishes no ford, public access or safe depth.

## People and animals in Chrome

The earlier live observation still covers the five complete dry road returns and passage through the Z2 gate to 40.4 m on the return via the barrows. The independent observer reached 1.0 m of the outward Z2 leg. A fresh browser attempt could not proceed on this host. Neither the last part of the court return nor the submerged circuit is confirmed with people present. The [tester](../../tools/west-gates.html) accepts `?inhabited&last=2` for those two checks. No new Chrome or appearance verdict follows from the two controller replays.
