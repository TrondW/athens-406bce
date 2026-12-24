# Streets and frontages of Athens in summer 406 BCE

A visitor arriving from Piraeus could reach the workshops west of the Agora by an approach through the Peiraic Gate. The route down the valley of Koile provided a different way through the Long Walls. A cart passing a row of workshops did not consequently have access to every edge of the marketplace. Rises, drains and a narrow junction changed what could pass where. That distinction governs the western street reconstruction.

[The street register](../data/archaeology/roads.json) contains **100 records**. They cover passages, proposals, building phases and several exclusions. They are not 100 independently excavated fifth-century roads. The identification numbers `roads-f001` through `roads-f097` refer to the bracketed route numbers in [Laura Ficuciello, *Le strade di Atene* (2008), chapter 2](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf). Use the section and figure in each record to locate the argument and its excavation references. Ficuciello's parenthesized numbers refer to textual testimony and are a different index. The references to [97] here use fig. 62 and the independent wall survey. The text around fig. 63 repeats [95] for a third trace. Check the original excavation plan before accepting the cross-reference to [96].

| Classification | Count | Meaning for the scene |
|---|---:|---|
| Compatible | 29 | Evidence supports a route or circulation function around 406. Exact width, edge, grade, channel, name and adjoining property still need independent checks. |
| Uncertain | 64 | Broad dating, indirect alignment, conflicting interpretations or incomplete controls. Record an explicit hypothesis if used. |
| Excluded | 7 | This particular phase belongs to another period. A predecessor needs separate evidence. |

The three additional records separate the outer Academy avenue from the inner procession road, the inner curtain from the Hellenistic outer ring, and the downhill alley at Parthenonos 19–25 from larger streets. Nearby house records may refer to the same junctions. Count excavated exposures only after matching plot, trench and phase.

## Maps and registration controls

