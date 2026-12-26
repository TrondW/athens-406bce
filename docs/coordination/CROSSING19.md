# Plot 214 • where to retest the six cart failures

19 December 2026 Pacific · crossing19 · services · 30a1684 · offline audit of the [49 recorded rows](evidence/continuous214-final.json). The [three checks](evidence/crossing19-audit.test.mjs) pin full SHA-256 values for the archive and drivers and compare the four repeats before deduplication.

The [walker driver](evidence/provision-final-bends.mjs) lines 39–47 stores only the first hit point, leg and tick per collider, then increments a count. The [market instrument](evidence/provision-market.mjs) lines 109–119 also records rounded post-update gap minima per leg and encounters under 5 m. Six trips hit cart 1. **Ten encounters have zero recorded minimum across those six trips.** The four additional zeroes warrant inspection even though the archive cannot prove individual collision events on those later legs.

## Next isolated trial

All six failures use the 520 mm radius. The first five visit produce first. Distances are metres in the simulation. Log first and last collision tick per cart per leg, minimum gap before and after resolution, and cart heading and lateral clearance throughout each encounter.

| Cart shift | First hit tick | First sub-5 m tick | Where to intervene |
|---|---:|---:|---|
| −32 | 11780 | 11609 | Keep sensing between shops beyond the produce pivot. Retain the 339 mm return margin as a control. |
| −40 | 11957 | 11785 | Same approach, also examine the tighter 76 mm return gap. |
| −55 | 12288 | 12116 | Check both legs. Return zero recorded 25.3 m from the return pivot. |
| −75 | 12731 | 12558 | Check both legs through the 35.0 m return location. |
| −100 | 13283 | 13109 | Check both legs through the 47.1 m return location. |
| Bread first, 0 | 4265 | 4091 | Enable sensing on the outward and inter-shop legs. Keep 420 mm control, approximately 40 mm clear on each. |

[Side steering](evidence/provision-market.mjs) lines 37–50 and 100–106 excludes bread first and leg zero. None of the five inter-shop failures registered a side manoeuvre there. The [revised approach](evidence/continuous214-trial.mjs) uses a 20 m return taper. The three return zeroes project beyond its end. Test an encounter-driven release after the cart clears, with ongoing mid-street checks on both orders. Decline unsafe passage when no verified space remains. Avoid extending the taper blindly.

The first sub-5 m observation precedes each first tagged collision by 171–174 ticks at 60 Hz. Use this as a diagnostic window only. The 39 clean trips account for 69 of 81 encounters, so a 5 m threshold alone cannot select hazards. Recheck all 45 distinct trips and the matched 13 with cart timing, road margins, shop fixtures and destinations preserved. See [original trial limits](CONTINUOUS214-20261219.md).

Run `node --test docs/coordination/evidence/crossing19-audit.test.mjs`. The [plot generator](evidence/crossing19-plot.mjs) emits SVG on stdout. No traffic replay, production changes, capture, bake or approval. D09 motion and matched 1:1 Chrome evidence remain due. These are summer 406 BCE model tests only. They establish no period street widths, actual deliveries, shop identities or right of way.
