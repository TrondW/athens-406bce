# House C, House B and the last lane station

19 December 2026 Pacific · boundary28 for topography and agora-survey · 7e937dd plus local files · agora-industrial-c/locate

**Retain the C/D fit for an isolated comparison.** Starting from [the drawing trial](NIGHT-INDUSTRIAL-20261219.md) and [independent return](NIGHT-AUDIT-INDUSTRIAL-20261219.md), keep B's west X at 2.20 and project B's north corners onto C's south wall along constant local X. This replaces perpendicular separations of 1.934 and 1.049 m with 12.192 m of common wall axis. Extend C's bent frontage straight for 21.597 m to the A corner. Do not terminate B at A. The 63.53° angle and 73 mm held northern residual agree with the scaled drawings alone. The earlier comparison between two drawings has a 96 mm withheld RMS. Zero angular break here follows by construction.

![Local lane trial](visuals/boundary28.png)

The new test changes only the final wear station after that registration. Put it 1.27 m out along A's normal at each competing door centre. This allows the 0.92 m wear radius, trial 0.30 m half wall and 50 mm reserve. On each straight segment from local (19.25, 5.20), signed distance to each of B's front, A's line and L's west line varies linearly. Minimum extra margins are 1.551, 0.050 and 1.080 m. These are plan envelopes only.

| Opening | New world X, Z (m) | Station shift | Largest sampled absolute grade |
|---|---:|---:|---:|
| Text fit | −479.128, −166.764 | 5.070 m | 3.60% |
| Figure | −477.400, −166.409 | 4.147 m | 0.63% |

Grades use 101 uncut samples along the last leg. The drawing shifts less, but the openings disagree by 1.76 m. No eastern cutting or crossing is secured. B's 0.90 m relative level remains unregistered. Retaining C's modeled inverts puts the projected outlet breaks under 1.575 and 1.181 m of uncut soil. The [new sill](SILL28.md) and [drain](DRAIN28.md) trials are separate. Do not transfer their grades here.

R. S. Young, [An Industrial District of Ancient Athens](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf), *Hesperia* 20 (1951), pp. 188–197, 202–210, figs. 7, 9 and 11 upper. Retain early walls as hypotheses for summer 406 BCE. Omit later masonry drain, expanded rooms, pebble surfaces and inferred southern closure. Local metres use industrialPoint at world (−474.5, −205) rotated +0.49 radians into X east, Z south. WGS84 origin 37.9715° N, 23.7267° E. The night trial's 20 m bars are 1001 and 1034 pixels. The fit shifts the drawing heading by −8.032°. Preserve 22–28 m locality uncertainty and unresolved Poros tie.

[Live input hashes](evidence/boundary28.json) include survey 6bee0212 after M 17:7. Other night inputs match. Run `node --test --test-concurrency=1 docs/coordination/evidence/boundary28.test.mjs test/industrial-*.test.mjs test/agora-quarters.test.mjs` (21 passed). Next seek independent registration and eastern cutting before testing remeshed A/B, traffic, planting, lighting and D09 matched live motion in both modes. No shared edits, Chrome, bake or approval.
