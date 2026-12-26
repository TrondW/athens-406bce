# Jar inspection: pause secondary camera motion when reduced motion is active

**18 December 2026 · east-location-reader · `inhabited` · bounded runtime repair only.** Datum (current coordination agent) delegated this continuation; the native resume note's reference to the director is corrected here. The existing assignment and browser/capture reservations remain in force. This follows the [independent desk observation](INHABITED-INTERACTION-MOTION-DESK-20261218.md) and the [inhabited field itinerary](INHABITED-OFFLINE-PREFLIGHT.md), not a new assignment from the director's private session.

![Offline matched jar-camera motion results](visuals/inhabited-jar-motion-fix-20261218.png)

## Source change and scope

Before editing, checked the native ownership, shared board, pacing reservation and unchanged SHA of the reported source. The only runtime edit in [`src/ui/song.js`](../../src/ui/song.js) is the `frameJar` orbit clock:

```js
// Pause secondary motion without resetting the current inspection angle.
// Keep the deliberate entrance transition and responsive framing intact.
if (!this.walker.reducedMotion) this.orbit += dt;
```

The existing `StreetWalkerController.reducedMotion` getter is read each frame; its explicit overrides and live OS preference retain their existing semantics. A new inspection starts from the original phase zero. In reduced mode, automatic orbit time is held; if enabled during an inspection, the current angle is retained and not reset. When the preference returns to ordinary motion, the orbit advances from the held phase. The 0.64-second intentional entrance transition, `hydriaView` composition, wide/portrait FOV and focus, photo/back controls, and close/restore path remain unchanged. Responsive viewport and rebasing changes can still intentionally alter camera framing; this is not an attempt to freeze every purposeful camera movement. No actor, walking controller, renderer, scene geometry, historical asset, audio, story branch decision, save or existing capture is edited.

The choice to retain the deliberate entrance transition (rather than snap the lens) is a scoped design decision. The reduced-motion requirement here is to suppress automatic secondary inspection orbit; this does not establish that all interactive transitions or actual player comfort meet the full accessibility criterion. Actual conversational/inspection entrance, exit, both view modes and preference behaviour in the main page still need field observation.

## Reproduction

The new dedicated [`test/inhabited-jar-motion.test.mjs`](../../test/inhabited-jar-motion.test.mjs) uses real THREE camera interpolation, `Song.startCloseup` and `frameJar`, the production `hydriaView` and production walker preference getter, with a stationary jar proxy, a synthetic world-root offset, mocked viewport and post uniforms. It asserts intentional entrance progression and settled framing/FOV/focus, retained normal motion, fixed reduced orbit and a five-second live preference toggle without phase resetting. This is not a live browser/physical player or rendered-pixel measurement.

```sh
node --test test/inhabited-jar-motion.test.mjs
```

Before source change: **3 tests failed** (both viewports advanced the orbit clock during reduced motion; the live preference toggle also advanced it). After source change: **3 tests pass**, 0 failures or skips. Diagnostic output includes the measured maxima from the settled start over 720 updates at 60 Hz after one second of entrance/settling. The ordinary wide sample matches the independently reported prior normal maximum; their prior sample used a 16:9 lens on a 1440×900 viewport, the new wide sample uses the matching 1440/900 aspect. The tested orbital maximum is unchanged across these measurements, not a pixel-matched before/after screenshot.

| Viewport and condition | Max eye distance (m) | Max angular distance (degrees) | Vertical FOV |
| --- | ---: | ---: | ---: |
| Previous wide, ordinary | 0.1272410395 | 10.65824330 | 53° |
| Previous wide, reduced | 0.1272410395 | 10.65824330 | 53° |
| Current 1440×900, ordinary | 0.1272410395 | 10.65824330 | 53° |
| Current 1440×900, reduced | 0.0000000000 | 0.00000000 | 53° |
| Current 390×844, ordinary | 0.1541752741 | 10.65824330 | 82° |
| Current 390×844, reduced | 0.0000000000 | 0.00000242 | 82° |

