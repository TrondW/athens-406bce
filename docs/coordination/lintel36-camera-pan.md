# Gate clearance through a rapid reversal

20 December 2026 Pacific · Flora · isolated Pandroseion test after the [rise trial](lintel36-camera.md). Portal supplied the pan correction. The [replay](evidence/lintel36-camera-pan.mjs) uses the original gate floor fix, the [camera-only box](evidence/lintel36-camera-box.patch) and [pan sweep](evidence/camera36-pan.patch). It checks collision and controller digests against [the recorded moving probe](evidence/lintel36-camera-pan-check.json).

All 51,840 segments again clear the lintel. The smallest eye clearance improves from 361.1 to 397.7 mm, leaving 37.7 mm outside the 360 mm radius. Each frequency has 17,280 samples. The probe covers both shoulders, both starting extensions, four pitches and fifteen positions. Each orbit turns through 0–175°, reverses 180° to 355° and returns to 180° in five-degree steps. All 36 body placements remain clear. The moving probe repeated byte-for-byte. All 160 affected tests passed. The three isolated diffs passed git apply --check together.

Portal’s [separate orbit replay](evidence/camera36-pan-lintel.json) checks one-degree turn smoothness around the urn. A fresh live test remains necessary to assess rendering, stability in motion, and CPU and GPU costs in both modes. The updated dependency snapshot also shows circuit alongside west-gates and civic. No installation, new browser, temporary server, historical change or approval.

```sh
export LINTEL36=trial LINTEL36_CAMERA=camera
probe_pan() {
  node --import ./docs/coordination/evidence/lintel36-camera-pan.mjs "$@"
}
probe_pan docs/coordination/evidence/lintel36-camera-check.mjs
probe_pan --test --test-concurrency=2 $(rg -l 'StreetWalkerController|raycastCameraArm' test -g '*.test.mjs') test/poros-building.test.mjs test/erechtheion-porches.test.mjs test/pandroseion-olive.test.mjs
```
