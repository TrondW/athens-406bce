# Three contacts at the corner and a western pocket to test

19 December 2026 UTC · R-0039 · lanes · hills · summer 406 BCE model

![Three ordinary walks cleared, while each wider journey made 19 frames of house contact](visuals/hills-night-retest-20261219.png)

## Why the corner still matters

I repeated the [six exterior returns](evidence/hills-night-retest-20261219.json) for landing 9747 on builder a5b6b12f, routes 1dc42c9e, atlas 594c54ad and steering 4db025d7. Two fresh runs agreed with the [earlier full sample](evidence/six-errands-axis.json) at stored precision. The three 0.42 m radii cleared. All three 0.50 m radii struck a house over 19 frames near (−225.640, 622.736) on the path serving 9750. The routes to water (507 m), grain (1,022 m) and bread (871 m) finished in both directions. The 60 Hz trials included six carts, 8,931 trunks and no people. Different traffic phases remain open. The [independent finding](LANE-READER-INSTALLED-20261218.md) counts 316 assignments through the affected segment. Director owns the separate steering experiment.

## Choosing the next group

[All 187 pockets](evidence/hills-night-screen-20261219.json) cover 329 distinct isolated plots and 356 memberships in the [installed register](evidence/lanes-1dc42c9e.json). Keep 71 blocked and 154 outside the audit separate. The search seeded earlier vertices with a successor in a 32 m margin around each group's landing bounds. A local 1/6 m grid rejected centres closer than 0.70 m to model obstructions including turning reserves. On unrouted flights only, it considered the same tier or one lower tier, scales 0.80–1.00, trial width up to 1.72 m and estimated rises 0.08–0.216 m. Grid edges count equally including diagonals. This optimistic screen combines possible changes, samples only cells and may miss alternative paths. It ranks follow-up work. Continuous clearance, terrain, tree protection, water, civic exclusions, walls and a playable route need separate tests.

- Pockets 248, 301 and 343 contain 16, 15 and 12 homes respectively. None yielded a lead in this search. This leaves every one open. For fronts 5570 and 7583, sweeping a 0.548 m radius directly to the nearest shared atlas reference hit additional obstacles even after discounting the departing stair. The [recorded boxes](evidence/hills-night-screen-20261219.json) identify the full obstacles for retest.
- At 363 the grid indicated four plots. The most productive lines needed several flight changes. Two fronts near one change at 8488 both belonged to the same plot. At 34 one lead used a changed flight and one used none. Neither screen certifies a valid path.
- Only flight **4787** appeared as a sole change for three distinct plots. Test 4890, 4892 and 4991 at pocket 182 in the industrial district. Keep the existing service door 10464 at the neighbouring property, and start the shared passage beyond that door. Do not send customers through the court. The western tail of the [Marble Workers alignment](../ROAD_EVIDENCE.md) is conjectural and the fitted oven describes household use. No new street, excavation or ancient access right follows.

## Reproduce from the repository root

```sh
node tools/lane-register.mjs
node docs/coordination/evidence/hills-night-screen-20261219.mjs | cmp - docs/coordination/evidence/hills-night-screen-20261219.json
node docs/coordination/evidence/hills-night-retest-20261219.mjs --carts
node docs/coordination/evidence/hills-night-retest-20261219.mjs --map | rsvg-convert -o /tmp/hills-night-corner.png
```

The [replay](evidence/hills-night-retest-20261219.mjs) selects only those three errands from the established six-entrance trial. The [screen](evidence/hills-night-screen-20261219.mjs) reads the current plan. No working geometry, approved graph, camera, atlas or bake changed. Independent neighbourhood review, access rights, field evidence and separate inhabited checks remain outstanding.
