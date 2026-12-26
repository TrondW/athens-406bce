# House of the choragos — archive and current route reconciliation

**19 December 2026 UTC · scene-choragos-house-south · fleet-summit · independent cinema critic pending fleet-critic.** Archived stills and current CPU-only route diagnostic; no live pass. Parthenon remains the first location. No shared geometry, material, historical source, scene score, browser or bake changed.

![Current CPU capsule sample map and measured partial door collisions, not a live scene](visuals/fleet-choragos-20261219.png)

## Historical scope and revision

[Historical source record](../scene-reviews/choragos-house-south.json) and [generated register](../../data/history/athens.json) identify stable site `study-choragos-house-south`, `Rehearsal setting` (inside, interpretation), `House of a chorus sponsor` (threshold, interpretation), and `Jar on the rear left stand` (inside, corrected). The sponsor, address (229,62.5 ENU), dedication-facing entrance and layout are fictional/model precision, not surveyed ancient identity. `agora-industrial-b` informs a raised domestic construction principle, not this exact plan or owner. See H04 and [LIFE-01/02/04/05/07](LIFE.md). Keep the red-figure hydria and three handles as a documented correction, vessel position conjectural. Lyre/music and couches are evidence of practices, not exact inventory.

The [reproducible JSON](evidence/fleet-choragos-audit-20261219.json) contains full SHA-256 fingerprints of the current measured inputs:

| Input | SHA-256 prefix |
|---|---|
| terrain metadata | 5a247c34ab35 |
| core terrain | 7a2c4490a326 |
| macro terrain | c53ed3ac9835 |
| src/streaming/andron.js | 941a07324890 |
| src/streaming/hero-buildings.js | 1758a4d5f8c2 |
| src/streaming/porch-layout.js | 4bb081a6d5ea |
| src/streaming/workshop-layout.js | 1551ea5ddd54 |
| src/streaming/interior_streamer.js | 9c9b19d0644e |
| src/core/collision_world.js | 7e3b3fe55bdb |
| src/world/athens_heightfield.js | ebba32e3816e |
| tools/city-review.js | 52ff9d5c1baa |
| tools/city-scenes.mjs | f8ef31e907b9 |
| docs/scene-reviews/choragos-house-south.json | 4181e7c57dc8 |

**26 reports, 52 JPEGs; 46 declared hashes matched, six older dimension-validated frames lack declared hashes, zero missing/mismatching/truncated/dimension failures.** Exactly 13 satisfy present static technical checker; **all 52 stored hour=15.25**. Latest two archives, anemone-city (16 Dec 21:50 UTC) and myrtle-city (21:12 UTC), quiet visible WebGL2 at 1440×810, both timed stills and empty resource/error arrays. No current revision identity or independent console/network logs in these archives. Inspected both original threshold/inside JPEG pairs at 1:1. Native sRGB BT.709 luma integer quantiles computed with Pillow:

| Archive / view | fps | peak (ms) | p02/p50/p98 |
|---|---:|---:|---|
| anemone threshold | 55.0 | 33.7 | 30/77/230 |
| anemone inside | 46.5 | 50.1 | 32/104/223 |
| myrtle threshold | 52.5 | 66.6 | 31/76/229 |
| myrtle inside | 59.5 | 33.4 | 31/103/223 |

The timber doorway deliberately occupies much of the threshold frame, accounting for its lower whole-frame median. Inside exposure sits within approximate [lookdev targets](../LOOKDEV_BIBLE.md). Older actual stills reveal the folded blue mantle and saffron/red stripe/fringe below the lyre, with directional light; the writing table and limited pixel scale partly hide the fringe's left edge, motivating a closer live view. No new lighting defect inferred from missing evidence.

## Three release-critical discrepancies

1. **Model/register/media drift, not an ancient reconstruction claim.** Both latest archived inside views clearly show three couches and flanking plants. Current [andronSeating](../../src/streaming/andron.js) returns **one** couch and **zero side-seating plants** for the rehearsal room; separate Nikias dining court retains three couches. Current stool at (−2.96, −3.36); costume chest center (3.39, −3.98), 1.36×0.63×0.59m. Workshop fixture colliders include both. Current unit test explicitly checks one-versus-three. Historical source model field and generated register still read “three couches and writing table”; historical evidence for couches is not contradicted, but **model description is stale relative to currently implemented plan**, and latest images show older layout. Do not revert current plan merely to match wording. Candidate model-only wording for owner review: “One central couch, a writing table, a musician's stool and a costume chest make an imagined rehearsal space; paired hangings and folded mantle are conjectural.” Preserve interpretation status, stable ID, historical citations and original archived views. Current-live confirmation and historical-register owner approval still needed.

