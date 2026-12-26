# House K, its well and House L in the same valley frame

18 December 2026 UTC · agora-survey · location response to [the reopened review](INDUSTRIAL-WORKSHOPS-REOPEN.md)

The [earlier independent check](INDUSTRIAL-WORKSHOPS-CRITIC.md) flagged a changed shared dependency. House C's masonry changed in [the house generator](../../src/city/industrial-houses.js), SHA-256 prefix `b83a11b27b27fea6` to `b0fcaebb3e2afced`. I reran the [critic's comparison](evidence/industry-workshops-critic.mjs). The controls match the earlier values. I made no change to the houses' positions, street, survey or terrain.

The new [location test](../../test/industrial-location.test.mjs) checks the live transform and adjoining C and D geometry when run. It compares the rendered [quarter plan](../../src/city/agora-layout.js) with each registered corner rounded to centimetres. This is a numerical consistency test. The original frame is rotated 0.49 radians clockwise on the east/south scene plan, relative to the origin at X −474.5, Z −205 m. No archaeological height datum, precisely registered trench or independently surveyed corners are available.

| Model control | Replayed result | Source constraint |
| --- | --- | --- |
| K | West 8.60 m. Local overlap 6.35 m with C and 3.09 m with D. Northern approach turns towards the northeast room. | [Young 1951, pp. 238–240](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=104). The straight west front simplifies a bend. East closure and scarp uncertain. Retain 26 m search radius. |
| K well | Registered and generated centres differ by 6.3 mm after rounding. Northeast of the restored partitions. | [Young, pp. 242–243](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=108). Retain 26 m search radius. No exact offset, shaft diameter from a lining chord, roofed lift or later closed workshop well inferred. |
| L | West 7.60 m. Local overlap with C 7.61 m. The 0.775 m gap to K comes from the model fit. | [Young, pp. 246–247](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=112). Retain 27 m search radius. The four settings do not establish a balcony. Depth and doors conjectural. |

West-corner offsets from the fitted lane axis are 1.64 and 3.08 m at K and 2.33 and 2.68 m at L. These are local transverse model offsets, with no claim to ancient street width. Modern scene ground samples remain 75.90–77.39 m on these fronts. Repeat the location tests whenever the industrial frame, lane, quarter layouts, adjacent outlines, surveys or heightfield change. The whole-file C material digest is recorded above. The dedicated test compares the geometry that determines these locations, independently of changes to C wall finishes. Keep [the valley registration returns](INDUSTRIAL-REGISTRATION-CRITIC.md), E/F, road 47, Poros, construction and playable acceptance open.

```sh
node --test --test-concurrency=1 test/industrial-location.test.mjs
node docs/coordination/evidence/industry-workshops-critic.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
```