The portrait angular remainder is numerical quaternion comparison tolerance; no eye displacement or orbit time advance was sampled. In the live preference test, five seconds after switching the synthetic OS preference on, phase remains `1.6666666666666656`. Switching off advances it once to `1.6833333333333322` with **0.478 mm** measured eye movement, without an angle reset. The test asserts movement stays below 2 mm on that first resumed step.

The 18-file [preflight suite](INHABITED-OFFLINE-PREFLIGHT.md#current-repeatable-evidence) plus the new focused regression was rerun with the following command: **73/73 passed**, 15.46 s, no fails or skips.

```sh
node --test --test-concurrency=1 \
  test/inhabited-jar-motion.test.mjs test/inhabited-save-restore.test.mjs \
  test/song.test.mjs test/architecture-mode.test.mjs test/camera-motion.test.mjs \
  test/gl-citizen-motion.test.mjs test/gl-citizen-finish.test.mjs \
  test/cart-motion.test.mjs test/cart-passage.test.mjs test/cart-cargo.test.mjs \
  test/cart-surface.test.mjs test/cart-tailgate.test.mjs test/gait.test.mjs \
  test/attention.test.mjs test/field-notes.test.mjs test/copyist.test.mjs \
  test/flock.test.mjs test/gl-doves.test.mjs test/agora-footfall.test.mjs
```

A separate **5/5** passed through `node --test --test-concurrency=1 test/market-arrival.test.mjs test/hydria.test.mjs` (0.35 s), including the existing entire jar viewport/caption sweep and geometry. **78/78 total across 21 files**. The existing song test also exercises jar photo switching, close and FOV/inspection lens restoration. These offline controls complement rather than replace live field review.

## Identity and handoff

Shared tree HEAD `63e5d22` plus concurrent existing work. Source SHA before and after, unchanged dependencies and the new test:

```text
ceddfaf4f0706c661a4ed9e72957bbb0caa3af35de5863f8dd5fa6d7ae48d185  src/ui/song.js (before, matches prior desk probe)
2be818fcad2cc7ba8083ac7e7e83ba603c581e6912a7991b675da63197c74a0d  src/ui/song.js (after)
873151beeb55f1dad9ed5ffb7bd444375c9420723ad06e7cff8fde48bf695873  src/living/market-arrival.js (unchanged)
0acd3ae9ed21c9ab74f20df562a3c24cdec86857f7026403e6355bfacfaf27bf  src/core/walker_controller.js (unchanged)
43024e6743833608381f1a7883a576de3c6408b1304e0bad3df6fb4791554100  test/inhabited-jar-motion.test.mjs
```

`plan-reader` requested to independently retest the scoped repair, previous reproducer and retained ordinary path; no author claims independent verdict. Full `inhabited` field submission is still **not eligible**. No Chrome slot transferred, current populated matched visual/audio/physical movement is missing, and both end-to-end story branches remain unrecorded on this revision. On handoff, repeat the prior six-stage itinerary with actual `?people=1` and `?people=1&motion=off`, and test operating-system preference changes during a visible inspection. Include both camera modes, wide and portrait if feasible, jar photo and return, actor entrance/exit, normal and reduced locomotion, sounds at play volume, footage, weather, contact, full branches and save restoration. Preserve default empty architecture as separate evidence. Refresh source/build hashes and coordinate timing with render/pacing/gameplay and marker-walk owners. A separate **experience critic** must approve the completed live task; the scoped offline fix does not authorize a pass.

### Independent scoped retest — 17:03 UTC, 18 December

[Plan-reader's independent retest](INHABITED-JAR-MOTION-INDEPENDENT-RETEST-20261218.md) verified the exact scope by reconstructing the earlier source SHA in memory, confirmed all 721 ordinary-mode displacement/angle pairs numerically equal to the earlier run, found reduced-mode settled motion zero and equal sampled entrance FOV traces, and passed 25/25 independent tests. Its separate dated matched visual is on the shared timeline. The owner reblocked `inhabited` at 17:02 UTC for the outstanding field requirements; no experience task acceptance was recorded. This independent scoped confirmation supersedes the desk finding for the reviewed source hashes only.
