# House C private doorway and soil

19 December 2026 Pacific · sill28 for topography · 7e937dd plus working files · offline construction proposal for agora-industrial-c/build

The [returned sill](ACCESS20.md) clears the terrain in the [court trial](COURT-TURN-20261219.md) **only after local refinement and excavation**. The installed house remains untouched. At X 15.09, Z 1.86 the old sill stands at +0.078 m under 185 mm of soil. The trial sets its crest at −0.272 m, clay at −0.350 m and soil at −0.410 m relative to the fitted datum of 74.55025 m. The 138 mm between soil and stone top is within the 260 mm thick sill. The floor meets its underside. Both approaches have 60 mm of soil clearance.

![Section through the doorway](visuals/sill28.png)

The [private loader](evidence/sill28-loader.mjs) applies the prior court patch in memory and substitutes [a local terrain refinement](evidence/sill28-terrain.mjs) in the core triangles, ground sampler and industrial support sampler. A 4.6875 m cell originally crossed several walls. Refine a 3 × 3 cell window to 97.65625 mm pitch, then cap the soil inside the C4/C5 perimeter inset 80 mm. The DEM and house datum remain unchanged. A first cut exposed the C6 poros return by 60 mm. Retaining soil above −0.280 m where X exceeds 16.30 and Z exceeds 4.63 in that cut restores 10.06 mm minimum cover at the tested poros vertices. The deepest model cut is 1.20336 m. This is a geometric test with no archaeological authority for the cut depth or retaining detail.

## Results

- All 17 sill centres clear. The other 16 retain their original cover readings. A 71-point strip at Z 1.86 clears by 138 mm. A 10 mm grid within the nominal corner footprint inset 225 mm gives at least 30.31 mm between the trial clay elevation and soil at 304,928 points.
- [Six crossings](evidence/sill28-route.json) from the court into C4 and back, including ±40 mm lateral offsets, each clear all 1,830 samples at 5 mm nominal pitch. The same trial floors under old terrain have 1,381 covered samples per crossing. Nominal court step 142.67 mm, maximum sampled step 141.67 mm at chamfers. The 600 mm envelope is hypothetical. The 840 mm player remains excluded.
- C12, C1, D1 public stops and returns and D passage trials match at 30 and 60 Hz. The C6 lines retain their original crossing and cover summary. D pan end cover changes from 0.61820 to 0.61819 m rounded under refined interpolation. The B/C registration dispute, C6 burial and D outlet remain unresolved.

R. S. Young, “An Industrial District of Ancient Athens,” *Hesperia* 20 (1951), [pp. 202–210, fig. 11 upper](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=69), pp. 226–228. For summer 406 BCE this tests the early sequence C2–C5–C4. C4 doorway position, shared level and two C5 treads are model assumptions. Do not infer a function, late paving, later inlet, enlarged court or opening into D. The C3 dimensions and the retaining heights need independent review. Before installation resolve the steep soil returns, patch seams, terrain consumers, additional 41,454 triangles, traffic, planting and lighting. Require D09 matched 1:1 live movement, architecture and inhabited separately. No Chrome, bake, approval or installed repair.

## Reproduce

```sh
node --test docs/coordination/evidence/{sill28,access20-replay}.test.mjs
node --import ./docs/coordination/evidence/sill28-loader.mjs --test --test-concurrency=1 test/industrial-*.test.mjs
node tools/athens.mjs check
```

Six comparison and replay tests plus 14 trial industrial tests passed. SHA-256 prefixes for loader, terrain and [route probe](evidence/sill28-route.mjs) are 7c95243, d557af00 and 189b3b41 respectively.
