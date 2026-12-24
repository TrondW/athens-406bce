# Summer ground cover in Athens, 406 BCE

The scene uses the late summer sun in `src/geo/ephemeris.js`. There is no surviving inventory of weeds, garden trees or watered plots for that month. The distribution below is a reconstruction. Plant density, flower numbers and the coordinates of individual roots are artistic decisions. The most defensible places for strong greens are stream margins, beneath trees and in sheltered pockets against walls. Exposed stubble and worn routes remain dry.

**Changed on 23 December 2026.** Turf and grass now follow one chart of shade, water, precincts and untrodden plots, [green-ground.js](../src/world/green-ground.js). Where this document says that exposed grass stays dry, the chart overrules it. Evidence and limits: [GARDEN_DRYNESS.md](GARDEN_DRYNESS.md).

## Evidence and decisions

| Setting | Evidence | What appears in the scene |
| --- | --- | --- |
| Ilissos outside the gates | [Plato, *Phaedrus* 229a–230c](https://classics.mit.edu/Plato/phaedrus.html) places grass, a plane and a flowering *agnos* by the water in summer. This fourth-century literary scene gives an association of plants. It cannot locate a particular tree in 406. | Broken groups of flowering chaste trees and greener grass along both banks. Leave space at the crossing and on the approach to Agrai. The walk and its exact location remain uncertain. |
| Agora and Academy | [Plutarch, *Cimon* 13.8](https://penelope.uchicago.edu/Thayer/e/roman/texts/plutarch/lives/cimon%2A.html) credits Cimon with planes in the Agora and water and shade at the Academy. Plutarch wrote centuries later. | Preserve local shade trees. The account offers no basis for a grid of trees on residential streets. |
| Hephaisteion | [ASCSA, *Garden Lore of Ancient Athens*, figs. 9, 11–13](https://agathe.gr/file?field=PDF&id=Agora%3APublication%3AAgora+Picture+Book+8&path=%2FAgora%2FPDFs%2FPicture+Books%2FAgora+Picture+Book+8.pdf#page=11) describes pits, pots and coin evidence suggesting a first planting in the early third century BCE. The overview plan also contains structures of several periods. | Keep the later formal planting out of the historical layer. Do not copy the composite plan as a fifth-century planting survey. |
| Within the walls | [Maureen Carroll-Spillecke, “The Gardens of Greece from Homeric to Roman Times”, p. 86 and figs. 9–10](https://www.researchgate.net/profile/Maureen-Carroll-2/publication/261692874_The_Gardens_of_Greece_from_Homeric_to_Roman_Times/links/56c5fa5c08ae0d3b1b5fb3be/The-Gardens-of-Greece-from-Homeric-to-Roman-Times.pdf#page=3) discusses the limited space for private gardens in dense urban plots and the distribution of gardens and sanctuaries. | Low herbs and uneven grass colonies occupy sheltered wall feet and the margins of unbuilt ground. Open plots with olives represent a relatively green interpretation. A gap between reconstructed houses is weak evidence for a garden. |
| Sunny, disturbed ground | [The regional archaeobotanical review for Clazomenae](https://link.springer.com/article/10.1007/s00334-026-01088-5) cites Theophrastus, *Enquiry into Plants* 6.5.2, and caper seeds from Samos and Corinth. The Corinthian specimen was in Classical fill. Neither find establishes an Athenian address or household use. | Some exposed gaps receive caper bushes. The African [*Gazania*](https://powo.science.kew.org/taxon/331621-2) flower scan has been retired from scene placement. |

## Botanical models

The [Hellenic Botanical Society](https://www.hbs.gr/en/pom/2018-09-vitex-agnus-castus-l) documents *Vitex agnus-castus* on seasonal streams, flowering from July to September. [Oregon State’s botanical description](https://landscapeplants.oregonstate.edu/plants/vitex-agnus-castus) helps resolve the leaf shape. Opposite pairs of leaves have five narrow leaflets apiece. Lilac spikes rise above the foliage. The renderer reuses the same model at the ford and in the more distant groups.

[Rhizopoulou et al., 2006, §§2.1 and 3.1](https://doi.org/10.1016/j.jaridenv.2005.12.009) observed summer *Capparis spinosa* in Athens. Their observations and [Flora Graeca plate in the ASCSA presentation, slide 38](https://www.ascsa.edu.gr/uploads/media/2016-05-19_Flora_Graeca_Maloupa.pdf#page=38) informed the rounded alternate leaves, buds, four pale petals, violet filaments and long projecting style. Caper flowers open around dusk and lose their petals in the morning. The model uses solar direction to switch groups of blossoms in stages. The daytime view emphasizes foliage and buds. These modern observations guide form and timing only.

The [planted olives](../src/world/olive-stand.js) use original branching and paired leaf sprays. The legacy searsia and island identifiers retain their planting groups. See [the evidence for both habits](OLIVE_EVIDENCE.md) and [Athena’s tree](../src/world/sacred_olive.js). The plane crowns still use two broadleaf scans, and the cypress uses reshaped fir geometry. Their asset names and substitutions are recorded in `src/world/athens_flora.js`. They need botanical review at close range.

## Placement and review

- North is negative world Z. The planting routine uses wall orientation as a proxy for midday shade. It increases growth on sheltered sides and beneath tree crowns. It does not calculate irrigation or daily soil moisture.
- Street and house exclusions are evaluated against the current layout. Revising a lane can change many plants without changing the planting rules. Walkways, thresholds and steps take priority. Ground colour extends the effect of nearby growth at greater viewing distances.
- Inspect a shaded alley against a sun-facing wall, a vacant plot at morning and dusk, and the Ilissos crossing. Check for floating roots, blocked thresholds and a continuous band of greenery across the water.
- Run `node --test test/street-herbs.test.mjs test/tree-coverage.test.mjs test/ilissos-shore.test.mjs test/summer-meadow.test.mjs` to check the distribution, geometry, time response and ground contact.

### Door access through planted ground

[The current planting map](coordination/evidence/planting-verges-ee7d6d60.svg) shows the revised Peripatos approaches and four places where a root centre fell on the path. [The earlier map](coordination/evidence/planting-access.svg) preserves three former trunk contacts on the superseded plan `9cdc8373519c6304`, with 8,930 cylinders (`9033dd5b0fd89312`).

The [walk review](coordination/PATH-WALK.md) checked 5,292 approaches and 71 direct landings. After the Peripatos change one more olive fit the planting plan. The current SHA-256 prefixes are `ee7d6d6075a2a6dc` for the route file and `431d8d7f346d46b5` for the JSON array of 8,931 tree cylinders. The arrangement includes 5,983 olives, 952 cypresses, 1,257 broadleaf trees and 739 pines. The broadleaf count groups plane and fig representations. The [combined walk test](../test/routed-walk.test.mjs) cleared all trunks and street fixtures at 666,524 samples with the 0.42 m walker. Eight samples needed at most 13.9 mm of correction against a house at a crowded southern turn.

The [independent review of residential paths](coordination/PATH-REVIEW.md) found 386 traces hitting a trunk at a 0.12 m sampling interval. On the 5,259-trace export with SHA-256 prefix `7558f100d52b0c4e`, a controlled replay of 9,065 cylinders reproduced those 386 hits. A continuous planar check found 387 traces within a 0.38 m walking radius and 504 with bark inside the worn strip. Trace 1161 grazed the trunk at (336.373, −497.310) between samples. The exact closest point (336.32215, −496.57261) returned a tree collision with just 0.378995 m of clearance. Counts refer to paths and can include several routes past one tree.

[House clearance](../src/world/house-clearance.js) indexes the actual residential segments and direct entrances in 16 m cells. The city planting pass reserves half the full worn width, including round ends, plus the maximum 0.62 m trunk radius. At a direct entrance the reserved walking radius is 0.42 m. Both initial and replacement roots must clear this footprint. Mature trees can move into suitable adjacent ground. Young olives without space are omitted. Grass and shrubs are assessed separately. The survey view uses its own road and wall reservations.

[Tree coverage](../test/tree-coverage.test.mjs) checks every exported trunk cylinder against every nearby segment after planting. The test uses the actual individual radii and a separate search by easting. It also reports counts by district, including the green-tinted grass clumps in the grove layer. These are generated instances. They cannot establish the prevalence of gardens, irrigation or particular species in 406 BCE.

| District | Trunks | Green grove grass clumps | Maquis cards |
| --- | ---: | ---: | ---: |
| Kollytos | 1,454 | 36,772 | 3,704 |
| Melite and Koile | 603 | 15,029 | 1,378 |
| Skambonidai | 526 | 13,536 | 1,117 |
| Inner Kerameikos | 326 | 7,459 | 783 |
| Industrial district | 293 | 8,176 | 752 |
| Kydathenaion | 679 | 17,743 | 1,635 |

Every worn strip stayed clear of trunks. The closest bark was 0.710 m from the centreline at trace 4686. Hills replayed traces 4180, 4643, 3038, 1072, 2977, 4245 and the four revised Peripatos approaches 2419, 2564, 2620 and 2669 both ways. The controller reached all targets in 250,309 simulated frames. Only 4245 had contacts, with 25 outward and 21 return frames at the house. The [motion run](coordination/PATH-WALK.md) used flora `50915e8e0390f5cf` before the ground cover change. The later root test confirmed the same route and trunk arrays. It did not repeat the full motion run.

### Plants on the worn surface

The [botany review](coordination/PLANTING-REVIEW.md) identified two gaps in the tests. First, a trunk check cannot detect a shrub or tuft in a path. The planting pass now tests four layers after all planting and transplanting, immediately before instancing. A projected root centre inside a worn strip, its rounded ends or a direct landing is omitted. Only the proposed spot is removed. Nearby plants retain their seeded positions and both distances of a shrub use the same list. This applies to the city with residential paths. It leaves the survey layer unchanged.

The [independent probe](coordination/evidence/planting-review.mjs) measured each proposed centre and then the final instance translations. The following counts cover all tints and all of Attica. The on-path column includes the subset within 0.42 m of the route axis.

| Layer | Proposed | On path | Within 0.42 m | Retained | Closest rejected example X, Z in metres |
| --- | ---: | ---: | ---: | ---: | --- |
| Grove grass | 191,788 | 10,931 | 7,144 | 180,857 | 2176 at −678.169, −272.331 |
| Maquis | 14,518 | 906 | 615 | 13,612 | 667 at −235.372, −653.837 |
| Lavender | 2,067 | 169 | 108 | 1,898 | 2513 at −127.198, −209.859 |
| Capers | 511 | 51 | 34 | 460 | 4257 at −755.239, 321.012 |
| Total | 208,884 | 12,057 | 7,901 | 196,827 | |

All retained centres in these layers cleared the wear. These are model positions, not a count of obstructed walks. Branches and leaves can overhang a path. Second, the caper bloom callback had displaced camera filtering outside WebGL. It now runs the existing camera selector before updating flower stages. The reviewer’s isolated callback check and the production camera test both confirmed selection. Neither test measures rendered movement.

The return used Node 25.1.0, [flora](../src/world/athens_flora.js) `2227d1537094e8ff`, [reserve](../src/world/house-clearance.js) `d3e669da4723f022` and [tests](../test/tree-coverage.test.mjs) `e3f355ecd79e0294`. All 15 tests passed. The [audit](coordination/evidence/planting-sweep.mjs) reads the roots before and after the filter in one scene build. To reproduce the figures use a fresh output directory.

```sh
out=$(mktemp -d)
ATHENS_TRUNK_LOG="$out/trunks.json" node --import ./docs/coordination/evidence/planting-sweep.mjs --test test/tree-coverage.test.mjs > "$out/sweep.log"
node docs/coordination/evidence/planting-verges.mjs "$out/trunks.json" "$out/sweep.log"
```

**Field evidence remains open.** Compare a shaded court, dry doorstep and lane, cultivated field, sanctuary and the Ilissos crossing at contrasting hours. Inspect blossoms at morning and dusk, wind, branch joins, wetness, roots and distance changes. Record the empty architecture walk and the inhabited return with traffic separately before accepting the visual result.

### Earlier export

The earlier 5,259-trace build left 8,929 trees across Attica, including all 276 primary trees. Replaying the trunk-only collision world at 0.12 m intervals or less produced zero hits in 661,250 samples, including 71 direct entrances. Every worn strip stayed clear. The minimum distance from centreline to bark was 0.71 m. The SHA-256 prefixes of `JSON.stringify(flora.userData.treeColliders)` were `db36b8f104aea838` with the city reserve bypassed and `2e03d00714a16797` with it active. The two-way replay on traces 4147, 4610, 3005 and 1072 included moving carts advanced by 0.075 s per sample. All 21,038 probes cleared the revised trunks and carts. A moving walk remains necessary to inspect branches, foliage, street furniture, carts and residents together.
