# Roles and finishes declared by their makers

## Second round (commit 3735849, on top of `next` 60c9456)
**No mesh or material is judged by name** in the running city (6781 meshes, 1191 materials), nor after walking into the Parthenon, Hephaisteion, Nike, Ilissos, Odeion, Tholos and eight furnished houses (9007 meshes). Before this round the walk still found 17 meshes and 2 materials.

- `night-lights.js`, `gl-far-forms.js`, `webgpu_engine.js`, `house-fronts.js` and `live-fronts.js` ask for declarations. New role fields: `whole`, `fires`, `front`. New finish field: `walling`.
- **One line still reads a name**: `src/core/gl-city-shadow.js:72`, which belongs to another program of the owner.
- The test now also scans `house-fronts.js` and `live-fronts.js`. `tools/render-roles.mjs rooms` repeats the walk's count.

Same as before: all 6778 meshes of the page record (3 stubble tiles streamed in on one page only), 219 fires and 22137 lit windows.

Changed, because the old names misled:
1. **Visible:** the industrial houses near the Agora now get goods, stains and fallen plaster on their walls like other houses. They were skipped because "inDUSTrial" contains "dust". See `roles/shots/rooms-streets.jpg`.
2. Water jars get lighter forms far away, and two upper streams too. Two small basins no longer do.
3. In the wall dressing, jars and tools named "door-…", herm heads and wooden furniture no longer count as doors. Seats, vineyard walls and things named "water" now count as solid. People, carts, trees and meadows are ignored.
4. Street grass, stubble and roadside tiles are all left out of the water mirror. Before, only tiles with a negative number were.

Not proven: the WebGPU path was not run, frame times were not measured, and the old crowd (replaced by the townsfolk) was only checked by its tests.

The text below is the first round. Its open points about these files are settled.

Branch `roles`. `next` is merged in at d12f332. Paths are under `athens-work/roles/`.

## What changed
- `src/core/roles.js`: what an object is (`declareRole`, `carryRole`, `roleOf`). `src/materials/finish.js`: what a material is (`declareFinish`, `declareWare`, `finishOf`). An unknown word is an error. The declaration lives in `userData`, so cloning keeps it; merging and splitting carry it.
- The makers of houses, roads, walls, props, monuments, plants, port, grove and vineyard now declare what they make.
- `src/core/name-fallback.js` is the only place that guesses from a name on behalf of `roleOf` and `finishOf`.
- **Temple flames** (`src/arch/temple-fire.js`): the maker declares `{kind:'flame', vanes:{planes:2, corners:72, rise:1, lift:-.052}}`. `gl-brazier.js` reads that and no longer looks at the name; a test renames the material and it still burns. In the owner's five decor files only the gold, bronze and marble declarations were added.
- Tool: `tools/render-roles.mjs` (`take`, `compare`, `names`). Test: `test/render-roles.test.mjs`.

## The numbers
| Judged by name in the running city | Start | End |
|---|---|---|
| Meshes | 2531 of 6622 | 0 of 6773 |
| Materials | 901 of 1178 | 0 of 1190 |

These count only what goes through `roleOf` and `finishOf`. **Eight lines of renderer code still read names for themselves**, so the renderer is not free of names yet:
- `src/core/night-lights.js`: 4 (skylight's new file)
- `src/core/gl-far-forms.js`: 1 (speed's new file)
- `src/core/gl-city-shadow.js`: 1 (outside this group)
- `src/core/webgpu_engine.js`: 2 (secondary path)

The test fails if any of these numbers rises, including the offline build of houses, roads, walls, props, monuments, grove and vineyard (0 and 0). The page numbers need a page run; the test cannot see them.

## Differences from `next`, by record
6754 meshes decided alike. The rest:
1. 13 port-town socles get per-stone shading. The old rule asked for a name beginning `neighborhoods:`; the geometry carries the same data. Repaired.
2. Weathered gilt (`poly:weathered-gilt-akroteria`, 5 meshes: Hephaisteion, Acropolis and Agora zones, Erechtheion and Propylaia coffer stars) is gold, not pigment, because `poly:` won over `gilt`. Repaired, and a visible change if you look closely.
3. The Eleusinion columns are culled as standing columns like the others. Repaired.
4. 3 field-stubble tiles were present on one page only. They stream in; not a decision.

This record was taken at 9b7fb5d. The last commit after it moves the olive's silver leaf from a name to a declaration; no new record was taken for it.

## Pictures
`next` left, `roles` right: `shots/final-sheet-1.jpg` (Agora, street, Acropolis), `shots/final-sheet-2.jpg` (Parthenon, port, night). They look the same by eye. The "Parthenon" view there shows only a ceiling and a glowing floor and proves little about the room.
`shots/final-sheet-flames.jpg`: Parthenon interior with its new flames, Odeion porch brazier, Hephaisteion. They look the same, and every sampled spot on temple flames sit in the same place and are recognised as fire in both. The Hephaisteion camera faces a wall, so its flames are not shown there; Nike and Ilissos were not photographed.

An earlier street pair showed different jars and ladders. Two runs of the untouched code differ from each other in the same way (2516 and 2489 goods), because `live-fronts.js` depends on loading order. All fixed meshes matched.

## Tests
598 pass, 3 fail; all three are in `baseline-tests.txt`. About 95 test files that touch this work were run, not the whole suite.

## Not proven
- No picture shows an olive tree close up after the last commit. A small test covers the declaration only.
- Speed was not measured. Declarations are read when a mesh or material enters the world, not per frame, but no frame times were compared.
- The fallback is still needed for anything the recorded page did not load, such as interiors entered later. Those were not counted.
- The WebGPU path was not run.

## What remains
- `gl-city-shadow.js:72`: replace `o.name?.startsWith('terrain-core-')` with `roleOf(o).ground==='core'`. The shadow part of `gl-optics.js` decides nothing by name.
- `gl-far-forms.js:14`: its `never` list also catches "water" in jar names (`household-water-pot`, `peripatos:water-jars`), so those jars never get a lighter form. A declared field would fix that.
- `night-lights.js` lines 46, 47, 50, 94: coals and embers can use `finishOf(...).kind==='ember'`, warm recesses `kind==='recess'`; ships and interiors need a declared role.
- `src/world/house-fronts.js` sorts walls and openings by name.
- Walkable surfaces in `crowds.js` and the interiors were left to the lead.