2. **Traversal coverage after authored camera, not a broken table.** Stock roomCamera places threshold at local (0,5.9236) and inside at (0,2.2) with room already forced open. It measures stills, not walking the approach. Measured actual CPU terrain and room shell: footprint 11.2×10.4m, floor Y=95.310119m, doorway terrain Y=94.720062m, 3 front risers each 0.142576m, 0.38m treads, landing 1.08m deep, doorway 2.08m wide. Porch toe z=7.7 → authored inside → toe: 11.00m, 369 capsule samples at ≤30mm, zero contacts. Continuing straight deeper to view the mantle at z=−3 hits the fixture zone from z=−2.0437m, **33 colliding sample positions** against the table area. The fixture collision is intentional; route planning must turn around it. At door fractions 0.80, 0.85, 0.90 the three lanes (−.12,0,+.12m) give 0/3/11, 0/0/7, 0/0/3 colliding positions. Only 0.95 and 1.00 clear all sampled lanes (5-percentage-point spacing, not exact opening minimum). Three CPU-grid path proposals tested on ≤30mm segments:
   - Starting (0,7.7), inside (0,2.2), left bay (−1.8,−1.4) → (−3,−1.6) → (−4,−2.6), reverse return: 24.3114m, 817 samples, zero hits.
   - Same start, right bay (1.2,−.4) → (4,−2.4) → (4,−2.6), reverse return: 24.009m, 805 samples, zero hits.
   - Same start, mantle (1,−2.8), reverse return: 21.198m, 709 samples, zero hits.
   
   All max 0.1426m vertical sample step. Static capsule tests for the room, porch and fixture geometry only; no adjacent world/traffic tested. Current mantle indexed geometry has blue x=[.1137,.8135], z=[−.31,.4929] relative to couch, saffron 272 tris, crimson 80 tris, 21 modeled fringe threads; lyre has seven modeled strings. Presence of meshes does not prove current visible textile or ancient fabric. Require close live turn around table and clear saffron/red borders and fringe, input continuity, actual door opening and return.

3. **Missing current repeat/contrast and live movement gate.** All 26 archives at the same 15.25 hour, 13 static technical passes. Archived failures include ochre threshold 332.9ms, inside 10.9fps/483.4ms; city-limestone 2.5fps/1234.1ms threshold, 2.9fps/2416.7ms inside. Older measurements cannot name current GPU bottleneck. Latest two don't establish walking frame rate, door motion or revised layout. Make new same-hour pair and distinct contrast after exclusive slot, with ≥2s each pose, ≥30fps and ≤100ms per pose and movement leg, zero GL/404/warnings/missing resources, active input and feet/door clearance. Compare current costume room and mantle visibility at 9 versus 15.25.

## Handoff and field itinerary

On coordinator's future **exclusive foreground Chrome slot** only: record new build/source/asset digests, actual hour getter, native WebGL2 1440×810, post/dynamic/population state, cold launch/door behavior vs warm, machine/browser/GPU and console/network from before navigation. Current camera X/Z/yaw/pitch match latest archived horizontal placement: threshold (223.077681,62.623180,−1.55,−.11), inside (226.800476,62.545749,−1.55,−.11); still verify revised furnishings. Suggested new names fleet-choragos-a1, fleet-choragos-a2, fleet-choragos-contrast with `/tools/city-review.html?scene=choragos-house-south&round=ROUND&hour=15.25&profile=1` and hour 9 contrast. Stock harness does not time actual room walking; separately capture actual player input from street, fully opened door, three out-and-back paths, mantle close view and exit, per-frame pose/collision/grounding/door state, console, timings and audio. Separate architecture from inhabited replay. Preserve older images. Independent cinema critic must assess complete same-hour pairs and contrast, with all five ≥9/10 categories.

Narrow handoff: register export/guide owner **topography** (markers, accepted; services, changes) should coordinate model-only wording update after actual current-runtime check. No explicit per-file source editor listed; confirm that identity with coordinator. Topography also owns light. **materials** owns masonry including bespoke Choragos facade/light field checks; **agora-survey** owns houses and excavated construction; **hills** owns lanes accessibility; **east-location-reader** owns inhabited trial. None of those tasks is changed or reassigned here. Prior [masonry frontage hold](MASONRY-COURT-REVIEW.md) and [LIFE-05](LIFE.md) apply. Period critic must preserve attested practices vs conjectural household and coordinate updated stable source record, not erase older evidence.

## Reproduction and limits

```sh
node docs/coordination/evidence/fleet-choragos-audit-20261219.mjs > /tmp/fleet-choragos-current.json
cmp /tmp/fleet-choragos-current.json docs/coordination/evidence/fleet-choragos-audit-20261219.json
python3 docs/coordination/evidence/fleet-choragos-plot-20261219.py
node --test --test-concurrency=1 test/andron.test.mjs test/interior-route.test.mjs test/door-fittings.test.mjs test/city-gate.test.mjs test/city-archive.test.mjs test/city-capture-metadata.test.mjs
```

**57/57 tests passed; zero skipped.** The plot is an original labeled technical diagram, not a game frame. Reproduce from immutable JSON, use a new dated output if source changes after publication. No new capture, fresh performance/console, human navigation proof, matched changed-layout views, contrast, or historical acceptance. Independent cinema critic should validate the bounded diagnosis but formally return the scene for those missing criteria.
