# Independent gutter review · 21 December 2026 UTC

Keep [trial 69](gutter69.md) out of production. [Trial 70](evidence/gutter70.mjs) restores the transverse bed. Both isolated versions pass all seven summit-court tests and all 462 channel stations on e46aa2e3. Those stations miss the transverse joints.

The [probe](evidence/judge69.mjs) projects the gutter centre from the adjacent flag edges, pairs successive ends within 20 mm and casts directly at joint midpoints. Gaps span 3.29–4.49 mm. For each joint I compared walking support at the centre and one gap width outside each end. Values are static height ranges, not simulated gait.

| Build | Bed hits | Worst local range | Gutter and bed triangles |
|---|---:|---:|---:|
| [Installed](evidence/judge69-base.json) | 150/150 | 32.61 mm | 11,038 |
| [69](evidence/judge69-trial.json) | 0/150 | 239.38 mm | 13,744 |
| [70](evidence/judge69-fixed.json) | 150/150 | 25.11 mm | 13,744 |

Both trials add 281,916 geometry array bytes and 2,706 triangles. The 41 extra strip segments each close both ends, adding 1,230 internal cap triangles along with 1,394 strip and 82 bed triangles. Check coplanar faces at subdivisions. Neither cost is a timing result.

The vertical sides introduce shear. The angle between local Y and a horizontal basis vector departs from 90° by over 0.001° in 428/462 lane halves and all 104 apron halves. Peak departures are 26.43° and 4.52°. Check transformed normals, shading, collision and live motion before adoption. No installation or scene verdict.

Run `node docs/coordination/evidence/judge69.mjs` for the baseline. Prefix Node with `ATHENS_GUTTER_TEST=1` and supply `--import ./docs/coordination/evidence/gutter70.mjs` before the probe or `--test test/summit-court.test.mjs` for the alternative. Substitute gutter69.mjs for the first trial. Run either gutter script directly for station results.
