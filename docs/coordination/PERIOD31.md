# One date can move to survey

20 December 2026 Pacific · period31 · independent period review of [ROAD31](ROAD31.md) b38fc804, [HILL31](HILL31.md) a753f5b0 and [EAST31](EAST31.md) a95fb65e · checkout 7e937dd with working files

![Reported passage widths and approximate offset](visuals/period31.png)

## agora-ne-alley/date · compatible local trace

**Recommend moving the early alley to location review.** At revision 177b46c5 the blocker asked for evidence of initial use. I compared the 1971 field report to the published account and the existing [Agora register](../../data/archaeology/agora.json). The match is to the terraced alley already catalogued. Do not add a duplicate.

* [Section Ω, printed p. 22](https://www.agathe.gr/id/agora/reportpage/1971-%CE%A9-25) and [Shear 1973, pp. 150–152, n. 66](https://www.ascsa.edu.gr/uploads/media/hesperia/147544.pdf) put House J under the northeast corner of Roman House H. Both give its 12.10 × 12.60 m dimensions and lots Ω 511 and 517 below early floors. Those lots date the house. The field report uses Q 20 and Q 21 on different pages, which precludes a precise fit from its grid references alone.
* [Page 23](https://www.agathe.gr/id/agora/reportpage/1971-%CE%A9-26) distinguishes the early 2.20 m north–south passage with a curved stone gutter on its west from the lane displaced about 7 m east. Shear p. 152 gives the same offset, placing the earlier gutter by a wall below the central court. The diagnostic evidence for chronology is the [p. 24 conclusion](https://www.agathe.gr/id/agora/reportpage/1971-%CE%A9-27). It places the alley between the original fifth-century G and J houses and associates the shift with their later fourth-century remodelling. The field report and publication describe the same excavation. The dating is a stratigraphic interpretation, with no early road metal recovered.
* The early local passage is compatible with 406. Keep the 34 m locality allowance. No measured continuation, 406 surface, street junction, traffic or operable drain follows. Exclude the later 2.50 m passage and 0.55 m poros gutter. Preserve the separate roads-f088/date hold. A wall fill of uncertain association and a perpendicular alley do not date that northern frontage.

The owner should preserve the date decision and cite the field report before reclassification. A fresh independent critic must check the actual revision. No journal, model or verdict changes in this research review.

## Limits elsewhere

* **hills-pnyx-west-stoa/date.** [Thompson and Scranton p. 309](https://www.ascsa.edu.gr/uploads/media/hesperia/146915.pdf#page=41) confirms earlier cuts and two possible continuations. Neither a cutting 7.80 m from the corner nor its 0.50 m gap dates domestic use. Add that locator. The study rerun put the nearest two bays at 107.31 and 110.19 m from the pin. A search radius cannot identify a dated house.
* **east-gate-ford/date.** I tested the alternative that the early roadwork anchors the eastern ford. [AGO 86](https://chronique.efa.gr/?id=86&r=report) places the 479/478 carriageway investigation northwest of the gate. [AGO 16460](https://chronique.efa.gr/?id=16460&r=report) places the older ford and subsequent Hellenistic bridge east of it. [AGO 16391](https://chronique.efa.gr/?id=16391&r=report) offers only a broad Classical attribution for separated traffic and a tentative timber bridge. Require matching sections before transferring dates.
* **east-gate-altar/date and east-theta-grave/date.** [AGO 8629](https://chronique.efa.gr/?id=8629&r=report) dates pottery under the tile to 410–400. [AGO 4021](https://chronique.efa.gr/?id=4021&r=report) dates the disturbed burial to the last quarter of the fifth century. Neither anchors the associated installation or residential change before 406. No approval of reconstructed dimensions.

I checked the five original survey holds and reran node docs/coordination/evidence/hill31.mjs. All 18 tests passed with UPPER28_LIVE=1 node --test test/{hill-sites,reconstruction,eastern-studies,sacred-way}.test.mjs docs/coordination/evidence/upper28.test.mjs. This review covers phase evidence only. No scene, field or geometry approval.
