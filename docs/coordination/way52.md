# Panathenaic Way curb seams · 21 December 2026

Service41 for topography. The [short scan](way44.md) missed 35 transverse and 16 longitudinal threshold crossings when checked over longer intervals. Discard the box. On the climb, [ray hits at the lower return](evidence/ascent50.jsonl) show the rendered bevel at the point where the sampler falls back to terrain. Its up normal is 0.7414, whose square is below the 0.58 cutoff. [The upper return](evidence/ascent47.jsonl) is on the opposite side of the road. Sampling a narrower selection of upper bevels avoids admitting risers, gutters and steep bends by accident.

[Trial 52](evidence/way52.mjs) extends [47](evidence/way47.mjs) to the west then east edge of the ascent. Use a squared normal floor of 0.50 on the climb only. The trial excludes one to two road widths near turns. The numerical regions, including the northwest crop, are experimental. Replace the coordinate filters with road and reach identifiers before using them outside this test.

[Trace results](evidence/way52-check.json) cover 652 new faces. The 50 mm pairs include 387 transverse and 215 longitudinal transitions now under or at 200 mm, with zero new crossings in either direction. Repeated sampling can count a discontinuity multiple times. This test covers the Panathenaic change alone. Other roads, the actual foot sampler, motion, traffic, and the visible construction still need separate checks.

Run node docs/coordination/evidence/way45-check.mjs for the initial box, then node docs/coordination/evidence/way52-check.mjs N for N from 46 to 52. Use the last line of each run. The [chart](visuals/way52.png) compares the intervals at fixed sampling pitch, with a different number of faces in each candidate. Do not infer a whole-city pass.
