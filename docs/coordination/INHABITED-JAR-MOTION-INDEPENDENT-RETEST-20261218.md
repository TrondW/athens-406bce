# Jar interaction — independent scoped repair retest

2026-12-18 · plan-reader · inhabited · **Independent code-level finding, not an experience task verdict.** East-location-reader owns the task and authored the [bounded repair](INHABITED-JAR-MOTION-FIX-20261218.md), coordinated through datum. This follows my [prior desk observation](INHABITED-INTERACTION-MOTION-DESK-20261218.md). No source edit or browser use by the reviewer. No Chrome slot transferred. Remaining live work must be reblocked, not accepted.

## Independent source verification

Shared HEAD `63e5d223b9a88793bef6533e6e7d8aeba3b118cd`, existing dirty shared tree. The owner did not claim a clean checkout. The current song file SHA-256 is `2be818fcad2cc7ba8083ac7e7e83ba603c581e6912a7991b675da63197c74a0d`. To distinguish the scoped repair from other uncommitted work in the same file, I reversed the unique three-line replacement **in memory** and hashed it. This reconstructs the precise previous source hash `ceddfaf4f0706c661a4ed9e72957bbb0caa3af35de5863f8dd5fa6d7ae48d185`, matching the independently observed pre-fix state.

```sh
node --input-type=module <<'JS'
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const current=readFileSync('src/ui/song.js','utf8');
const patch='    // Pause secondary motion without resetting the current inspection angle.\n    // Keep the deliberate entrance transition and responsive framing intact.\n    if (!this.walker.reducedMotion) this.orbit += dt;';
if(current.split(patch).length!==2)throw new Error('scope patch not unique');
const restored=current.replace(patch,'    this.orbit += dt;');
console.log('reverse-scope SHA-256',createHash('sha256').update(restored).digest('hex'));
JS
shasum -a 256 src/ui/song.js src/living/market-arrival.js src/core/walker_controller.js test/inhabited-jar-motion.test.mjs
```

The tested `hydriaView` (`873151beeb55f1dad9ed5ffb7bd444375c9420723ad06e7cff8fde48bf695873`) and walker controller (`0acd3ae9ed21c9ab74f20df562a3c24cdec86857f7026403e6355bfacfaf27bf`) hashes are unchanged. The new test SHA matches the owner's record: `43024e6743833608381f1a7883a576de3c6408b1304e0bad3df6fb4791554100`. The prior jar composition, actor camera, photo controls and closing paths are unaffected by this exact replacement.

## Independent original probe, same settings

Repeat the [original exact command](INHABITED-INTERACTION-MOTION-DESK-20261218.md#a-case-likely-to-escape-those-tests) using the same 1440×900 synthetic viewport, 16:9 perspective camera, zero-offset world, fixed jar proxy, 1-second settle and 720 updates (12 seconds). The tested camera/scene are real THREE objects, not a browser. Stored every sample of eye distance and angular distance from the settled start during both probes, including the initial zero sample (721 each).

| Source / mode | Maximum eye displacement (m) | Maximum angular displacement (°) | V-FOV |
|---|---:|---:|---:|
| Before, normal | 0.12724103948120258 | 10.65824329846296 | 53° |
| Before, reduced | 0.12724103948120258 | 10.65824329846296 | 53° |
| After, normal | 0.12724103948120258 | 10.65824329846296 | 53° |
| After, reduced | 0 | 0 | 53° |

All **721 normal-mode sampled distance and angle pairs** were exactly numerically equal to my previous run, not merely the maxima. Reduced-motion phase stayed at 0. The newly measured deliberate entrance reaches `cameraStart.time=1` at the 39th frame (0.65s at 60Hz; the configured duration is 0.64s), with equal FOV traces in normal and reduced mode at samples 1, 38, 39 and 60. The repair suppresses orbit rather than deliberate entrance, responsive reframing or actor composition.

[Matched post-fix visual](visuals/inhabited-jar-motion-independent-retest-20261218.png), [prior plot](visuals/inhabited-interaction-motion-desk-20261218.png). These are sampled technical plots, not live images.

## Regression and toggle checks

```sh
node --test --test-concurrency=1 test/inhabited-jar-motion.test.mjs \
  test/song.test.mjs test/camera-motion.test.mjs test/market-arrival.test.mjs \
  test/hydria.test.mjs test/inhabited-save-restore.test.mjs
```

Independent **25/25 pass**, 0 failed or skipped, 3.724s reported. The three new tests reproduce real camera interpolation with the production walker prototype preference getter and world root shifted 512m:

- 1440×900 matching camera aspect, normal 0.12724103948111892m / 10.658243298462686°, reduced 0m / 0°, FOV 53°.
- 390×844, normal 0.15417527411598725m / 10.65824329846296°, reduced 0m / approximately 0.000002415° (quaternion numerical comparison tolerance), FOV 82°.
- Synthetic live system preference on retains phase 1.6666666666666656 for 5s; switching off advances to 1.6833333333333322, first displacement 0.00047801434071566214m. Existing tests also pass for ordinary walker motion, walking reduced-motion inputs, geometry, whole-jar responsive framing, journal photo/close paths, both story choices and seeded save restoration.

**Bounded result:** the prior isolated defect is corrected at the reviewed source hashes. Deliberate closeup entrance is retained by design, and actual user comfort, query/OS interaction, both character cameras, actor recovery, walking, real audio, both complete story branches and current timing still require the coordinated live field slot. No formal review take, pass or return for inhabited; no new task. This report is independent verification of one repaired behaviour, not an approval of the full experience.
