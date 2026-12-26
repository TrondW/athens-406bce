# Household destinations after the atlas refresh

19 December 2026 Pacific · topography and independent reader desk20 · 30a1684 · [services](Board.html#services)

The rebuilt [atlas](../Reconstruction.html) 6062d71c reproduces the live routing graph, all 31,437 assignments, 42 newly connected choices and 19 workshop redirects in the [six-entrance comparison](PERIOD-SIX-REVIEW.md). This closes the current atlas comparison only. Keep the [historical limits](../HISTORICAL_BIBLE.md). These summer 406 BCE plots are inferred. A street-facing flag cannot establish public access, employment, drinking rights or deliveries.

## Workshop destinations

The [audit](evidence/servicegrid20-audit.mjs) varied craft eligibility while holding network points fixed. All 19 current destinations lack the street-facing flag. Seven households that formerly selected a textile workshop now select leather. Asking for textiles reaches the original workshop in each case for another 8–9 m one way. The other 12 retain their current distance. Requiring both the original craft and a street-facing lot yields four distinct destinations for the 19 origins. For the seven affected textile choices it adds 1,018–1,070 m relative to the current leather selection.

![Three workshop searches for seven inferred origins](visuals/servicegrid20.png)

Keep the broad craft choice labelled as proximity. For a specific delivery, use the [matched craft and frontage alternatives](evidence/servicegrid20.json) as separate exterior approach controls. The alternatives have no verified entry rights or loaded walks. No assignment was overwritten.

## Peripatos and supply

Replayed all seven [withdrawals](evidence/service-alternatives-1dc42c9e.json) independently with [the solver](../../tools/service-alternatives.mjs). All 703 [grain records](evidence/grain-alternatives-1dc42c9e.json) matched. Removing South Kollytos redirects 632 of those choices to Peripatos, raising its modeled total from 116 to 748. This is a stress test of alternative destinations, not simultaneous demand or capacity. The combined food category overlaps the specific searches.

At local (−75, 165), 390 ordinary category routes, 632 replacement grain routes and 103 replacement bread routes use the exact junction. Projecting the [guided lines](../../tools/pedestrian-line.mjs) in both directions against the herm at (−72, 168), radius 0.693 m, leaves at least 151.93 mm for a 520 mm walker radius. This is a planar check at one obstacle. It excludes other traffic, sight, loads, doors and the queue at the seller. D09 motion in both modes remains open.

## Reproduce

Run the audit from the root and compare stdout to the saved JSON. Desk20 reproduced it byte for byte. The [three new checks](evidence/servicegrid20-check.test.mjs) and related suite passed 51 tests.

```sh
node docs/coordination/evidence/servicegrid20-audit.mjs | cmp - docs/coordination/evidence/servicegrid20.json
node --test docs/coordination/evidence/servicegrid20-check.test.mjs test/{household-routes,peripatos*,service-alternatives,atlas-records,service-paths}.test.mjs
```
