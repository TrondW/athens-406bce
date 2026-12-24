# Building Z2 by the Sacred Gate

The 406 BCE city includes a **provisional house** south of the Sacred Gate. Its open entrance faces the Eridanos. Walk into the courtyard to see the door recesses, plank leaves, raised stone thresholds, wall bases and roof construction. The doors stand open. Light crosswalls, painted plaster and household goods inside the wings are interpretation, with nothing placed from a find.

The site record is [east-z2](../data/archaeology/east.json). The model [kerameikos-z.js](../src/city/kerameikos-z.js) identifies its placement as fitted and its plan as a hypothesis. **The exact Z2 wall plan, heights and coordinates remain unresolved.**

## Which building belongs here in 406 BCE?

| Evidence | Treatment |
| --- | --- |
| The [stratigraphic discussion, pp. 6–7, notes 37–40](https://reichert-verlag.de/media/pdf/9783954902903_sample.pdf#page=7) assigns the second house to about 420/410–400 BCE. Rooms surround a large court, Hof 2. | One main court and an uneven outline. The four wings and nine door positions are a working arrangement. |
| The [1978 excavation summary, figs. 22–23](https://chronique.efa.gr/?id=21199&r=report) describes rectangular rooms, mudbrick above stone and a western polygonal limestone footing in the Classical remains. | Individual irregular stones support plastered upper walls. Specific stretches of masonry still need phase attribution. The visible bases approximate the material and construction sequence. |
| The poros layer above a pit in the court poses a dating problem. The associated ceramics could extend into the early fourth century. See the [discussion of PS 2 and 4.250, p. 7](https://reichert-verlag.de/media/pdf/9783954902903_sample.pdf#page=7). | Expose the local earth surface. The court finish in 406 remains open. |
| The [entrance study](https://camws.org/sites/default/files/meeting2015/Abstracts2015/263.BuildingZ.pdf) describes continuity of orientation from Z1. The [1991 report, fig. 1](https://chronique.efa.gr/?id=16551&r=report) records a fifth-century drain along the alley beside neighbouring Y and the Sacred Gate curtain. | Keep the approach clear. The exact position of the Z2 doorway and its connection to the alley still require a scaled drawing. |
| [Earlier stucco](https://chronique.efa.gr/?id=20728&r=report), [rooms O1 and P1](https://chronique.efa.gr/?id=20240&r=report) and the [later two-court rebuilding](https://reichert-verlag.de/media/pdf/9783954902903_sample.pdf#page=7) belong to other phases. | Omit the red finish (no room is painted red), prize amphora, second court, mosaics and proposed commercial furnishings. |

## What the model supplies

The proposed envelope is 21.70 × 18.45 m before eaves. A gap of 2 m in the enclosure wall leaves about 1.81 m clear between the timber posts. Each enclosed wing has its own roof level. The stone bedding rises with the terrain, with an exposed base about 0.31–0.39 m high at the higher end of each short section. The light finish, thicknesses, timber joints, hardware, 26% roof slope, fired-clay pans, lapped covers, storage vessels and plants in sheltered margins are interpretive. None of these measurements comes from a Z2 survey.

The open area and the route to the doorway stay on the same terrain used for walking. Four wings, two enclosure returns and four vessels have separate collision volumes. A larger rectangle reserves the plot against generated buildings and trees. The existing seeded buildings clear this lot.

A 55.2 m trace of foot traffic links the curtain side of the lot to nearby stair landings. A 4.1 m branch reaches through the doorway and another 19.2 m branch runs up to the Sacred Way. These are inferred connections. The main track is 1.38 m wide, the link to the road 1.5 m and the smaller branches 1.08 m. The [1991 report](https://chronique.efa.gr/?id=16551&r=report) places a drain beside the gate. The [1995 excavation](https://chronique.efa.gr/?id=13886&r=report) raises the possibility that parts of Y reached the curtain. The model marks only wear on the ground and leaves the drain and any continuous through-street past Y unresolved.

## Registration and the river

The [ToposText site point](https://topostext.org/place/380237BBlZ) at 37.978030° N, 23.718300° E converts to approximately (−738.08, −724.80) in the project's east and south axes. It falls **about 5.5 m outside the simulated curtain**, although the ancient house stood inside. The model origin (−730.078, −703.217) lies 8.00 m east and 21.59 m south of that point. These two points serve different purposes. Neither identifies an excavated corner. The western flank runs parallel to the curtain, and the entrance faces northeast.

[Ficuciello 2008, pp. 129–132, §58 and fig. 25a–b](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=131) places the early Sacred Way **south of the Eridanos**, with a subsidiary channel farther south. The figure brackets 406 between a phase ending around 420 and another dated 394. Repairs around 420 could have affected the channel and road. Note 709 records disagreement over the first channel date. The [gazetteer control for the Sacred Gate](https://topostext.org/place/380237FSac) projects to (−715.23, −728.13). The scene places the gateway 10.5 m away at (−725, −732). The revised [gate reach](../src/city/sacred-reach.js) uses a local frame along the wall toward Dipylon and inward along the gate axis. At the wall the stream centre passes 17.75 m toward Dipylon from the road centre. This fitted separation keeps the road and river in separate openings, with Z2 on the same bank as the Sacred Way. Channel bends and widths are interpretive. The secondary spill channel has no independent registration here.

The [1992 excavation report](https://chronique.efa.gr/?id=16391&r=report) discusses a ford and possible pedestrian crossing in timber. [Stroszeck, p. 53, fig. 3](https://www.dainst.org/fileadmin/Media/Publikationen__PDFs_/DAI_Athen_AtheNea_2014.pdf#page=53) documents a stone bridge towards Dipylon. Ficuciello describes a fourth-century ramp towards the Dromos. None establishes a bridge on the principal carriageway in 406. The revised road enters the city on dry ground. The farther upstream North Ring crossing remains a separate fitted connection.

## Next steps for a measured reconstruction

1. Obtain U. Knigge, *Der Bau Z*, Kerameikos XVII (2005), Beilage 4 and pp. 28–48, 146–167. The stratigraphic publication cites the foldout. The material available here did not include that scaled drawing.
2. Register the curtain, towers, channel, drain and building together against surveyed points. Keep a residual for each point and compare both sides of the 420 repairs.
3. Trace Z2 separately from reused foundations and later wall lines. Replace the provisional room fronts and roof spans, then check the court level against the published sections.
4. Run `node --test test/kerameikos-z.test.mjs test/kerameikos-courts.test.mjs`. These tests cover the live city build, material assignment, street and river clearance, sightlines and walking access. They verify scene behaviour only.

## Registration checks for review

At the curtain the fitted stream centre is at (−712.71, −744.81). The simulated water level there is 47.08 m in scene height, above the modeled bed at 46.29 m. The open channel slopes west through the aperture. Sampling only the Sacred Reach (SACRED_REACH) centreline against the fitted 7.5 m carriageway leaves about 5.82 m at its narrowest point after allowing 2.5 m to the water edge and 0.90 m for the embankment. On the longer approach extending upstream to X −470 the margin falls to 0.98 m near (−476, −559.5). The end of the footpath from Z2 meets the roadway 2.87 m off its axis. These figures describe scene geometry. The late-fifth-century channel section, flood extent and discharge remain unknown.

The [gate tests](../test/kerameikos-courts.test.mjs) check the actual open channel mesh, curtains, collision returns and both carriage passages. The [house tests](../test/kerameikos-z.test.mjs) sample the channel through the gate, the worn approaches, the timber lintel, each fitted obstruction and the clear court. The [crossing tests](../test/eridanos-footbridge.test.mjs) cover the other urban crossings. A static walking capsule excludes moving traffic and seasonal surface dressing. Independent visual review in motion remains necessary.

The [dated moving inspection](coordination/GATE-WALK.md) records both gate lanes, the dry road, collector bend and pinch, the wet aperture and a return through the Z2 entrance. It separates controller results, traffic and live observations.
