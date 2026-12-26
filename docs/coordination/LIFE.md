# Life on the street in summer 406 BCE

Use these IDs when briefing a builder or critic. Each entry separates published evidence, scene choices and checks. Read the [historical principles](../../data/history/principles.json) and [historical findings](HISTORY.md) first. Update the cited source record first, keep the ID when revising this index and record open work on the project board. A corrected feature still needs an independent walk.

Reviewed 2026-12-17. Use the [neighbourhood](CRITICS.md#neighbourhood), [construction](CRITICS.md#construction), [botany](CRITICS.md#botany) and [experience](CRITICS.md#experience) briefs as appropriate to the task.

## LIFE-01 · Street to threshold

**Evidence.** [Street studies](../ROAD_EVIDENCE.md) and [Melite findings](../scene-reviews/melite.json) distinguish excavated widths from inferred bends. The cart connection on the Street of the Marble Workers is a gameplay choice. [Fitted houses](../RECONSTRUCTION.md) have separate plans, phase limits and entry rules. An intentionally closed door can still require a usable landing.

**Check.** Preserve the road, slope, shared walls, drains and reserved sites when fitting each parcel. Try the front first. Document any rear or shared entry, why it is needed and whose private court it crosses. Walk both directions with final steps, trees, awnings, carts and goods loaded. A connected road survey can coexist with stranded doorways.

The [path generator](../../pipeline/residential-paths.mjs) writes both [inferred wear](../../src/city/residential-paths.js) and a local report in `out/reconstruction/residential-paths.json`. Its scope is plots with front landings inside the wall. It omits trunks and moving obstacles. Separate blocked starts from isolated pockets and plots from individual doors. Reconcile old counts in the prose and [atlas](../Reconstruction.html) against the same layout revision. Only the current layout owner should regenerate paths, then rebuild the atlas with `npm run reconstruct -- atlas`. Never cite generated wear as an excavated road.

## LIFE-02 · Why this property belongs here

**Model.** [District boundaries](../../src/city/athens_master_plan.js), [seeded house types](../../src/city/athens_neighborhoods.js) and [lot assignments](../../src/city/household-plan.js) suggest patterns of activity. Frontage uses proximity and facing. Water and shop distances use straight lines. A well across an impassable wall can pass such a test. Income, owners and the locations of particular trades remain hypotheses.

**Direction.** For each changed plot record the lot or site ID, door, street, use, immediate neighbours and reason for the fit. Test daily routes to water, grain or prepared food, work and worship. Show where deliveries arrive, cooking or baking happens, cloth dries and refuse leaves. Keep customers out of private rooms. Vary space, storage, repair and finish within a district. Allow for household, hired and enslaved labour without assigning citizenship or status from a footprint. Avoid turning every large court into an elite residence or every lane into a market.

**Interpretation.** [Courtyard evidence](../COURT_LIFE.md) and [portable objects](../../src/city/household-life.js) suggest play, writing, food preparation, weaving or an offering. A jug and bowl do not establish a fixed altar or a specific cult. Keep courts usable and give the water assembly priority over other activity props.

**Check.** Walk from a modest home and a better provisioned one to their destinations. Include an industrial edge and an ordinary back lane. Report actual route lengths, obstacles and unserved lots. Check [street displays](../../src/city/frontage-life.js) against [household craft props](../../src/city/house-work.js) and the assigned use. Resolve conflicting activities, inaccessible counters and repeated arrangements.

## LIFE-03 · Water, washing and waste

**Evidence.** [Water at home](../ATTIC_WATERS.md) links vessels, a child's commode, well fittings and drain evidence to their contexts. Five jar settings in one storeroom do not determine the contents. The [C and D tile drains](../INDUSTRIAL_HOUSES.md) are local evidence. Some pits had already been filled. A universal sewer, cistern or fixed latrine would need separate support.

**Model and check.** [Court assemblies](../../src/city/household-water.js) suggest washing, drawing, storage or a portable pot. Inspect stable seating, lifting room, privacy and separation from cooking. Trace a plausible water source, route for carrying jars, runoff and disposal. Check that the modeled drain has a feasible outlet and distinguish speculation about sanitation from surviving installations.

## LIFE-04 · Work that can actually happen

**Evidence and interpretation.** Use the linked scene findings to check the working sequence. Follow the `shops` and `market` principles for the northern Agora. Preserve separate bays in the published range and exclude later metalworking. Keep access between groups of temporary sellers. Named households and precise shop addresses are narrative choices. The [Nikias household](../scene-reviews/house-of-nikias.json) does not place the general here. Keep historical claims out of legacy navigation names.

| Place | What to inspect in motion |
| --- | --- |
| [Bakery](../scene-reviews/bakery-of-kriton.json) | Grain storage, open feed slit, lever travel, dough board, heat and customer access. The hopper mill is an early possibility. |
| [Pottery](../scene-reviews/pottery-of-euphronios.json) | Reach to a low hand-turned wheel, drying space, fuel and kiln clearance. The roof arrangement is conjectural. Avoid claiming Euphronios worked here in 406. |
| [Weaving](../scene-reviews/weavers-house.json) | Tension from warp to tied weights, hand reach, basket and cloth storage. The visible thread count is illustrative. |
| [Oil press](../scene-reviews/olive-press-house.json) and [tavern](../scene-reviews/tripods-kapeleion.json) | Check bearing, lever load, collection and jar access, then mixing and serving space. The press draws on a Cretan parallel. The tavern counter is conjectural. |

## LIFE-05 · Ordinary masonry and finishes

**Evidence.** [Domestic materials](../DOMESTIC_MATERIALS.md) distinguishes rough retaining work, level wall bearings, unfired brick, clay floors and selected cobbles. House B's high street face reflects a different interior floor level. The generic 0.45 m bearing width and 0.30 m height combine examples from different houses. Exterior colour, upper rooms, shutters and roof falls involve inference.

**Direction and check.** Vary fitted stones, packing and chipped corners with workmanship while preserving bearing surfaces and door clearance. Check [socles](../../src/city/house-socle.js), [hewn faces](../../src/city/hewn-house.js), [earthen finishes](../../src/materials/attic-earth.js) and [streamed facades](../../src/streaming/interior_streamer.js) at walking distance and through detail changes. Inspect the [sponsor's house](../scene-reviews/choragos-house-south.json) separately because its baked frontage can diverge from the templates. Rebuild affected lighting after mesh changes. Keep precision masonry where the monument warrants it.

## LIFE-06 · Summer vegetation

**Evidence.** [Summer planting](../URBAN_FLORA.md) separates later literary associations and modern botanical form from ancient locations. The Ilissos offers a basis for plane, grass and chaste tree together. Exclude the later formal Hephaisteion planting. The [seasonal channel model](../ATTIC_WATERS.md) leaves summer flow uncertain.

**Direction and check.** Contrast sheltered north walls, watered plots and broken riparian groups with trampled paths, open gravel and dry stubble. Preserve sightlines at crossings. Inspect a sunny wall, a shaded alley, the ford and dusk caper blossoms. Check root contact, wind, distant transitions, thresholds and drains. Audit [tree models](../../src/world/athens_flora.js) for olive, plane and cypress substitutes. Record species, source/license, season, diagnostic details, allowed habitats and exclusions before extending the library. A renamed scan is insufficient evidence of species.

## LIFE-07 · People, animals and motion

**Current scope.** [Population switches](../../src/living/population.js) keep architecture review separate from story mode. Use explicit `?people=0&animals=0` for architecture, `?animals=1` for animal contact, `?people=1&animals=0` for residents alone, `?people=1` for story and `?people=1&gait=1` for the experiment. Preserve solid street objects and existing story saves.

**Known limits.** [Character studies](../PEOPLE.md) record static source meshes, procedural poses, promotion changes and stalls. A flat-ground [gait calculation](../../src/living/gait.js) cannot certify rendered feet. Review heel and toe plants, turns, stairs, cloth, grips, eye direction, identity through detail changes, passing, cart clearance and conversation release. Inspect a Tripods walk, Damon and Myrto, the summit and theatre at normal speed and frame by frame. Retain a cold visit, two repeats and another hour, including failures. Apply [city acceptance](../CITY_PLAN.md) at 1440 × 810 with at least 30 fps per measured view, recording the 95th percentile and peaks. Flag walking frames over 100 ms. Keep populated results separate.

## Focused verification

Run relevant groups from the repository root with [local terrain and assets](../../README.md) available. Keep the command, revision, changed area and failing coordinates with the task. Add a matched comparison in another district for shared changes.

```sh
node --test test/residential-paths.test.mjs test/house-approaches.test.mjs test/cart-passage.test.mjs
node --test test/household-water.test.mjs test/household-life.test.mjs test/house-work.test.mjs test/house-margins.test.mjs
node --test test/interior-route.test.mjs test/pottery-wheel.test.mjs test/weaver-loom.test.mjs
node --test test/house-socle.test.mjs test/house-limewash.test.mjs test/hewn-house.test.mjs
node --test test/street-herbs.test.mjs test/tree-coverage.test.mjs test/ilissos-shore.test.mjs test/summer-meadow.test.mjs
node --test test/architecture-mode.test.mjs test/gait.test.mjs test/passing.test.mjs
```
