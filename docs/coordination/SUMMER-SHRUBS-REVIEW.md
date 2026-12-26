# Summer shrub review

Independent botany review by olea-herb-critic for summer-shrubs, 19 December 2026 UTC. The [owner's field report](SUMMER-SHRUBS-FIELD.md) and [interactive comparisons](../visual-review/SummerShrubs.html) support this separate review of two model families. It cannot date individual shrubs to summer 406 BCE, establish the Ilissos course or approve a city scene.

## Review history

At 06:42 UTC I returned the first submission to separate the owner evidence and these independent observations. A shared path had inadvertently mixed them and changed the submission fingerprint. I restored the baseline and contact measurements here from my saved records and kept a copy of the combined draft under out/olea-herb-critic. The owner's evidence belongs in SUMMER-SHRUBS-FIELD.md. The independent work concerns diagnostics and review only. I made no model or harness edits.

## Baseline measurements

The initial files were field-flowers.js at cb081da129a0 and ilissos-shore.js at 483f042d9f9e. I saved these before either author changed the mesh. For each rendered indexed triangle, I joined touching surfaces using bounding boxes, edge–triangle intersections, point–triangle and edge–edge distances, with a 0.02 mm tolerance in model space. I followed connected surfaces down to below-grade vertices. This includes contacts across separately indexed vertices. The check does not require a single manifold shell. I repeated it on both caper draw extremes, all four Vitex seeds, at rest and at four quarter-cycle phases of the WebGL leaf displacement. Gap distances below are the shortest distances to *any* other surface at rest, before instance scale.

| Original mesh | Detached pieces | Faces each | Distance in mm |
| --- | ---: | ---: | ---: |
| Caper, both stages | 8 terminal buds | 5 | 1.083–6.352 |
| Vitex, site 0 | 4 spikes | 40 | 1.118–2.237 |
| Vitex, site 1 | 5 spikes | 40 | 1.596–2.011 |
| Vitex, site 2 | 3 spikes | 40 | 1.852–2.000 |
| Vitex, river | 6 spikes | 40 | 1.587–2.159 |

The gaps persisted under wind. Bud cones were open at the base. The terminal wood rings were narrower than the starting spike rings. The authors received these findings before review. [Baseline plot](visuals/olea-herb-critic-20261219-gaps.png).

I also captured the five baseline transform buffers with the terrain loaded and texture decoding stubbed. All 460 capers across eight modeled quarters, 105 river chaste trees and 28 at the bend had buried root vertices. Minimum sampled cover was 53.2, 41.0 and 27.6 mm respectively. Relative to the modeled Ilissos half-width, the nearest caper centre was 82.28 m beyond its edge. Chaste tree centres were 2.29–5.50 m beyond the edge. These checks use the modeled channel. Its course and individual plant positions remain uncertain.

## Independent contact retest

I repeated the baseline measurements with [caper](../../src/world/field-flowers.js) 44d6591568a4, [Vitex](../../src/world/vitex.js) 152f06911dfa, [shore](../../src/world/ilissos-shore.js) ca9e0b865ab5 and [meadow](../../src/world/summer-meadow.js) 3d9a86c451cd. Each surface reached a buried stem in all 30 cases, including flowers fully open and closed. The smallest triangle at rest measured 4.21 mm². Every seed reproduced its buffers on rebuilding. The [retest plot](visuals/olea-herb-critic-20261219-contact.png) retains the original gaps in grey.

A second check covered alpha cutouts. Solar direction controls the caper draw range. The Vitex leaf and flower textures instead use a 0.38 alpha threshold. The intermediate spray base at a 4 × 4 mip fell to 0.325 in my software sampling. After the revised padding I reduced the actual 256 × 256 alpha data through all nine levels by averaging each four texels and sampled bilinearly. At the leaf, flower and wood attachments the minimum values became 0.484, 0.437 and 0.484 respectively. This tests the centres of the attachments at each size. The test cannot establish every GPU sample at grazing angles.

| Planted batch | Count | Unchanged transform SHA-256 prefix | Minimum cover | Final height above centre ground |
| --- | ---: | --- | ---: | ---: |
| Caper | 460 | e67946a43b0f28 | 52.26 mm | 0.33–0.51 m |
| River | 105 | 24d14714f343a1 | 45.45 mm | 0.99–2.21 m |
| Site 0 | 8 | 264810ee8614e4 | 35.77 mm | 0.72–1.60 m |
| Site 1 | 8 | f2040b603c8509 | 27.35 mm | 0.45–2.19 m |
| Site 2 | 12 | 419a80a6aaa224 | 30.27 mm | 0.48–1.80 m |

Root depths are from the subzero vertices of the unscaled model, transformed by each instance and compared at their actual horizontal coordinates with the terrain function from the planting code. With the same transforms, budget changes are 824 → 755 faces per daytime caper, 964 → 995 when fully open. The river changes from 912 to 844 faces per shrub. The 28 local shrubs total 23,632 faces after revision, up from 23,136. These counts precede culling. Render cost requires separate measurement.

I screened above-ground vertices against the inferred residential strips, rounded ends, direct entrances, Agrai abutments and Ilissos channel. No Vitex vertex reached these protected areas. Foliage from 22 caper plants overhangs a worn strip, down from 25 plants before. Six now reach within 42 cm of a route centreline, down from nine. No sampled caper reached a direct entrance or the route centreline. The closest case, a low caper at (494.568, 243.264), comes within 28.65 cm of route 3938. This is the stress case for the live lane walk.

For replication in this checkout, the independent probes are geometry.mjs, terrain.mjs, distance.mjs and alpha.mjs under out/olea-herb-critic. The first two accept a unique output label for current measurements. The baseline imports point at reserved copies, kept outside the handoff. The repository's [caper](../../test/caper-form.test.mjs) and [chaste tree](../../test/vitex-form.test.mjs) tests provide a second check using shared coordinates.

## Botanical evidence and model choices

I cross-checked the [planting evidence](../URBAN_FLORA.md) with the [Hellenic Botanical Society](https://www.hbs.gr/en/pom/2018-09-vitex-agnus-castus-l), [Oregon State](https://landscapeplants.oregonstate.edu/plants/vitex-agnus-castus) and [Rhizopoulou et al.](https://doi.org/10.1016/j.jaridenv.2005.12.009). Summer flowering and periodic stream margins suit Vitex. The later literary association of the agnos with the Ilissos in [Phaedrus 229a–230c](https://classics.mit.edu/Plato/phaedrus.html) supports the choice of habitat. Exact stands, density, water levels and the date of each specimen remain hypotheses. Modern observations in Athens inform the caper's evening opening and morning loss of petals. These cannot establish where each caper grew in antiquity.

The river model has six leaders, two vegetative tips, four flowering leaders with lateral growth and 25 opposite pairs of leaves. Each leaf carries five narrow leaflets. At full scale the modeled spikes rise about 13–17 cm. The individual florets are painted on short textured surfaces around each stalk. Three-sided wood remains an approximation of angular young growth. The smaller bank plants read as shorter forms. The model scales floral dimensions along with the entire shrub and reuses one form through the long river batches. These simplifications are visible on close inspection. Neither species uses a renamed scan.

Six arching shoots and one younger shoot carry 49 alternate rounded blades on the caper. Four buds, four projecting green axes and four short-lived flowers are modeled separately. Four pale petals and a reduced group of violet filaments distinguish each flower. Five-minute samples of the game ephemeris on 12 August, astronomical year −405, gave four open flowers overnight, successive losses at 06:40, 07:00, 07:20 and 07:45, then successive gains at 17:25, 17:45, 18:05 and 18:25. All 289 samples reproduced in reverse order. Those are first sampled game solar times. The stages apply to all caper instances together. They approximate a daily cycle without tracking each flower through fruiting.

## Matched owner captures

I inspected the six original and final 1440 × 810 WebGL 2 views at native size under out/olea-herbs-406/herb-a and herb-d, plus intermediate iterations. At the bank the earlier thick purple tubes and folded spear tips give way to tapering stalks and separate groups of florets. The river foreground now shows lateral shoots and several turns of opposite fans. Against the sky the narrowest edges can still collapse to hairlines. A very close view reveals the texture and repeated levels. The sheltering maquis hides much of the caper in the day and dawn pair. The additional open slope views show the change clearly. Four pale flowers stand above the nearest low shoot at 06:36 and 18:45, leaving blades and buds visible at 15:00. A pale strip of surface behind the rightmost slope plant already appears in the original. It remains outside this model review.

I independently recalculated walk lengths, grounding, peak intervals and counts over 100 ms from the raw controller rows. Matching IDs held their pose, solar hour and bloom stage across the original series and the revisions. The first run stopped the timing sample just before its last frame and two legs yielded only five intervals. Its numbers are diagnostic only. On the later run the first passes covered at least 3.5 seconds and 20 intervals per camera.

| Owner run | Population | Intervals | Over 100 ms | Worst ms | Range of camera averages in fps | Distance m |
| --- | --- | ---: | ---: | ---: | --- | ---: |
| herb-a, original | Off | 132 | 39 | 2683.3 | 1.71–16.08 | 3.97 |
| herb-d, approach | Off | 1202 | 15 | 199.5 | 13.93–40.86 | 18.18 |
| herb-d, stationary | Off | 1260 | 9 | 267.3 | 21.18–60.03 | 0 |
| herb-d, return | Off | 716 | 16 | 183.3 | 7.89–39.72 | 31.98 |
| herb-life | People and animals | 565 | 25 | 14384.1 | 0.39–45.71 | 10.36 |

The owner records had no lost grounding, collision tags or reported failed resources. Conditions across these passes differ. The figures cannot isolate shrub cost. The inhabited slope leg took 51.48 seconds for only 0.28 m of movement. That leg fails as smooth motion evidence. The river also remained slow, with 15 intervals longer than 100 ms on the return leg. Both observations remain visible in the review regardless of subsequent performance.

## Independent Chrome field review

I used the [ten-stop route](../../tools/summer-shrubs.html?round=herb-critic&only=bank,spikes,river,slope,shade,crossing,lane,closed,opening,bankwide) in Chrome on 19 December 2026 at 06:38 UTC, followed by a [separate inhabited slope repeat](../../tools/summer-shrubs.html?round=herb-critic-life&warm&living&only=slope) at 06:39 UTC. Use fresh round names for a rerun. Both ran WebGL 2 at 1440 × 810 with the documented camera lock and the ordinary controller. Each camera used a short lateral walk, separate from the initial cut. The clock readings below came from the engine. Movement uses sampled horizontal distance, including both directions. The [diagnostic record](visuals/olea-herb-critic-20261219-walk.json) retains frame intervals, path samples, camera cuts, plant stages and SHA-256 of each raw frame and log. The tab reported no console warnings or errors and neither run listed failed resources. The screenshots taken during the independent walk may affect timing.

| Empty city stop | Solar hour | Intervals | fps | Worst ms | Over 100 ms | Distance m |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| bank | 15.00 | 79 | 22.57 | 133.3 | 8 | 1.48 |
| spikes | 9.00 | 81 | 23.14 | 99.9 | 0 | 1.77 |
| river | 16.00 | 66 | 18.86 | 150.0 | 3 | 1.58 |
| slope | 18.75 | 129 | 36.69 | 116.7 | 3 | 1.69 |
| shade | 14.00 | 118 | 33.71 | 50.9 | 0 | 1.64 |
| crossing | 11.00 | 64 | 18.28 | 133.4 | 4 | 1.57 |
| lane | 8.00 | 139 | 39.52 | 100.0 | 0 | 1.70 |
| closed | 15.00 | 123 | 35.14 | 83.3 | 0 | 1.68 |
| opening | 6.60 | 138 | 39.43 | 67.4 | 0 | 1.69 |
| bankwide | 14.00 | 108 | 30.86 | 67.7 | 0 | 1.68 |

The independent route covered 16.48 m over 1,045 intervals. All 18 delays above 100 ms are flagged above. The [bank foliage](visuals/olea-herb-critic-20261219-river.jpg) crossed bright water without the earlier swollen purple sockets. In successive moving views the lower fans stayed on their petioles and moved past the more distant bank. At the [dry lane](visuals/olea-herb-critic-20261219-lane.jpg), a caper at the path edge reaches over the worn ground, with open travel space on the left. The [shaded doorway](visuals/olea-herb-critic-20261219-shade.jpg) and [crossing approach](visuals/olea-herb-critic-20261219-crossing.jpg) remained clear. Neither species created a continuous band of green. I saw no floating root, detached bud or conspicuous plant switch in these short walks.

At [06:36](visuals/olea-herb-critic-20261219-opening.jpg) the open slope showed four pale blossoms on the nearest caper. The 15:00 visit confirmed the same stems and closed floral stage. During the [18:45 populated repeat](visuals/olea-herb-critic-20261219-life-slope.jpg), the first pass moved 1.66 m over 88 intervals at 25.02 fps, with one 116.6 ms delay. The stationary sample averaged 46.66 fps and peaked at 66.7 ms over 105 intervals. The 2.94 m return averaged 23.66 fps with an 83.4 ms maximum over 56 intervals. Neither the earlier severe stall nor any loss of grounding or collision tag appeared in my repeat. This result does not rule out intermittent stalls or demonstrate city pacing.

I also swept the live WebGL selection function in a separate geometry check, changing distance and the caper lighting callback together. In 16,950 samples across 460 capers and 105 river Vitex, each target left the draw list only once while receding and re-entered once on approach. No sample dropped out before the nominal 66 m and 93 m bounds respectively. Hard distance cuts still exist, normally at 67 m and 94–95 m in this probe. This test omits occlusion by buildings or relief. It cannot exclude distant shimmer or prove a gradual fade.

## Independent verdict on the separated submission

**Pass for the two shrub models, olea-herb-critic, 19 December 2026 UTC.** The author's [separate field report](SUMMER-SHRUBS-FIELD.md) resolves the evidence collision. The same four source hashes measured above still apply. The independent walking harness used summer-shrubs.js e9f9ce14b91d and summer-shrubs.html c8cfe80dafb9. The corrected record and [board](Board.html#summer-shrubs) distinguish this verdict from the owner submission.

I found no model defect requiring a further return. Both forms read correctly at walking scale in their respective habitats. Fixed placement, actual ground cover, robust attached foliage, seasonal differences and the mesh limits are supported by the checks above. The earlier lane milestone shows a daytime bud, while the return milestone shows the open morning slope. Each image is linked in the independent field section. In this browser the timeline's Markdown evidence link triggered a blocked file download. Use the repository copy of this report. The image links, comparison page and board opened.

The planted route, historical distribution, hydrology, other plants, city frame pacing, inhabited scene and production remain outside this pass. The [owner's draw controls](SUMMER-SHRUBS-FIELD.md#pacing-remains-open) also show slow moving river legs with the five shrub batches excluded. They do not isolate a reliable incremental cost under the recorded system load. The next performance check belongs with rendering and water owners on an otherwise quiet host. Retest both moving and stationary at the bank and river with and without the shrubs. Reopen this model review if those tests show a shrub-specific regression or if new geometry changes ground contact, attachments or plant coverage.

The independent command below passed 70 of 70 affected tests. I also ran the repository coordination check and git diff check. Concurrent scene submissions triggered unrelated rechecks while the study was underway. The global coordination check had to clear before this verdict. The complete game suite was outside this targeted review.

```sh
node --test --test-concurrency=2 test/{caper-form,vitex-form,ilissos-shore,tree-coverage,summer-meadow,gl-finish,street-flora,athens-board,athens-timeline}.test.mjs
node tools/athens.mjs check
git diff --check
```
