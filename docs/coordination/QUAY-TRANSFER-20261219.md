# One sack from the ship to the road

19 December 2026 UTC · R-0039 · services · quay-transfer for topography · summer 406 BCE · isolated study for independent neighbourhood review

**Keep the water transfer open.** There is room for a hypothetical small boat alongside the merchant and for a sack on the coping. The fixed steering oars ground under a small roll. Bringing the oars aboard is the strongest candidate tested, provided that the crew can handle the boat, steady it and manage a demanding lift. The current scene contains no boat making that trip. On dry ground, a 48.23 m route reaches the exact start of the [two land routes](evidence/harbour-supply-lines-20261219.md).

![A temporary boat moves from a moored merchant to a coping stone. A measured dry route avoids timber and cargo. The second column compares deployed and inboard steering oars.](visuals/quay-transfer-plan-20261219.png)

## What can be reconstructed

- [QT-01–10 · phase and evidence](evidence/quay-transfer-sources-20261219.md). A wartime account supports grain arrivals. Neither the later courtroom accounts nor the relative sea-level evidence identifies a local unloading method, depth, berth, precise cargo container or operator in 406. Keep the [Long Stoa disagreement](evidence/harbour-supply-locators-20261219.md) separate.
- [QT-11–13 · section, contact and reach](evidence/quay-transfer-section-20261219.md). In the [installed layout](../../src/geo/port-layout.js) the nearest moored merchant at the central wharf still has a [deck gap of about 14.66 m](evidence/harbour-supply-berths-20261219.md). The study moves a separate craft. It never slides the freighter, projects a pier, deepens the bed or uses a rope as a walkway. A longer hull alone does not establish a stern handoff.
- QT-14 · reserve both steering oars inboard before the final sideways approach. QT-15 · use the gap between quay goods, then turn inland at u = −42 m. Both are tests in the fitted world. Neither adds a marker or supplies a surveyed site.

## QT-14 · Is there room for both oars?

The same unsailed [boat generator](../../src/city/ships.js) returns two four-sided steering oars under the spar material, 16 triangles in total. The [separate probe](evidence/quay-transfer-oars.mjs) determines their centres from the two end rings of each shaft. Each is 2.292 m long with 0.080 m radial extent. Reserve two separate 2.302 × 0.180 × 0.180 m boxes parallel to the keel above the half of the deck away from the handoff. Each clears the other box and all 260 remaining triangles. In the boat's transverse frame the boxes lie at −0.83 to −0.65 m and −0.56 to −0.38 m, height 0.49–0.67 m. The held load and worker in this portion of the test are on the positive side.

At local quay (u, v) = (−12.26, 7.20), retain every other vertex and add those of both reserved volumes. Check their plan extent against the final [bed bound](evidence/quay-transfer-20261219.json). The [oar results](evidence/quay-transfer-oars-20261219.json) give conservative vertical margins to that bound. A 2° roll toward shore changes the comparison from **a deployed blade vertex 19.0 mm in the bed** to **at least 115.8 mm clearance** with the two inboard reserves. Six separate poses at 0°, +2° and −2°, each with and without 30 mm of extra immersion, retain at least 83.4 mm. These are small imposed rotations and offsets at one station. The model does not predict actual roll or draft. The figure rounds the illustrated values to the nearest tenth of a millimetre.

The boxes show available volume above the planking. There is no support rack, lashing, lift path, propulsion test or steadying crew in this experiment. It does not show how a person could remove an oar while afloat, move it inboard, or propel the boat afterward. The handoff geometry is checked level, with projected shoulders and trial arm reach. The rigid sack starts held at the merchant's side and ends inside a carrier envelope. No hatch, weight, human balance, queue, landing rate or city-wide throughput is established.

## QT-15 · Follow the edge to the access road

Local metres use the central wharf's frame in [port-layout.js](../../src/geo/port-layout.js), with +u along the row and +v seaward. World X is east, Y up and Z south. Bay numbering starts at zero. The hypothetical receiver puts the sack on one coping stone at (−12.26, 5.04) with base Y = 1.678. After pickup the 0.44 × 0.44 × 0.465 m envelope fits inside the dry carry proxy. The carrier's feet begin on the apron at Y = 1.60. The coping's outer strip has no walker support.

