# Western Athens in 406 BCE

The [inventory](../data/archaeology/hills.json) distinguishes roads and excavated features from proposals for use. The [survey](../data/survey/hills.json) attaches placement evidence and dating decisions to the same IDs. Its 40 registrations among 56 records include search areas for later structures. A point marks the reference described in `locate`. Several searches deliberately share a reference. Uncertainty is a working search radius in metres. It is independent of the number of digits in the local coordinate. The gallery shows isolated model geometry for review.

## How closely can we place the roads?

Run `node tools/western-hills.mjs` for the [registration](../tools/western-hills.mjs). Four landmarks on A. Hooton’s regional map in [Lalonde, fig. 1](https://www.ascsa.edu.gr/uploads/media/hesperia/25067976.pdf#page=2) determine a uniform scale, a rotation and translation. A full page normalized to 1007 × 1418 pixels is read from the upper left. East points along positive X and south along positive Z, with the Parthenon as origin. The 400 m bar gives 3.101 m per pixel against 3.118 in the fit. The rotation is 3.09° clockwise.

| Landmark group | Discrepancies in metres | RMS in metres |
|---|---|---|
| Dipylon, Hephaisteion, Olympieion, Parthenon | 3.7, 9.1, 12.1, 21.9 | 13.4 |
| Independent checks at Pnyx, Zeus precinct, later gate XIV, Sacred Gate | 46.8, 15.1, 53.5, 16.6 | 37.3 |

The registration combines schematic symbols, modern gazetteer pins and a map of several historical periods. It cannot locate a doorway. The [later gate](https://topostext.org/place/380237GDiG) and [Koile road](https://topostext.org/place/380237XKoi) constrain the eastern reach. Their pins lie 40.0 and 25.3 m from the modeled road. The survey gives a second reading of the descent to the west, following the regional map approximately. The rendered line keeps the terrain connection to the modeled wall. Avoid counting these two interpretations as simultaneous routes.

[Thompson and Scranton, pp. 313–316, fig. 27](https://www.ascsa.edu.gr/uploads/media/hesperia/146915.pdf#page=45) discuss the upper and lower routes. Compare [Leka on the Koile thoroughfare](https://www.hellenicparliament.gr/UserFiles/8c3e9046-78fb-48f4-bd82-bbba28ca1ef5/Strolling_Through_the_Athens_of_Travelers.pdf#page=231). Along the roughly 500 m visible stretch, a cartway can widen from about 3.5 m to 8.5 m, with about 20 m of total spread at a convergence. Ruts around 1.4 m apart do not require a paved road or uniform two-way width. The [Melitides proposal](https://topostext.org/place/380237FMlG) is a low-confidence candidate farther south. The saddle crossing predates the later cross-wall portal. No portal or Hellenistic court is required there in 406.

Two narrower approaches serve the eastern Pnyx and the Nymphs saddle. The former keeps foot traffic outside the first assembly area. The great reversal and ramp system are later in the chronology used here, following [Kourouniotes and Thompson, pp. 112–113](https://www.ascsa.edu.gr/uploads/media/hesperia/146476.pdf#page=24). At the [Zeus precinct](https://topostext.org/place/380237SZeu), two outcrops preserve a relative northward separation of 1.39 m above path D. The stair and track use the observed relationship in [Lalonde, pp. 85–86, fig. 3](https://www.ascsa.edu.gr/uploads/media/hesperia/25067976.pdf#page=3). Individual treads respond to the model slope. The scene omits speculative lettering.

## Habitation on the slope

![Two staggered doors with separate stone climbs off Koile road](visual-review/hills/koile.jpg)

The Muses side of the road has two trial rooms at different levels. Each combines uphill rock, masonry at the sides and front, a stone sill, timber leaves, rendered earthen walling and separate courses of pan and cover tiles. The bays measure 5.84 × 5.80 and 6 × 6.60 m in the model. Those dimensions, the exposed plinth heights, door hands and roof finishes are choices for testing the construction against the slope. The steps take up independently computed falls. The eight rooms here and on the western Pnyx stand open and can be entered. Their earth floors lie about 0.15 m over the sill, and a rock ledge hides the rising ground at the rear of the two Koile rooms. Furniture, painted walls and hearths are interpretation. No deeper cave is cut.

![Two groups of three separate roofed bays on the western Pnyx](visual-review/hills/west-pnyx.jpg)

West of the assembly the [live implementation](../src/city/hill-sites.js) tests two short groups along adjacent terraces. Each has three bays with independent returns, roof drainage gaps and access from a contour path. The linking ascent turns at the ends. These are illustrative spaces. The evidence for occupation of the plateau cannot determine which rooms shared a household, the number of roofs or which of the visible cuttings had already been made.

## Kollytos through the Dörpfeld trench

![Smaller roadside sacred enclosure on the left and wedge-shaped precinct on the right](visual-review/hills/kollytos.jpg)

The road between the two enclosures is 3.8 m wide in the model. At the right the 3.88 × 3.90 m naiskos opens south through a 1.28 m gap over a 0.30 m sill. See [Dörpfeld, pp. 165–168, figs. 3–5](https://philipharland.com/greco-roman-associations/wp-content/uploads/D%C3%B6rpfeld-1895-Die-Ausgrabungen-Am-Westabhange-Der-Akropolis-II-Iobacchoi-building.pdf#page=6). A separate stone setting tests a recessed top and sockets. The enclosure corners, gate, roof heights and use of that setting remain uncertain. Across the road a 2 × 2.50 m shrine shares a small enclosure with a round stone. The reconstruction leaves both dedications open. Neither the later lesche nor the club hall is shown.

The [composite map in Kreuz, fig. 3, with figs. 5–10](https://www.degruyterbrill.com/document/doi/10.1515/9783111248097-003/pdf?licenseType=open-access#page=5) supports only local searches. The function `compareKollytos` uses the [club reference](https://topostext.org/place/380237SIob), the approximate 19 m hall length and the modeled road direction. Its independent [Amyneion](https://topostext.org/place/380237SAmy) check misses by 12.3 m. That is several street widths. Search radii grow to 70 m for neighboring houses. The peristyle properties, mosaics, fountain façade and later names remain outside the target scene. Occupation before them leaves a real gap in the record.

## Comparison models kept outside 406

![Burnouf 7 and 8, simplified rock cuts in local frames](visual-review/hills/burnouf.jpg)

The [sections](../tools/hill-sections.mjs) compare the southwest spur and high corner approach described by [Burnouf, pp. 74–78, figs. 1–7](https://athenswesternhills.org/wp-content/uploads/Burnouf_text-73-100.pdf). The two plans preserve selected turns, steps and interruptions. Lengths and wall heights are schematic, and neighboring cuts may belong to different dwellings. Later graves are omitted. The [1849 sheet](https://docnum.univ-lorraine.fr/pulsar/RCR_543952102_Burnouf-46-plan-athenes.pdf) has [documented spatial inconsistencies](https://athenswesternhills.org/en/3068-2/). Neither numbered house is transferred to an invented parcel.

![Section through the three Muses chambers with a circular rear cavity](visual-review/hills/muses.jpg)

For the so-called Prison of Socrates the study holds the 15 m front, 4.70 m room A, 1.25 × 2 m door C and 4.75 m lower diameter. The narrow mark in A indicates a drain. B has an end niche. The round chamber narrows above C. The section simplifies the taper, partitions and irregular perimeter, omitting exterior rooms, upper storeys, prison bars and [wartime concrete](https://athenswesternhills.org/en/2018/12/05/1940-2/). The relative dates of the rock work and built frontage remain open.

![Cutaway of the later Antaiou draw basin and its marble court](visual-review/hills/antaiou.jpg)

The [Antaiou excavation, pp. 100–106 and figs. 29–43](https://www.academia.edu/42253023/The_Water_Supply_Network_on_the_Western_Hills_of_Athens_The_Kallirrhoe_Fountain_on_the_Pnyx_and_the_Antaiou_Street_Fountain_in_Petralona) provides a useful check against importing later waterworks. The 7.50 m cavity ranges from 2.14 to 4.48 m wide. The rear feed pairs at about 1.06 m have spacings of 32 and 6 cm. The 2.85 × 0.91 × 0.25 m northern marble slab sits in a 22 cm groove beneath the northern pillar. The western court falls 4 percent across 5 m. This open section interpolates the arc profiles and paving, treating mortar and floor mosaic as continuous surfaces. The exact span of the damaged southern parapet, vault and western boundary remain unknown. Shaft pottery suggests a possible fifth-century predecessor to the supply tunnel. The excavator dates the fountain itself to the later fourth century, so the complete installation stays outside the city scene.

### Reproduce the checks

Run `node --test test/hill-sites.test.mjs test/household-life.test.mjs` for registration, clearance, slopes, finite geometry and [courtyard equipment](COURT_LIFE.md). Run `node tools/hill-studies.mjs` with Blender available or set the `BLENDER` executable path. The script exports the same three-dimensional parts to Blender, samples a terrain proxy under live buildings and renders the comparisons separately. It omits roads, plant cover, surrounding buildings and runtime lighting to expose the construction.
