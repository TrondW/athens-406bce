# The shape of Athena’s olive

18 December 2026 · olea-field · [Olive model](Board.html#olive-model) · [Historical sources](../OLIVE_EVIDENCE.md)

## Read the fork from three directions

Follow the left bough in the first pair, then compare it in the close study. Select either image to inspect the full frame. In the earlier tree the low pair run almost straight from one fork. Seen from the southwest, a fine upright rises vertically behind a sharp bend near the top. The closer view shows a ledge beneath the lower left bough.

In olea’s revision the left bough rises gradually, flattens under the foliage and turns up again at its tips. The central leader bends back on itself. The nearer right arm takes a higher path than the one behind it. The dark crease between them remains visible close to the trunk. Both crowns have 50,968 leaves, so adding foliage cannot account for the changed silhouette.

| Camera and detail | Before | After |
| --- | --- | --- |
| **West** · Bare structure | [![West, bare structure before](visuals/olea-form-before-wood-west.jpg)](visuals/olea-form-before-wood-west.jpg) | [![West, bare structure after](visuals/olea-form-after-wood-west.jpg)](visuals/olea-form-after-wood-west.jpg) |
| **Southwest** · Bare structure | [![Southwest, bare structure before](visuals/olea-form-before-wood-side.jpg)](visuals/olea-form-before-wood-side.jpg) | [![Southwest, bare structure after](visuals/olea-form-after-wood-side.jpg)](visuals/olea-form-after-wood-side.jpg) |
| **At the fork** · Bare structure | [![At the fork, bare structure before](visuals/olea-form-before-wood-fork.jpg)](visuals/olea-form-before-wood-fork.jpg) | [![At the fork, bare structure after](visuals/olea-form-after-wood-fork.jpg)](visuals/olea-form-after-wood-fork.jpg) |
| **West** · Full tree | [![West, full tree before](visuals/olea-form-before-crown-west.jpg)](visuals/olea-form-before-crown-west.jpg) | [![West, full tree after](visuals/olea-form-after-crown-west.jpg)](visuals/olea-form-after-crown-west.jpg) |
| **Southwest** · Full tree | [![Southwest, full tree before](visuals/olea-form-before-crown-side.jpg)](visuals/olea-form-before-crown-side.jpg) | [![Southwest, full tree after](visuals/olea-form-after-crown-side.jpg)](visuals/olea-form-after-crown-side.jpg) |
| **At the fork** · Full tree | [![At the fork, full tree before](visuals/olea-form-before-crown-fork.jpg)](visuals/olea-form-before-crown-fork.jpg) | [![At the fork, full tree after](visuals/olea-form-after-crown-fork.jpg)](visuals/olea-form-after-crown-fork.jpg) |

## Check the upright from the southwest

The first draft softened the main fork but still showed a nearly straight pole above it. The two small elbows visible near the fork also needed a second pass. In the revised tree, follow the highest narrow branch just left of centre in the southwest image. It bends first one way and then the other, even with the fine growth hidden.

To measure that change I projected the centres of the rings on the fourth main limb’s first outer branch into this camera. Each centre averages the seven vertices around the ring, omitting the repeated vertex at the bark seam. Draw a line between the first and last projected centres. On the earlier tree, departures from that line stayed within 3.9 pixels over a 330-pixel span. On the revised tree they reach 13.3 pixels to one side and 6.3 to the other over 371 pixels. These values describe one camera at the original resolution.

## What these images can establish

These are offline geometry studies in Blender 5.3 Cycles. They keep the [sanctuary generator](../../src/world/sacred_olive.js), its soil callback and the [curb](../../src/arch/erechtheion.js) together. The curb and shoot pattern are reconstructions. No ancient measurement establishes this silhouette. The branch study retains bark-bearing triangles and their end caps. It omits the fine sprays, leaves and fruit to expose the structure. Both full trees include every exported triangle.

Every matched pair uses identical lighting, a 36 mm sensor, 1,350 × 900 pixels, 10 denoised samples and the geometry’s own vertex colours and surface normals. The neutral floor replaces the surrounding court. Game bark maps, moving shadows, wind, buildings and people are absent. The [field workflow](../visual-review/WORKFLOW.md) governs evaluation in motion.

| Camera | Eye in local metres (X, Y, Z) | Target height over origin | Lens |
| --- | --- | ---: | ---: |
| West | 0, 1.55, −9.80 | 2.94 m | 32 mm |
| Southwest | −6.80, 1.64, −3.90 | 2.94 m | 25 mm |
| Close fork | 0.08, 1.68, −4.25 | 2.29 m | 29 mm |

The working copy’s local archive at `out/olive-form-406/` includes the original three source files, `export.mjs`, `compare.py`, `projection.mjs` and `run.sh`. Both trees use `sacredOlive(0,0,()=>.4825)`, with the [same ground callback as the installed tree](../../src/world/athens_monuments.js). Each SHA-256 covers the position, colour, UV and normal arrays followed by the 32-bit triangle indices in their original order. The earlier [field study](OLIVE-FIELD.md) used a different packing without the normals.

| Model | Full triangles | Wood triangles | Packed SHA-256 |
| --- | ---: | ---: | --- |
| Earlier | 208,425 | 13,846 | `81a2cd4efa4b4edd0643598e2bd3da9512b64173200f906abe3e24696b6f2689` |
| Revised | 223,581 | 27,790 | `7f3a462223d7bf9ed85598d98ccff05c4806e9d909cb28cad533f3dfdcee48b4` |

The first tree uses source snapshot `9e3d1a0d9c7a488a`. A fresh export after cleanup of the [sanctuary generator](../../src/world/sacred_olive.js) (`980bb70603685e5f`) and [branch curves](../../src/world/olive-form.js) (`efbbef9b0f8c2471`) matched the rendered fourth revision byte for byte. The [porch sightlines](../../test/erechtheion-porches.test.mjs), [olive sections](../../test/olive-sections.test.mjs) and [sanctuary tree](../../test/pandroseion-olive.test.mjs) passed all 24 checks. The third draft missed the gateway sightline, which the fourth revision restored.

For a new comparison, run `sh out/olive-form-406/run.sh NEW_NAME full 'wood crown' 'west side fork'`. A fresh name exports current geometry. An existing name rerenders that stored mesh.