| Waypoint | u, v in metres | Distance from carrier start |
| --- | --- | ---: |
| First dry stance | −12, 4.23 | 0 m |
| Cartway | −12, 0 | 4.23 m |
| Turn between the goods | −42, 0 | 34.23 m |
| Rear aisle | −42, −8 | 42.23 m |
| End of exchange-link | −48, −8 | 48.23 m |

The final point equals the stored road endpoint at X,Z = (−7272.231601, 2991.993024) before rounding. It joins the [land study](evidence/harbour-supply-lines-20261219.md) by position. The experiments have separate starts. There was no continuous run from the vessel into Athens.

1. Load the port solids and the terrain, and use the port branch of the [walking surface](../../src/living/crowds.js). Sweep a 1.08 m wide square over each dry leg between Y = 1.601 and 3.32 m against all indexed port faces. This contains the 0.54 m radius test carrier on the level apron. The 1 mm floor exclusion keeps the paving out. The street joint inclines slightly and the fixed lower cutoff omits contact below that plane.
2. Traverse out and back with one spawn, the [walker](../../src/core/walker_controller.js) and [route follower](../../tools/west-gates-route.js), a 1.72 m standing height, 1.32 m/s stroll setting, 30 simulation updates per second and a 75 mm target tolerance. Repeat the bounding sweep between each consecutive pair of trace points. The 2,196 updates cover 96.317 m in total, including cornering, with zero port contacts, zero airborne samples, zero port-face intrusions and a 74.3 mm final miss. Centre and four ±0.15 m footing samples range from 1.589 to 1.600 m. This isolated return uses the loaded width in both directions. No rendering rate was measured.
3. Challenge the proxy. At u = −3 the direct inland line across v = 0 to −8 produces **407 face overlaps**, including timber near (−2.683, −4.703), inside the 0.54 m corridor. Increasing the first leg's radius to 0.64 m also catches the coping near (−12.010, 4.851). Each control returns zero collisions in 201 port-world capsule probes. The visible geometry therefore matters. Counts describe triangles, not individual objects.

No changes to runtime, census, survey, generated field, routes or source registers. No Chrome capture, populated run, customer movement or vehicle replay in this test. The carrier is a geometric proxy. No cargo animation or anatomical review follows from these numbers.

## Reproduction and review

Run from repository root with the existing local terrain and Node 25.1.0. The [trial](evidence/quay-transfer-trial.mjs), [results and input hashes](evidence/quay-transfer-20261219.json), [oar test](evidence/quay-transfer-oars.mjs), [oar results](evidence/quay-transfer-oars-20261219.json), [plan and section drawing](evidence/quay-transfer-plot.mjs) and [source diagram](evidence/quay-transfer-sources.mjs) are original evidence. The two data runs verify their assumptions. The four named suites passed 29 checks. All remain subordinate to the independent review.

```sh
node docs/coordination/evidence/quay-transfer-trial.mjs > /tmp/quay-transfer.json
cmp /tmp/quay-transfer.json docs/coordination/evidence/quay-transfer-20261219.json
node docs/coordination/evidence/quay-transfer-oars.mjs > /tmp/quay-transfer-oars.json
cmp /tmp/quay-transfer-oars.json docs/coordination/evidence/quay-transfer-oars-20261219.json
node docs/coordination/evidence/quay-transfer-trial.mjs --plan | rsvg-convert -o /tmp/quay-transfer-plan.png
node docs/coordination/evidence/quay-transfer-plot.mjs | rsvg-convert -o /tmp/quay-transfer-section.png
node docs/coordination/evidence/quay-transfer-sources.mjs | rsvg-convert -o /tmp/quay-transfer-sources.png
node --test test/attic-coast.test.mjs test/port-approach.test.mjs test/athens-timeline.test.mjs test/athens-board.test.mjs
node tools/athens.mjs check
```

For yard-reader via topography, reproduce the failing u = −3 control, challenge the grip assumptions and foot positions, and verify the join to the land study. Before any integration, coordinate water-port and the survey critic on placement. Retest loaded and empty equilibrium, steering, secure approach, moving grips and the full route separately in architectural and inhabited field reviews. The historical identification and operating sequence remain open.
