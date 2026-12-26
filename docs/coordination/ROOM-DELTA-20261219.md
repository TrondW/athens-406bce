# Why seven Tripods floors changed

19 December 2026 UTC · R-0039 · room-delta for topography · [light](Board.html#light) · model diagnostic for independent rendering review

**Keep the isolated room map for matched field testing.** Its differences follow the revised wall bases, doorway fittings, workshop ledge and loose leaves by the olive press. Reversing the Nikias porch repair leaves every room input byte unchanged. These results support updating stale contacts once verified. The largest raw difference is a genuine proximity effect with a risk of dark spots from undersampling. This check changes no runtime asset and grants no visual approval.

The [locked trial](PROVISION-LIGHT-20261219.md) used 768 samples per texel, zero bounces and one CPU worker in contact mode. I read its output and the installed copy, without tracing again. The entire 1,153-byte header matches, including the dimensions, labels and order. [Decoded measurements](evidence/room-delta-layers-20261219.json) cover 832,986 linear visibility bytes. The Choragos floor and all three mosaics agree exactly.

![Changes across all eight floor plans](visuals/room-delta-floors-20261219.png)

## Where the 51,014 differences fall

The table counts disjoint sets, using the isolated value minus installed. The first column counts losses under the nominal 420 mm perimeter outside the 2.08 m door. The second counts **all gains**, including those under walls. The last two count losses elsewhere in each model. A sample on the room side may still be hidden by furniture.

| Floor | Under wall − | At jambs + | Workshop − | Press − | Total |
|---|---:|---:|---:|---:|---:|
| Nikias | 4,924 | 218 | 0 | 0 | 5,142 |
| Pottery | 4,307 | 222 | 18,520 | 0 | 23,049 |
| Bakery | 4,110 | 251 | 0 | 0 | 4,361 |
| Weaver | 4,412 | 218 | 0 | 0 | 4,630 |
| Tavern | 4,365 | 243 | 0 | 0 | 4,608 |
| Olive press | 4,308 | 239 | 0 | 105 | 4,652 |
| Sculptor | 4,357 | 215 | 0 | 0 | 4,572 |
| Choragos | 0 | 0 | 0 | 0 | 0 |
| **Total** | **30,783** | **1,606** | **18,520** | **105** | **51,014** |

The [shell builder](../../src/streaming/interior_streamer.js) starts the floor 294 mm inside the nominal perimeter. On seven fronts, the old 140 mm band extended 30 mm inside. The current 450 mm stone base reaches 340 mm inside. Darkened edge samples fall 310–403 mm inside the perimeter, within the wall solid. The [stone construction](../../src/city/house-socle.js) retains the full-depth back. The [separately charted Choragos front](../DOMESTIC_MATERIALS.md#remaining-uncertainty-and-implementation-boundaries) retains the older geometry. Including 571 gains, 31,354 changed samples lie under the nominal wall, accounting for 2,782,921 of 2,873,616 absolute byte units (96.8%). A broad dark rim on a raw map need not appear on the exposed floor.

All gains lie within 655 mm in plan of the previous foot blocks, including 220 inside their footprint. In the retained older branch, each 480 × 740 mm foot extends 320 mm into the building. The new 300 × 490 mm shoes extend only 227 mm inside, stopping short of the floor. The posts, trim and stone bed also change. The strongest gains reach 73/255 along the sides of the opening. Check the two sides and the sill while opening the door and coming back. The model bakes the door open.

![A matched section through pottery and press receivers](visuals/room-delta-section-20261219.png)

**Pottery.** At revision `63e5d223`, the three rear and side ledge pieces were centered at 0.86 m and the posts began there. The [current base](../../src/materials/attic-earth.js) is 0.30 m. There are now five ledge pieces including both front returns and three upright posts. The former 70 mm ledge's underside at 0.825 m is beyond the 0.82 m reach from Y 0.00125 m, even if some triangles survive the coarse height cut. The new underside is at 0.265 m. Raising the current ledges and posts in memory to 0.86 m removes a net 40 faces from the pottery input alone. This control retains the front returns.

The [geometry check](evidence/room-delta-fit.mjs) finds all 18,520 non-shell decreases within 0.770 m of these actual triangles. The pattern includes 3,131 samples in the 90 mm lining band and 15,389 farther in. All lose 1–16 units. For a matched check, both the press and workshop have 308 × 282 floors. At column 160, row 7, local X +0.203 m, Z −4.172 m, the workshop drops 136 → 120 and the press remains 118 → 118. The pottery wheel is well away from this band. The model dimensions and placement remain [interpretive](../DOMESTIC_MATERIALS.md).

![Changes and mounted leaves at the olive press](visuals/room-delta-press-20261219.png)

**Olive press.** Two groups of 13 and 7 dry leaves sit beside the bearing stones and drain. Omitting just these calls removes 480 input faces from this room alone. The separate 23 leaves near the table remain. All 105 interior losses lie within 194 mm of the two groups, with median distance 8.8 mm. All 17 drops of 144–242 occur directly under triangles in the two groups. The other 88 drops are 1–74. At zero-based column 122, row 129, local X −0.983 m, Z −0.359 m, the byte goes from 245 to 3. A leaf crosses that point at Y 1.526 mm. The [exporter](../../pipeline/bake-room-contacts.mjs) lifts the sample 1 mm and the [tracer](../../pipeline/radiance/baker.cpp) adds 0.25 mm bias, leaving only 0.276 mm of vertical clearance. The low visibility matches the close obstruction.

**Field risk.** The [study export](../../pipeline/room-study.mjs) retains these leaf triangles as opaque while the rendered leaf uses alpha testing. A leaf about 20 mm across is narrower than the roughly 31 mm cell spacing. The [WebGL loader](../../src/core/gl-room-contact.js) uses linear filtering and mipmaps, and [material binding](../../src/materials/gl-finish.js) assigns AO strength 0.81. Check for dark fringes beyond the leaves, bleed at wall edges and motion through both door shoulders. Compare only the room map with the regional field, weather, people and door phase held fixed for each pair. The GI switch also affects other lighting.

## Reproducibility and limits

The [model probe](evidence/room-delta-model.mjs) uses the frozen furnished scene and isolates the actual input loops before any tracer call. The [three current runs](evidence/room-delta-base-20261219.json) returned byte-identical input manifests in distinct Node processes. Counts equal all eleven exporter counts in the [owner log](evidence/provision-light-log-20261219.txt). All controls retained every receiver position and normal byte.

| In-memory change | Observed input effect |
|---|---|
| [Revert four porch cleats and four braces](evidence/room-delta-vine-20261219.json) | All eleven complete input hashes match, as expected above the cut. |
| [Use the retained older exterior branch](evidence/room-delta-face-20261219.json) | Seven shells change. Both Choragos inputs match. The other two mosaics share changed shell faces even though their final layers match. |
| [Lift the ledge and posts](evidence/room-delta-ledge-20261219.json) | Pottery alone changes, 97,846 → 97,806 input faces. |
| [Omit the two press scatters](evidence/room-delta-leaf-20261219.json) | Press alone changes, 43,564 → 43,084 input faces. |

The tracer seeds the sequence by receiver index, accumulates in fixed sample order, and writes each texel independently. This localized pattern and the repeated current inputs argue against a thread scheduling artifact. The installed map has no retained room input receipt in the checkout. The older source provides a comparison, and the exact installed build remains unknown. These geometry controls and [distance tests](evidence/room-delta-fit-20261219.json) establish which inputs change and where they can affect the floor. They cannot assign each byte uniquely to an old triangle or prove output repeatability across compilers. No counterfactual or duplicate bake ran here.

Node 25.1.0 over `63e5d223`, [916-file owner lock](evidence/provision-light-lock-20261219.json) `6b5bb330`, installed `f2bbe9a5`, isolated `2afb1735`, streamer `9c9b19d0`, room study `fcd5712e`, driver `c67b9893`. The archive is local. Use the frozen scene and the original installed bytes, with no performance run in progress.

```sh
d=docs/coordination/evidence
export ROOM_LOCK=out/reconstruction/field-1d15bd68-vuzf0m
node "$d/room-delta-layers.mjs" | cmp - "$d/room-delta-layers-20261219.json"
for pair in 'base:' 'vine:--old-vine' 'face:--old-face' 'ledge:--high-ledge' 'leaf:--no-scatter' 'fit:--fit'
do
  node "$d/room-delta-model.mjs" ${pair#*:} | cmp - "$d/room-delta-${pair%%:*}-20261219.json"
done
git show 63e5d223:src/streaming/interior_streamer.js | sed -n '5870,5890p;7003,7016p'
node --test --test-concurrency=1 test/{room-study,gl-room-contact,gl-room-finish,room-light,press-jar-covers,hewn-house,door-fittings,rafter-stock}.test.mjs
node tools/athens.mjs check
```

[Floor plot](evidence/room-delta-plot.mjs) · [section](evidence/room-delta-section.mjs) · [press plan](evidence/room-delta-press.mjs), which reads the fit JSON on stdin. Each emits SVG for rsvg-convert. All 38 focused tests passed. The desk check passed. No source, retained trace, installed binary, scene review or capture changed. Hand back to topography for independent rendering review with the [original field return](evidence/light-reader-night-retest.md) open. Keep dawn and afternoon, dry and wet, architecture and inhabited 1:1 WebGL 2 walks distinct with actual hour, scale, console and timings.
