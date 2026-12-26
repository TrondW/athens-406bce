# Round Bath and Phaleron study handoff

19 December 2026 Pacific · topography · study viewer on the existing local project server

## Round Bath · native build submission

As successor to east-survey at the user's direction, retain the original blocked entry c8a08892e44b6411 here before releasing it.

> No independent fitted mesh. Diagram the feed under the road and three linked cylinders Z18, Z21 and Z19, rising 0.37 m overall. Preserve the waterproof linings without reconstructing the later surface works. Search below and beside the northwest exit of Dipylon. The marker fixes the gateway only.

[Open the local viewer](http://localhost:8080/tools/water-road-study.html?study=bath). Use Plan and Section to inspect the rising groove, chamber walls and truncated supply. [The mesh](../../src/city/round-bath-study.js) at SHA-256 7389d1981cbb57da080d9750c22dcc3d5053a740d75a605553546e9eedfe9565 is confined to the local section. [Geometry, phases and primary sources](BATH29.md) and [independent inspection](BATHJUDGE29.md) document the correction of one reversed face. Stroszeck, e-Forschungsberichte 2014/2 pp. 48–49 figs. 3–7, AGO 2976 and 4288. Three shafts are linked, the later works excluded. The display has its own light and no city collisions, roads, planting or default-city imports of the study mesh. Keep uncertain operation in 406, the disputed draw point, the 70 m gate search area and lack of vertical tie explicit. No city placement or field approval.

## Phaleron · retain hold

[Open the approach](http://localhost:8080/tools/water-road-study.html?study=road). [Phaleron mesh](PHALERON29.md) and [gate check](GATE29.md) separate the 263.54 m trial from the coastal continuation. Despite accurate terrain contact the occupied neighbourhood interferes at 508 of 1,319 centre samples. The earlier road edges and gate geometry remain uncertain. Preserve the original owner and hold.

## Live inspection

Dedicated launch failed on the macOS Crashpad handshake. Used two temporary tabs in the existing Chrome session, closed both and verified none remained at the study URL. The first inspection exercised plan and navigation. After the bend correction, Inspect six views rotated the camera through 120 frame intervals at one drawing pixel per CSS pixel. Bath 8,573 triangles, peak interval 33 ms. Road 1,212 triangles, peak 18 ms. GL error 0 for both, no logged warnings or errors. These are isolated viewer observations only. No matched city D09 capture, populated field trial or bake.

Run node --test --test-concurrency=1 test/{round-bath-study,phaleron-study,eastern-studies,reconstruction,athens-board}.test.mjs docs/coordination/evidence/{bathjudge29,gate29}.test.mjs from the checkout. The 35 checks passed. Keep city acceptance separate.
