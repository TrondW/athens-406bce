# Six planning studies after the west court change

21 December 2026 UTC · south64 contributing to hills-survey and roads-survey · judge assigned independent construction review

The [terrain comparison](visuals/south64.png) shows all 128 changed nodes on the 1,050,625-node core grid after 8291681. Model changes range from −989 to +469 mm. These are derived grades near the Parthenon, with no new evidence of ancient elevations. No west court verdict follows.

The [paired replay](evidence/south64.mjs) loads both the parent heightfield source and current 62344b02. It executes five separate studies under both loaders, retaining the current modelling code. Each pair yields identical JSON at the original reporting precision. It separately checks the old and current fingerprints against the corresponding sources, including the previously reviewed [hill entrance change](section63.md), then compares every other field to the historical study. The [result](evidence/south64.json) records each study digest and the complete grid differences. No source or bake was changed.

## Hills

The [Koile](terrace-koile37.md) and [western Pnyx](terrace-pnyx37.md) sections remain hypotheses. Keep the terminal stair conflict, rear grade at the sills, five missed path toes, unconfirmed receivers and roof bearings open. Do not turn Burnouf's multiphase room counts into simultaneous households. The [triangle](kollytos-triangle36.md) and [small plot](kollytos-small36.md) reproduce the earlier comparison and the [independent centre samples](hills-reader36.md). Retain the 302 mm shortfall, disputed dedication, uncertain markers and 400 mm fixture margin below the 420 mm travel radius. Exclude later infill, hall and replacement lesche. Preserve the [separate stair tint and geometry issue](judge63-hills.md).

## Kotzia

The [younger branch](survey09436.md) and [older diagonal](survey09536.md) retain 42 and 40 m fit uncertainties. Both the drape study and the independent projection repeat. Keep the 53 mm exposed disagreement on the 50 mm grid, low points without proven outlets and F095's 4.119–4.536 m model clearance distinct from excavated dimensions. Preserve the [F094](kotzia-reader36-094.md) and [F095](kotzia-reader36-095.md) construction holds. No new gate, postern, burial access, inferred bridge or dated paving. No movement or scene approval.

From repository root compare the first command's stdout with the saved JSON. All 55 tests passed. Both desk checks passed.

```sh
node docs/coordination/evidence/south64.mjs
node --test --test-concurrency=2 test/{hill-sites,kollytos,kollytos-court,pnyx,survey-fortifications,fortification-survey,survey-corridors,historical-register,reconstruction,terrain-provenance}.test.mjs
```
