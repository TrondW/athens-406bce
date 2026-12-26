# Tripods outdoor bakery apron

19 December 2026 Pacific · apron20 for east · 30a1684 · offline support for [the independent return](PATHFRESH19.md)

**All 48 short round trips completed with the installed peel.** The [earlier placement](evidence/apron20-prior.json) and [installed placement](evidence/apron20-current.json) produced identical walk outcomes over 84,682 frames each. Each started on the street at X/Z (228, 34) m or at the corresponding working position, turned once without respawning and finished within 75 mm. No contacts, start adjustment or unsupported frames. The four positions represent a customer at the board, supplier at the grain sack, baker at the mouth and a person beside the peel. Both setups retained the board, sack, oven and tool collision responses.

**Two limits matter for direct starts.** The [peel](../../src/city/street-supplies.js) now displaces the deliberately close local start (1.95, −0.08) by 190/290 mm at 420/520 mm radius. The former conflict at (1.84, 0.62) clears. Retain the tested local tool stop (2.30, −0.08) for this replay. Its minimum spare radius is 59.4 mm, down from 194.3 mm. Customer, supplier and oven minima are unchanged at 147.7, 164.9 and 221.1 mm.

At (227, 41) m, also on the [model street centreline](../../src/city/athens_master_plan.js), both setups push the start by 277.9/377.9 mm against enterable-wall:house-of-nikias. East should retain this regression and test wall and street alignment before assuming the entire centreline is clear. The working (228, 34) start is 7.071 m along that axis. No rerouting or scene edit.

## Method and limits

[Replay](evidence/apron20-walk.mjs) reuses [service-walk](../../tools/service-walk.mjs), [street steering](../../tools/west-gates-route.js) and the [controller](../../src/core/walker_controller.js). Only the earlier replay substitutes verified old street-supplies a8038be7 for 883e8d1e in memory. Both runs use crowds a56698ac, 8,931 trunks, 1.32 m/s, 30/60/90 Hz and radius 420/520 mm. Capsule expansion after each step estimates remaining radius with 0.123 mm resolution. No moving crowds, carts, animated handling, rendered stock check or claimed loaded passage. The larger radius is a sensitivity test. The [measurement chart](visuals/apron20-20261219.png) uses [this plotter](evidence/apron20-plot.py).

See [F002](../Reconstruction.html#roads-f002), Ficuciello [2], §2.2, figs. 6–8, notes 420 and 440. The stratified road at Tripodon 32 may start only in the fourth century BCE. These summer 406 BCE tests establish no actual shop location, occupation, street width or historical right of access. Keep the [earlier 78 side contacts](PATHLOCAL19.md), independent review and D09 matched live architecture and inhabited motion, timing and console requirements. No Chrome or bake.

Run from repository root. Each --out path must be new. The [checks](evidence/apron20-check.test.mjs) verify archived traces, intervention and current sources. All 24 checks passed after correcting the test count to include both street starts.

```sh
e=docs/coordination/evidence
node "$e/apron20-walk.mjs" --out=/tmp/apron20-live-replay.json
node "$e/apron20-walk.mjs" --prior --out=/tmp/apron20-old-replay.json
cmp "$e/apron20-current.json" /tmp/apron20-live-replay.json
cmp "$e/apron20-prior.json" /tmp/apron20-old-replay.json
node --test "$e/apron20-check.test.mjs" test/{street-supplies,hearth-masonry,residential-paths}.test.mjs
```
