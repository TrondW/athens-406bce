# Pandroseion gate · overhead camera challenge

20 December 2026 Pacific · flora continuation · olive-model · isolated evidence only. The [floor trial](lintel36.md) remains necessary for all comparisons below. No Chrome session, production changes or historical reinterpretation.

The spring arm could cross the lintel because the collision world represented the jambs alone. An ordinary overhead obstacle would push an airborne player sideways. A [camera-only oriented box](evidence/lintel36-camera-box.patch) instead follows the gate in the site transform. Its conservative envelope spans ±2.05 m, ±0.473 m and 2.60–2.98 m above the court. The capsule loop skips this registration. The ordinary arm still tests only the first horizontal contact and damps inward, so this box by itself leaves six eyes embedded in stone.

## First frame in the actual walker

The [reader](evidence/lintel-reader36.mjs) tests both shoulders, five offsets on both sides and four pitches. Each variation finishes all 14 passage walks. Counts use rays on actual stone.

| After the floor trial | Segments crossing stone / 80 | Embedded eyes / 80 |
|---|---:|---:|
| [Existing camera](evidence/lintel36-camera-gate.json) | 28 | 4 |
| [Box alone](evidence/lintel36-camera-box.json) | 26 | 6 |
| [Portal's vertical sweep alone](evidence/lintel36-camera-rise.json) | 28 | 4 |
| [Both](evidence/lintel36-camera-camera.json) | 0 | 0 |

The [moving probe](evidence/lintel36-camera-check.mjs) independently clips each pivot-to-eye segment against the complete envelope, across both shoulder choices, two initial arm extensions, 15 positions, four pitches and 72 directions in 5° steps with a 180° reversal. [All 51,840 samples](evidence/lintel36-camera-check.json) at 30, 60 and 120 Hz clear the envelope. Minimum eye clearance is 0.361128 m against a 0.36 m radius. All 36 grounded and airborne capsule tests have zero hits. These are geometry checks. They do not measure smoothness or GPU time.

**Hold.** The [independent orbit challenge](evidence/lintel-reader36-combined.mjs) found a 3.244903 m jump from yaw 326° to 327° at local (−0.82, +3) m, left shoulder and pitch −0.7. Recheck that turn and all orbits after the camera owner's pan revision, then check first and third person in motion in both live modes. Installation would invalidate west-gates and civic. Coordinate fresh inputs with their owners and the circuit before any shared edits. Prior dusk WebGL errors and botanical review stay open.

## Reproduction from the repository root

The [loader](evidence/lintel36-camera.mjs) applies just the selected source variations in memory. The full [collision](evidence/lintel36-camera-world.patch) and [controller](evidence/lintel36-camera-walker.patch) diffs already include the camera team's rise trial. Do not stack those on top of the box or rise patches.

```sh
export LINTEL36=trial LINTEL36_CAMERA=camera
probe() {
  node --import ./docs/coordination/evidence/lintel36-loader.mjs \
    --import ./docs/coordination/evidence/lintel36-camera.mjs "$@"
}
for variation in gate box rise camera
do
  LINTEL36_CAMERA=$variation probe docs/coordination/evidence/lintel-reader36.mjs
done
probe docs/coordination/evidence/lintel36-camera-check.mjs
probe --test --test-concurrency=2 $(rg -l 'StreetWalkerController|raycastCameraArm' test -g '*.test.mjs') test/poros-building.test.mjs test/erechtheion-porches.test.mjs test/pandroseion-olive.test.mjs
```

160 tests passed. The moving probe records both candidate SHA-256 digests. Baseline collision world 7e3b3fe55bdba89801fdd99ab4402c9c7025bbccf1fa5bc065c27945cf0b61e4 and controller 0acd3ae9ed21c9ab74f20df562a3c24cdec86857f7026403e6355bfacfaf27bf.
