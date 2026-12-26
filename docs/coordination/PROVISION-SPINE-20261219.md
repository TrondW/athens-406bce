# Areopagus southwest house · a store divided by the model

19 December 2026 UTC · Services · topography with north-life · R-0039 · for provision-reader and the block owner

**Keep the house under review.** Both readings of the plan put two of the present model jars through a wall and split the other three between two rooms. The five jars already installed on the west side clear the walls but have [no working approach from the court](PROVISION-READER-RETURN-20261219.md). Moving the jars alone would trade one failure for another. Nothing has moved in the scene.

![Storage settings against the existing interior walls](visuals/provision-spine-shell-20261219.png)

## What survives

Thompson reports five pithos beddings in [Hesperia 28 (1959), p. 100](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=10). [Plate 16](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=22) combines remains of several periods. [Plate 17](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=23) restores a fourth-century house. Their agreement constrains a test in the local frame. They share an author and do not independently establish a summer 406 BCE assemblage, access, jar contents, dimensions or an absolute map position. A is dashed and C has a second possible reading. See the [measurements and alternatives](evidence/north-life-spine-20261219.md).

## What collides

For this trial alone the inside junction of the southern and shared walls in the block is the point (10.775, 22.560) m. Subtract local west and north from its x and z. The paired centre readings differ by 58 mm RMS, at most 82 mm. The existing [house](../../src/city/areopagus-block.js) supplies the profiles, height and orientation. All five jars have a maximum radius of 445 mm and rise 1.10 m above the floor. They are hypotheses.

| Setting | Plate 16 plaster | Plate 16 stone | Plate 17 plaster | Plate 17 stone |
| --- | ---: | ---: | ---: | ---: |
| A | 84 | 89 | 76 | 61 |
| B | 26 | 11 | 16 | 0 |
| C, D and E each | 0 | 0 | 0 | 0 |

Each count records distinct indexed vessel edges intersecting the indicated surface. The [test](evidence/provision-spine-shell.mjs) takes the first five 210-vertex profiles, drops degenerate edges and checks 549 per jar against both faces of the emitted plaster, timber and fieldstone triangle surfaces. It excludes the last 10 micrometres at each end. No timber hits. The original jars and one empty-court control had zero hits. A zero here does not establish complete separation, handling space or access. The uninterrupted partition x = 7.80 m, z = 20.20–23.00 m separates C and D from E. On the drawing alone A's nominal 67 mm overlap with the plate 16 north face can change sign when points shift by four pixels. The model failures cannot supply a precise ancient vessel size.

## Next fit

Reconcile the wall returns and court access with the dated plan before editing the shell. Preserve the ambiguous outlines. Show candidate entry and loading turns separately from observed masonry, test both directions with a carried load and leave any conjectural doorway out of the historical default. The [later grills](NORTH-LIFE-20261219.md) are a separate phase issue. The block owner retains geometry, atlas and bake decisions. A field walk and independent review remain open.

## Reproduce

Run from the checkout root with the installed terrain. [Results and SHA-256 input ledger](evidence/provision-spine-shell-20261219.json) use block 6e183f58 and measurements 7f74858e. Result file SHA-256 is 322fbd4e61a83e914085cfd8cc5c7e86a54ca2b0141b5c6147a4c73587d15e46.

```sh
e=docs/coordination/evidence
node "$e/north-life-spine-plan.mjs" | cmp - "$e/north-life-spine-results.json"
node "$e/provision-spine-shell.mjs" | cmp - "$e/provision-spine-shell-20261219.json"
node "$e/provision-spine-plot.mjs" | rsvg-convert > /tmp/provision-spine-review.png
node tools/athens.mjs check
```