| Source to inspect | Practical use | Caution |
|---|---|---|
| [Shear, *Hesperia* 53 (1984), p. 3, fig. 2](https://www.ascsa.edu.gr/uploads/media/hesperia/147938.pdf#page=3) | Restored Agora ca. 400 BCE. North arrow, 100 m scale bar, Tholos, Hephaisteion, South Stoa I, southeast fountain and altar provide local checks. | The adjacent fig. 1 is the Roman Agora landscape. Even fig. 2 is a restoration for a slightly different date. |
| [Young, *Hesperia* 20 (1951), pp. 145–168, figs. 3–5](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=11) | Trench plans, street relationships, road heights, junction, west end of Piraeus Street excavation and later bridge section. | Reused bridge covers and later house phases are interleaved with earlier work. |
| [Ficuciello, ch. 2](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf) | Figs. 6–12 for Tripods, Dionysos, Makrygianni and Vyronos, 14–16 and 21–23 for western junctions, 25–31 for Kerameikos, 39–45 for the northern city, 50–63 for the east, Eleusinion and Kotzia. | Use each trench and section before joining short stretches. An entire street drawn through a modern block may be a proposal. |
| [Theocharaki, *Hesperia* 80 (2011), table 1, pp. 106–108 and appendix 1](https://www.ascsa.edu.gr/uploads/media/hesperia/hesp.80.1.0071.pdf) | Match modern plot addresses to wall codes. Start with Th89–90 at Erechtheiou 25, Th56 at the Olympieion and Th27 at Aiolou and Sophokleous. | A traditional gate name, an opening in a wall and a dated roadway are separate claims. |
| [Costaki and Theocharaki (2021), maps 4.1–4.2 and pp. 47–62](https://doi.org/10.1017/9781108614054.005) | General network, gate proposals and Long Walls in relation to roads and rivers. | Synthesis across time. In particular, older northern and newer southern works do not all share a construction date. |
| [Mapping Ancient Athens](https://mappingancientathens.org/en/about/) and [methods](https://mappingancientathens.org/en/methodology/) | Search rescue excavations by road network and date, then by houses or workshops and date. Recover the cited *Archaiologikon Deltion* report for each property. | A site containing Classical houses and later paving does not necessarily have Classical paving. The map spans Athens, suburbs, Piraeus and other periods. |
| [Western Hills](https://athenswesternhills.org/en/ancient-remains/) and [Early Athens mapping methods](https://www.dig.ucla.edu/early-athens/node/5543) | Compare rock-cut features, steep paths and earlier alignments with north-oriented modern control plans. | Do not import vectors without checking permission and terms. Early Athens covers earlier periods. No external vector layer was copied here. |

The scene uses east-positive X and south-positive Z in metres, with the terrain origin at latitude 37.9715°, longitude 23.7267°. A modern intersection is a search location. It cannot provide the exact coordinates of a buried frontage. For any measured replacement, record the original plan datum, scale and north convention. Fit a local similarity transform to stable features common to plan and scene, with at least three non-collinear controls. Keep a further independent point for checking. Publish residuals in metres, including the largest error and any local distortion. Where the error overlaps both sides of an alley, retain a corridor of uncertainty rather than choosing a building line. The current centre lines are interpretive placements. No citywide survey registration has been performed.

### Quantitative checks on the inherited map

- Closing the 22-vertex `THEMISTOCLEAN_WALL_RING` and summing its horizontal segments gives **5,149.8 m**. Its polygon area is **202.04 ha**. The published circuit estimate is about **6,400 m** (Costaki and Theocharaki, p. 54). A net shortfall around 1.25 km demands investigation of missing bends, positions and closure. Uniform enlargement would displace existing landmarks.
- The nine modeled gates are a selection. Costaki and Theocharaki, pp. 59–60, support at least ten early exits and describe uncertainty over assigning names. Investigate the road axes at the omitted gates first. Placing a new gap midway between two existing towers would give no control on the ancient route.
- The inner `panathenaic_way` polyline measures **999.4 m** in plan. The [site guide](https://agorakerameikos.gr/en/archeological-sites/the-panathenaic-way/) gives 1,050 m to the Acropolis. Resolve the gate reference, ascent endpoint and three-dimensional grade before interpreting the difference. The guide gives a 10–12 m ordinary width and wider stretches. Ficuciello §2.37.4 and the Companion p. 50 differ on the phase of a 29 m width. Both place it later than the target. Leave the fifth-century route predominantly gravel.
- At the outer Dipylon, the [German Archaeological Institute](https://www.dainst.org/en/research/projects/noslug/1872?cHash=992901c271f877f71e0e6cf22aae60cb&tx_wfdaiprojects_projects%5Bnav%5D=open&tx_wfdaiprojects_projects%5Bsection%5D=space) identifies a public strip over 40 m across still evident 70 m out, narrowing to an 18 m passage. A late fifth-century expansion is credible. The extant boundary markers are later. The inherited 16 m avenue understates that public space. Check graves, gates, field plots and the separate old cart road [61] together before widening the entire route.

## Reconstruction and remaining work by sector

**Peiraic Gate and industrial quarter.** [Piraeus Street](../src/city/peiraic-street.js) follows [49] from the modeled gate at (−945, −355) through a Melite crossing at (−701, −360.6) to Marble Workers at (−445, −315). The route measures 508.5 m in the model. Its bends use the current ground, gates and occupied plots. The 6 m corridor extrapolates a junction estimate and should vary once the missing frontages are registered. The earlier, much longer route labeled Marble Workers can still serve local circulation. Its western tail is conjectural. Recheck it against the alternative saddle route [48] rather than identifying the entire path as one historical street.

Young pp. 150–151 and 163–164 discusses a fifth-century street west of the crossing, east–west wheel wear, and a rise approaching a metre toward the market. He dates the 8.60 m bridge to the early fourth century. Ficuciello §2.33 discusses a possible earlier crossing. The western road stops at the workshops. The [south-side route](../src/city/district-streets.js) begins across the drainage zone. No continuous cart bridge has been inferred for 406. Treat any bridge, ford or pedestrian connection as a separate phase decision.

**South Agora and Areopagus.** Use the 6–7 m South Road [85] as the primary frontage, civic structures on its north and shops and houses on its south. Narrow transverse lanes descend between blocks to the street along the hill [87]. An open frontage to a shop does not imply an open domestic court behind it. Keep the aqueduct route [86] north of the Eleusinion distinct from the later Hypapanti road [90]. The West Road [64] follows the western public edge. Drain stones alone do not specify the centre of foot traffic.

**Pnyx and Koile.** The southeast assembly ascent [44] passes cut houses and stair flights and narrows to about a metre. Keep it walkable on foot. The earlier valley route [45] had already narrowed among workshops. The critical southern fork, by modern Dionysiou Areopagitou, Apostolou Pavlou and Rovertou Galli, combines [27], [36], [38], [41] and the proposed [89]. The last follows topography alone. The Koile valley road varies with the rock, opens where wheel channels converge and drains on the northern side. The Diateichisma road [40] belongs to a later defense.

**Eastern Acropolis and Makrygianni.** For Tripods use the fitted travel path in `roadTrace()`, leaving the older parcel seed segment out of the map. A fifth-century gate at the Dionysos sanctuary does not prove the position of its fourth-century successor. Stratigraphy at Tripodon 32 supports caution even about when the road became formal. Reassess continuous rows of houses and trophy bases against earlier open ground before importing later monuments. South of the theatre, the junctions [9], [11], [15], [16] and [33] require a phase-by-phase reading of the museum plans. Secure controls include the western conduit beside the Vyronos route [13] and the early levels on [10] and [37]. Distinguish the modern `itonian_road` label from the proposed route via Iosif ton Rogon and from access to Phaleron. An initial southeast bearing does not locate the final coastal destination.

**Northern and eastern city.** The old Kotzia diagonal [95] meets [94] heading northwest toward Acharnai. The existing outward `acharnian_road` segment turns northeast. Recover the actual gate and fork before redirecting it. Follow [65] by the Poikile and compare [73] with shops north of the square. Test [76] and the early metalworking corridor near Syntagma independently of the proposed [78] inner reach. A road to the Lyceum does not fix the full Eridanos route. The scene's four long district collectors remain infill. An internal curtain route is known only in fragments and the excavated outer ring system [97] is later.

**Block and surface rules.** Costaki and Theocharaki, pp. 48–52, give typical streets around 3.5–4.5 m, narrow pedestrian passages around 1–1.2 m and about 2 m for pack animals. Widths should follow surviving house corners and retaining walls. Allow wedges, irregular bends and local right angles in flatter southern districts. Keep the wheel track and threshold clear. Use compacted soil, gravel, scattered sherds, repaired margins and local bedrock. Reserve paving for evidence at that location and phase. Keep slope runoff and narrow drains distinct from traffic routes. Place greenery beyond worn shoulders, especially near water and sheltered plot edges.

## Verification boundary

Run `node --test test/peiraic-street.test.mjs` for the western addition. It checks gate and junction continuity, nearby landmark envelopes, gate carts and shelter, kiln plots, actual generated walls, stairs, terraces, hillside bases and longitudinal terrain grade at the centre and two wheel lines. The tests use the scene coordinate system. They do not verify historical coordinates, date unidentified buildings or certify eye-level appearance. When replacing any segment, compare map, wear, walkability, drainage, house entrances, roof overhangs, foliage, generated lights and navigation together.

## Local registration experiment for the Agora

Run `node tools/map-registration.mjs` or add `--json` for numerical output with all point pairs, fitted transforms, residuals and sensitivity checks. The tool compares the centres in [the scene's monument catalogue](../src/data/monuments_406bce.js) with two published reconstructions. It never adjusts the live map. The two drawings may share sources. Their agreement is a check on transcription and interpretation, not independent excavation evidence.

### Readings and method

I read the approximate centres of the major outlines from [Shear 1984, fig. 2, p. 3](https://www.ascsa.edu.gr/uploads/media/hesperia/147938.pdf#page=3) and [Gadbery 1992, fig. 1, p. 448](https://www.ascsa.edu.gr/uploads/media/hesperia/148235.pdf#page=2). Coordinates below are pixels in the respective full-page renders from the upper left, increasing right and down. Use the bar distances to normalize a differently sized rendition. The graphic labels Heliaia and Royal Stoa refer to the corresponding enclosures and structures here, independent of disputed attributions. Centres refer to the principal structures, excluding subsidiary courts and wings where separable.

| Landmark | Use | Shear pixel | Gadbery pixel | Shear error, m | Gadbery error, m |
|---|---|---|---|---:|---:|
| Hephaisteion | Fit | 229, 481 | 225, 469 | 2.8 | 1.7 |
| Tholos | Fit | 339, 652 | 330, 638 | 3.2 | 2.2 |
| Altar of the Twelve Gods | Fit | 482, 458 | 474, 445 | 1.4 | 1.3 |
| Western enclosure, labeled Heliaia | Fit | 416, 803 | 408, 789 | 1.1 | 1.6 |
| Southeast fountain | Fit | 674, 862 | 667, 846 | 1.1 | 1.0 |
| Royal Stoa | Withheld | 415, 362 | 406, 349 | 2.7 | 2.1 |
| Stoa of Zeus | Withheld | 376, 424 | 368, 410 | 2.0 | 2.2 |
| Old Bouleuterion | Withheld | 358, 582 | 349, 569 | 8.9 | 8.2 |
| New Bouleuterion | Withheld | 310, 576 | 301, 562 | 7.4 | 6.4 |
| South Stoa I | Withheld | 564, 834 | 569, 819 | 2.6 | 3.8 |

Each fit minimizes squared planar error on the five controls using one positive scale, one rotation and two translations. For page coordinates (u, v), X = a·u − b·v + tx and Z = b·u + a·v + tz. The five withheld centres never enter the fit. The printed scale bar is a separate check. No shear or local warp is allowed to hide a mismatch.

| Metric | Shear | Gadbery |
|---|---:|---:|
| Approximate 100 m scale bar, pixels | 211 | 207 |
| Metres per pixel from bar | 0.474 | 0.483 |
| Metres per pixel from controls | 0.473 | 0.476 |
| Rotation in page coordinates | −0.04° | +0.04° |
| Control root mean square error | 2.1 m | 1.6 m |
| Withheld root mean square error | 5.5 m | 5.1 m |
| Largest withheld discrepancy | 8.9 m | 8.2 m |
| South Stoa I offset, plan minus scene | 2.4 m west, 1.0 m south | 3.6 m east, 1.1 m south |
| South Stoa I error, omitting one control at a time | 2.0–3.5 m | 3.5–4.0 m |
| South Stoa I error, both southern controls removed | 5.1 m | 2.6 m |

These are discrepancies between approximate centres, not survey tolerances. Moving a reading by three pixels shifts a projected point by roughly 1.4 m. Outline conventions, uncertain reconstruction, manual readings, scan distortion and deliberate game offsets are additional sources of disagreement. A few metres can move a wall across an alley. The two opposite east–west results for South Stoa I argue against moving the entire southern district from either fit. Both comparisons put the council building centres farther east than their scene locations. Inspect foundations, old and new hall identity, and the intentionally adjusted in-game centres before changing any wall.

### Better controls for the southern block

[Thompson's field report, p. 44 and plates 16–17](https://www.ascsa.edu.gr/uploads/media/hesperia/147537.pdf#page=49) distinguishes the actual-state drawing from the restored plan. The five surviving inner column beddings are spaced 3.49 m apart. They can test scale and direction. They are collinear, so pair them with the preserved rear wall and the eastern return. Hold back at least one identifiable corner or independent foundation for validation. Twelve rooms survive in whole or part. The quarries removed the western end, making the 80.47 m length and 15-room arrangement a reconstruction.

The model's nominal stoa and western enclosure rectangles are separated by at least **15.1 m** when projected on the hall's long axis. The report restores about **8.5 m** of passage to the older western neighbor. Resolve the identity and extent of that adjoining wall, projections, passage reference line and proposed western end on the actual-state plan first. The projected bound alone cannot establish a correction vector.

[Thompson, pp. 56–58 and fig. 8](https://www.ascsa.edu.gr/uploads/media/hesperia/147537.pdf#page=22) describes about 250 m of excavated South Road with an average width of 6 m, local widths of 5–10 m, gravel surfacing and possible 1.5 m raised margins toward the west. The frontage evidence is stronger than a single constant-width centre line. Omit the fourth-century poros drain, later grade regularization and Hellenistic stairs. Use the triangular sanctuary's boundary marker as a candidate check in the southwest sector. The date and position of any crossing west of that junction remain separate questions.

## West bank check at the South Road

[Ficuciello p. 190 n. 953](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=191) puts the bridge carrying wheeled traffic over the Great Drain no earlier than the fourth century BCE. [Young p. 151](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=17) derives the 8.60 m width from this crossing. Earlier access remains possible. Neither a ford nor the width or fabric of a fifth-century bridge can be fixed here. This restriction concerns the southwestern junction specifically. The two other model crossings at Z −384 and −394.5 serve the council area.

The original [quarter approaches](../src/city/agora-layout.js) passed across the exposed channel at (−398.555, −290.220) and (−397.901, −284.659). They were painted on the ground without any supporting bridge. The revised light wear coming down from Piraeus Street ends at (−403, −291.6), 4.25 m from the model drain axis. The 6 m South Road starts at (−388, −284) on the east side. Its four frontage controls still follow South Stoa I at 13 m local offset. The two independent stoa checks above remain applicable.

The modelled northeast corner of the Mikion plot at (−400.48, −285.23) allows only about 0.7 m after accounting for the coping and wall thickness. A 1.14 m worn approach now turns south from (−422.5, −298), skirts the western end of the building and returns to the same conjectural front door. Every point is at least 12.63 m from the drain axis. This solution fits the restored building and does not assign a date to the alley identified in the register.

Run `node --test test/agora-drain-approaches.test.mjs test/agora-drain.test.mjs test/agora-quarters.test.mjs`. All nine checks passed at revision. Both new routes cleared the static collision model in each direction at a 0.52 m capsule radius. Maximum centre grades sampled at 5 cm were 3.2% and 7.8%. The tests draw the street and quarter wear onto the production 3,072-pixel grid, check both old crossings and sample the 3.12 m wide coping envelope. No wear reached these samples. In a before and after comparison the serialized lot, house and site collider, stair, hillside, yard and landing arrays were identical. These checks cover static approaches. They do not establish the original doorway or certify passage through a crowd.

## Steps on steep streets

No excavated flight fixes the steps of these streets; they are a reconstruction. Every steep stretch that carts do not use now has steps laid along the contour of the finished road, so no end of a step lies under gravel. On cart roads the steps keep to one side. The rule and its exceptions are properties of the road in [road-parts.js](../src/data/road-parts.js); [gate-flights.js](../src/city/gate-flights.js) lays them. Run `node --test test/southern-roads.test.mjs`: it measures risers of 0.17–0.20 m and checks each stone against the road beneath it.

## No stone gutters along the Panathenaic Way

The Way was a street of packed gravel, renewed many times. Its open stone gutters came with later regradings: the excavators tie the gutter on its south-west edge to the late Hellenistic building programme ([Hesperia report](https://www.ascsa.edu.gr/uploads/media/hesperia/147544.pdf), read through a search summary, not in full; Agora Picture Book 16, p. 8). The model of 406 BCE therefore cuts no channel anywhere along the Way. The low kerbs between the Dipylon and the square are our conjecture.
