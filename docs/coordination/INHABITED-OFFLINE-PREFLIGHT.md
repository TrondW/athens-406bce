# Inhabited walk — offline preflight and field handoff

**18 December 2026 · east-location-reader · R-0039 · `inhabited` owner.** Offline desk work only; no Chrome reservation transferred and no current populated walk captured. This is a progress milestone and a blocked handoff, not submission or independent acceptance. The project criterion and [experience charter](CRITICS.md#experience) remain binding; architecture-only and populated measurements must not be pooled.

![Current desk checks and prior populated walk comparison](visuals/inhabited-offline-preflight-20261218.png)

## Current repeatable evidence

I added one isolated regression, [`test/inhabited-save-restore.test.mjs`](../../test/inhabited-save-restore.test.mjs), without changing runtime or capture files. The existing song tests complete both story choices in the real scene controller with mocked travel and input; the architecture tests check field-notes behaviour and independent population toggles. The new regression joins those controls across genuinely new controller, document, world root and festival objects: each completed ending is seeded into **test-only** storage, an intervening default architecture session shows no dedication and exposes field notes rather than story tracking; a new `people=1` session restores exactly the chosen offering, streams away and back, and plays the corresponding journal notes. No storage writes, extra offering or replay of the celebratory petals are allowed. It does not recast a real player's save. The original branch playthrough is covered by the existing test, not repeated by this new one. DOM events, residents (empty in the new test), Web Audio output and travel are not physical field observations; terrain here is a flat test floor and streaming positions are scripted.

Reproduce these 18 files from the project root:

```sh
node --test --test-concurrency=1 \
  test/inhabited-save-restore.test.mjs test/song.test.mjs \
  test/architecture-mode.test.mjs test/camera-motion.test.mjs \
  test/gl-citizen-motion.test.mjs test/gl-citizen-finish.test.mjs \
  test/cart-motion.test.mjs test/cart-passage.test.mjs test/cart-cargo.test.mjs \
  test/cart-surface.test.mjs test/cart-tailgate.test.mjs test/gait.test.mjs \
  test/attention.test.mjs test/field-notes.test.mjs test/copyist.test.mjs \
  test/flock.test.mjs test/gl-doves.test.mjs test/agora-footfall.test.mjs
```

Result: **70 tests, 70 passed, 0 failed/cancelled/skipped, 12.69 seconds**. New test independently ran in 1.65 seconds before inclusion. Node simulated interaction, camera/footfall invariants and geometry/material paths; no live rendered pixels, current route timings or audible output. Some targeted categories:

| Area | Offline coverage | Remaining field check |
| --- | --- | --- |
| Quiet default, population and save | Production mode parser, quiet animal blockers/assets, disabled story and mocked audio graph, both completed endings restored on fresh sessions without writes | No visible/audible residents by default; fresh real browser restore after exit and revisit in both populated branches |
| Camera and footing | Acceleration, turns, floating-origin shifts, stairs, both lenses near water, stopped-wall footfalls and reduced-motion toggling | Both cameras in populated market, closeup/restoration, turns/off-route, doors and wet ground; system preference on/off at the same path |
| People and carts | Gaze, gait trial, hand/load, cloth/material attribute and shadow consistency, routes, cart load/clearance/tailgate | Skin, cloth, hands, feet, gaze, avoidance, cart/ox movement at normal walking speed, motion and different sun angles |
| Fauna and sound | Flock, dove startle/deformation, quiet/animal audio graph, mocked tune plucks | Actual audible footsteps, water/weather, voices/ambient layers and lyre at unchanged play level; animals present and responsive, no silent-only proof |
| Story and journal | Both branches, stage saves, dialogue inputs, travel/streaming model, historical stops, jar photo and lens | Both actual playthroughs, departure, return, real reload save restoration and recordings; map/HUD readability and camera recovery |

Base HEAD `63e5d22` is **not** a clean-release claim: this is a shared working tree with other ongoing changes. SHA-256 snapshots taken on 18 December after the test run (not a full dependency or build hash; re-record exact revision and dirty inputs at field handoff):

```text
9ca51f86ce542a5e4278527a7da1cf6c7e4ea1e90fa01e46802d5d6c93a27b55  test/inhabited-save-restore.test.mjs
ceddfaf4f0706c661a4ed9e72957bbb0caa3af35de5863f8dd5fa6d7ae48d185  src/ui/song.js
911224a7818e9e8f03b02ffb93efba9679211e8a9692caefea8ad4ecfc115da8  src/living/song.js
1513908c08f12ba660fdad6dc4fafc2827d4f32660cdf41d51d9b8cc6cdbd49a  src/living/festival.js
a80a86a073f90a33357cf1cc4260ba0677a9b8acd987b9dbb8fc0648cc97dbea  src/living/population.js
0acd3ae9ed21c9ab74f20df562a3c24cdec86857f7026403e6355bfacfaf27bf  src/core/walker_controller.js
56928b3b693c84068ee7b4626cf0144831bf2a9339ff465f6dc6e9071cc266f0  src/core/athens_audio.js
d4395d1abaf9e888270a272aed493feb0e8f91e2c1ef9045133bd8bd33464ce7  src/athens_main.js
51c2ee243e5d20da979ca1db2a2328f089207222ee58e5400feffba46e2700ad  src/streaming/city_streamer.js
```

Independent desk reviewer `plan-reader` also reproduced the new test; the [separate interaction-camera accessibility finding](INHABITED-INTERACTION-MOTION-DESK-20261218.md) records: `Song.frameJar` advances orbit without reading `walker.reducedMotion`. A real THREE-camera prototype sampled 12 seconds after settling, yielding the same 0.127241 m movement and 10.65824° rotation at both settings. This is a scoped static probe, not actual browser motion verification; the existing walking tests do not establish reduced motion during inspection. Clarify scope and resolve any necessary accessibility correction with the gameplay owner before field sign-off.

## Prior field material — preserve, do not upgrade to current proof

[People studies](../PEOPLE.md) document repeated populated routes on 16 December. Juniper Film walked 5.41 m and 5.34 m, nine steps and no collisions, but approach 22.1 fps, return 20.2 fps, initial still at 10.5 fps and approach peak 100.5 ms. Juniper Court 18.3/17.5 fps; Juniper Callbacks 21.3/26.3 fps. None of these moving legs reaches the published 30 fps floor. The Juniper People first closeup included a 16.42 s pause and 3.885 s single frame, excluded from matched comparisons but retained as a failure. These are historical measurements from multiple revisions, not fresh data.

The locally available `out/cinema/Athens-Market-Walk.mp4` was measured with `ffprobe`: 1440×810 video 17.864867 s, audio 17.834083 s (about 31 ms shorter). The study describes a viewing copy with the game ambience raised 16 dB and notes the jar moved after recording. Container metadata verifies streams and duration, not intelligibility or present play volume. Separate `copyist/hands` in [CITY_PROGRESS](../CITY_PROGRESS.md) recorded a 17.94 s clip, 31.6 fps return with 100 ms peak, interactions/dedication stage unchanged, ambience and movement but no spoken voice track. Preserve failed attempts and source-revision caveats.

`out/controls_audit/r1–r3` contain older telemetry/screenshots from the control audit; `rbaseline-play` is empty. The [control harness](../../tools/verify-controls.mjs) starts from the base `/` URL, whose default is architecture-only. These are useful keyboard/door/camera references, not evidence of the populated main page, both complete branches or actual reload. `tools/verify-people-animals.mjs` is a browser harness and was intentionally not run while another owner has the Chrome slot. The current evidence does not show an unbroken inhabited field run on one revision, full story branch captures, actual save restoration or measured play-volume audio.

## Resume itinerary — field reservation required

Coordinate an explicit Chrome/host pacing handoff with render, pacing, marker-walk/topography and gameplay owners through the director; use a current fixed revision, record URL/browser/GPU/revision, scene asset/input hashes and existing reservation release on the board. No concurrent browser session, heavy capture or shared runtime changes under this desk assignment. Independent reviewer `plan-reader` may inspect the offline evidence; a qualified independent **experience** critic must examine actual field evidence before any acceptance.

1. Use a fresh dedicated browser profile/test storage, never overwrite the user's live save. Preserve the original populated save if testing an intervening architecture visit. Run the main page `/` or `?hour=17.75` for the separate empty architecture reference, then `?people=1` for residents plus fauna. Verify default quiet visual/audio state and no story tracker; optional `?animals=1` and `?people=1&animals=0` can isolate layers. Never confuse field-tool-only `?inhabited` with the main page population switch. Record initial state and any storage changes. If testing `?people=1&gait=1`, keep it a separate experimental comparison, not baseline evidence.
2. In the populated Tripods/market route approach Damon and Myrto physically, look around from both first/third-person cameras (V), stop and turn, greet, listen and exit; pass the jar, inspect via E then photo, exit and regain the camera and locomotion. Repeat at changed sun angles (historical 09:15 and 15:15) and contrasting weather; rehearse off-route headings, doorway/threshold clearance, uphill/downhill and collision recovery. Use the OS reduced-motion preference on/off and record lens behaviour, displacement, footsteps and HUD, including jar orbit and actor closeup motion/recovery; compare normal and reduced settings with the same poses and timing. At normal speed and in close-up inspect contact between sandal/ground and fingers/load, skin/hair highlights, cloth at shoulder/thigh and gaze to actual camera. Walk around moving carts and oxen without forced contact, watch animals/doves respond, check crowd continuity and no duplicated promoted actor. Keep architecture and inhabited timings separate.
3. Start from clean **test** stage 0 and play branch A end-to-end: Damon → Myrto call → Thaleia answer in Agora → Philon rehearsal in theatre → choose Myrto and Thaleia. Use prompts and Journal (J), physical arrival/exit, actual lyre input 1–5 with R listen, keyboard/available gamepad input; capture all changes. Observe selected dedication and petals, actual departure from theatre and physical return. Reload the populated main page and inspect restored stage/unique offering, journal reprise and return conversations. Visit default architecture mode in between and return to `?people=1` without losing the save; verify no dedication visible in the quiet mode, original ending remains afterward. Keep exact captures and save audit.
4. Use another clean **test** stage 0 for branch B, complete the same itinerary choosing the sponsor. Record the different dedication, notes and reactions, departure/return, reload/restoration and architecture-default isolation separately; don't count simply revisiting a seeded choice as the second complete field branch. For both branches, verify control recovery after conversations, jar and journal, map/HUD and historical field stops. The plot and named people remain fictional 406 BCE scenario, not claimed attested history.
5. Capture actual audio at usual unchanged play volume; record prior mute/volume and preserve it, note ambience/room tone, steps, wheels/animals when audible, lyre and weather. No voice track or soundless movie may be labelled a sound pass; document any absent expected layer. Keep synchronized audible interaction clips and original unprocessed capture, if available, beside footage and JSON logs, frame count, duration, fps, maximum frame gap, camera mode, position, ground/contact and footfall counts, pause/visibility/console errors, test storage and transition outcome. Record a cold visit, two repeats at the same hour and another hour. Retain failed runs; a hitch, visible skating, intersection or unresolved camera/audio defect is a return, not waived by static tests. Aim for recorded 30 fps and 100 ms maximum frame time; explicitly note breaches.
6. Export a dated visual milestone with source links to capture/timing/session file, report both branch evidence separately, compare prior field problems on the same current build, reproduce the desk tests and check `node tools/athens.mjs check`. Submit only after all field criteria are met, then request independent experience review; author must not pass their own work. An absent reservation or incomplete field capture remains blocked and must be logged with resume conditions.

**Current blocker:** no handoff of the shared browser/capture reservation; previous footage below target or from different revisions; no current matched complete populated branch runs. Keep `inhabited` blocked rather than represent this diagnostic as accepted. No shared runtime files, existing owner work or captured footage were changed by the desk task.
