# Five journeys to an exterior landing in South Kollytos

21 December 2026 UTC · visitor60 for hills · lanes · Independent challenge assigned to visitor60-reader

The second isolated fit lets a visitor turn at A and finish at the foot of 8573 without adding a public graph link. The turn shortens each new shrine visit by 15.959 m one way. Retain it as a candidate for live comparison. Do not assign entry rights or install either street fit. The shrine is a generated model. The [visitor evidence](visitor-axis54.md) and [earlier neighbourhood return](LANE-NIGHT-CRITIC-363-20261219.md) explain the uncertainty.

![Model plan with the terminal turn and five one-way comparisons](visuals/visitor60.png)

## Three ways to handle a visit

1. **Keep the old alignment.** In [229de531](evidence/visitor60-first.json), the visitor turns back by 176.81° and almost retraces the last spur. The five one-way lengths are 97.73, 82.97, 69.03, 44.05 and 26.99 m in ascending landing order. The alternate [846f646f](evidence/visitor60-apart.json) separates the two paths. Its shared junction leaves a 17.459 m detour around a 1.50 m gap.
2. **End at the exterior landing.** In 846f646f only, the [trial instruction](evidence/visitor60-terminal.mjs) checks the origin cohort, destination, service type and all five final vertices. From (80, 350.7), follow existing wear to A (80, 352), turn to B (78.5, 352) and return to A. The graph contains no new vertex or edge. A one-way graph edge into B would still allow a 4.158 m shortcut toward Q. Keeping this a per-visit instruction prevents it. The 64 existing outside visits retain their own approach. The shrine self-assignment stays in place.
3. **Withhold 8573 as a provider.** The alternate run omits this shrine from the solver's eligible destinations, leaving the building and access network intact. All 69 outside requests plus its self-assignment get model alternatives. Outside visits split between lot-1709-3709 (26), lot--362-2651 (26), lot-1065-5431 (10) and lot--1932-3338 (7). The former self-assignment also reaches lot-1709-3709. The five new homes all reach that same site. Among the 69 outside requests, rounded distances increase by 5–137 m compared with the graph route in each fit. No claim follows about admission at those other sites. The other 64 existing outside requests were recomputed but not physically replayed here.

The terminal route is a measured visitor line. Existing atlas distances still describe graph travel. A future viewer must label the visitor distance separately or recompute it for display. For each trial the replay checked 5,045 plots against all seven series. The five proposed openings added 35 assignments, all matching archived providers and rounded costs. All 31,437 existing assignments kept their costs, providers and every route point. This includes water, grain, food, work, bread and produce. Within the second trial, routing the visitor line differently leaves 35,310 of 35,315 records untouched, including empty entries. The graph digest is unchanged. Withholding the provider affects no other assignment. Both trial fits still leave 395 plots without routes within the audit, plus 154 exclusions. The installed model still has 400 unresolved plots within the audit. Do not combine the counts with the western pocket.

## Movement and limits

Each isolated model ran 60 returns to the shrine and 20 to the alternate. For each home the trial used 30, 60 and 90 Hz at the shrine, and 60 Hz at the alternate. Both starts and both fixed radii (0.42 and 0.50 m) were tested over the full distance. Six carts advanced continuously per model among 8,931 tree trunks. No people were enabled. The controller walked at stroll speed with 80 mm target tolerance. All 160 returns cleared over 1,368,810 ticks, with no contact, airborne tick or spawn displacement. Maximum adjacent ground change was 136.78 mm or less. The largest return error was below 79.54 mm. The tests also apply the census classifier to the saved rows.

The direct turn has 610 mm clearance to the nearest stair reservation, sampled local grade below 3.93% and no civic exclusion crossing. The [earlier wear and contact transect](evidence/lane-night-critic-363-gap.json) covers this same 1.50 m segment on the regenerated 846f646f geometry. Neither that transect nor these trips demonstrate safe passing. Even two 0.42 m radius circles occupy 1.68 m side by side on a 1.08 m strip. A 0.50 m radius tests width only. Keep loaded carrying, opposing occupancy, street margin evidence F031/F032/F036, supply capacity, 6978 and both 182 schedules open. Matched walking in quiet and inhabited Chrome remains necessary. No footage, historical street placement or construction acceptance is implied.

## Reproduction

The [isolated runner](evidence/visitor60.py) uses a new temporary directory per candidate and deletes it on exit. The archived generator names atlas 594c54ad. The [loader](evidence/visitor60-loader.mjs) pins the current 98bae423 atlas in that input guard only. It retains the original source checks. Generated path and solver report digests must match the archived records before the [assignment comparison and replay](evidence/visitor60-replay.mjs) can run. The current atlas itself is then checked against the new results. No shared generator, atlas, registration, collision or gameplay source changed.

Run from the repository root, outside performance captures. The final command rebuilds the [measurement plot](evidence/visitor60-plot.py).

```sh
python3 docs/coordination/evidence/visitor60.py
node --test --test-concurrency=1 docs/coordination/evidence/visitor60.test.mjs test/{household-routes,service-paths,household-census}.test.mjs
python3 docs/coordination/evidence/visitor60-plot.py
```

All 25 tests passed. The route fixtures and [regression checks](evidence/visitor60.test.mjs) distinguish an exterior visit from general movement.
