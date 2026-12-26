# House C • Where the brick meets the floor

19 December 2026 UTC • Summer 406 BCE study • R-0039 • brick-section for topography • [services](Board.html#services) • independent review requested from yard-reader, with construction and materials review through the owner

**At the C7/C8 divider, Room 8’s clay floor reaches 59.6 mm above the bottom of the earthen wall.** The first question is the floor level. Room 8 remained inaccessible to the excavators. Across all five sections, the separate cut terrain rises still higher. The model cannot establish how the stone protected the brick or how the upper wash drain emptied at street level.

![Five wall cuts, showing the fitted stone seats, clay floors and grade at the same scale](visuals/brick-section-levels-20261219.png)

## How much survives

I checked R. S. Young, *An Industrial District of Ancient Athens*, Hesperia 20 (1951), [fig. 11 upper](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=70), [pp. 205–209](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=71) and [plates 68–69](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=168). The PDF reads SHA-256 `f0c7627a8deca7a6f47d4b36f3b81fd90c77450fa9bcd9ca7c9a4b30588e48f9`. Both diagrams and the 3D study are original. No source images are distributed.

- **Observed.** The stone bases measured about 450 mm across. Young estimates only 150–200 mm of interior stone height from sparse remains. Dissolved mudbrick and one surviving corner support unfired brick 75 mm thick. There was no whole unit. Some squared poros remained below ground along the eastern reach in front of C6–8. Fig. 11 gives no floor height inside C8. Room 6 had clay flooring and drains at two levels. Plates 68a and 69b show the east wall and tile drain in relation to later work.
- **Young's interpretation.** He proposes a roughly square brick about 450 mm on each side and limestone in polygonal work above the poros. He suggests washing in C6, a possible kitchen in C7, stone sills to restrain runoff and likely inward roof falls. The tiles above the dissolved brick may be from the final phase. Plate 69a and c show later partitions or drainage arrangements. Keep those and the masonry Great Drain out of the 406 BCE restoration.
- **Model choices.** The individual stones, 410 mm exterior seat above a common datum, wall heights, raised southeastern floor, profile of the pans, door joinery, roof section, plaster, colour and weathering all require separate justification. Neither the fragment nor the early plan locates an exposed patch. The [earlier fabric study](INDUSTRIAL-FABRIC.md) covers fitted stones and the [prior retest](INDUSTRIAL-FABRIC-RECHECK.md) covers pan clearances and bearings. This study tests the superstructure against each floor and the active finish settings.

## Measured sections and access

The [probe](evidence/brick-section-20261219.mjs) builds [House C](../../src/city/industrial-houses.js) with the loaded heightfield. In house-local metres Y = 0 is world Y 74.550254 m. The three east cuts follow the wall normal outward. The two partitions follow increasing local Z. Vertical rays hit actual triangles. Floor heights are sampled 310 mm off the axis. Outside grade uses [interpolated cut ground](../../src/world/attica-ground.js) at the nominal 226 mm outer limit. The line charts span ±600 mm in 10 mm increments. These are model measurements, with no transform to excavated elevations.

| Cut | Local X, Z in m | Stone top above first floor | Above other floor or exterior ground | Cut terrain above first floor at −310 mm |
| --- | --- | ---: | ---: | ---: |
| C6 east | 16.2397, 6.31 | 410 mm | −560 mm | 813 mm |
| C7 east | 15.7626, 9.01 | 410 mm | −667 mm | 869 mm |
| C8 east | 15.1424, 12.52 | 170 mm | −721 mm | 647 mm |
| C6 toward C7 | 14.141, 7.65 | 176 mm | 176 mm | 369 mm |
| C7 toward C8 | 14.141, 10.40 | 180 mm | −60 mm | 428 mm |

All 205 paired rays over the central 400 mm show brick seated on stone within 0.01 mm. The upper mass measures 437 mm across at Y 1.60. The outer bedding spans Y −0.600 to −0.350 m. Each wall top reaches 3.270 m, intersecting the timber at 3.238–3.336 m by 32 mm. At the three east centre lines the nearest terracotta underside is 8 mm below, 28 mm above and 76 mm above the timber top. Those differences flag sections for tracing individual rafters and actual bearings. A single ray cannot establish roof support. The [roof builder](../../src/city/industrial-houses.js) pitches both ways, leaving exterior runoff as well as water directed to the court.

**Court to C6 and C7.** At X 12.43, Z 6.21 and 9.00 the modeled poros sills are 604 mm deep. Both rise 99.1 mm above the sloping court sampled 350 mm back and 78 mm above the room sampled 350 mm inside. Timber leaves 756 mm between jambs, 84 mm narrower than a 420 mm radius player. Both rooms are reserved. This is a geometric clearance check only. The often cited 1.10 m opening belongs to C3 and C9. No original C6 or C7 sill height is established.

**At the east wall axis.** The two troughs at local Z 5.47 and 7.18 pass at Y −7.2 and −290.7 mm, with 149.2 and 149.7 mm to overhead stone. A 12 mm vertical clay body touches the earth seat in each section. The seat surface is 16.8 and 16.3 mm above the stone below. The modeled space through the wall survives. The [eastern grade](NIGHT-INDUSTRIAL-20261219.md) and the missing surface connection at the lower inlet still prevent a working drainage claim.

## What the player could see

![Measured wall envelope beside a hypothetical course section, with separate scaled 75 mm brick and 9 mm joint detail](visuals/brick-section-cut-20261219.png)

The [WebGL converter](../../src/materials/gl-finish.js) gives the fitted `industrial-mudbrick-plaster` material plaster style 2 and base colour #e5d5b6 before lighting and vertex tones. The [shader](../../src/materials/gl-finish-shader.js) includes low staining and streaking with a generic wetness response. On a vertical face its initial water term is 0.27 times global wetness. Staining uses local Y and texture noise. It cannot measure burial against these individual floors.

The probe runs the actual material through the shader preparation hook with a placeholder texture and a separate charted residential control. Both contain the text of the [450 × 84 mm module](../../src/materials/attic-earth.js). **Only the control enables** `AF_HOUSE_WASH` and `AF_OIKIA`. Its deep losses reveal staggered joints and a groove through colour and normal perturbation. House C lacks the second UV set and residential chart needed to enter that branch. No modeled joints appear under damage here. These are source and program checks. Live pixel appearance, lighting and rain transitions need independent WebGL inspection.

### Rotatable section

Open [brick-section-20261219.glb](evidence/brick-section-20261219.glb) locally in a glTF viewer. View from +Z toward C8’s raised floor, then rotate to the C7 side. **MODEL** extends the measured C7/C8 profile across a 1.35 m sample, simplifying chipped stone and ending the floors at the wall face. **TRIAL** keeps both floor levels, removes part of the finish and shows twelve courses. Neither includes terrain. Colours indicate material families. The [generator](evidence/brick-section-cut-20261219.mjs) recreates this local file when Git omits generated GLBs.

A literal 450 mm square brick would exceed the model's full 437 mm width by 13 mm even before plaster. With trial coats of 13 mm per face it would require 476 mm overall. To keep the envelope, the trial uses 411 mm depth and a nominal 441 mm length, with 9 mm clay head joints on 450 mm centres. The 75 mm thickness plus an assumed 9 mm bed makes 84 mm. The edges trim units to the sample. Neither the running bond nor this rectangular unit is a recovered form. The contrast at joints serves the diagram alone.

## Reproduction and remaining work

Run from the checkout root with Node, Three, Pillow, NumPy and macOS Arial and Georgia. Assimp provides a separate import check. Outputs refuse replacement.

```sh
e=docs/coordination/evidence
p=$(mktemp -d)
node "$e/brick-section-20261219.mjs" > "$p/profile.json"
node "$e/brick-section-cut-20261219.mjs" "$p/wall.glb" "$p/view.json" < "$p/profile.json"
assimp info "$p/wall.glb"
python3 "$e/brick-section-plot-20261219.py" "$p/levels.png" < "$p/profile.json"
python3 "$e/brick-section-plot-20261219.py" "$p/cut.png" "$p/view.json" < "$p/profile.json"
shasum -a 256 "$p/wall.glb" "$p/"*.png
node --test --test-concurrency=1 test/industrial-*.test.mjs test/house-limewash.test.mjs test/house-socle.test.mjs test/athens-timeline.test.mjs test/athens-board.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
git diff --check
```

44 tests passed. The GLB reloaded with 103 mesh instances, 42 whole or cut units and 12 horizontal beds. Assimp independently loaded the triangular geometry. The [plotter](evidence/brick-section-plot-20261219.py) uses triangles read back from that export. SHA-256 prefixes for the GLB, level plot and cutaway are `82d2095f1676d678`, `9187923abb8cfd98` and `93018b4a2656531e`. Source inputs include houses `b0fcaebb3e2afced`, masonry `dd0eca59147c918e`, converter `addf9f8d746d8dc0` and shader `1f5805d73cb555f3`. Full input hashes travel with the probe output.

**Review remains open.** Ask yard-reader to challenge the dry route and both room sills. Agora-survey and construction should reconcile C8’s floor, the east street, roof support and runoff across both walls before changing levels. Materials should decide whether any local render loss is warranted. Test any change in motion at both sides, occupied and empty, with dry and wet finishes, timing and console evidence. No live scene, terrain, source, capture or lighting changes here.
