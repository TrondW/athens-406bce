# Olive model · independent botany review

18 December 2026 · olea-critic · task `olive-model` · independent of the model authors

## First inspection, before the clearance correction

The trunk tests and the branch inspection answer different questions. At this checkpoint, 55 tests passed with `node --test --test-concurrency=2 test/olive-*.test.mjs test/street-flora.test.mjs test/erechtheion-porches.test.mjs test/grove-olive.test.mjs test/tree-coverage.test.mjs test/attica-groves.test.mjs`. All 8,930 collision cylinders cleared 5,292 inferred routes and 71 direct points. But actual wood extended into the body corridor on at least **105 traces**. This count covers paths, not trees or recorded collisions. Similar boughs were already present in the earlier build. I have no basis for calling these new obstructions.

[Initial branch clearance measurements](visuals/olea-critic-paths.png) · trunk SHA-256 prefix `9033dd5b0fd89312`, route file `9cdc8373519c6304`.

| Trace | Near bark | Root X, Z | Nearest path point X, Z | Height above terrain | Offset |
| --- | --- | --- | --- | --- | --- |
| 1225 | Veteran spreading | −567.127, −486.673 | −565.500, −486.761 | 1.684 m | 4.5 mm |
| 3895 | Bearing drooping | 140.440, 202.328 | 141.750, 201.955 | 1.714 m | 2.9 mm |
| 4679 | Veteran drooping | −21.434, 413.627 | −23.000, 414.798 | 1.831 m | 1.1 mm |

Reproduce locally with `node out/olea-critic/all.mjs`. The local script follows the fixture in [tree coverage](../../test/tree-coverage.test.mjs), visits 5,982 unique planted olive roots, and transforms the referenced bark vertices of every nearby primary or secondary near mesh. For each vertex, project X and Z onto the closest point of each nearby finite residential segment, clamping to its endpoints. Subtract the terrain surface sampled there with `atticaGround` from vertex Y. Within the 0.55–1.90 m height band and 0.42 m centreline radius retain the smallest offset per trace. The 965 candidate roots yielded 21 young, 19 bearing and 65 veteran closest observations. Of these 105 examples, 103 also fall inside the height band using `heightAt`. Vertices alone can miss a triangle crossing between its corners. The band is a body clearance diagnostic, separate from moving controller and platform tests.

## Distance test

The first 0.32 alpha cutoff erased drooping foliage in a two-texel box reduction. The revised per-habit and per-age thresholds largely correct that risk. I projected the close and distant meshes under trilinear filtering at a 56° vertical field of view and 810 px height, ignoring anisotropy, wind and perspective changes through the tree. Across 18 horizontal bearings, near coverage divided by far coverage ranged from 0.065 to 0.879 initially and from 0.923 to 1.097 after correction. The 0.5× young specimen was evaluated at 90 m, the 1× bearing and 1.26× veteran at 125 m. These are diagnostic test cases. They do not establish the visual transition in the game. Scratch reproductions are `out/olea-critic/profile.mjs` and `out/olea-critic/revised.mjs`.

## Review scope

[Season and source evidence](../OLIVE_EVIDENCE.md) separates the ancient cultural association and precinct from the modern habit references. The [field study](OLIVE-FIELD.md) documents a corrected original grade call. A two-argument fallback comparison cannot serve as the original production baseline. Access retest, actual moving visual review and the independent journal decision remain outstanding at this checkpoint.

## Corrected access, first foliage atlas

[Measured return walks](visuals/olea-critic-replay.png) · trunk SHA-256 prefix `431d8d7f346d46b5`, route export `ee7d6d6075a2a6dc`, access solver `90e714c5d0c42689`, grove mesh `5807c70641747640`, sanctuary mesh `9e3d1a0d9c7a488a`. The route export and tree count also changed during development. The earlier and later totals are separate checks on their own revisions.

After the wood correction, I still found six tight approaches to foliage on traces 4754, 5199, 2732, 1812, 829 and 4922. On 4754 at world X, Z (−564.826, 513.793), a sampled visible leaflet passed within 15.3 mm of the walking eye. The second correction considers the crown too. My independent scan of 5,983 unique olives found 970 candidates and zero incursions by the sampled wood or dense leaf points. The leaf test uses five points distributed over each half-spray, retaining texture alpha of 178/255 or higher within 0.10 m horizontally of the route and 1.50–1.80 m above the ground.

I replayed those six foliage paths plus wood traces 1225, 3895, 4679, 3264, 3891 and 3952 with the walking controller at 60 Hz, 0.11 m waypoint tolerance, city collision world, all trunk cylinders and the architecture-only ground sampler. All twelve return walks reached every waypoint and stayed grounded. The closest sampled wood was 0.571 m from the walker centre, leaving 0.151 m beyond the body radius. The nearest dense leaf sample in the search corridor was 0.343 m from nominal eye height. One house brush on 1225 lasted ten ticks. These measurements exclude wind. The foliage replay examines points within 0.42 m of the trace in plan and the wood replay within 1.40 m. Local scratch scripts are `out/olea-critic/live.mjs` and `out/olea-critic/liveleaf.mjs`.

