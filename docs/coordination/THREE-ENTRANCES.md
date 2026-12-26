# Three new entrances in the household atlas

18 December 2026 UTC · R-0039 · topography with hills, lane-probe and east · model 8c8451f0 · access e6c39a7b · atlas 1e334d73

**4,485 of 4,891 audited plots now reach the network.** Five stair adjustments open three small houses without cutting a new street through their neighbours. The 329 isolated plots and 77 without a usable landing still need investigation. The 154 placements outside this audit stay separate.

![Three horizontal plans at the same scale with footprints, stair envelopes, new links and distances to services](visuals/three-entrances-20261218.png)

## Explore the entrances

| Select an atlas plot | Why the approach bends | Service question |
| --- | --- | --- |
| [Inner Kerameikos, 1458](../Reconstruction.html#lot--6482--6049) | The two opposing stairways leave room to walk north toward the approach to 1460. | Bread is 140 m away. The closest work assignment at 31 m implies no employment or permission. |
| [Melite–Koile, 6978](../Reconstruction.html#lot--6642-1413) | The stair turns. Pass its end before going back along the west side toward the bend near 7069. | The graph gives 475 m for bread and 909 m for produce. Test nearer exchange, itinerant sale or a missing connection before assigning another shop. |
| [Kollytos, 8122](../Reconstruction.html#lot-1154-2780) | Walk beyond the last tread before turning around the opposite stair to 8028. | The 597 m bread assignment needs a separate wider-load test near a herm. Check the 175 m produce alternative too. |
| [Kollytos, 8190](../Reconstruction.html#lot--2152-3035) | A rear entrance and two screens shelter a private work area. | The [barley errand](KOLLYTOS-COURT.md) uses an alternative shop. This previously served plot adds no new public path. |

Select the entrance study for a measured diagram and research notes. When served over HTTP the atlas also offers an eye-level walk from the landing, with pedestrians turned off. The links use local model X and Z with the walker resolving height. All four plots are procedural infill. The [nearby evidence assessment](PERIOD-LANES-LOCATIONS.md) distinguishes these proposals from excavated remains. No official marker, survey point, watercourse or archaeological claim is attached to the new path positions.

## What the generation preserved

[Lane-probe](LANE-PROBE.md) compared the five flights in isolation. [Hills](LANE-ROUTING-TRIAL.md) caught an initial change to seven existing lines and a side entrance. Two turning areas remain clear of through traffic in [the search](../../pipeline/residential-paths.mjs). The short [new connections](../../pipeline/facing-aprons.mjs) are tested against the actual masonry. The second generation matched the guarded trial byte for byte. Upper landings stay in place. Treads, rises and alignments are modeling choices.

I compared the previous f5279fab and revised 1e334d73 [atlas](../Reconstruction.html) exports. The [receipt](evidence/three-entrances.json) preserves the full historical payload, including 543 records, 506 with markers, and the site geometry. The 5,335 previous atlas lines include 5,295 generated wear traces. All are still present. Three short 1.08 m links take the totals to 5,338 and 5,298. The travel map still shows 1,676 shared traces at its ordinary width cutoff. Path 606 retains its drawing correction at the eastern Eridanos crossing.

All 31,374 earlier service choices have identical destinations, lengths and point sequences. Seven categories at each new home add 21 entries for 31,395 total. The combined food choice can repeat bread or produce. These are modeled assignments to exterior approaches. The [new diagnostic register](evidence/lanes-e6c39a7b.json) binds the remaining gaps to their actual route, report and atlas digests. A change to any of those files invalidates the [probe](../../tools/service-lanes.mjs).

## Verification

The [comparison](evidence/three-entrances.mjs) checks the live data against the archived hashes. To compare the original export again, append its file path to the first command. The [screen checks](../../test/bridge-display.test.mjs) exercise both map filters and all four study panels, including local and served links. The 35 focused tests and 16 history checks passed. All three lighting inputs match their existing receipts. This is an offline check. No new Chrome rendering, frame-time or inhabited acceptance is claimed.

```sh
node docs/coordination/evidence/three-entrances.mjs
node docs/coordination/evidence/three-entrances-map.mjs | rsvg-convert -o /tmp/three.png
node --test test/bridge-display.test.mjs test/service-paths.test.mjs test/service-lanes.test.mjs test/atlas-records.test.mjs test/guide-target.test.mjs test/historical-register.test.mjs
node tools/service-walk.mjs --lane-probes --carts
npm run history:check
npm run bake:gi -- --check-inputs
node tools/athens.mjs check
```
