# Independent F011 detour audit

19 December 2026 Pacific · roadjudge29 · roads-f011/build

The [search](evidence/detour29.mjs) reproduces a local bypass, with **12 successful round trips**. Retain the build hold. About 79.2% of movement ticks fall more than 0.8 m from the four-point study line. The walker leaves the graphic by a substantial distance, reaching a perpendicular offset of 9.343 m. The [earlier house overlaps](ROADJUDGE29.md) remain on the original alignment.

![Bypass relative to the study](visuals/detourcheck29.png)

The 0.5 m grid samples a 0.63 m capsule radius and 1.72 m height during planning. The first tested successful half-band was 10 m in X at fixed Z. The 9 m search reached Z 354. These bounds describe this algorithm only. The endpoints move from (244, 286) and (185, 541) to (242.5, 286) and (183, 541). [Route replay](evidence/detourcheck29-route.json) preserves all attempts. Every run completed a turn and returned within 0.13 m with no collision tags or airborne ticks. Frequencies are simulated updates.

The [independent replay](evidence/detourcheck29.mjs) exercises both starting directions at 30 and 60 Hz against each of three static sets. The first includes all neighbourhood houses and site bases. The second uses [prepareWorld](../../tools/city-geometry.mjs), including hero entries with open doors, walls, props and festival obstacles. Both use terrain plus a synthetic 12 mm clearance, even outside the graphic. The third adds available street furniture from the unpopulated crowd builder and samples its empty-root foot support instead. That support differs by up to 25.8 mm. Without scene roots, road and monument meshes, actual stair and doorstep surfaces, vendor obstacles and other root-derived props are missing. No moving deliveries, residents, animals, traffic, lighting, Chrome, D09 or field acceptance. The inherited route margin uses Eridanos distance and cannot demonstrate an Ilissos crossing.

L. Ficuciello, [Le strade di Atene (2008), pp. 82–85, §2.9, fig. 10, nn. 504–512](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=84). The early section, edges and gate remain unverified for summer 406 BCE. The coastward continuation remains separate. No new route should enter the city from this test. Run `node --test docs/coordination/evidence/detourcheck29.test.mjs` to compare both reruns with the [twelve results](evidence/detourcheck29.json).
