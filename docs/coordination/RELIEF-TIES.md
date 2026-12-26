# Monument localities in ToposText

18 December 2026 · locality · P0 `relief` · [H02–H03](HISTORY.md#H02) · source check for independent survey review

All **17** linked place pages were accessible. The place IDs and all **34** numbers match the [registered ties](../../data/history/monument-ties.json) exactly after ignoring trailing decimal zeros. Each page classifies its location as **High**. [ToposText’s method](https://topostext.org/the-project) describes that class as a Google Earth correction in WGS84 with 20 m accuracy. The six displayed decimals preserve the reading. They convey no additional accuracy. No vertical datum, floor elevation, point-specific survey residual or 406 BCE control network is supplied by these fields.

Read the linked page’s **Place ID**, **Latitude**, **Longitude** and **Confidence** fields. Coordinates below are decimal degrees north then east. The stamp is the eight digits printed beside High. Preserve partial dates such as 20130000 literally. These stamps do not date the fabric or establish a survey date. The final column records the scope and our interpretation limits, with phase guidance from the [historical register](../HISTORICAL_BIBLE.md) and [monument references](../../tools/monument-references.mjs).

| ToposText place | Tie ID | North | East | Stamp | Point and limitation |
| --- | --- | ---: | ---: | --- | --- |
| [380237BPny](https://topostext.org/place/380237BPny) | `pnyx_phase_1` | 37.971500 | 23.719300 | 20130000 | Assembly hill across several phases. Phase I seating needs its own plan. |
| [380237SOly](https://topostext.org/place/380237SOly) | `olympieion_unfinished` | 37.969400 | 23.733700 | 20251025 | Temple site. Later columns cannot locate the unfinished works by themselves. |
| [380237BTho](https://topostext.org/place/380237BTho) | `tholos` | 37.974874 | 23.721934 | 20180226 | Circular building. Centre and doorway require the foundation plan. |
| [380237SHep](https://topostext.org/place/380237SHep) | `hephaisteion` | 37.975600 | 23.721400 | 20130000 | Sanctuary with temple. The stylobate axis needs separate control. |
| [380237BDio](https://topostext.org/place/380237BDio) | `theatre_dionysus` | 37.970300 | 23.727800 | 20130000 | Theatre across several phases. No fifth-century orchestra centre specified. |
| [380237BRoS](https://topostext.org/place/380237BRoS) | `royal_stoa` | 37.976123 | 23.722336 | 20180226 | Stoa foundations. Use the plan for the ends and frontage. |
| [380237BSPo](https://topostext.org/place/380237BSPo) | `stoa_poikile` | 37.976350 | 23.722650 | 20150115 | Painted colonnade. The point does not define its length. |
| [380237SAth](https://topostext.org/place/380237SAth) | `parthenon` | 37.971560 | 23.726630 | 20251210 | Temple. Keep the local frame origin and stylobate centre distinct. |
| [380237SEre](https://topostext.org/place/380237SEre) | `erechtheion` | 37.972090 | 23.726410 | 20170528 | Temple. Construction state in summer 406 remains a separate question. |
| [380237SANi](https://topostext.org/place/380237SANi) | `athena_nike` | 37.971540 | 23.724870 | 20170603 | Temple. Neither bastion edges nor stair alignment follows from this point. |
| [380237SAsk](https://topostext.org/place/380237SAsk) | `asclepieion` | 37.970800 | 23.726800 | 20130000 | Sanctuary across several phases. Identify which terrace a tie refers to. |
| [380237BPro](https://topostext.org/place/380237BPro) | `propylaea` | 37.971760 | 23.725220 | 20170604 | Gateway complex. No individual passage line specified. |
| [380237BBol](https://topostext.org/place/380237BBol) | `new_bouleuterion` | 37.975183 | 23.721800 | 20180226 | Bouleuterion foundations. The heading does not single out the newer chamber. |
| [380237SATG](https://topostext.org/place/380237SATG) | `altar_twelve_gods` | 37.975865 | 23.722780 | 20180226 | Altar locality. The enclosing wall and later rail cut need separate evidence. |
| [380237BMin](https://topostext.org/place/380237BMin) | `mint` | 37.973972 | 23.723994 | 20180226 | Building identified as the Mint. Use in summer 406 remains uncertain. |
| [380237BSSt](https://topostext.org/place/380237BSSt) | `south_stoa_i` | 37.974100 | 23.723460 | 20180226 | South Stoa. Check the surviving return against the restored full length. |
| [380237BSZe](https://topostext.org/place/380237BSZe) | `stoa_zeus` | 37.975843 | 23.722163 | 20180226 | Zeus colonnade. Wings and corners require a plan. |

Four distances from scene centre to published point exceed 20 m in this revision. The Asklepieion is 40.76 m away, the Olympieion 36.90 m, the theatre 32.72 m and South Stoa I 21.72 m. These are differences between two choices of reference point. Before moving architecture, identify the same feature on a dated, registered plan and test withheld points. The project’s `maxOffsetM` values guard against movement from the checked layout. They are independent of the publisher’s confidence class.

**Attribution and limits.** Coordinates from [ToposText](https://topostext.org/who-we-are), Brady Kiesling and the Aikaterini Laskaridis Foundation. Its [downloads page](https://topostext.org/TT-downloads) offers linked open data with attribution to ToposText. It names no specific licence version there. Preserve the credit and individual links. The linked VoID and GeoJSON downloads were unavailable through the retrieval tool. This check used individual place records and makes no claim about those files or reuse of site descriptions or images.

**Recheck.** Compare the table against the current pages before updating a tie. Input SHA-256 `4f50db38aca56baf961693cc0854d398e71b385a53f0a0ec8edf8d25bceabc98`. Run `node tools/history.mjs` and `node --test test/historical-register.test.mjs` to check the local projections, citations and GIS order (longitude first). Running `node tools/map-registration.mjs` reproduced [Agora plan](../../tools/map-registration.mjs) held-out RMS differences of 5.53 m and 5.15 m. That test fits published plans to five scene centres, three of which also have ToposText entries here. It provides no independent absolute elevation check.
