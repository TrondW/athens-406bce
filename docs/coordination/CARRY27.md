# Can the five trial jars enter the southwest store?

19 December 2026 Pacific • topography • isolated follow-up to [WORLD26](WORLD26.md) and [ROOMS25](ROOMS25.md)

**Place 3 before at least one of 2 and 4.** A reproducible example is 3, 4, 5, 2, 1. Moving the vessel alone through the trial doorway works in 80 orders. The remaining 40 put both neighbours in place before 3. Their centres are 1.309 m apart. Their 0.890 m diameter envelopes leave only 0.419 m along that diagonal, closing the corner against the east and south walls for another upright jar at the same level.

![Jar numbers and first path](visuals/carry27.png)

From the court at local (7.10, 16.50) m travel to (9.10, 16.50), then (9.10, 17.05), (10.30, 17.05) and (10.30, 18.00). The remaining paths are in the [receipt](evidence/carry27.json). The clear 958 mm doorway has 34 mm per side at centre. Offsets of 20 mm clear in both directions and 50 mm fail. Keep the five sites fixed for this comparison.

The [study](evidence/carry27.mjs) applies the previous patch only to a temporary copy. It projects stationary triangle boxes from 1 to 1200 mm above the floor, treats each jar as a 445 mm radius envelope, and covers the space between grid points with half a step of extra radius. Both 10 and 5 mm searches agree. Continuous orthogonal segment distances then verify a separate path for every passing order with 10 mm minimum reserve. This assumes the bottom is just above the floor. No hands, supports, burial motion, weights, loads, tilt, raised passage over other vessels or carrier space are certified. Do not count the store as a functioning supply route. Retest small-container transfer to stationary jars and staff access separately.

H. A. Thompson, “Activities in the Athenian Agora: 1958,” *Hesperia* 28 (1959), [pp. 99–101](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=10), [pls. 16–17](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=22), 20 and 22e. The five beddings establish storage. The composite plan and fourth-century restoration do not date the trial openings, five simultaneous vessels, their shape, contents or installation order to summer 406 BCE. No scene edit, D09 visual review or approval.

Reproduce with `node --test --test-concurrency=1 docs/coordination/evidence/{carry27,jar25,rooms25,walk26}.test.mjs`.
