# Two kerb shoulders on Koile Road

19 December 2026 UTC · summer 406 BCE · [services](Board.html#services) R-0039 · koile-edges with topography · for independent neighbourhood review by yard-reader

**All 93 full return tests clear on a single isolated street model.** At 30 Hz the northbound step at D now drops 120 mm. The [single-bevel approach](WESTERN-BREAK-20261219.md) still drops 216 mm. At the opposite bread crossing a whole second shoulder was invisible to the floor sampler. Using both bevels and reducing the exposed north face clears all 108 bounded circuits and all 216 repeats shifted 50 mm east or west. The shared street still has the original stones.

![Koile plan and counts](visuals/koile-edges-plan-20261219.png)

## How many trips reach these stones?

The [assignment check](evidence/koile-edges-plan.mjs) verifies the saved queue, the 2,000 complete newline-terminated records against [prefix 32728bc8](evidence/provision-barriers-2000-20261219.json) and each recorded choice. Row numbers here start at **one**. The [plan](evidence/koile-edges-plan.json) matches both orientations of the seven earlier kerb-axis intersections. One extra point on either side, where available, distinguishes nine approaches because B and E have two each. These are centre lines from the atlas. They do not establish pedestrian rights or excavated surfacing.

* A–E occur in 1,157 of 30,556 planned errands. Within the prefix, 75 cross A–E and 73 record their largest change there. This is **52 distinct ordered pairs** from 26 origins. The other two, rows 755 and 757, lead to the same landing via the separate uphill edge H. A recorded maximum can hide a second failure.
* Of the 73, 53 start in Melite or Koile, 14 in Kollytos and six at the industrial edge. Their modelled purposes are water 6, worship 6, grain 8, food 21, work 4, bread 22 and produce 6. The [bread landing](../Reconstruction.html#lot--7054-2490) receives 43 requests. Fourteen trips use a rear departure and 13 lack a public destination flag. Do not infer household status or permission from these searches.
* Including F and G gives 1,403 assigned errands, 94 in the prefix and 72 distinct ordered pairs there. F shows no peak warning here. G first occurs at row 4,345 of the saved queue, outside the prefix. Its local approach alone exposes eight failures in 12 installed circuits.

![Two sides of the bread crossing](visuals/koile-edges-section-20261219.png)

## Why the first fix missed a second drop

The [road generator](../../src/city/athens_roads.js) makes a nominal 440 mm stone with a 75 mm drop over 70.4 mm on each side. The [sampler](../../src/living/crowds.js) omits the inclined faces where the squared vertical normal falls below 0.6084. At E, the original uncached support is up to 248.5 mm below the top surface on the central section. Widening only the northwest bevel to 110 mm on A–E, including E in this control, still leaves a 188.9 mm deficit across the other shoulder. There is also a real step at the end of the incline. On D a 115 mm stride in plan can cross 211 mm of relief in that one-sided trial.

The [section probe](evidence/koile-edges-section.mjs) intersects the emitted, upward-facing stone, gutter and Koile road triangles against the exact terrain triangles used by the service scene. Compare the maximum height there with the uncached centre query using the existing wheel mode. The latter still applies the sampler's normal and lift tests. It omits the pedestrian cache and ankle allowance. Core terrain and the underlying height field differ by as much as 6.1 mm rounded up here. No ray measures the appearance of a lit material or the body in motion.

| Edge | Reference X, Z in m | Installed support deficit in mm | Largest visible step in trial in mm | Largest change in local walks in mm |
| --- | --- | ---: | ---: | ---: |
| A | −702.25, 236.892 | 234.5 | 119.6 | 146.1 |
| B | −737.75, 257.196 | 230.5 | 119.0 | 154.4 |
| C | −756.50, 262.042 | 222.0 | 65.2 | 94.9 |
| D | −722.25, 242.432 | 209.1 | 79.4 | 119.6 |
| E | −708.25, 234.433 | 248.5 | 94.7 | 162.5 |
| F | −721.00, 247.550 | 193.8 | 115.4 | 129.5 |
| G | −714.456, 243.840 | 212.1 | 117.8 | 127.1 |

The two middle columns use the central section at 1 mm intervals over 1.30 m, north to south. Repeating 50 mm east and west gives **27,321 samples** across A–G per variant. The largest absolute centre discrepancy in the trial is 5.24 mm. The largest top-surface change between points 115 mm apart on those sections falls from 265.57 to 163.80 mm. The 115 mm interval represents a straight frame at 3.45 m/s and 30 Hz. It does not bound arbitrary headings, sprints or timing stalls.

[Installed sections](evidence/koile-edges-installed-section.json) · [One side](evidence/koile-edges-shallow-section.json) · [Both sides](evidence/koile-edges-trial-section.json)

## The geometry tested

The [isolated generator](evidence/koile-edges-profile.mjs) reshapes two stations at each of seven crossings. On the southeast kerb use a 110 mm run with 75 mm fall on each shoulder. On the northwest kerb keep that profile facing the roadway. Extend the exposed northwest bevel to a 235 mm run and 170 mm fall. The bottom footprints, junctions, crown heights, gutters, track gauge and road remain fixed. At least 51 mm of flat top remains at every selected station. Adjacent triangles taper back into the original stone. All sampled winning kerb faces in the three sections per crossing have squared vertical normals above 0.646. No sampler exception, world edit or change to the 200 mm criterion.

The emitted road positions hash to d3e02292 and gutter positions to 2fe3172c in every main variant. The remaining curb positions more than 280 mm from the selected stations hash to e333b2cd. At the seven reference points, the plan gives 4.6 m nominal road width, over 87 m to the circuit axis, 583 m to a modelled bank and 966 m to the enclosing discs of burial footprints. At A the nearest projected vertex of the illustrative [jar installation](../../src/city/koile-load.js) is 2.44 m away. These are local model distances. The jar check measures vertices only. Keep the installation and closed gutter tests.

![Results of 108 trials per profile and 216 additional shifted trials](visuals/koile-edges-trial-20261219.png)

## Local returns

[Installed](evidence/koile-edges-installed-local.json) · [One side](evidence/koile-edges-shallow-local.json) · [Both sides](evidence/koile-edges-trial-local.json) · [Shifted](evidence/koile-edges-trial-shift.json)

The [scene](evidence/koile-edges-scene.mjs) loads the same collision world, terraces, road meshes, street objects, planted obstacles and six carts as the service walker. The [walks](evidence/koile-edges-walk.mjs) hold forward, turn to the next target within 170 mm and stroll during the last metre. Run each circuit from both ends at 30, 60 and 90 Hz with 0.42 and 0.52 m radii. The latter tests a lateral allowance. It has no carried object or animation. Each process starts the carts afresh and advances them across its cases. No archived traffic phase or pedestrian population is restored.

At (−722.230426, 242.363252), tick 173 still drops **215.72 mm** with one bevel. The trial drops **119.64 mm** at that same tick, position and both radii. Here D starts on the north side and turns back from the road. The saved local line comes from row 50, so this orientation uses the reverse flag. Across A–G the installed, one-sided and two-sided variants clear 18, 74 and 108 of 108 circuits respectively. The 216 shifted repeats all clear with a peak 166.33 mm rounded up. The unshifted and shifted trials make 27,104 additional positional capsule checks near crossings with zero hits. Twenty-four uncached samples around each radius find rises as high as 321 mm relative to the pedestrian centre. The rim check measures uneven support. Foot placement requires a separate test.

## What happens beyond the crossings?

![Full routes through Koile and the remaining peak positions](visuals/koile-edges-full-20261219.png)

[Installed full routes](evidence/koile-edges-installed-full.json) · [A–G trial full routes](evidence/koile-edges-trial-full.json)

Repeat each of the 72 distinct recorded pairs once at 60 Hz and ordinary radius, including 18 clear comparisons. These circuits cover 74.844 km and 1,540,766 ticks per variant. For all 72, the length walked, turn tick, final tick and finish error in the main trial equal the frozen records. **69 clear**, including 51 of the 52 pairs that peaked on A–E. The largest standard support change within 760 mm of any crossing A–G is 127.8 mm. A further 18 full circuits at 520 mm radius, both starts and all three rates, cover rows 417 (E and A), 603 (F and D) and 1375 (C and B). All 18 clear with maximum change 150.4 mm. None clear on the installed street. The wider runs over G are bounded checks only.

| Row | Return leg in the model | Remaining peak with A–G changed |
| --- | --- | --- |
| 755 | From [3092](../Reconstruction.html#lot--7054-2490) to [3064](../Reconstruction.html#lot--7095-1604) | H, 240.54 mm down at tick 3,973 |
| 1091 | From [3092](../Reconstruction.html#lot--7054-2490) to [4936](../Reconstruction.html#lot--6858-2386) | I, 208.01 mm up at tick 1,192 |
| 1386 | From [1397](../Reconstruction.html#lot--7215-2614) to [3064](../Reconstruction.html#lot--7095-1604) | H, 240.55 mm down at tick 4,974 |

H at (−660.366, 197.128) is an unchanged control uphill. It accounts for six recorded peak warnings, all from plot 3064, across five ordered pairs. I at (−686.721, 226.179) is a second failure masked by the original 238 mm drop at A. Its route home is only 28.5 m each way. The original assigned food and bread calls on this route share a landing.

### Two uphill approaches and the edges of the walking corridor

![Separate uphill approaches at H and I](visuals/koile-edges-uphill-20261219.png)

The [uphill challenge](evidence/koile-edges-uphill.mjs) uses the original A–G trial as a [control](evidence/koile-edges-control.json). [Extend](evidence/koile-edges-extended.json) the north profile at H and south profile at I, two stations each. On both uphill approaches, start at either end of the bounded path at 30, 60 and 90 Hz, with both radii and nominal or ±50 mm X coordinates. The control clears six of 72, the extension all 72. The whole-route results improve from zero of 26 to 26 of 26. H covers ordinary departures and wider reverse starts for its five pairs at 60 Hz, plus wider starts in both directions at 30 and 90 Hz on row 755. I covers row 1091 at all three rates, both starts and both radii. The 60 Hz standard peaks on the three previously failing routes now measure 126.1, 133.0 and 116.8 mm respectively.

![Wider edge probes across the walking corridor](visuals/koile-edges-verge-20261219.png)

The [verge challenge](evidence/koile-edges-verge.mjs) adds 105 × 151 points spaced 10 mm apart per crossing, across X ±520 mm and Z ±750 mm. This is a rectangle around each reference point, independent of the route and the perimeter samples. With the four uphill stations added, five support samples at B still miss stone by over 10 mm and 15 at I do too. The largest deficits are 224.8 and 159.4 mm on faces 40482 and 40349, where the stone tapers back to the original section. Use the same southeast profile for one more station per crossing. The added centres are (−733.73983, 255.06202) and (−690.18857, 229.25607).

The [result](evidence/koile-edges-verge.json) has no remaining shortfall above 3.6 mm across 142,695 points. All 176 walk trials clear, including the previous 98, both local B approaches and all six distinct B pairs. Higher readings need separate attention. The maximum excess in each window at A, C, D and E is 83.0, 63.4, 55.1 and 94.2 mm. These are isolated sample differences at a sharp edge. They cannot be excluded just because the controller completed the walk.

## A single combined retest

![All 72 original pairs across the three versions and the additional checks](visuals/koile-edges-combined-20261219.png)

The [combined loader](evidence/koile-edges-combined.mjs) uses the fourteen initial stations plus the six recorded in the verge challenge. The [full replay](evidence/koile-edges-combined.json) clears **93 of 93 circuits** on that one geometry. All 72 original pairs and all 18 wider repeats keep the installed length, turn, tick count and finish. The other three are ordinary departures on rows 1078, 1384 and 1912 at 60 Hz. Together they cover 78.043 km and 1,607,591 ticks. The largest support change is 192.98 mm, on row 1384 near (−629.43, 177.65), with only 7 mm to spare. Keep that point in the next challenge.

The [road-only audit](evidence/koile-edges-seams.mjs) independently compares the production centre sampler and strict triangle intersections over all nine windows. The [four high readings](evidence/koile-edges-seams.json) fall immediately outside bevel triangles 40393, 43529, 43439 and 43399. The second barycentric weight ranges from −0.00008674 to −0.00000796. The sampler accepts weights down to −0.0001, so these points get the height of the nearby stone. In each case a strict ray 0.05 mm away recovers the high surface within 0.018 mm. The other 142,691 samples differ by less than 5.71 mm. Retain the four discrepancies. This is a finite grid, and the test changes no global tolerance.

The ten receipt checks and 46 related tests passed serially. The concurrent publishing test was excluded from this single-thread run. The combined profile also passed all five jar and rack tests and 16 street tests on its own geometry.

## Dating and follow-up

The [roads register, f038](../../data/archaeology/roads.json) and [Western Hills register](../../data/archaeology/hills.json) cite Ficuciello [38], Thompson and Scranton pp. 313–316, fig. 27, and Leka p. 231 for the valley, variable limestone carriageway and wheel marks about 1.4 m apart. The [survey](../../data/survey/hills.json) assigns a 65 m uncertainty to the fitted route. The [map check](../WESTERN_HILLS.md) has 37.3 m held-out RMS error. The northern channel is separately unresolved. Its inferred half-metre section and unknown outlet do not establish the model gutters or any sealed 406 BCE phase. Keep the later cross-wall and portals excluded. The geometry here adapts an interpretive street detail. It cannot date a bevel, prove a door right or place a drain.

**Hold for yard-reader.** Challenge starts, loading, transitions between the widened and untouched stones and actual approaches to the seven landings. Ask roads-survey and hills to examine the exposed course, gutter lip, grade and rack on both sides before any adoption. Verify body, carried load, customers, suppliers and residents in separate architectural and occupied walks under the [field protocol](../visual-review/WORKFLOW.md). Preserve [prior returns](YARD-READER-EXTENTS-20261219.md), including access, storage, private washing, baking, waste, the camp passage and cart timing. No Chrome, scene score, collision rule change, survey adjustment, census update, production edit or lighting pass here.

## Reproduction

Athens working tree 63e5d22 · Node 25.1.0 · SHA-256 prefixes for atlas 594c54ad, wear 1dc42c9e, roads 40863a5e, sampler e6306cfa and controller 0acd3ae9. The receipts include dependency hashes. Use the same local terrain, assets and a free performance window. Only regeneration of the plan reads the archived census stream. The scripts check pacing and archive flags and yield twice the circuit time between cases. Keep processes serial. The full runs take several minutes each.

~~~sh
e=docs/coordination/evidence/koile-edges-
export UV_THREADPOOL_SIZE=1
node --v8-pool-size=1 ${e}plan.mjs | cmp - ${e}plan.json
for mode in installed shallow trial
do
  node --v8-pool-size=1 ${e}section.mjs "$mode" --carts | cmp - ${e}$mode-section.json
  node --v8-pool-size=1 ${e}walk.mjs "$mode" local --carts | cmp - ${e}$mode-local.json
done
node --v8-pool-size=1 ${e}walk.mjs trial shift --carts | cmp - ${e}trial-shift.json
for mode in installed trial
do
  node --v8-pool-size=1 ${e}walk.mjs "$mode" full --carts | cmp - ${e}$mode-full.json
done
node --v8-pool-size=1 ${e}uphill.mjs trial local --carts | cmp - ${e}control.json
node --v8-pool-size=1 ${e}uphill.mjs trial local --carts --extend | cmp - ${e}extended.json
node --v8-pool-size=1 ${e}verge.mjs trial local --carts --extend | cmp - ${e}verge.json
node --v8-pool-size=1 ${e}combined.mjs trial full --carts | cmp - ${e}combined.json
node --v8-pool-size=1 --import ./${e}combined.mjs ${e}seams.mjs | cmp - ${e}seams.json
for id in plan section trial full uphill verge combined
do
  node ${e}plot.mjs --$id | rsvg-convert | cmp - docs/coordination/visuals/koile-edges-$id-20261219.png
done
node --v8-pool-size=1 --test --test-concurrency=1 --test-skip-pattern="concurrent processes" ${e}check.test.mjs test/koile-6978.test.mjs test/household-census.test.mjs test/koile-load.test.mjs test/gl-street.test.mjs test/athens-board.test.mjs test/athens-timeline.test.mjs
node --v8-pool-size=1 --import ./${e}combined.mjs test/koile-load.test.mjs
node --v8-pool-size=1 --import ./${e}combined.mjs test/gl-street.test.mjs
node tools/athens.mjs check
~~~

[Receipt tests](evidence/koile-edges-check.test.mjs) · [Figures](evidence/koile-edges-plot.mjs)
