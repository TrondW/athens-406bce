# Koile's last turn to water

19 December 2026 UTC · [services](Board.html#services) R-0039 · summer 406 BCE model · koile-edges with topography · [independent review by yard-reader](YARD-READER-PORCH-20261219.md) requested again

**A four-section addition to the earlier trial clears all 300 full returns and 216 bounded returns in an isolated model.** The [24-section result](evidence/koile-range-grid4.json) keeps the largest whole-trip change at 174.131 mm. The two shifts reported by yard-reader now peak at 161.507 and 125.646 mm. A newly discovered southward failure now peaks at 130.565 mm. The shared road remains unchanged. Nine high edge samples and the occupied field review remain open.

![Full matched return walks before and after the four-section addition](visuals/koile-range-return-20261219.png)

## What broke at the end of trip 1384?

The [previous trial](KOILE-EDGES-20261219.md) fixed the crossing at H near (−660.37, 197.13) m. The end of that same 110 m search from [the oven lot](../Reconstruction.html#lot--7095-1604) to [the water landing](../Reconstruction.html#lot--6257-1873) crosses the southeast kerb at J. The unshifted route leaves less than 3 mm of margin at 90 Hz in reverse. A very small change to the turn removes that margin.

![Support changes for both starts at each frame rate](visuals/koile-range-cross-20261219.png)

The [control](evidence/koile-range-before.json) reproduces all 30 [critic records](evidence/yard-reader-porch-koile.json) for turn, ticks, finish, distance, spawn, air, contacts, support change, peak position and status. It preserves the first 27 challenges in order and repeats the three ordinary walks after the expanded tests. The animated foot movement also matches for the first 27. In a preliminary run, starting with the failed reverse walk instead changed its maximum foot movement by about 0.004 mm. Report the largest **support change** separately from animated foot motion.

Leave the endpoints and historical axis fixed. Shift only waypoint index 18 from (−629.50, 177.50) m. Positive X points east, positive Z south. Of 54 full loaded returns on the unchanged 20-station trial, three exceed the existing 200 mm limit. The control file also retains five ordinary-radius challenges and three ordinary regression trips. None of the 62 trips has a blocked return, air time, spawn correction or contact. The original census maximum was at H, so it could mask another fault at J.

| Shift | Starting direction | Tick | Support drop | With two additional stations, whole-trip peak |
|---|---|---:|---:|---:|
| 50 mm east | Reverse at 30 Hz | 31 | 200.554 mm | 161.507 mm |
| 50 mm east | Forward at 90 Hz | 3517 | 200.214 mm | 125.646 mm |
| 50 mm south | Forward at 60 Hz | 2343 | 201.386 mm | 130.565 mm |

## Which surface carries the foot?

The [probe](evidence/koile-range-rays.mjs) intersects the emitted upward-facing road, gutter and kerb triangles against the core terrain triangles. It compares this maximum with the live sampler's uncached centre query in wheel mode. On the two eastern failures, face 40162 has squared vertical normal 0.46608. The [sampler](../../src/living/crowds.js) excludes slopes below 0.6084 on this measure. The [old raw support](evidence/koile-range-rays-before.json) falls 203.89 and 204.74 mm below the stone. A radius change or global collision adjustment would leave the missed triangles in place.

The [eight ankle samples](evidence/koile-range-ankles.mjs) contribute exactly 10.41 mm rounded on each old failure. On a fresh sampler, every [first and repeat query](evidence/koile-range-ankles-before.json) matches the failing pedestrian height exactly. None has a flat footprint eligible for reuse. The omission therefore persists without a cached value. At the same points the [wider bevel](evidence/koile-range-ankles-pair.json) admits face 40163 at 0.67792. The centre agrees with the surface to numerical precision before the 10.25–10.49 mm ankle allowance.

![Matched sections of the original and wider southeast bevels](visuals/koile-range-section-20261219.png)

The [two-station profile](evidence/koile-range-profile.mjs) changes both 70.4 mm bevel runs to 110 mm on the southeast edge. The fall stays 75 mm. Each station is a transverse section of the generated ribbon. The count says nothing about excavated blocks. The [two-station walks](evidence/koile-range-pair.json) all clear, including the diagonals. Yet 520 mm west, the [two-station ray test](evidence/koile-range-rays-pair.json) finds a 187.04 mm deficit at (−629.913, 178.373) m on face 40169. The 10 mm grid missed this portion of the transition. Keep this variant as a negative control for surface agreement.

The [third station](evidence/koile-range-extend.mjs) carries both bevels southwest. At x = −629.913 m, face 40169 now has squared vertical normal 0.67894. On the 125 north–south sections centred on J at (−629.393, 177.636) m, each 2.1 m long, 10 mm apart with samples every millimetre, [the earlier model](evidence/koile-range-fine-before.json) falls more than 10 mm below the surface at 23,067 of 262,625 points. The [extension](evidence/koile-range-fine-pair.json) has zero such misses, with a maximum deficit of 1.698 mm. Three high readings remain, 30.1 to 99.8 mm. Rays 0.05 mm away reproduce them within 0.012 mm, consistent with the sampler's −0.0001 barycentric tolerance beside a sharp edge. Keep these exceptions visible. The 10 mm diagnostic threshold never replaces the moving walker's 200 mm rule.

![All 25 waypoint shifts, both starts, three rates and two radii](visuals/koile-range-grid-20261219.png)

The [three-station returns](evidence/koile-range-grid.json) reproduce the two-station controller results exactly. Each of 25 shifts from −100 to +100 mm in 50 mm increments runs at 30, 60 and 90 Hz, both starts, both 420 and 520 mm radii. The 300 whole-route peaks stay below 175 mm. The highest occurs at 30 Hz reverse, 50 mm east and 100 mm south of the saved turn. The 31,028 extra capsule checks within 0.95 m of J find no contacts. The [walker](evidence/koile-range-walk.mjs) keeps six carts moving continuously from a fresh start. It does not recover the original census phase or add a carried object. The 520 mm allowance tests clearance only. Neither trial tests a crowd.

## Who else crosses the transition?

The [local check](evidence/koile-range-near.mjs) uses only the archived 2,000 complete rows, [prefix 32728bc8](evidence/provision-barriers-2000-20261219.json). It clips planned segments against the affected strip, including transitions to the adjacent unmodified stations. A 242 mm half-width covers the kerb, and 932 mm also allows loaded radius and steering tolerance. The [75 calls](evidence/koile-range-near.json) represent 62 ordered pairs. Twenty-one pass J and 64 use K near (−626.56, 175.44) m. Ten do both. The [expanded extent check](evidence/koile-range-extent.mjs) reaches out to both untouched neighbours of the fourth section and recovers [exactly the same segments](evidence/koile-range-extent.json). The searches include 15 for water, 10 for worship, 17 for grain, 13 for food, one for work, 13 for bread and six for produce. Twenty lack a front departure and eleven lack a public destination flag. Their assigned paths do not establish access rights. The original 28 support warnings in these 75 trips can occur elsewhere.

![Plan of K and J with the fourth section and local walks](visuals/koile-range-plan-20261219.png)

[Before adding sections at J](evidence/koile-range-K0.json), K has 23,037 shortfalls over 10 mm and a worst shortfall of 191.70 mm. On [K with three sections](evidence/koile-range-K3.json), the northeast transition still excludes faces 40152 and 40148. The maximum shortfall reaches 204.27 mm and 1,953 points lie more than 10 mm low. Thus modifying only J reduces the count but makes K’s worst miss larger. The [fourth section](evidence/koile-range-neighbours.mjs) changes only the adjacent southeast kerb station toward the northeast. The four centres in model metres, listed from northeast to southwest, are (−623.603, 172.915), (−626.774, 175.598), (−629.945, 178.280) and (−633.115, 180.963). Their surviving flat tops range from 181 to 258 mm rounded. Keep the same outer edge, buried side, crown elevation and 75 mm shoulder fall.

| Four additional stations | J, water approach | K, adjacent turn |
|---|---:|---:|
| [J rays](evidence/koile-range-J4.json) and [K rays](evidence/koile-range-K4.json) | 262,625 | 262,625 |
| Largest centre shortfall | 1.70 mm | 6.50 mm |
| Over 10 mm low | 0 | 0 |
| Over 10 mm high | 3 | 6 |
| Largest excess | 99.79 mm | 88.59 mm |
| [Bounded returns](evidence/koile-range-bounded.json) | 108 / 108 clear | 108 / 108 clear |
| Largest moving support change | 167.07 mm | 163.23 mm |
| Local capsule checks with zero hits | 11,190 | 11,030 |

Each unique bounded shape uses row 8's orientation. At J vary the middle of three points. At K vary the third of four points. Use −50, 0 and +50 mm in each axis, both directions, both radii and all three rates. This tests the approaches with fixed endpoints. It does not replay 75 separate full trips. All nine high readings have a matching ray within 0.012 mm vertically and 0.05 mm in plan. These are still discrepancies at the exact coordinates.

## Historical and physical limits

The [roads register, f038](../../data/archaeology/roads.json) and [Western Hills records](../../data/archaeology/hills.json) support a limestone cart road with variable width of about 3.5–8.5 m and wheel channels about 1.4 m apart. See Ficuciello [38], pp. 99–102 and Thompson and Scranton, pp. 313–316, fig. 27. The [65 m route uncertainty](../../data/survey/hills.json) and [37.3 m held-out map error](../WESTERN_HILLS.md) constrain placement. The northern drain has separate, uncertain dating and an untraced outlet. Neither the later cross-wall gates nor the channel provide an anchor for this kerb in 406 BCE. The bevels are a model hypothesis.

At J the model axis is 2.404 m away. Nominal road width stays at 4.6 m. The model wall axis is 232 m away, the nearest stream bank about 496 m and the nearest burial footprint's bounding disc about 917 m. Matching emitted road position and gutter hashes d3e02292 and 2fe3172c guard the current geometry. Outside 270 mm around the four added station centres the remaining kerb positions hash to af95ad6a both before and after. The shared sources, water, wall, path and queue remain untouched.

## Reproduction

Checkout 63e5d22 with the existing working files · Node 25.1.0 · atlas 594c54ad · wear 1dc42c9e · roads 40863a5e · sampler e6306cfa · controller 0acd3ae9. Run from the repository root with the local assets and a free performance window. The scripts keep the model in memory. They check input hashes and pacing and yield twice the elapsed circuit time after each walk. Output goes to standard output. Save it outside the checkout when repeating a test. Keep every invocation serial.

```sh
export UV_THREADPOOL_SIZE=1
d=docs/coordination/evidence/koile-range-
node --v8-pool-size=1 ${d}walk.mjs before cross
node --v8-pool-size=1 ${d}walk.mjs pair grid
node --v8-pool-size=1 ${d}near.mjs
node --v8-pool-size=1 ${d}extent.mjs
for p in before pair
do
  node --v8-pool-size=1 ${d}rays.mjs "$p"
  node --v8-pool-size=1 ${d}ankles.mjs "$p"
  node --v8-pool-size=1 ${d}extend.mjs "$p" rays
done
node --v8-pool-size=1 ${d}extend.mjs pair grid
node --v8-pool-size=1 ${d}neighbours.mjs pair rays
node --v8-pool-size=1 ${d}neighbours.mjs before rays --next
node --v8-pool-size=1 ${d}neighbours.mjs pair rays --next
node --v8-pool-size=1 ${d}neighbours.mjs pair Jrays --next
node --v8-pool-size=1 ${d}neighbours.mjs pair short --next
node --v8-pool-size=1 ${d}neighbours.mjs pair grid --next
```

Here `pair` selects the two wider bevels per station. The base range loader applies them to two stations, the extension to three, and the neighbouring approach with `--next` to four. `before` leaves the selected widths at the original values. Read the last two fields of each `j` tuple for the actual bevel and remaining flat width. Each full grid contains the 300 scheduled walks and separate regression rows 1078, 1384 and 1912 at 60 Hz forward. The unshifted 420 mm forward condition at 60 Hz therefore occurs twice. The second copy is excluded from the 300.

Recreate the figures from [axial shifts](evidence/koile-range-cross.mjs), [sections](evidence/koile-range-section.mjs), [grid](evidence/koile-range-grid.mjs), [plan](evidence/koile-range-plan.mjs) and [full comparison](evidence/koile-range-return.mjs). Each emits SVG for rsvg-convert. The evidence images are analytical diagrams.

The 64 serial tests passed on the working tree. The isolated 24-station candidate also passed five Koile load checks and sixteen street checks. The [receipt checks](evidence/koile-range-check.test.mjs) compare the archived samples and hash inputs. Use the additional preloaded checks to exercise the candidate kerb with the existing load and street tests. The working-tree run excludes the concurrent timeline writer case to respect the single-process window.

```sh
export UV_THREADPOOL_SIZE=1
d=docs/coordination/evidence/koile-range-
node --v8-pool-size=1 --test --test-concurrency=1 --test-skip-pattern="concurrent processes" ${d}check.test.mjs docs/coordination/evidence/koile-edges-check.test.mjs test/koile-6978.test.mjs test/household-census.test.mjs test/koile-load.test.mjs test/gl-street.test.mjs test/athens-board.test.mjs test/athens-timeline.test.mjs
node --v8-pool-size=1 --import ./${d}neighbours.mjs test/koile-load.test.mjs
node --v8-pool-size=1 --import ./${d}neighbours.mjs test/gl-street.test.mjs
node tools/athens.mjs check
```

## Independent review still required

Ask yard-reader to challenge a fresh fractional shift on the water approach, the transition at K, the high samples and the three ordinary regressions. The owner should preserve the earlier access and service returns. Before adoption, review the road, channel lip and jar installation with their owners. Inspect the stone, occupied threshold, carried vessel and traffic in both directions at walking height under the [field protocol](../visual-review/WORKFLOW.md). This work gives no field image, lighting acceptance, clearance for a visible carried object, production installation or census result.
