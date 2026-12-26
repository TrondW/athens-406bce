# Three further homes reach a lane

18 December 2026 UTC · lanes · R-0039 · hills with lane-probe, topography and east

[Access register](evidence/lanes-e6c39a7b.json) · [Stair turns](evidence/lane-walk-e6c39a7b.json) · [Routes considered](LANE-ROUTING-TRIAL.md) · [Street returns](PATH-LINKS-E6C39A7B.md) · [Earlier register](LANES-5D398484.md)

**4,485 of 4,891 audited plots have a model route.** The 406 remaining plots need investigation. The same 154 outside the audit have no route claim. No excavation identifies these households, their users or their access rights. The [street controls](../ROAD_EVIDENCE.md) and [limits on domestic interpretation](LIFE.md) still apply. The three homes remain private. A route to a provider ends outside its door. It grants no passage through a house, permission to trade at a rear entrance or evidence of an ancient address.

![North-up model map with all unresolved plots and details of the three connections](visuals/lanes-e6c39a7b.png)

## How the households connect

The details show house envelopes, earlier wear in grey and the three new 1.08 m tracks in violet. Dotted gaps join the stair foot to the start of the track. All upper endpoints stay fixed. The [five stair studies](LANE-PROBE.md) explain the changed lengths and the rejected cuts. The [replay on temporary geometry](LANE-REPLAY.md) predates installation. Use landing IDs to compare editions.

| Front | New trace, join and distance to street | Neighbourhood and limits |
|---|---|---|
| [1458](../Reconstruction.html#lot--6482--6049) | 785 joins 786 at the foot of 1460. Sacred Way at 43.69 m. | Inner Kerameikos. Leather and pottery plots neighbour a second home. Shortening the receiving stair by three treads makes room to turn outside both doorways. The nearest craft destination is a different pottery plot. |
| [6978](../Reconstruction.html#lot--6642-1413) | 3527 joins the second point of 3578 from 7069. Koile Road at 407.56 m. | Melite and Koile. Three houses and a textile lot surround a turning stair. The side turn remains part of the front. A short textile trip does not justify cutting across courts to avoid the much longer approach to water. |
| [8122](../Reconstruction.html#lot-1154-2780) | 4078 joins 4036 at 8028. Peripatos at 104.67 m. | Kollytos. All four nearest neighbours are homes. The bend clears the opposing cheek by just 3 mm beyond the required 548 mm radius in the model. Retest if any adjacent stair, planting or fixture moves. |

The [generator](../../pipeline/residential-paths.mjs) protects the earlier turning space at 6978 and 8028 against shortcuts. The [new turns](../../pipeline/facing-aprons.mjs) clear the fitted stair footprints. Without those margins seven old routes changed and side entry 10572 disappeared. Front 6842 stays unresolved. All 5,295 previous tracks, 71 direct starts, 180 side assignments and 31,374 prior journeys were retained. The model now has **5,298 tracks** including **1,676 shared**. Plot access divides into **3,830 front, 475 rear and 180 side**. An extra front on a served plot does not increase this count.

## Household travel

Distances below are metres along the graph to an exterior approach. The seventh choice combines prepared bread and produce by shorter walk. All 31,395 choices on the [atlas](../Reconstruction.html) were checked for an actual starting door of that plot, an appropriate destination, a finite chain, the destination door and the rounded distance. These graph checks include the eastern bank adjustment at trace 606. They do not establish passage for a specific load.

| Home | Water | Worship | Grain | Bread | Produce | Craft | Combined food |
|---|---:|---:|---:|---:|---:|---:|---|
| 1458 | 295 | 321 | 252 | 140 | 231 | 31 | Bread |
| 6978 | 473 | 460 | 442 | 475 | 909 | 19 | Bread |
| 8122 | 176 | 397 | 224 | 597 | 175 | 143 | Produce |

The 20:39 UTC installed run reproduced all **45 short returns** on 1458, 1460, 6978, 8028 and 8122. The 0.42 m radius walker used centre and ±0.12 m approaches at 30, 60 and 90 Hz. The 39,047 updates covered 850.5 m with a maximum deviation of 33.5 mm and no contact or lost support. Six carts, animals, 8,931 tree trunks and terrain were loaded. People were off. This covers the immediate stair turns. See east's [six longer returns](PATH-LINKS-E6C39A7B.md) for the route to street level.

The [independent 20:41 UTC walk](evidence/lane-reader-walk-20261218.json) reached all 21 service destinations and returned at ordinary width. At a 0.50 m radius eight of nine inbound delivery trials were clear. The bread return between [8740](../Reconstruction.html#lot-1109-3654) and 8122 finished with a herm pedestal contact near (−71.965, 166.808). Retain this wider turn for steering and separate review. The 597 m detour is a consequence of available graph connections. Do not assume the household used this seller. These tests leave customer handling, washing and refuse removal, field appearance, inhabited traffic and rights of entry open.

## Which gaps remain

| Area | Isolated | All fronts blocked |
|---|---:|---:|
| Melite and Koile | 106 | 17 |
| Kollytos | 94 | 20 |
| Industrial district | 45 | 8 |
| Kydathenaion | 38 | 12 |
| Skambonidai | 25 | 10 |
| Inner Kerameikos | 21 | 10 |
| Total plots | 329 | 77 |

- 187 of 468 disconnected areas concern unserved plots. They contain 356 memberships because 27 plots touch two areas. The largest groups are 248, 301 and 343 with 16, 15 and 12 homes respectively. Start at their perimeters and keep the intervening buildings intact. The 77 blocked plots occupy 63 separate 50 m cells. Inspect their landing and support before attempting an outward route.
- 519 fronts on these plots include 408 isolated and 111 blocked. Their 1,038 reference lines retain the previous measurements and warning flags after renumbering. The larger solver counts of 956 and 566 include plots with working alternatives. No viable additional side was found in the model. Ground prevents 296 side entries, panel geometry 69, slope 31 and construction conflicts 10.
- 153 first probes meet a building reservation or lack turning clearance. The remaining 34 start beyond 5 m. First inspect 5570 toward trace 2882 at 7.24 m and 7583 toward 3794 at 8.65 m. Skip [9574 across the basement reservation](LANE-RETURNS-REVIEW.md) and continue with 5220 toward 2604 at 9.46 m. Distances and twice the model house clearance are screening measures. Grades, usable widths, fixtures and actual movement remain unverified there.

## Reproduction

Builder 8c8451f0 · route module e6c39a7b · local generator report f20d7ab1 · atlas 1e334d73 · register dada28ab. The [audit](../../tools/lane-register.mjs) reads the local generator report, hashes all three inputs, verifies every landing assignment and compares the register byte for byte. It derives counts from the current scene. Use the read-only mode below for this edition. The optional publication mode creates a new revision only and refuses to overwrite a report.

```sh
node tools/lane-register.mjs
node tools/lane-register.mjs --map --highlight=1458,6978,8122 > /tmp/lanes-review.png
node tools/lane-replay.mjs --verify
node tools/lane-probe.mjs --installed --walk --carts --out=/tmp/lane-walk-installed.json
node --test test/lane-register.test.mjs test/lane-probe.test.mjs test/service-lanes.test.mjs test/bridge-display.test.mjs test/residential-paths.test.mjs test/service-paths.test.mjs test/service-alternatives.test.mjs
```

37 focused checks passed, including the [comparison of both registers](../../test/lane-register.test.mjs). The independent neighbourhood reader decides the review. Preserve prior reports and their original counts.
