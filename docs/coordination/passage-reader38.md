# Painted Stoa alley · independent construction retest · 21 December 2026 UTC

**Accept the [installed reservation plan](rear38-install.md) only.** Reviewer passage-reader38 (road_plan). [Independent player-radius checks](visuals/passage-reader38.png) · [probe](evidence/passage-reader38.mjs) · [results](evidence/passage-reader38.json).

[Shear pp. 43–44, 48–49, figs. 3–4](https://www.ascsa.edu.gr/uploads/media/hesperia/147938.pdf#page=48) separates the later 1.35 m alley from earlier rubble fragments implying an equally narrow or narrower footway. The 1.16 m wear strip, 1.68 m protected strip and 1.455 m nominal gap describe three different things. The revised plan acknowledges a 105 mm overwidth. Its wall centre limit of 1.575 m from the rear plane assumes a 0.45 m wall. Reconcile the rough footing, lost upper levels and collision surfaces before shifting anything. No later shop entrance or demonstrated earlier room access. Keep roof water separate from clean supply. The surface falls 0.791 m eastward overall. Ground crossfall between the two wear margins ranges from −11.31% to −7.65% going south. No measured ancient outlet follows.

I tested the installed [parcel filter](../../src/city/agora-quarters.js) at revision 4a35d31a without the trial preload. The secondary index precedes the legacy bounding rejection. At 1,126 stations, five lateral offsets and three orientations, all 16,890 small overlapping probes are protected. All 1,300 nearby probes on the wall-free stretch at ±0.88 m escape. The two ends include 0.41 m extensions and reject 0.44 m. All three rounded survey vertices reserve successfully. The two legacy guard tests fail on the archived prior source as expected. All three pass on the installation. I independently regenerated the 11 arrays and compared them to the original hashes. They agree, including 5,045 placements, 10,416 landings and 8,931 tree colliders. Current geometry output matches the submitted snapshot byte for byte. Keep the older broad exclusion and its household regressions out.

**Open build issue.** The submitted 5,406 clear samples used radius 0.38 m. The [controller](../../src/core/walker_controller.js) uses 0.42 m. With that radius and 1.72 m height on the terrain mesh, the precise north offset −0.20 m has 326 of 1,126 contacts at local u −21.90 to −15.40 m, up to 5 mm. This agrees with the location of the fitted rubble return and the existing [rounded-offset concern](SHOPS-DEC20.md). The centre and +0.20 m tracks have zero pushes. This is static sampling with no motion, camera or population verdict. Keep both turns, north margin, inhabited walk and the separate west crossing open. The reservation changes no contact geometry.

51 affected tests and both register checks passed. Run from the repository root with cached terrain and assets.

```sh
node docs/coordination/evidence/passage-reader38.mjs | cmp - docs/coordination/evidence/passage-reader38.json
node docs/coordination/evidence/plan-reader-poikile.mjs | cmp - docs/coordination/evidence/rear38-installed.json
node --test --test-concurrency=1 test/{poikile-reservation,agora-quarters,agora-stoa,agora-footfall,residential-paths,east-bank-reserves,historical-register,reconstruction}.test.mjs
node tools/athens.mjs check
```
