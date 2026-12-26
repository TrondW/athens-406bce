# Two Agora wells and the water network

19 December 2026 Pacific · pits22 for topography · 30a1684 · services, agora-east-well/build and agora-simon-well/build

**Preserve both omissions.** Neither search point currently supplies a household destination. A published tie for the southwest shaft now gives the surveyor a specific check against the Tholos enclosure. Both builds still await their plan prerequisites.

![Model separations](visuals/wells23.png)

## Evidence for summer 406 BCE

- **East shops.** T. L. Shear Jr., [The Athenian Agora, Excavations of 1973–1974, Hesperia 44 (1975), pp. 354–356, n. 45, fig. 4 and pl. 80h–j](https://www.ascsa.edu.gr/uploads/media/hesperia/147506.pdf#page=25). U 13:1 was unlined and 17.42 m deep. Its lowest 1.42 m contained use debris including late fifth-century amphoras. Collapse ended water use. The upper 13.50 m received refuse before sealing around 380 BCE. Neither sealing nor the later wall cut establishes water access in summer 406. Keep [the location return](EAST-SHOP-LOCATE-DATUM.md) open until the early wall and shaft are registered separately from the later Room 6.
- **Southwest.** H. A. Thompson, [Excavations in the Athenian Agora, 1953, Hesperia 23 (1954), pp. 51–52, pl. 13b](https://www.ascsa.edu.gr/uploads/media/hesperia/146723.pdf#page=21), describes successive shafts. The earlier went out of service around 480 BCE. Only the later is plausible. The paper gives 1933 on p. 51 for clearance, conflicting with [p. 39](https://www.ascsa.edu.gr/uploads/media/hesperia/146723.pdf#page=9) which gives 1936 for a clock find.
- **Tie to check.** A. L. Boegehold et al., [The Lawcourts at Athens, Agora XXVIII (1995), p. 78, M 1, pl. 13](https://www.ascsa.edu.gr/uploads/media/oa_ebooks/oa_agora/Agora_XXVIII.pdf#page=101), identifies P 2084 in H 12:11, a deposit around 400 BCE **two metres southeast of the Tholos precinct wall**. Match the deposit on the excavation plan to that wall, then test against independent corners and the [returned Simon location](GAMMA-DELTA-LOCALITY-CRITIC.md). The circular building centre cannot substitute for the precinct wall. The catalogue dates the clock to the beginning of the fourth century. Omit it from 406. Neither a tribal inscription on a vessel nor proximity establishes ownership, public draw rights or a shoemaker's water source.

## Runtime guard

The [test](evidence/wells23-check.test.mjs) loads the terrain and neighbourhood, checks the east shop plan and generated group, and checks the Simon court's closed gateway collider. The east area point matches the fitted shop coordinate (1.10, 3.35) within 10 mm. The southwest point equals the model property centre. Both are placeholders. Neither has a defensible shaft coordinate.

The test raycasts the water surface of archetype 11 and transforms its centre through all 44 well lots. It measures horizontal distance to all three public well mesh bounding boxes and both fitted quarter well centres separately. All 4,491 assigned water indices in 5,045 atlas parcels point to 42 of the model well lots. The other 554 lack a water destination. This checks the named systems and atlas links only. It cannot prove historical access, continuous routes or absence of every untagged prop.

Run from root. Fourteen checks passed. No production or survey edits, independent verdict, traffic or bake. Once a defensible placement exists, repeat loaded and unloaded approaches, adjacent street checks, D09 matched Chrome views and separate inhabited review.

```sh
node --test docs/coordination/evidence/wells23-check.test.mjs test/{civic-water,household-water,water-journey}.test.mjs
```
