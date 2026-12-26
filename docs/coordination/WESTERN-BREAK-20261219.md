# Koile Road and the missing support at the kerb

19 December 2026 UTC · R-0039 · services · western-break for topography · independent neighbourhood review requested from provision-reader

**The walker gets home. The sampled floor drops through a visible bevel.** At the bread crossing the kerb is as much as 235 mm higher than the accepted surface. An isolated change to one edge of the modelled stone clears the three requested crossings across 36 local circuits. Retain the installed model pending the separate 30 Hz failure, the untouched opposite crossing, historical review and live checks.

![Koile kerb section at the bread approach and maximum floor changes at six crossings](visuals/western-break-20261219.png)

## How often does the route cross each edge?

The [plan receipt](evidence/western-break-plan.json) records all selected row numbers, plot indices, service codes and crossing order on atlas 594c54ad and wear 1dc42c9e. I checked the queue digest and projected each of its 30,556 assigned walking lines onto the two model kerb axes, 2.54 m either side of the straight from (−695, 230) to (−815, 298.57). The interval also contains three other crossing lines with 252, 40 and seven assignments. Counts below concern the four indicated lines. Multiple errands may use one ordered pair and a single journey can cross two edges.

| Edge and model X, Z in metres | Assignments | Ordered pairs | First 480 crossing here | Largest jump recorded here |
| --- | ---: | ---: | ---: | ---: |
| A · −702.25, 236.892 | 683 | 344 | 16 | 14 |
| B · −737.75, 257.196 | 178 | 166 | 1 | 1 |
| C · −756.50, 262.042 | 552 | 460 | 6 | 3 |
| D · −722.25, 242.432 | 131 | 130 | 2 | 1 |
| Unique A–C | 1,113 | 774 | 20 | 18 |
| Unique A–D | 1,137 | 798 | 21 | 19 |

A serves 339 food and 339 bread searches, plus one each for the other five services. B carries 107 grain queries. D includes 125 water searches. Together A–D connect 340 origins to seven destinations. These are planned crossings, with no assumption that all would fail. The first 480 newline-terminated rows of the ongoing run have SHA-256 prefix 90f15f4a5ece. This separate sample includes the earlier 150. All 21 matching rows made the turn and returned with a support warning. Row 53 crossed C and A. Its 238 mm headline drop at A hid a 225 mm rise at C. Rows 417 and 419 also traversed A but peaked at E.

## Cause and isolated trial

[Road construction](../../src/city/athens_roads.js) builds a 0.44 m arterial kerb whose upper bevel drops 75 mm over 70.4 mm. The [sampler](../../src/living/crowds.js) requires a squared vertical normal of at least 0.6084 for this mesh. A downward ray through the visible stone found an unbroken upper ramp where the sampler dropped to the roadway or terrain. The section uses 361 samples at 1 mm spacing per site, comparing the highest road or kerb triangle and terrain to uncached centre support. The walkers separately used the ordinary pedestrian cache and ankle offsets.

| Edge | Kerb faces, zero-based | Original → trial squared normal on first face | Original ray step / original centre step, mm | Worst local circuit, mm | Local clear before → trial |
| --- | --- | --- | --- | --- | --- |
| A | 40392–3 | .46639 → .67877 | 84 / 235 | 240 → 172 | 2 → 12 |
| B | 40492–3 | .46380 → .67268 | 69 / 231 | 240 → 186 | 0 → 12 |
| C | 43528–9 | .46330 → .67213 | 162 / 222 | 228 → 197 | 0 → 12 |
| D | 43438–9 | .46531 → .67619 | 150 / 209 | 222 → 216 | 0 → 10 |
| E · unchanged | 43398–9 | .46678 | 189 / 249 | 268 → 268 | 0 → 0 |
| F · unchanged | 40442–3 | .46533 | 52 / 194 | 182 → 182 | 12 → 12 |

The [isolated loader](evidence/western-break-walk.mjs) moves only the upper vertex on the generator's B side 39.6 mm towards the crown at the two cross sections flanking each of A–D. This makes the bevel 110 mm wide. Adjacent triangles taper back to the original section. It preserves top elevation, outer outline, gutter, wheel tracks, road axis, walking line, sampler and 200 mm test. The four trial centre sections now follow the visible surface to within 0.1 mm. Sites E (−708.25, 234.433) and F (−721, 247.55) retained identical local walks and profiles in both runs.

[Installed](evidence/western-break-installed.json) and [trial](evidence/western-break-trial.json) each contain 72 local circuits and 21 full return tests. Local tests start at either end, run at 30, 60 and 90 Hz, and use radii 0.42 and 0.52 m. Full tests use all 14 distinct observed pairs at 60 Hz, repeating rows 50, 52, 53, 84, 233, 328 and 417 with the wider capsule. This simulates a lateral load allowance only. Six moving carts run continuously from the same fresh initial state per variant. The archived cart phases are not restored. No cart route follows Koile itself and ambient pedestrians are off.

* The original 14 standard replays match the archived tick, turn, finish, jump and peak location exactly. Across all 21 full tests per variant, each set covers 22.66 km and 466,804 ticks. No contacts, spawn shifts or air time occurred. Maximum finish error was 163 mm. The smoothed foot height changed at most 74 mm per tick.
* **0 of 21 → 19 of 21 clear.** Thirteen standard and six wider returns clear in the trial. The two misses are the same 27 m route from lot--6957-2154 to the bread landing at lot--7054-2490. Its A crossing improves to 171 mm, but E still drops 257 mm at tick 926.
* **Hold D.** At 30 Hz returning north from the road, tick 173 drops 215.72 mm at (−722.2304, 242.3633) at both radii. The other ten D circuits clear. C peaks within 4 mm of the limit. Check approach phase and the exposed vertical face before any adoption. Neither a smoother camera nor a looser threshold resolves this.

H02–04 and LIFE-01/02/07 apply. [Western Hills registration](../WESTERN_HILLS.md) gives 37.3 m held-out RMS error. The line, bevel, service assignments and landing use are interpretations. A well, shop or private entrance still needs a separate access check. No ancient kerb detail, doorway right or actual loaded gait is established. Roads-survey and hills should review the D and E sections and the nearby jar rack with topography before any shared change. Repeat both directions in architecture and occupied Chrome sessions under the field owner's reservation. No source, shared asset, atlas, campaign or production change here.

## Reproduce from the Athens root

Use the same local archive for the first comparison. The walking trials only need the saved plan, matching scene inputs, and a free timing window. Each process yields twice its walk time after each test. The saved receipts include input hashes, including roads 40863a5e and sampler e6306cfa. The tests check both failures and passing controls. All 32 focused checks and 21 additional road and cargo checks with the trial active passed. The desk check passed separately.

```sh
e=docs/coordination/evidence/western-break-
node ${e}plan.mjs | cmp - ${e}plan.json
node ${e}walk.mjs --carts | cmp - ${e}installed.json
node ${e}walk.mjs --carts --trial | cmp - ${e}trial.json
node ${e}plot.mjs | rsvg-convert > /tmp/western-break-review.png
node --test --test-concurrency=1 ${e}check.test.mjs test/household-census.test.mjs test/koile-6978.test.mjs test/koile-load.test.mjs test/gl-street.test.mjs
node --import ./${e}replay.mjs test/koile-load.test.mjs
node --import ./${e}replay.mjs test/gl-street.test.mjs
node tools/athens.mjs check
```

[Verification](evidence/western-break-check.test.mjs) · [Network count](evidence/western-break-plan.mjs) · [Trial test loader](evidence/western-break-replay.mjs) · [Figure](evidence/western-break-plot.mjs)
