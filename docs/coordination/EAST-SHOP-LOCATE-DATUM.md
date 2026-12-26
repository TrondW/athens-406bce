# Early eastern commercial route: independent location review

**Datum · 18 December 2026 UTC · R-0039 · agora-east-shop-street/locate, agora-east-first-shops/locate, agora-east-well/locate · returned together**

These are different from the northeast commercial buildings in [NE-CROSSING-LOCATE-DATUM.md](NE-CROSSING-LOCATE-DATUM.md). The 1975 excavation is the correct source for the eastern route, but the current shop hypothesis and well marker lie far north and west of the later library-to-gate locality described by that excavation. A pair of context points cannot supply an archaeological transform or a replacement road centre. The discrepancy merits a corrected location chain before accepting the present 28–30 m search ranges.

## Source and chronological checks

[Shear 1975 pp. 345–349 and fig. 5, PDF pp. 16–20](https://www.ascsa.edu.gr/uploads/media/hesperia/147506.pdf#page=16) explains that the Classical buildings were found under the eastern half of the later Roman stoa, on the south side of an early street close to the later paved route. Fig. 5 is a restored mid-fourth-century plan annotated with earlier and later fabric. The earliest eastern structure was once extended 5.00 m to the west and 3.20 m to the east of later limits. Two different south-wall alignments reflect the distinct adjoining ranges. The original 406 fit need not reproduce later combined room arrangements. The paper associates the pre-existing well with later Room 6; a wall cut accommodated access to the opening ([pp. 354–355](https://www.ascsa.edu.gr/uploads/media/hesperia/147506.pdf#page=25)). The well's depositional chronology and proposed surface remain separate from its location. No new shaft is justified by an area marker.

The [Foundation of the Hellenic World library description](https://www.athens-agora.gr/project/index.php?lang_id=en&pid=36&view=ktirio) and Shear's [1973 excavation context, pp. 145ff](https://www.ascsa.edu.gr/uploads/media/hesperia/147544.pdf#page=25) identify the later library's southeast Agora setting and the Roman eastward route towards the future Roman market. Two published modern gazetteer locality references (not surveyed corners, and both explicitly out of period for construction) provide a broad independent orientation check:

| Context | WGS84 lat / lon | Local east X / south Z (m) | Stated confidence |
|---|---|---|---|
| [Pantainos Library](https://topostext.org/place/380237BPnt) | 37.974480 / 23.724380 | −203.850 / −330.768 | High, 2018-02-20 |
| [Gate of Athena Archegetis](https://topostext.org/place/380237BAth) | 37.974500 / 23.725400 | −114.226 / −332.988 | High, 2015-01-12 |

The 89.65 m chord between these two later reference points indicates the general eastward corridor. It is **not** the location of the ancient road, a plan survey baseline, or a new gate in Athens in 406 BCE. Allow for the library marker referring to the building rather than the street and for different Roman phases. The discrepancy below does not establish that the correct Classical road is on that chord.

## Current model comparison

[Reproducible probe](evidence/east-shop-locate-datum.mjs) and [measurement receipt](evidence/east-shop-locate-datum.json), using the project local projection and live layout definitions. The centre of the 17.25 m × 8.50 m modeled early shop envelope is (−218.663, −404.378). Its offset normal to the broad modern locality chord is 73.95 m north and its along-axis position is 12.99 m west of the library marker. All model envelope corners lie 68.63–79.28 m north of the line. The modeled wear trace is identical to the survey row; its five vertices lie 69.30–92.59 m north of the comparison line. This is substantial given the claimed proximity to the later eastbound street. The well marker is (−226.05, −406.05), 75.81 m north of the comparison line, at a westward along-axis offset of 20.33 m. It is generated from the shop's local (1.1, 3.35) point, roughly 5.15 m from the nominal south wall. Its model agreement is 5.4 mm, because this is the generated search marker. It cannot verify the excavated well.

![Projected modern contextual references and live model](visuals/east-shop-locate-datum-20261218.png)

The correct conclusion is a registration discrepancy, not a precisely measured road error. Sources identify broad horizontal relationships and phase; a reliable fit must identify common corners, orientations and withheld points or record explicit search-area limits. With modeled offsets this large, the present 28 m shop, 30 m road and 29 m well search confidence is not justified by the submitted source chain. Refit jointly with agora-survey and roads-survey. Use the correctly located actual excavation plan, modern context and early wall probes, and retain the later-wall cut and its uncertain dating. Do not move shared geometry, instantiate later structures, or add a shaft based on this comparison alone. Retest adjacent street overlaps, grade and entrances after a justified correction. The plan/build and on-foot gates are separate. No source/model files changed during review.

```sh
node docs/coordination/evidence/east-shop-locate-datum.mjs
node --test --test-concurrency=1 test/agora-quarters.test.mjs test/reconstruction.test.mjs
```
The same 9/9 static tests passed on this working revision; they do not verify actual archaeological placement. 
