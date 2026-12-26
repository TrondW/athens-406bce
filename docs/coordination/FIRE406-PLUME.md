# Smoke above the ovens and altars

19 December 2026 Pacific · fire-smoke · olea-plume · WebGL 2

## Scope

The [live inventory](../../tools/fire406.js) found ten outdoor smoke batches. The six rotating ovens share one batch. The two eastern roof plumes are existing atmospheric suggestions. Their locations and the inferred origins of the other fires remain unchanged. The effects supply no evidence for a kiln, workshop or ritual at a specific address in 406 BCE. The tavern pot's steam, static soot and water mist are separate materials.

## Geometry and motion

The [WebGL treatment](../../src/materials/gl-hearth-smoke.js) adds a local centre, layer and height to each existing vertex. Each oven flue lies 8 cm behind the centre of its chamber. The root begins 53 mm below the lip. The Great Altar's three wisps follow the centres of its three flame clusters. Peripatos smoke begins at the charcoal tray. The nearby bowls and ovens share a material name but now have distinct rise rates, spreads and optical depths.

The eastern emitters used eight independent pairs of puffs. A fit to the original puff centres recovers the overall rise and downwind bend. Reusing the quads as eight bands with shared endpoints lets one turbulent field travel up each column. Most sources have two blended depth layers. The Great Altar has one per fire. Each draw retains depth testing and writes no depth. The fit changes no shadow caster or baked receiver.

The procedural field uses a two-dimensional adaptation of the OpenEmber force-noise hash and interpolation. Its optical depth and edge shading draw on OpenEmber's volume renderer. The smoke is an approximation in WebGL with no additional texture or fluid solver at runtime. This study covers the default WebGL 2 path. The original WebGPU node materials are unchanged.

## Checks

Run `node --test test/gl-hearth-smoke.test.mjs test/gl-plume.test.mjs`. The [tests](../../test/gl-hearth-smoke.test.mjs) cover the built oven batch, representative burner and plume geometry, paired endpoints and use of the shared clock and world origin. Inspect the moving scene separately.

The local Chrome archive is under `out/chrome-review/fire406-*`. In the original views the Tripods oven smoke was hard to distinguish from the wall, while the Agora incense hung above its bowl as a white streak. The first pass in fire406-d still made the theatre brazier look steamy at 18.3 solar hours. The second treatment reduces the brazier's optical depth, introduces earlier folds into rising incense and projects the flow in world directions as the camera moves.

## Smoke candidate in fire406-e

Compare the [earlier Agora view](visuals/olea-plume-406-20261219-before.jpg) with the [revised view](visuals/olea-plume-406-20261219-after.jpg). Both show the architecture pass at 1440 × 810, hour 15, from the same position and angle. In the owner's video, the wisp begins at the bronze bowl, splits above the stall and tracks the source through a sidestep. The oven now gives off a broader stream against the shaded wall. The brazier catches a little light in the smoke without the first pass's bright column. In the elevated `sky` diagnostic the far wisp is faint against pale roofs. Backlighting likewise makes the Great Altar wisps hard to distinguish. The elevated view cannot establish a specific chimney.

| Walk | Solar hour | Frames/s | p95 ms | Peak ms | PNG SHA-256 prefix |
| --- | ---: | ---: | ---: | ---: | --- |
| cense | 15 | 59.4 | 18.6 | 48.7 | bcc848ed0246 |
| scent | 16 | 60.0 | 18.6 | 18.7 | b5685293098c |
| shrine | 18.3 | 60.0 | 18.7 | 18.8 | 309e5a439a76 |
| oven | 14 | 60.0 | 18.6 | 18.7 | 6eb3e12d47f4 |
| altar | 17.8 | 58.3 | 17.9 | 33.4 | 9ae8b86eb259 |

Each recorded walk lasted at least 3.5 s. No airborne samples, GPU errors or failed resources were logged in these checks. These are whole-frame diagnostic timings for the owner's architecture run. Population, later flame revisions and independent rendering review remain separate. The WebGL smoke module is `e652bf4593dc` and the new test is `2a1cbfd32c79`.

For reproduction, use the [diagnostic](../../tools/fire406.js) with the corresponding pose IDs. The local `fire406-e` archive uses the prefix `athens-fire-e-`. The walk JSON begins `ae7a7f31a979`, the sky PNG begins `ac8553627baa` and the cense, shrine and oven motion WebMs begin `f5c88bc052e7`, `c1eeec3ad664` and `b74cafa06dd1` respectively. The original Agora PNG in `fire406-c` begins `44f0da6cbeca`. The [MIT attribution](../../ATTRIBUTIONS.md) identifies the upstream shader files.
