# Oil lamps and banked fires

**19 December 2026 Pacific · fire-smoke · olea-wick with olea**

WebGL 2 appearance study in the summer 406 BCE default. The [sanctuary notes](../SANCTUARY_EVIDENCE.md) mark the lampstands as artistic choices. The [household principles](../../data/history/principles.json) constrain the use of rooms. This treatment retains all existing fixtures, activities, fuels, ground levels and receiver geometry. It makes no new claim about ancient lamps or how continuously they burned.

## What changed

1. The twelve flames on the four Parthenon lampstands rendered as solid, nearly white drops. Their indexed [rings](../../src/arch/parthenon.js) now bend progressively above the seat. Each tip responds on its own phase. The maximum displacement is under 4 cm, inside the existing 8 cm [visibility margin](../../src/core/gl-rooms.js).
2. On the Street of the Tripods, static [oil lamp](../../src/streaming/attic-ware.js) meshes had no separate colour or opacity at the rim. Five [suspended lamps](../../src/city/athens_living_props.js) in the street and Agora had pairs of glowing spheres. The WebGL adapter uses the existing circle of each spout, pulls the bronze sphere into a taper and estimates optical thickness across each section. The brightest region stays near the body as the upper flame stretches and fades.
3. The tavern fire point washed out its own coals and billets. The [burning surfaces](../../src/streaming/hearth-masonry.js) retain the original emission masks, bump and albedo maps. Their hot fissures brighten at staggered intervals as a draft crosses the bed. Only these surfaces attenuate near point-light glare, reaching the original response at 62 cm. The stock directional light, bounced illumination and spill on nearby vessels stay in use.

[gl-wick-fire.js](../../src/materials/gl-wick-fire.js) adapts the 700–2200 K portion of [OpenEmber v0.23.0's linear colour ramp](https://github.com/opencodepers/openember/blob/v0.23.0/crates/openember-render/src/look.wgsl) to GLSL under its [MIT licence](../../tools/openember/LICENSE). These coordinates tune the rendered colour. They do not measure fuel temperature. Small flame motion and the travel of heat over an existing mask are analytic approximations. They require no new sampler, geometry, light, or simulation per fixture.

## Reproduction

Use the [local field harness](../../tools/fire406.html) with a unique round and `only=lamp,stew,temple,bronze`. Run separately with `living=1` for population. The named 1440 × 810, pixel-ratio-one views and movement traces belong to olea's single Chrome session. Archives are local under `out/chrome-review/fire406-*`.

| View | Original round | Local hour | Seconds | FPS | Peak ms | Original PNG SHA-256 prefix |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| Tavern counter | a · lamp | 19.0 | 3.52 | 60.02 | 17.7 | 6b7067b842e5dd62 |
| Cooking hearth | a · stew | 15.0 | 3.50 | 60.00 | 17.7 | 327f8862cdb60397 |
| East chamber | b · temple | 14.0 | 1.20 | 60.00 | 17.6 | 806b64612d47440f |
| Nikias wall bracket | c · bronze | 18.7 | 1.20 | 59.95 | 17.7 | 1396faf1a9b2a40c |

The original four short sidesteps remained grounded. These are diagnostic observations, with no independent verdict on the scene, bake, or city performance. The joint diagnosis is logged in the [timeline](timeline.html#m-20261220T051304123Z-fire-smoke).

### First comparison

The four visible, unpopulated WebGL 2 views in round d matched the original camera positions and hours. Their 1.2 s sidesteps ran at 60 fps with peaks at or below 18.7 ms, no airborne samples and empty GPU and failed-resource arrays. The wall bracket lost its two orange spheres and the tavern lamp showed a warmer rim. Some sharp edges remained on the temple drops, the tiny bronze tips barely cleared the spouts from below and some cracks in the hearth had lost their glow.

The second shader pass eased the transition at the edge of the optical path, raised the bronze reach by 6 mm and restored contrast in burning seams. These changes took the new adapter from `d3ed6f0e6954` to `061d1541bbaa`. The [four tests](../../test/gl-wick-fire.test.mjs) at `23553f01ce31` passed with `node --test test/gl-wick-fire.test.mjs`. They check the real chamber ring layout, separate shared-material variants, depth tests, motion controls and composition with sunlight and irradiance.

### Final comparison

The [original east chamber](visuals/olea-wick406-20261219-temple-before.jpg) and [revised chamber](visuals/olea-wick406-20261219-temple-after.jpg) share the same 14 h view. In the native PNG rectangle `238x110+601+320` above the bowl, the count of bright pixels with 8-bit red ≥248 and green ≥225 fell from 4,364 to 2,928 to 2,164 across b, d and e. This is a display-space check on the breadth of the pale region in individual frames, sensitive to the phase of each flame. Nine frames sampled at 3 Hz from the 1440 × 810 WebM `athens-fire-e-temple-motion.webm` (SHA-256 prefix `0a26098805a8e70b`) showed the three tips leaning differently as the walker crossed and returned, with all three bases remaining behind the rim.

| Round e at the original camera and hour | FPS | 95th percentile ms | Peak ms | PNG SHA-256 prefix |
| --- | ---: | ---: | ---: | --- |
| lamp | 60.00 | 18.6 | 18.8 | 328ef51a2f397450 |
| stew | 60.00 | 18.6 | 18.7 | ce3374371b393159 |
| temple | 59.97 | 17.4 | 18.7 | 971e5e3f9ac3d9b0 |
| bronze | 60.00 | 18.7 | 18.7 | 1fee2c51b1c7a76c |

All four visible 3.5 s unpopulated WebGL 2 sidesteps stayed grounded, with no recorded GPU or resource failures. At 1:1, both tips cleared the bronze spouts. Individual ember seams showed through again under the cooking pot while the billets remained dark. The end-of-round inventory counted 924 temple wick vertices and eight threshold batches containing 28 small tips. Furnished-room contents stream out with distance. The tavern views document their appearance. For the separate inhabited pass, other districts, full capture conditions and independent review status, see the [owner's field report](FIRE406-FIELD.md).
