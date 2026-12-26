# Simon well • proposed H 12 search area

19 December 2026 Pacific · simon24 for topography · 7e937dd · agora-simon-well/build

**Move the search centre only**, subject to independent location review. The paired [generator](evidence/simon24-generator.patch) and [survey](evidence/simon24.patch) patches are unapplied. They retain the existing 25 m allowance at X −403, Z −360 instead of copying the disputed property centre at −436, −335. The allowance is a working envelope, without statistical confidence. No model, access, light or water assignments change.

![Measured search envelope comparison](visuals/simon24.png)

## What the find actually fixes

A. L. Boegehold et al., *The Lawcourts at Athens*, Agora XXVIII (1995), [p. 78 M 1, pl. 13](https://www.ascsa.edu.gr/uploads/media/oa_ebooks/oa_agora/Agora_XXVIII.pdf#page=101), [deposit list H 12:11](https://www.ascsa.edu.gr/uploads/media/oa_ebooks/oa_agora/Agora_XXVIII.pdf#page=263) and [fig. 4](https://www.ascsa.edu.gr/uploads/media/oa_ebooks/oa_agora/Agora_XXVIII.pdf#page=279). P 2084 came from a deposit about 400 BCE, 2 m southeast of the Tholos precinct wall. The clock dates to the beginning of the fourth century. The map represents ca. 300 BCE. Use its grid alone. Individual symbols and leaders are unsafe shaft controls. Compare [p. 66 BB 2–7](https://www.ascsa.edu.gr/uploads/media/oa_ebooks/oa_agora/Agora_XXVIII.pdf#page=89), all catalogued together despite separated plotting of B 500, B 539–541 and B 593–594.

H. A. Thompson, [Excavations in the Athenian Agora, 1953, Hesperia 23 (1954), pp. 51–52, pl. 13b](https://www.ascsa.edu.gr/uploads/media/hesperia/146723.pdf#page=21). The earlier shaft went out of use around 480 BCE. Only the later is plausible in summer 406. Clearance dates conflict in the report ([p. 39](https://www.ascsa.edu.gr/uploads/media/hesperia/146723.pdf#page=9) versus p. 51). Verify by deposit number. Neither use in that summer nor users, rights or a household route follow from the deposit.

## Repeat the comparison

Run `node --test docs/coordination/evidence/simon24.test.mjs docs/coordination/evidence/wells23-check.test.mjs` before integration. Both patches pass git apply --check. The [new tests](evidence/simon24.test.mjs) compare the proposed generator with the proposed survey in memory. A separate in-memory run of the wells23 tests replacing the Simon point and property equality assertion with the candidate still gave 82.98 m to the nearest household well. Preserve the earlier dated fixture. On integration replace the property equality assumption in successor tests and rerun survey, atlas and dependency checks.

1. Render fig. 4 at 1160 px tall. Read right/down from upper left. Use 153.5 px per 100 m, north up, Tholos (294.5,435.5) at model (−418.31,−374.30). H 12 spans roughly x 303–334 and y 442–473. The rounded midpoint moves 41.40 m. The withheld Hephaisteion centre (225,310) misses by 1.20 m. The [ToposText property locality](https://topostext.org/place/380237BSim) lies 7.21 m from the proposal and cannot identify a shaft.
2. Render [T. L. Shear Jr., Hesperia 53 (1984), p. 3 fig. 2](https://www.ascsa.edu.gr/uploads/media/hesperia/147938.pdf#page=3) and [L. M. Gadbery, Hesperia 61 (1992), p. 448 fig. 1](https://www.ascsa.edu.gr/uploads/media/hesperia/148235.pdf#page=2) at 144 dpi. Independently centre each on the Tholos with its own printed scale. The test records the three southern enclosure vertices per plan. Closest restored wall distances from the old marker are 28.11 and 28.06 m. Even subtracting 2 m leaves just over 25 m. This roughly 1 m margin is smaller than plausible registration error. The plans share a restoration tradition. Neither resolves the deposit alone.
3. Obtain the excavation yard plan and register two independent corners plus the correct wall phase. Check southeast direction and 2 m separation before any mouth placement. Keep locate, plan and build open. D09 matched live Chrome and motion review remain pending for any visual change. No reserved resource used.
