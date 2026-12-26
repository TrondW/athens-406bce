# Pandroseion gate · isolated walkable floor regression

20 December 2026 Pacific · flora continuation · olive-model · 87fd175d with shared worktree edits. No production changes or Chrome session in this investigation. See [the earlier live stops](flora36-live.md).

## Why the offline court test missed the drop

The [gate](../../src/arch/erechtheion.js) has a 1.778 m world X extent. The [district batch](../../src/world/athens_monuments.js) enclosing it has a 13.901 m height. Neither initially satisfies the monument slab heuristic. The [WebGL engine](../../src/core/gl-engine.js) then calls [partitionStreets](../../src/core/gl-sections.js) before building the walker index. The split portion of Acropolis batch m9 containing the lintel measures 14.199 × 3.140 × 12.386 m. Both horizontal extents exceed 2.2 m and height is under 4.5 m, so the [crowd floor sampler](../../src/living/crowds.js) takes it as a slab. The district name includes propylaea, so the high-climb allowance of 4.8 m also applies.

At (−44.959962, −63.766577) the split yields 151.180814981 m, exactly matching both prior Chrome spawns. A vertical ray hits the gate top within one micrometre. The pavement is 148.200814775 m. The [baseline](evidence/lintel36-baseline.json) fails both original court turns with 36 airborne ticks and one remaining target each. Six straight controls also stop from both sides. Testing an unpartitioned assembly alone misses all eight failures.

## Trial and limits

The [one-hunk trial](evidence/lintel36.patch) marks this carved gate non-walkable and keeps it out of the district merge. Both flags matter because a merged mesh would lose its individual surface metadata. The [trial record](evidence/lintel36-trial.json) retains the gate triangle attribute digest d9eeece4, Pentelic material and marble finish classification. One additional standalone mesh remains before sectioning. The real draw and shading costs need matched Chrome inspection. No lower paving, thresholds, visible opening, camera coordinates or wall collision solids moved.

Of 527 foot samples at 0.1 m spacing across the usable threshold, elevated samples fall from 153 to zero. Across a wider 105 m square, 177,018 positions outside the local ±5.8 by ±0.6 m gate envelope have the same millimetre-rounded height digest at 0.25 m spacing. Six straight return controls on axis and 0.7 m either side all clear without contact. The two 60 Hz court circuits return grounded within 94 and 63 mm. Each still brushes the existing Erechtheion masonry once. This does not clear prior west-camera contacts, graphics errors, walking performance or botany. No board row directly included the architecture source at inspection. Recheck scene dependencies and all live controls after any integration.

## Verification

The [isolated replay](evidence/lintel36.mjs) stops the actual summit builder just before the theatre, then uses its own merge function and WebGL sectioner. The loader accepts exactly the original 42e8eb11 and proposed a806c62b versions, reconstructs either hunk in memory and pins both complete hashes. No source checkout or replacement is required.

```sh
node --test docs/coordination/evidence/lintel36.test.mjs
LINTEL36=trial node --import ./docs/coordination/evidence/lintel36-loader.mjs --test --test-concurrency=2 test/{erechtheion*,*olive*,gl-sections,gl-street*,city-walk}.test.mjs
```

Both [isolated checks](evidence/lintel36.test.mjs) and all 61 affected tests passed. The local HTTP test checked all four import maps and the loaded source bytes, then removed its own server and directories. The [live runner](evidence/lintel36-live.mjs) is reserved for the director's foreground channel. Use --serve --only=court --out=out/lintel36-live with a fresh archive. Modes 0 and 1 compare baseline and trial at 15:00 without people. Modes 2 and 3 do the same with people and animals at 09:00. Record startup, source hashes, actual modules where available, foot heights, frame budget, errors and return conditions. Preserve the original gate control even on failure.
