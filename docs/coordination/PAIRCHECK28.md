# Combined C and D terrain return

19 December 2026 Pacific · 7e937dd plus working files · jointcritic28 for services · isolated candidate

**Return.** Twelve of 14 industrial tests pass with the [combined loader](evidence/pair28-loader.mjs). Both failures matter. No shared scene changes or approval.

On six wall segments the cut reaches at least 500 mm. At C6 local (16.38812, 5.47) the upper pan centre crosses the wall. Its top is Y 74.49305 m and the raw terrain is 75.59749 m. Clearing this tile requires more than 1.10444 m of cut. No refinement of grid pitch alone can satisfy the existing 500 mm limit. Reconcile wall registration, room level and pan grade before a new trial. Keep that test intact.

The D passage test compares against a 12 × 12 coarse grid without the refinement. At X 17, Z −1.91, the wheel rests on clay Y 74.35063 m, 574 mm below that proxy. Using the higher of rendered terrain and actual floor or tile instead, the worst difference across 901 Float32 centimetre samples is 1.60 mm. The last clay vertex is at Float32 X 17.04999924. At finer resolution the wheel remains 79.6 mm high through X 17.05020 and drops by X 17.05021. This is consistent with the support sampler's 0.0001 barycentric tolerance over the 2.01 m final slab. The vertical step remains real. Test an agreed earthen apron matching the floor edge continuously to terrain and retain the old outlet return. No global sampler changes justified.

Young, [Hesperia 20 (1951), pp. 204–209, fig. 11 upper](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=70) and [pp. 217–219, n. 98](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=83). Trial heights and precise tile positions are hypothetical. Exclude later workshop conversion and linked C/D passage in 406. Verify D09 motion, traffic and lighting before any field verdict.

Run the [three diagnostic tests](evidence/paircheck28.test.mjs) and the failing industrial suite separately.

```sh
d=docs/coordination/evidence
node --test "$d/paircheck28.test.mjs"
node --import "./$d/pair28-loader.mjs" "$d/paircheck28.mjs"
node --import "./$d/pair28-loader.mjs" --test --test-concurrency=1 test/industrial-*.test.mjs
```
