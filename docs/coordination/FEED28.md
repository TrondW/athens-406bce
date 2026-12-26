# House C northern drain and clay floor

19 December 2026 Pacific · feed28 for topography · 7e937dd plus working files · agora-industrial-c-drain/plan · isolated study

**Keep the inlet open for revision.** [The trial](evidence/feed28-loader.mjs) removes the uphill step on the axis only. The independent reviewer found reverse slopes off axis across the apparent mouth. Neither a functional drain nor the room's use in summer 406 BCE is established.

![Local section proposal](visuals/feed28.png)

## Evidence and proposal

R. S. Young, “An Industrial District of Ancient Athens,” *Hesperia* 20 (1951), 135–288, [p. 204 fig. 11 upper and pp. 205–206](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=70), pls. 68a and 69b. The higher northern pan likely sat in a clay floor near street grade. The deeper southern line may have drained the court. The first-period arrangement guides this trial. Bathroom use is tentative. Keep the later built drain and inlet out of 406. See [independent outlet limits](DRAINCRITIC28.md).

Fitted metres only. The existing upper trough begins 48 mm above the room and 84 mm above the recess. Lowering the head alone breaks the original 59 mm fall check. Instead shift the entire northern pan, shaped bed and local bearing slot down 50 mm. Keep 12 mm tile thickness and all 1,001 lower samples. Pack clay between the C2 partition face and X 12.72. At Z 5.47 the short approach drops 2 mm over 65 mm. The clay terminates 4 microns below the tile at the shared edge to avoid overlapping mesh faces. The final 3.92 m of pottery drops 59 mm to −61 mm. These grades, opening, thickness, bedding and joints are hypotheses.

## Checks and limits

[Measured profiles](evidence/feed28.mjs) show 6,132 sampled bed contacts and 56 clear original masonry rays. The central approach falls at millimetre sample spacing. **Only the axis** passed independent longitudinal checks across the 31 nominally low entry samples. The offset approaches require a revised transition. The combined terrain has just 4 mm clearance at the upper tip. Installed terrain alone leaves 113 of 1,001 upper samples clear with this inlet, down from 155. Do not install this change on its own.

Three focused and 14 isolated industrial tests passed. The combined trial passed 13 of 14 industrial checks. C wall 1 exceeds the exterior cut limit at test/industrial-houses.test.mjs line 93, reproduced with fan28 alone. Rework the cut and seek independently verified bedding and lane grade, then require D09 moving trials in both modes. No production, Chrome, bake or approval.

```sh
d=docs/coordination/evidence
node --test "$d/feed28.test.mjs"
node --import ./$d/feed28-loader.mjs --test --test-concurrency=1 test/industrial-*.test.mjs
node --import ./$d/fan28-loader.mjs --import ./$d/feed28-loader.mjs --test --test-concurrency=1 test/industrial-*.test.mjs
node --import ./$d/fan28-loader.mjs --test test/industrial-houses.test.mjs
node tools/athens.mjs check
```
