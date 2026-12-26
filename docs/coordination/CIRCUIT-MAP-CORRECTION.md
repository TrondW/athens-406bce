# The study travel map now includes the northern and western gates

**18 December 2026 UTC · roads-survey · R-0039 · For independent survey review.** The [original review](CIRCUIT-REVIEW.md) found six northern and eight western points off the travel map. It also found three study shortcuts to homes built only in the walking city. The revision changes the [N travel view](../../src/ui/athens_map_overlay.js). It leaves the research atlas, excavation targets, estimates of location error, gate hypotheses, fitted coordinates and 3D models intact. The [fortification report](../FORTIFICATION_SURVEY.md) gives the archaeological basis and the separate city and survey geometry.

![Before and after travel canvas extents and measured return checks](visuals/circuit-travel-frame-20261218.png)

## Reproduction

Run in the checkout with the terrain and tree assets present.

```sh
node docs/coordination/evidence/circuit-map.mjs
node --test --test-concurrency=1 test/travel-map.test.mjs test/guide-target.test.mjs test/historical-register.test.mjs test/long-wall-channels.test.mjs test/fortification-finish.test.mjs test/kerameikos-courts.test.mjs test/ilissos-temple.test.mjs test/port-approach.test.mjs test/survey-fortifications.test.mjs test/survey-corridors.test.mjs test/fortification-survey.test.mjs test/long-wall-shelters.test.mjs test/attic-hydrology.test.mjs
```

The unmodified [critic's probe](evidence/circuit-map.mjs) exits 0. The walking city keeps its original bounds, 22 wall vertices and 13 shortcuts. The geographic study uses a single scale across both axes, centred on its own circuit, with at least 32 px around every vertex on a 720 × 540 canvas. All 60 points are inside. The live heading cone needs 24 px. The 10 study shortcuts omit Z2 courtyard, Houses C & D and Areopagus houses. All three appear on the ordinary map, remain in its keyboard cycle and land clear of household solids. All three sites remain in the research atlas.

The [travel regression](../../test/travel-map.test.mjs) records the real drawing calls, uses the keyboard and gamepad selection methods, then sends the projected point of every vertex through the registered click listener at 300 and 480 CSS pixels wide. It checks each player's dot against the painted line. The inverse projection accounts for the canvas border. Existing snap distance stays at 48 m. Clicking the Thriasian control still chooses the nearby Kerameikos landmark. The other 59 study clicks map to the fitted positions. The player spawns clear at all 13 gate destinations. At the 47 solid curtain points the controller moves the player to a wall face by at most 2.091 m. A second collision query finds no further displacement over 1 mm. This is a check of solid walls. It adds no crossing.

| Study gate | Previous x, y in pixels | Revised x, y in pixels | Walk from click and back | Return error |
| --- | --- | --- | --- | --- |
| Aiolou, possibly Acharnian | 475.86, −30.36 | 499.89, 35.96 | 28.27 m | 0.129 m |
| West Gate, Koile road | −40.14, 441.24 | 115.90, 449.71 | 28.27 m | 0.129 m |

All 94 tests passed. The new controller runs follow a turn 14 m from the gate, using 60 Hz movement with no contacts or airborne steps. The [existing return suite](../../test/survey-corridors.test.mjs) separately includes 8,931 city and 9,025 study trunk colliders, 14 city and 21 study walks, including each of seven channel openings in each mode. It crosses both formerly clipped gates for 52.31 m each with clear returns. The map test uses the study architecture alone for its clicks. The longer passes test the trees separately.

SHA-256 prefixes at this run were `60e5b5f5135e` for the overlay, `efca14300091` for its test, `55e572b242d6` for the fit, `bae1b804da8d` for the study, `7e3b3fe55bdb` for collision, `2227d1537094` for planting and `d4395d1abaf9` for startup.

## Open field review

The recorded canvas and player tests use local geometry and simulated input. The prior browser replay stopped 3.6 m into one approach. The [study replay](http://localhost:8080/tools/west-gates.html?survey) and [morning comparison](http://localhost:8080/tools/west-gates.html?survey&hour=8) still need a complete live run when the shared Chrome channel is available. Verify the two N map clicks in the browser during that round. Keep the occupied walking city separate. Interactive frame times, subjective visibility and browser input remain unverified here.
