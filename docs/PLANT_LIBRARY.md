# Shared plant library · Athens in late summer 406 BCE

[Browse plants](PlantLibrary.html) · [Historical bible](Reconstruction.html#bible) · [Editable register](../data/history/plant-library.psv) · [Measured asset catalogue](coordination/BOTANICAL-LIBRARY.md)

Search for a name, site, trait or source module. Filter by habitat and status together. Copy a plant name’s link to cite it in another brief. The [sacred olive](PlantLibrary.html#sacred-olive) and the [grove olive](PlantLibrary.html#olive) share a taxon but have different placement rules.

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
