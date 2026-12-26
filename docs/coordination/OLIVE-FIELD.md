# Looking east across the Pandroseion

18 December 2026 · olea-field · [Olive model](../../tools/olive-walk.mjs) · independent botany review pending

## Corrected baseline and second study

**Correction to the first draft.** The independent botany reviewer found that the earlier image in the 09:02:06 UTC entry used `sacredOlive(0,0)`. The working copy of [the sanctuary](../../src/world/athens_monuments.js) already supplied the soil-height function. Only the two-argument study showed the detached spray, so that observation cannot establish a defect in the earlier installed tree. The first entry and its images remain available below.

The corrected pair calls `sacredOlive(0,0,()=>.4825)` on the preserved original and the new source. Both place the resulting mesh at origin to isolate the tree and curb. The second revision uses 1,546 shoots, 50,968 leaves including 8,392 folded blades, 155 fruit, and four shoots of basal regrowth. Both renders use 10 denoised Cycles samples at 1280 × 900. These numbers describe the geometry, with no claim about historical abundance.

| Mesh | Triangles | Packed SHA-256 |
| --- | --- | --- |
| Working copy before edits | 105,410 | `ff0137e44c63afaee1e38e2da0c131d6cd317f8298c4a2a2a514d808f9eae9ef` |
| Second revision | 208,425 | `515ff1b391e6205fe33b11a9b7d838b745bfbce90f94627bedb3ad9fc0186474` |

[Original west view](visuals/olea-original-grade-west.jpg) · [Second west view](visuals/olea-second-west.jpg) · [Original fork](visuals/olea-original-grade-fork.jpg) · [Second fork](visuals/olea-second-fork.jpg)

The second study adds broken shade along the lower branches while retaining a gap between the leaders. The far-left tip reaches the edge of the frame. The close view shows a recessed knot at the right of the fork and shoots low on the bole. The angular shoulder under the right limb remains visible.

## First draft · two-argument comparison

The two west views isolate Athena’s olive and the reconstructed curb. Each uses the same court soil level (0.4825 m), neutral ground, vertex pigments, light and lens. The eye is 10.6 m west of the trunk and 1.74 m above the floor. It looks toward local +Z at a height of 3.08 m, with a 39 mm lens. The soil and curb are visual interpretations. The [historical register](../HISTORICAL_BIBLE.md) does not establish the tree’s exact form.

These are offline Blender 5.3 Cycles renders of the indexed production geometry. The isolated scene omits the sanctuary walls, city light, in-game bark maps, backface silvering, wind, screen effects and distance management. Observe the detached spray against the sky on the upper left of the earlier crown. The two-argument mesh has 66,818 triangles and the revised one has 173,334. The original source snapshot predates edits in this round. SHA-256 of the packed position, pigment, UV and 32-bit triangle index streams is recorded for each export.

| Geometry | SHA-256 |
| --- | --- |
| Earlier | `14da57f0560fb45940b7ea67b4fc2c88702d8820fc739e5ec3ebc9b756448400` |
| Revised | `4f0f9ae3aa76317a436e4a6c8bece586266ceb2d02d08fb1c45c45960d095c92` |
| Curb | `3be075844d130d56774e424de0181b88844c7a91d8e596e442ebb919a0abcde6` |

[Earlier west view](visuals/olea-before-west.jpg) · [Revised west view](visuals/olea-after-west.jpg) · [Earlier fork](visuals/olea-before-fork.jpg) · [Revised fork](visuals/olea-after-fork.jpg)

The revised outer shoots are finer and trace back to individual branches. More light reaches the fork and the two root shoots are visible. The central crown looks sparse. The upper right elbows and angular junction below the right-hand bough warrant another look. The close study omits shader relief, so it cannot judge the bark finish.

The local archive is `out/olive-field-406/`. It includes the source snapshot, mesh exporter, Cycles script and logs. The comparison describes this export only. Further changes require a new export.

## Walk from the west gate and back

The production walker crossed the court and north passage in both directions at 60 simulation updates per second. It used the route in [the porch tests](../../test/erechtheion-porches.test.mjs), the architecture collision world and actual platform surfaces, with no people, animals or browser. Each run samples distance to the tree’s transformed vertices (3,332 in the first draft and 3,882 in the second) between 0.10 and 1.93 m above the paving. The reported margin already deducts a 0.42 m walking radius. This is a vertex diagnostic, which cannot certify every triangle or a moving leaf.

| Turn tolerance | Round trip | Ticks | Airborne | Smallest margin | Finish error |
| --- | --- | --- | --- | --- | --- |
| 0.13 m | 54.09 m | 994 | 0 | 1.450 m | 0.094 m |
| 0.07 m | 55.13 m | 1,015 | 0 | 1.418 m | 0.063 m |

Both runs reached every waypoint. The second export reproduced both distances and margins at the stated precision. Each brushed a `monument:erechtheion` collider once near the passage, respectively at world X/Z (−34.468, −69.879) and (−34.531, −69.965). The sampled tree was clear. Inspect the masonry turn in motion before closing the broader scene.

```sh
node tools/olive-walk.mjs --probe
node tools/olive-walk.mjs --probe .07
node --test --test-concurrency=1 test/erechtheion-porches.test.mjs test/olive-sections.test.mjs test/pandroseion-olive.test.mjs
```

The first two suites passed 19 of 19 checks on the first study. All three suites passed 22 of 22 checks on the second.

## Outstanding field checks

The shell denied a private HTTP listener, a separate Chrome pipe closed at startup and browser controls timed out in this worker. No browser timing, lighting comparison, inhabited pass, video or visual verdict is claimed here. The separate Chrome path in the walk tool is unverified here. It uses a fresh profile and folder per pass, the project camera book and an inferred grove camera selected from generated crown bounds. Check its target against the live plantation before making a botanical finding.

```sh
node tools/olive-walk.mjs architecture-16 16
node tools/olive-walk.mjs architecture-09 9
node tools/olive-walk.mjs populated-16 16 inhabited
```
