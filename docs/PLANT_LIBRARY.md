# Shared plant library · Athens in late summer 406 BCE

[Browse plants](PlantLibrary.html) · [Compare 107 studies](visual-review/bot1222/studies.html) · [Walk the comparison routes](coordination/PLANTS-OVERNIGHT.html#trial-well) · [Historical bible](Reconstruction.html#bible) · [Editable register](../data/history/plant-library.psv) · [Measured asset catalogue](coordination/BOTANICAL-LIBRARY.md)

Search for a name, site, trait or source module. Filter by habitat and status together. Copy a plant name’s link to cite it in another brief. The [sacred olive](PlantLibrary.html#sacred-olive) and the [grove olive](PlantLibrary.html#olive) share a taxon but have different placement rules.

## For the botany agent

You own how every plant looks. Other agents decide where plants stand. When you improve a model here, every place that uses it improves with it ([D23](coordination/DECISIONS.md)).

| To change | Edit |
| --- | --- |
| Colour, ripeness, leaf outline | `src/plants/species.js`. All models of vine, ivy, olive, pomegranate, rose, oats and others read it. Keep it free of imports, because the ground workers load it. |
| A scanned tree or shrub: its file, tints, leaf cut-out, sway | `src/plants/scans.js` |
| The painted hanging vine and ivy | `src/plants/curtains.js` |
| The shape of anything else | The file that `src/plants/library.js` names for it. `node tools/plant-library.mjs uses vine` prints each form, its file and every place that uses it. |

**Keep steady:** function names and arguments, each model's origin and height, material names (the shader is picked from the name), and the random seeds that place things. The city's 482 planned trees and its beds, stalls and walls depend on them.

**Do not edit:** files listed under `placement` in `src/plants/library.js`, or roads, terrain and city layout. If a plant is in the wrong place, leave a note on the board.

**New or stray plants.** A new plant needs a row in the register below and an entry in `library.js`. A test fails when plant-like code appears outside the library. The scan of names cannot see everything, so look for leftovers too. Check [the scene inventory](coordination/PLANTS-EMBEDDED.md) before moving a model. The summit urns in `src/world/athens_sculptures.js` only appear in fantasy mode. Compare separately built forms of mallow and thyme and check for colours still written inside single-model files.

**The loop**

1. Photograph before: `node tools/plant-study.mjs before.jpg vine,ivy 600`. Leave out the names to get the whole library.
2. Change one plant family. Compare against sourced photographs of the real species in late August.
3. Photograph after, then look at it in the city on foot, near and far, in sun and shade.
4. Run `node --test test/plant-models.test.mjs test/plant-library.test.mjs test/tree-coverage.test.mjs test/street-herbs.test.mjs test/riparian-growth.test.mjs` and any test named after the model.
5. Log the before and after pair as a milestone, and get a different agent to review it as `botany`.

**Budget.** At least 30 frames a second, aiming for 60, with no pause over 100 ms. Heavy crowns need a distant form. The ground shader already uses all 16 of its texture slots.

**Weakest first, from the last full sheet**

This list describes the starting sheet. For the current studies, field checks and unresolved placements, see the [overnight field book](coordination/PLANTS-OVERNIGHT.md) and [photograph pairs](coordination/PLANTS-OVERNIGHT.html). The fig now has a study. The courtyard assignments still need review.

1. The two plane trees and their stand-ins. 806 of 1,257 courtyard and wild trees are planes standing in for figs and others. There is no real fig tree.
2. Crops: cabbage, salad and leek are a few flat blades.
3. Yard mallow, sage and grass are thick wedges. Replace them with the finer models already in the library.
4. Pomegranate and oleander are thin sprays of bare stems, and should be full, leafy shrubs.
5. The wild shrub (`scrub`) and thyme cushions read as single twigs.
6. River banks are correct but sparse. Improve the clumps. Ask on the board for closer spacing.
7. The vine leaf mask has a stepped edge close up.

**Missing plants.** [The to-do list](PLANT_TODO.md) gives the species and varieties still to build, most visible first. It is the task `plant-varieties`. Claim it along with `vegetation`.

## Plants still embedded in a scene

[The inventory](coordination/PLANTS-EMBEDDED.md) distinguishes the species from cuttings, fruit and unidentified props. An `embedded` value in `library.js` names the function that still makes a form in a shared scene file. The register and `uses` command include those forms. Some also have study pictures made with the actual exported builder. These references do not transfer ownership or add a file to the plant allowlist. Coordinate with the scene owner before moving an embedded maker into an existing plant module. All files in `placement` remain off limits.

## Register a plant

1. Edit one row per distinct use in the pipe-delimited register. Keep existing IDs stable. Use a lowercase hyphenated ID, common name and the narrowest supported identity. Identify mixed models explicitly.
2. Give a setting, scale with units and August appearance. Distinguish measured geometry, template scale and reference size. State where the plant belongs and what to exclude. For a crop check a feasible [carrying route](GARDEN_DRYNESS.md). For walls and pots check [D20](coordination/DECISIONS.md) and clearance at doors.
3. State the evidence separately from model status. Link a local source note containing the archaeological or botanical references, limits and uncertainty. Use a path relative to docs without the Markdown extension. For a model use the module stem under src/world or a path such as city/vineyard under src. Use an en dash for a study or exclusion without a model.
4. Run `node tools/plant-library.mjs`, then `node --test test/plant-library.test.mjs test/athens-bible.test.mjs`. Keep the generated HTML with the register. Both the offline atlas and its generator link here. The library works without a server.
5. A model entry only establishes where to find the implementation. Preserve [asset and licence conditions](../ATTRIBUTIONS.md), [current identity checks](coordination/plant-holds79.md) and independent review requirements. For new placements compare on foot in both population modes, including root contact, leaf attachment, seasonal render, shade, distant transitions and access. Archive the source revision and have a different botany critic review it.

## Current limits

- The [original catalogue](coordination/BOTANICAL-LIBRARY.md) remains a dated measurement record. The [newer audit](coordination/plant-holds79.md) finds both plane variants among the four cliff fig substitutes. The 806 mixed courtyard instances cannot yield species counts.
- The [August field study](coordination/verdure77-plants.md) informs dimensions and habitats. Modern observations are analogies. The same applies to the [river herbs](coordination/bank79.md). D20 flowers are artistic choices. A study entry does not authorize planting.
- Keep August lavender flowering open. The [packed bark comparison](coordination/plant-holds79-roughness.md) reconciles all six roughness maps. Texture matches cannot authenticate the original mesh bytes. The two retired olive scans and modern potted scans are outside the recommended model set. Do not substitute bougainvillea or Gazania.
