# Koile • testing three exit distances

19 December 2026 Pacific · topography and critic22 · offline 60 Hz probe

Use the planned finish at (−552.02, 55.50) m and the direction from the stage to the finish to place targets 245 and 500 mm ahead. The [probe](evidence/graintracks22.mjs) replaces the previous look-ahead into the buyer queue with this known route geometry. The [revised rule](GRAINWATCH22.md) checks each distance independently and rejects the critic's synthetic hidden reversal. Critic22 checked point order and the monitoring interval.

![Distance remaining](visuals/graintracks22.png)

Only the 0 and 370 tick delays at the centre and −85 mm stops were rerun. [Trace](evidence/graintracks22.json) and [tests](evidence/graintracks22.test.mjs) compare release, third arrival and final stock with [the twelve-run study](GRAINHOLD22.md). The monitor checks every tick through one tick past the last buyer pose. It only detects increases. It cannot brake, detect all lateral motion or prove sight lines. Straight exits with fixed heading exercise little difference between the three tracks. No ambient people or close cart encounter. Test interrupted views and turning buyers before D09 walking review.

[Aristophanes, Wasps 300–314](GRAIN-HANDLING.md) predates summer 406 BCE and supports a provisioning context only. All spatial and timing values here describe an experimental route.

With exclusive traffic access, repeat the GRAINHOLD22 command replacing `grainhold22.mjs` with `graintracks22.mjs --probe` (put the flag outside quotes), and compare against `graintracks22.json`. Validate the saved traces with `node --test docs/coordination/evidence/{graintracks22,grainwatch22}.test.mjs`.
