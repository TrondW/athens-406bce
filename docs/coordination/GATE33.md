# Gate returns with the carved herm loaded

20 December 2026 Pacific · gate33 for east and roads-survey · working tree over 87fd175 · west-gates

The [Node walker](../../tools/west-gates-walk.mjs) requests a root-relative carving after the terrain fetch shim has been removed. Both raw launches warned that the URL /src/data/doorway-herm.bin could not be parsed. [Preload the carving](evidence/gate33-preload.mjs) in the Node process before either replay. The loader decoded all 6,400 triangles and restored fetch. No renderer or source edits.

Run `node --import ./docs/coordination/evidence/gate33-preload.mjs tools/west-gates-walk.mjs` and repeat with `--carts`. Compare JSON lines with [empty](evidence/gate33-ready-walk.jsonl) and [six carts](evidence/gate33-ready-carts.jsonl). Run without the import for the [original harness](evidence/gate33-walk.jsonl) and [its cart run](evidence/gate33-carts.jsonl). Records include JSON lines only. All 14 route results match before and after preloading. Each launch covers 16,704 ticks at 60 Hz and 953.5151 m. People are off even with carts. No inhabited timing claim.

![Per-route controller returns](visuals/gate33-ready.png)

The stock walkable sampler receives roads and living props only. Test the omitted neighborhood root separately. Keep the [two margin definitions and date limitations](GATE-BANK-RECHECK.md) intact. No inference about an ancient crossing or flood stage follows from an inspection in the bed.

## Survey controls and revision

[Thirty tracked inputs](evidence/gate33-inputs.sha256) include the [13 files checked on 18 December](evidence/gate-bank-replays.json). Four SHA-256 prefixes changed. The first three differences were already reported on the [19th](NIGHT-GATES-RECHECK-20261219.md). The fourth changes the walkable floor sampler. The manifest is scoped to these controls and probes and does not cover every browser asset.

| File | Earlier | Current |
|---|---|---|
| src/city/residential-paths.js | ee7d6d60 | 1dc42c9e |
| src/city/athens_living_props.js | 219c6d90 | b25d2df2 |
| src/world/house-clearance.js | d3e669da | cc4e94b5 |
| src/living/crowds.js | e6306cfa | a56698ac |

The [test](evidence/gate33.test.mjs) solves the similarity fit from six pairwise-differenced control localities and separately projects the five withheld localities. The WGS84 origin is 37.9715° N, 23.7267° E with zero height. X is east, Y up and Z south in metres. The withheld RMS remains 6.550 m, and the Sacred Gate residual 6.849 m. The [Theocharaki sheet readings and ToposText localities](../FORTIFICATION_SURVEY.md) support a geographic study. [Z2 placement](../KERAMEIKOS_Z.md) remains provisional. No survey jamb or excavated 406 BCE threshold follows from these calculations.

The Eridanos remains north of the Sacred Way across the shared checked range from X −470 westward. The road verge measured to the nominal bank is 5.818 m on the Sacred Reach and 0.978 m including the collector. These subtract half the 7.5 m carriageway, half the 5 m stream and 0.9 m bank allowance from the closest plan axes. The plots report the margin from the walking axis to the nominal bank, so the entire road half-width remains in the plotted distance. Neither margin establishes an ancient flood level.

## Replaying with the neighborhood floor

The [expanded walker](evidence/gate33-floor.mjs) supplies the Z2 neighborhood group to the [floor sampler](../../src/living/crowds.js) alongside roads and living props. This restores 9,194 marked stair instances including contour stairs and 3,926 marked terrace instances to the sampler input. The count describes the supplied instances, not how many steps the player touched. The harness still simulates texture handles and does not render pixels.

![Gate returns including the neighborhood root](visuals/gate33-floor.png)

The [empty run](evidence/gate33-floor-walk.jsonl) and [cart run](evidence/gate33-floor-carts.jsonl) reproduce every previously reported route field to the logger's four-decimal precision. The additional pivot field is X, Z and foot height. Z2 turned at (−728.6649, −695.9590, 49.0718) on tick 483. The wet probe turned at (−705.4273, −738.0961, 46.6813) on tick 352, with a maximum immersion of 0.8162 m along the route. Neither run reported airborne ticks or contacts. Every route finished within 0.13 m. No controller obstruction was reproduced. These results cannot establish camera smoothness or prove that every stair is correct.

Run the following commands from the project root. Compare lines starting with a left brace, excluding the launch timestamp. The seven evidence tests read the archived records. The 37 focused source tests include 108 simulated map returns at three widths in the separate study layer. All 44 tests passed.

```sh
shasum -a 256 -c docs/coordination/evidence/gate33-inputs.sha256
node docs/coordination/evidence/gate33-floor.mjs
node docs/coordination/evidence/gate33-floor.mjs --carts
node --test docs/coordination/evidence/gate33.test.mjs
node --test --test-concurrency=1 test/{travel-map,fortification-survey,sacred-way,riverbank,long-wall-channels,survey-fortifications,survey-corridors,doorway-herm,kerameikos-courts}.test.mjs
```

## Owner and independent survey handoff

East can now attach the complete sampler results alongside separate architecture and inhabited Z2 and channel recordings on matching sources. Roads-survey must compare the two complete geographic-study walks and five actual pointer arrivals against the [target table](NIGHT-GATES-RECHECK-20261219.md). Keep the upper Eridanos grade disputed. Recheck runtime hours, settings, foot contact, console, resources and motion above 100 ms. The reserved Chrome session belongs to the director. This controller report makes no live or acceptance claim.
