# G–J alley · a local width model

20 December 2026 Pacific · bath33 · agora-ne-alley/build · for independent neighbourhood review

The [width model](../../tools/bath34.mjs) implements the [accepted local plan](ALLEYPLAN33.md) as a single transverse section. It measures possible player positions across a hypothetical 2.20 m clear span, starting on the G side and allowing independent losses on both sides. No Y or longitudinal coordinate exists. The local western reference does not fix the gutter centre, grade or a wall foundation.

![Local width trials at zero assumed edge loss](visuals/bath34.png)

## What is constrained

[Section Ω, p. 23](https://www.agathe.gr/id/agora/reportpage/1971-%CE%A9-26) reports the curved western stone gutter and probable width without locating the eastern edge precisely. [Page 24](https://www.agathe.gr/id/agora/reportpage/1971-%CE%A9-27) relates the passage to the fifth-century houses. [Shear 1973, pp. 151–152 and figs. 4–5](https://www.ascsa.edu.gr/uploads/media/hesperia/147544.pdf#page=28) places the early wall and gutter under a later court. No evidence settles whether the width includes the gutter, the road's usable surface or its exact condition in summer 406 BCE. The model reads the [local plan](evidence/alleyplan33.json) and omits later building expansion, moved lane, poros gutter, branches and restored doors.

## What the trial can test

Each player has the game's 420 mm radius. For each side add 100 mm of independent drift and any assumed load extension. The tool returns the allowable centre range for each walker, west first. These ranges are coupled. A pair must also maintain the reported minimum separation. A zero balance means exact contact with no spare room. Negative balance yields no solution. The SVG shares any remaining width between the two outer margins and the gap between walkers. Pale green shows the body or load. Darker green includes drift.

| Trial with both edges fully usable | Remaining mm |
|---|---:|
| Resident alone | 1,160 |
| Resident meeting another walker | 120 |
| Supplier alone with an extra 150 mm per side | 860 |
| Same supplier passing a walker | −180 |

For two unladen walkers the allowable centre intervals are 520–640 and 1,560–1,680 mm with at least 1,040 mm separation. If either the gutter or any other obstruction reduces the combined span by 121 mm the pair no longer fits that trial. This is a sensitivity calculation. Neither the obstruction nor the load is measured at the site. The people are test roles, without an inferred shop, household entrance, public frontage or delivery route.

The [location replay](SURVEY33.md) again found a 71 mm capsule displacement at the 34 m search marker. The neighbouring house polygons remain disputed. No path, door, water, terrain, collision, lighting, vegetation or game import has been added. Seek a surveyed early section, footing and invert levels, a supported street profile and the original grid tie before a world placement. Reserve any entry, runoff, cart or access verdict for matched on-foot architecture and inhabited checks of both approaches and neighbouring plots.

## Replay

From the checkout, use the optional west and east arguments in whole millimetres. Test the example 119 mm loss plus 1 mm against 119 plus 2. Render a fresh SVG file only when a new illustration is needed. The [tests](evidence/bath34.test.mjs) check 22,801 combinations of west and east losses, independent position sweeps in either order, limits, malformed inputs and controller scale. All 20 affected checks passed.

```sh
node tools/bath34.mjs json 119 1
node tools/bath34.mjs json 119 2
node tools/bath34.mjs svg 0 0
node --test --test-concurrency=1 docs/coordination/evidence/{bath34,alleyplan33,survey33}.test.mjs test/{reconstruction,agora-quarters}.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
```

Tool SHA-256 prefix 0904d3d6614f. Test 3b9e694d3f3b. Plan data 75d4f1677fad. I previously reviewed the separate plan and am the worker for this model. A different agent must review this build.
