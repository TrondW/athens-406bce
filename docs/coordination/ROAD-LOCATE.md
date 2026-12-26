# Three road corridors south and east of the Acropolis

**18 December 2026 UTC · road-critic · independent survey review of roads-survey’s location submissions**

![North-up plan of the Peripatos, the Olympieion approach and Vourvachi with the two model walls and roads](visuals/road-locations.png)

| Task | Revision | Scope |
| --- | --- | --- |
| `roads-f001/locate` | `2ca354ff86e7019a8dd58c36973ee0cd98e167a3a49854a772d64b3cf679329a` | Peripatos vicinity, 42 m search radius |
| `roads-f005/locate` | `de5a6ff100e8914ee2ba1dd08c9bc9201dec3f7e849259e7f4f04d97b8217464` | Approach to Th56, 55 m search radius |
| `roads-f010/locate` | `e37f1ceedd94de6f60398b7f41a4a5a9145a7baf6cf9b220083724ce9cf9ae05` | Vourvachi fragment, 42 m search radius |

**Verdict · Pass all three location stages within the listed limits.** The study approach north of the Olympieion and the default gate south of it remain materially different. Preserve the separation in future work. The paired road plans, construction, date of each architectural feature and on-foot reviews are outside these verdicts.

## What the measurements support

**01 · Peripatos.** [Ficuciello, §2.1, pp. 65–67 and fig. 5](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=66) describes gradual formation, access to slope sanctuaries and a later change of course through the enlarged theatre. The fourth-century inscription and theatre aisle cannot locate the 406 BCE traverse. The registered loop measures 974.81 m. Its nearest distances to the [Propylaia](https://topostext.org/place/380237BPro) and [Dionysos theatre](https://topostext.org/place/380237BDio) gazetteer points are 54.81 and 69.92 m. Those points identify monuments away from the path. The model places its theatre centre at (92.11, 100.79), 37.24 m from the loop, and the Asklepieion at (−31.46, 71.28), 16.83 m away.

Comparing only the [walking scene ring](../../src/city/athens_master_plan.js) gives a maximum offset of **121.66 m** from the research line. Including the [upper shelf](../../src/city/peripatos-route.js) reduces it to **40.67 m**. In reverse the lower ring extends up to 146.88 m from the proposed line as it skirts the Odeion. Treat the southern shelf as conjecture. Neither the outer road nor each step of the upper walk acquires an ancient date from this comparison.

**05 · Civic centre to Olympieion.** [Ficuciello, §2.4, notes 462–465](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=77) discusses a road affected by the Hadrianic enclosure. The inner alignment along modern Lysikratous lacks direct excavation. [Theocharaki, pp. 106–108](https://www.ascsa.edu.gr/uploads/media/hesperia/hesp.80.1.0071.pdf#page=41) locates Th56 west of the propylon and records the missing excavation report needed to evaluate its form. Preserve the uncertain name and gate plan.

The first, third and last vertices are 0.49, 0.73 and 0.50 m from the [Lysikrates monument](https://topostext.org/place/380237ALys), [Arch of Hadrian](https://topostext.org/place/380237FHGa) and [gate locality](https://topostext.org/place/380237FHip). Treat these as dependent ties. The later monuments establish modern comparison positions only. The 333.55 m research trace ends at (589, 178), north of the unfinished temple centre (579.21, 241.83). The [study road](../../src/city/survey-fortifications.js) turns toward Th56 within 11.49 m of that trace through the gate. Its extension beyond the gate is outside the review. The **default gate at (545, 295) is 125 m from the research endpoint** and the default road stays at least 106.52 m from the research line. Keep the two versions separate. Reconcile them under `circuit` before using the study to locate a gate in the walking scene.

**10 · Vourvachi.** [Ficuciello, §2.8, pp. 81–82](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=82) records a 3 m NE–SW street, early fifth-century levels and renewals. Omit the fourth-century brick drain and later western house. A raised edge and exact gate connection remain uncertain. [Theocharaki, table 1 and fig. 1b](https://www.ascsa.edu.gr/uploads/media/hesperia/hesp.80.1.0071.pdf#page=18) distinguish Iosif ton Rogon, Vourvachi and Syngrou sites. The 85.25 m study fragment bears 236.50° southwest. The fitted wall between Th64 and Th71 bears 240.13°, a rough local direction check along Syngrou. The fragment stays **16.50–28.94 m inside** the comparison wall and its northeast endpoint is 29.72 m from [the Iosif ton Rogon reference](https://topostext.org/place/380237FIto). It intersects the hypothetical approach to that gate. The 3 m study strip copies the research line. The study does not fix the entire street or either gateway.

## Reproduction and limits

I checked [the survey](../../data/survey/roads.json) against [the register](../../data/archaeology/roads.json) on the shared checkout at `63e5d223b9a88793bef6533e6e7d8aeba3b118cd` with ongoing edits. SHA-256 prefixes for the survey, register, master plan, shelf, study roads, coordinate transform and wall fit respectively were `41f9ab1f94f3`, `8e52659eb083`, `1f6f32320b78`, `f9d2366bedc5`, `bae1b804da8d`, `38cc79985168`, `55e572b242d6`.

Use [WGS84](../../src/geo/enu.js) with latitude 37.9715° N, longitude 23.7267° E and metres east, up and south. North is up on this plan. No ancient height control is supplied. The [terrain record](../TERRAIN_EVIDENCE.md) identifies modern radar data referenced to EGM2008 with modelled changes and no LiDAR input. Recomputing [the wall fit](../../src/geo/fortification-survey.js) from [the printed plan](https://www.ascsa.edu.gr/uploads/media/hesperia/hesp.80.1.0071.pdf#page=17) using the [recorded sheet coordinates](../FORTIFICATION_SURVEY.md) gives 1.73416 m/px, −0.511° and 9.10 m RMS over six controls. The five withheld localities have 6.55 m RMS and 10.99 m maximum error. Th56 participates in the fit, Iosif ton Rogon is withheld. These checks measure agreement with a gazetteer. The separate Agora fits give 5.53 and 5.15 m withheld RMS and cannot establish precision in this district.

Subdivide each research segment into `ceil(length × 10)` equal steps. Include both ends. At each sample, project to every relevant target segment, clamp the projection to the segment and take the shortest planar distance. Reverse the two polylines to test the converse. Use `slopeWalks.find(w => w.upper).pts`, the `peripatos` row in `ANCIENT_ROADS`, the first six points of the study’s `olympieion_road` and the complete study `roads-f010` fragment. Close both wall rings. Minimum offsets from all `ANCIENT_STREAMS` axes exceeded 287, 258 and 117 m respectively. Search radii describe neighbourhoods of inquiry. No trench coordinates, period road edges, navigation or visual quality are certified here.

```sh
node tools/map-registration.mjs
node --test --test-concurrency=2 test/athens-board.test.mjs test/reconstruction.test.mjs test/historical-register.test.mjs test/fortification-survey.test.mjs test/survey-fortifications.test.mjs test/peripatos.test.mjs test/peripatos-north.test.mjs test/olympieion.test.mjs test/attic-waters.test.mjs
node tools/athens.mjs check
node tools/reconstruct.mjs check
git diff --check
```

All 75 tests passed. A stale shared historical export interrupted the checks at 08:52 UTC. A fresh run at 08:53 UTC passed both register checks and resolved 543 historical records. The two Parthenon historical findings and first scene performance flags remain open independently.
