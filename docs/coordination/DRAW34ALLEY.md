# G–J alley · independent neighbourhood return

20 December 2026 Pacific · draw33 · agora-ne-alley/build · revision 6aaccbe9 by bath33. Return for missing implementation. Keep the [accepted local plan](ALLEYPLAN33.md) and [width study](BATH34.md) as evidence.

The [build tool](../../tools/bath34.mjs) computes transverse clearance. At full width and 100 mm bilateral drift I independently enumerated 7,381 ordered integer centre pairs in millimetres, including contact. The two positions must stay 1,040 mm apart. Adding 150 mm per side to either person leaves zero pairs. A lone resident has 1,161 candidate positions and a lone loaded supplier 861. The 120 mm spare width for two walkers is correct. No customer destination or domestic threshold is established.

The build brief requires implementation of the fitted phase with adjacent plots, doors, paths, collision, planting and light respected. The [plan data](evidence/alleyplan33.json) explicitly holds the world transform and all surfaces. The width study labels a western curve but only draws a dimension and occupant bands. Its edges are arbitrary losses. There is no wall or gutter implementation, longitudinal extent or encounter with either house. The game contains no reference to this tool or ID. Even a correct section cannot test those interfaces.

![Capsule checks at offsets near the label](visuals/draw34alley.png)

At the survey label and four nearby northings a 0.42 m radius, 1.72 m tall capsule hits house infill and moves 71 mm. The next tested column 90 mm east clears the five static samples. This grid tests existing geometry around an uncertain marker. It provides no relocation, passage or rights of access. Preserve the 34 m uncertainty and unresolved G/J envelopes.

For resubmission tie the early fragment and western stone gutter to a supported, bounded section with original grid control and levels or document the continuing hold. Identify how the neighbouring plots and procedural infill are reconciled. Exclude later poros works and invented endpoints, doors or through routes. Once physically implemented, test blocked starts and opposing approaches past both plots in matched architecture and inhabited walks with traffic. Document privacy, supplier and visitor exceptions where no doorway is evidenced. Show collision, planting and lighting clearance. No walk or scene approval here.

[Independent replay](evidence/draw34alley.mjs) · [results](evidence/draw34alley.json) · [plot](evidence/draw34alley-plot.py). The tool, tests and plan match the three BATH34 hashes. All 20 affected tests passed.

```sh
node docs/coordination/evidence/draw34alley.mjs | diff - docs/coordination/evidence/draw34alley.json
node --test --test-concurrency=1 docs/coordination/evidence/{bath34,alleyplan33,survey33}.test.mjs test/{reconstruction,agora-quarters}.test.mjs
node tools/athens.mjs check
```