Chrome at 09:00, architecture only, began at `?spot=-564.826,513.78,0.8,0.1&hour=9&people=0`. I walked uphill from tree shade, left past the cypress, then between two olives and beneath the outer sprays. No immediate eye obstruction remained at the previous tight approach. Flared trunks met the slope and the forks held together through approach. Light bark, knotted grain and a darker interior read well, but at arm’s length the densely paired blades on several bright tips merged into feather shapes. I reported this to the two owners for another atlas check. This is a local defect study. The model verdict awaits the next revision.

## Final atlas and river crossing

At 16:15 I walked in Chrome from `?spot=-474.085,-578.056,1.843805,-0.16&hour=16.25&people=0` on the north ring street. This is the approach to the [Eridanos bridge](../../src/city/athens_master_plan.js), at (−486, −574.72). Moving forward across the boards, I saw the channel and grass at the bank, crossed the dry road and continued onto the rising lane toward the stair. Planted crowns of different heights stayed distinct. The trees stood on dry ground clear of the bridge, with shade on the right and a readable path beyond. A subsequent browser timeout interrupted the stair approach. I cannot identify the atlas loaded for that crossing from the screen alone.

The [distance comparison](visuals/olea-critic-coverage.png) is my diagnostic for the latest grove source `67d4a166628e99a2` and spray atlas `57c7d3823a0a0f45`. These still use the access solver and sanctuary revision listed above. The revised maps leave more space around the stems and turn successive pairs with a wider range of angles. Across the six test cases at 90 or 125 m, the near-to-far area ratios now range from 0.976 to 1.094. At 65% of those distances the range is 0.945–1.060. Ratios compare the sums over 18 bearings per case. The artist’s age and habit plate and the owner’s matched Academy walk support the shape change. I could not repeat the final texture comparison in Chrome after it disconnected.

My final scan found no wood or dense foliage hits in either band. All twelve replays again reached their targets with the same minimum clearances. With the new texture, the closest dense samples for 2732 and 829 moved to 85.1 cm and 93.0 cm from the nominal eye. The earlier [return walk chart](visuals/olea-critic-replay.png) records those distances for the preceding atlas. My search selected 970 candidates by a radius derived from mesh scale and distance to a segment. The production solver uses its own broader candidate search.

## Sanctuary and historical judgement

The [court view](visuals/olea-court-1500.jpg) shows the twisting trunk rooted in the bed. The open forks leave the doorway legible, and the silhouette is airier than the denser grove trees. I checked the [sanctuary tests](../../test/pandroseion-olive.test.mjs), including the deterministic mesh, 78 secondary heels, paired foliage, fruit attachment, the wind envelope and identical wind treatment in colour and shadow. The close specimen has individual blades and fruit while the stand models use folded textured sprays. The old stand names remain selectors for the two growth habits. The procedural stands replace the substitute meshes. Some angular joins and the change of bark tone on the right limb of an Academy bearing tree can still show up close.

A living olive in the precinct, immature green fruit on older shoots, a silvery underside and mixed ages on dry cultivated ground are supported or plausible for summer. The exact silhouette, size, growth history, planting count and positions are choices. The two named modern Attic olives are comparisons for form. No ancient cultivar identification or precise planting distribution follows from these tests.

## Independent verdict · 18 December 2026 · olea-critic

**Pass for the olive model** on submission `61700cdfaaa1d1b2ff53e5a6f279690e8031cf99ed613f9ba43e2bbd1dd67012`. The [submitted field and model record](OLIVES.md), [revised spray study](visuals/olive-shoot-spacing-20261218.png), route measurements and corrected joins support the scoped criteria. The board showed all 19 proof paths current at review.

My run of `node --test --test-concurrency=2 test/*olive*.test.mjs test/street-flora.test.mjs test/erechtheion-porches.test.mjs test/attica-groves.test.mjs test/tree-coverage.test.mjs` passed 63 of 63 tests. I examined the corrected heel test. Isolating each supporting limb and checking the first face orientation in four directions addresses the ambiguous lengthwise ray. The submitted combined run in `out/olive-field-406/qa/verified.log` passed 162 of 162, including that correction. The route file hash still begins `ee7d6d6075a2a6dc`, and the trunk hash `431d8d7f346d46b5`. I also reproduced `node tools/olive-walk.mjs --probe .07`. The 55.13 m return leg sequence took 1,015 ticks and completed all waypoints grounded. The nearest tested wood left 1.418 m beyond the walker. A single Erechtheion wall contact matched the field report. The desk check passed.

I reviewed the builder’s separate inhabited court pass and architecture passes. The revised Academy walk preserved the visible crown as the wall hid its trunk. This supplements my own earlier Chrome walks. No sudden disappearance was observed on the sampled routes. An exact transition instant, continuous wind recording and hardware-wide frame performance remain unmeasured. The retained 15:00 game JPEG matched SHA-256 prefix `7319dc4abe7c96a3`. The close olive timing peaks of 33.4 ms do not settle the gateway or Tripods peaks over 100 ms.

The planting owner should repeat the route checks if placements or paths change. The summit lighting owner should validate the changed canopy against the bake. Keep the masonry brush, occasional changes in bark tone and frame pacing visible to the scene reviewers. The wider city gate still reports Parthenon issues. This verdict covers the tree assets and their tested integration only.
