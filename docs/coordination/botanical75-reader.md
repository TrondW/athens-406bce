# Planting advisory · 21 December 2026

Independent read of botanical75 in the b8b1299 working tree. Source SHA-256 prefixes for street-herbs, ground-dressing-plan, gl-finish and gl-finish-shader were 520c04e3f49c, ff0ec6298a85, 4c144f7ac59a and c4ccf7d88ed0 respectively. Reproduce with `node docs/coordination/evidence/botanical75-reader.mjs`. The [probe](evidence/botanical75-reader.mjs) builds the default flora with real terrain and GLBs, texture placeholders and no graphics context. The [district plot](visuals/botanical75-reader.png) counts world-space instances before distance filtering, excluding paired tree proxies. These are model populations. Historical confidence and exceptions follow the [plant catalogue](BOTANICAL-LIBRARY.md).

| Model district | Olea | Caper | Summer tufts | Plane B | Lavender | Ivy | Vine | Vitex |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Kollytos | 873 | 193 | 41113 | 272 | 733 | 23 | 1 | 0 |
| Kydathenaion | 414 | 60 | 19717 | 163 | 259 | 11 | 3 | 0 |
| Melite / Koile | 370 | 53 | 16948 | 110 | 229 | 0 | 0 | 0 |
| Skambonidai | 320 | 58 | 15501 | 146 | 228 | 0 | 0 | 0 |
| Industrial district | 195 | 25 | 9204 | 58 | 148 | 5 | 1 | 0 |
| Inner Kerameikos | 171 | 55 | 8523 | 88 | 132 | 9 | 0 | 0 |
| Outer Kerameikos | 750 | 15 | 16237 | 15 | 42 | 0 | 0 | 0 |
| Attica suburb | 2685 | 1 | 58136 | 83 | 168 | 0 | 0 | 104 |
| Lyceum suburb | 205 | 0 | 7618 | 15 | 56 | 0 | 0 | 1 |

The six inner districts already receive the improved grove olives, low capers and summer tufts. The river Vitex stays outside the wall. Plane B includes residential fruit-tree stand-ins. Flowering lavender still requires an August review. These two counts identify potential exceptions without assigning any specimen a definite species.

I isolated a footing over 24 rotations and 32 seeds. The 48,648 XZ, size, height and yaw records retained the baseline SHA-256 eea5f4240c87ead1377e049dedf5dabb7f712aa86ef0b99a6f386fad8ab013ba. The linear green/red ratio was above 1.05 on all original roots. With the new palette that threshold separates the four sheltered from the four exposed swatches. Only 9,953 passed, all on northward faces within 1.600 m and none beyond a corner. The shade heuristic estimates shelter without implying watering. Dry outer blades and folded seed heads replace coloured cups on the wayside rosettes. The first candidate failed to import due to duplicate b. The builder corrected the declaration.

The initial GL test classified five grape curtains as mapped. The original generic leaf displacement left the negative-Y hanging tips still. After correction all five vines and 48 ivy curtains emit a leaf shader with a pinned upper edge at +0.08 m, full weight below −1.72 m and retained maps and alpha thresholds of 0.40 and 0.42 respectively. This checks emitted shader source only.

Advisory status stays open pending field evidence. Walk the shaded and exposed approaches, inspect ivy and grape supports during motion, then repeat with inhabitants and check for contacts and timing. No Chrome sessions were opened for this technical review.
