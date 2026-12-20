# Reconstructing the streets and houses of Athens in summer 406 BCE

Open [Reconstruction.html](Reconstruction.html) locally. Search by place, feature, publication or assignee. **Block**, **C + D** and **Z2** zoom to the seven fitted houses. Selecting a doorway or house connects the scene to the excavation record. **Inferred paths** shows proposed foot traffic. **Access gaps** ranks 50 m squares by unresolved plots. The **Architectural drawings** filter brings up twenty studies. In the game, press **N** and choose **Areopagus houses**, **Houses C & D** or **Z2 courtyard**.

**The atlas distinguishes a find, its proposed date and its interpretation in the model.** A measured room can belong to a poorly located block. A well-located building can have many incompatible phases. The local map and drawings show different kinds of evidence. The atlas has no automatic geocoder for an address in an excavation report.

Start with the [historical bible](HISTORICAL_BIBLE.md). Press **N → Research atlas** for in-world guidance. Choose **Daily life** and select a plot to inspect its use, access and nearest services. The **Location evidence** filter separates published localities, plan fits, hypotheses and records still awaiting a position.

## Inventory after phase review

| Register | Records | Houses | Blocks | Workshops | Streets | Water | Contexts | Compatible | Uncertain | Excluded |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Agora and Areopagus](../data/archaeology/agora.json) | 72 | 19 | 13 | 7 | 18 | 9 | 6 | 48 | 17 | 7 |
| [Museum excavations, Kerameikos and outer districts](../data/archaeology/east.json) | 68 | 14 | 9 | 10 | 17 | 5 | 13 | 25 | 31 | 12 |
| [Western Hills](../data/archaeology/hills.json) | 56 | 13 | 11 | 4 | 15 | 6 | 7 | 12 | 28 | 16 |
| [Road catalogue and associated phases](../data/archaeology/roads.json) | 100 | 0 | 0 | 0 | 100 | 0 | 0 | 30 | 63 | 7 |
| **Total** | **296** | **46** | **33** | **21** | **150** | **20** | **26** | **115** | **139** | **42** |

The registers contain 80 source entries, some repeated across districts. Each record includes a place description, source locator, evidence and limitations. These are research records. A house can have several phases, four houses share a block record, and two sources can describe the same street. Do not sum them to count unique buildings. The inventory remains open, particularly for rescue excavations in modern urban parcels.

Of the 46 house records, **18** currently support study as possible homes in the chosen year. The original seven detailed 3D hypotheses are now complemented by [excavated fragments and restored ranges](AGORA_QUARTERS.md). Nine others in and around the Agora have drawings of defensible portions, ranging from a single section to a room group. The two museum studies distinguish House Θ's walls and burial from House Κ's deposit. A drawing alone leaves the location and construction tasks open. A foundation offering does not establish the walls of a house.

## How much of the map is known?

[Street evidence and source plans](ROAD_EVIDENCE.md) covers Ficuciello's 97 numbered routes and proposals, the wall and gate surveys, and excavation plans. [Map registration](../tools/map-registration.mjs) fits two Agora plans independently to selected scene landmarks. Held-out points have RMS differences of 5.53 m and 5.15 m. The relative offset at South Stoa I is 2.62 m in one solution and 3.79 m in the other, with the east component changing sign. That uncertainty exceeds the half-width of a house lane. Keep local street-to-house relationships explicit.

World X runs east, Z south, in metres. You can reproduce any fitted location from the control points in the linked source files. The working plan has **17 inherited roads and 13 new alignments**. The latter span about 2.48 km in plan. Precise bends, widths outside observed sections and joins between distant exposures remain estimates. The 5.15 km model wall falls about 1.25 km short of the published circuit estimate. Registration of the wall, stream channels and gates is still an open problem.

| Scene segment | Basis and placement rule | Limit |
| --- | --- | --- |
| South Road, west return, east and west lanes | [Thompson 1959, pp. 98–102, pls. 16–17](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=9) and [Thompson 1968, pp. 44–46, 56–58](https://www.ascsa.edu.gr/uploads/media/hesperia/147537.pdf#page=11). Follow the long axis of South Stoa I, 13 m uphill of its modeled centre, with a 6 m street and 3 m lanes. Carry foot traffic around the west end. | Only part of the reported street length is modeled. Avoid the later stair through the stoa. The west opening remains too wide in the nominal building envelopes. |
| North foot connector and aqueduct road | Compare [85–87] in the road register. The transverse lanes currently meet the eastern tail of Melite Terrace Street. The western approach joins that terrace. A separate street heads east from the Panathenaic crossing north of the Eleusinion. | The terrace is a stand-in for the Apollodorou corridor. The approach alone cannot represent the ancient street. A continuous eastern destination is unproved. |
| Areopagus Street, Kollytos valley, Koile approach and southern traverse | Use the boundary near the southwest side of the Agora, the junction at (−525, −35), then the fork at (−353, 98) in [district-streets.js](../src/city/district-streets.js). Compare [42], [41], [38] and [27]. | Short rock cuttings and worn surfaces give local direction. The approaches do not establish the full length, sequence of junctions or a continuous drainage system. |
| Pass and southern fork | The fork also carries two provisional connectors toward the Acropolis gap and southern city. | [89] rests on topography. [36] combines exposures of uncertain continuity. Both remain dating tasks even with paths in the model. |
| Piraeus Street and industrial bend | [Young 1951, pp. 149–166](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=15), [49] and [47]. Follow [the fitted approach](../src/city/peiraic-street.js) from the Peiraic Gate to the workshop crossing. The existing Marble Workers alignment feeds C and D. | No assumed fourth-century bridge. The western tail of Marble Workers remains conjectural. |

### From a road to a door

The seeded layout yields **5,045** placements after clearing street corridors and reserving the fitted plots. The procedural buildings remain interpretations. Reservations are evaluated at the final building orientation, including margins for projecting foundations and stairs. Parcel proposals keep their seed order. The map, surface wear, collision, tree exclusions and patrol tools share the revised layout.

[Pedestrian routing](../pipeline/residential-paths.mjs) works from street edges over walkable ground with grade and obstruction checks. Of 4,891 eligible plots, 3,836 connect to the front, 475 to the rear and 180 to a side. Of 400 remaining gaps, 71 have no usable landing and 329 have accessible ground isolated from the network. See the [clearance audit](RESIDENTIAL_ACCESS.md) and [daily life model](DAILY_LIFE.md). Crowds, animals and temporary props need separate review.

The 5,304 wear traces include 1,676 shared paths. [Five fitted stairs](coordination/LANE-PROBE.md) connect three more homes in the inner Kerameikos, Melite and Kollytos. The [earlier facing pairs](coordination/FACING-APRONS.md) serve two other plots. At [Kollytos 8190](coordination/KOLLYTOS-COURT.md) the private walk continues through a screened rear entrance. [Six more exterior approaches](coordination/SIX-ENTRANCES.md) serve three workshops and three homes. The atlas links these ten inferred entrances to their own studies. A route to a workshop shows proximity. Public access and employment are unknown. Another 71 landings touch routes directly. These are hypotheses about access. The report in `out/reconstruction/residential-paths.json` ranks isolated groups. The [walk test](coordination/PATH-WALK.md) records the narrow passage that connected 28 more plots, including the former 25-plot cluster near (−867, −191). Check misplaced plots and steep stair aprons before cutting through any footprint.

## Building studies

[Domestic materials](DOMESTIC_MATERIALS.md) compares excavated sections, clay floors, stone wall bases, mudbrick, finishes, roof and door evidence with the model. [Summer planting](URBAN_FLORA.md) documents grass, sheltered wall growth, capers and riparian shrubs, along with the limitations of broader tree models. The images here use Blender to examine the actual site meshes against the scene terrain in isolation. They omit city context, game shaders and later rendering effects.

### The four-house block below the Areopagus

![Four modeled houses with individual courts and the north–south party wall](visual-review/houses/areopagus.jpg)

[Thompson’s restored plate 17](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=23) is the starting point. The [block builder](../src/city/areopagus-block.js) uses the modeled stoa's bearing and places the northwest corner 21 m west and 17 m uphill in that frame. The two eastern units measure 11 × 11.10 m and 11 × 11.90 m. The fitted core is 22 × 23 m, shorter than the reported group of about 22 × 25 m. It omits the uncertain southern annexes. The halves share one spine. The lanes pass 1.5 m from each side wall. The western subdivision, precise corners, door cuts and individual courts are less secure.

One support west of the northeast court is retained. Five modeled jars indicate the settings in the southwest store. Two cooking grills are in the next room north. Nine loomweights represent a west street room find. Their arrangement, vessel profiles and state of use are conjectural. The extent and selection of cobbling, plaster, stairs, eave heights and roof falls are choices for the model. The walls and court slab step with the slope. All four street doors are closed. Terrain clearance has been checked through the open courts. The enclosed rooms are unsuitable for interior navigation.

### Industrial district

![Houses C and D, showing the common boundary, two courtyards and separate access flights](visual-review/houses/industrial.jpg)

[Houses C and D](INDUSTRIAL_HOUSES.md) retain the first-period arrangement described in Young's upper plan. The measured walls, room links, doors, drains and floor differences are distinct from the inferred grade adjustments. Rooms C3 and C9 run too deep in this fit. Parts of the closed uphill rooms meet the terrain. Inspect the three thresholds from the Marble Workers bend. Recheck the missing drain outlet and the tall reconstructed stair flights before opening rooms.

### Sacred Gate

![Kerameikos Z2 with the entrance and open court](visual-review/houses/kerameikos.jpg)

[Building Z2](KERAMEIKOS_Z.md) has an accessible court and closed rooms. Its one-court phase is a better fit for 406 than the later rebuilding. The fitted origin now lies 8.00 m east and 21.59 m south of the published locality. The earlier offset of 28.8 m south belonged to a superseded layout with the banks reversed. The Sacred Way now enters on the southwest bank of the Eridanos. A dry footpath connects the road with the court. Precise walls await the scaled phase plan and joint registration with the channel and curtain.

## Managing the reconstruction

The [catalogue manager](../tools/reconstruct.mjs) generates tasks from the four registers. The [journal](../data/archaeology/work.json) records assignments, completion notes and project files. A completed build records an implementation of the stated hypothesis. The separate **review** stage remains open until another assignee checks the publication, walks the site and records the result. The atlas is an offline snapshot.

| Command after `npm run reconstruct --` | Result |
| --- | --- |
| `check` or `status` | Validate sources, periods, dependencies, signed-off files and assignments. Check also reports stale evidence as a failure. |
| `next house`, `list blocked`, `show agora-industrial-c` | Find available work, inspect blocked work, or read one record, citations and prerequisites. |
| `batch OWNER1 OWNER2` or `assign OWNER1 OWNER2` | Preview parallel jobs or claim all of them together. Use any number of distinct names. The scheduler prefers stale work, review and work already underway, choosing one available job per area. It returns briefs and source locators. It does not launch agents. |
| `claim ID/STAGE OWNER` | Reserve a ready task. Use the actual record ID, stage and owner name. |
| `block ID/STAGE OWNER "reason"` or `release ID/STAGE OWNER` | Document a missing plan or other impediment, or return an assignment to the queue. |
| `done ID/STAGE OWNER relative/path "what was checked and what remains uncertain"` | Record a file and note. The file must exist in the repository. |
| `json` or `atlas` | Export the live board or rebuild the offline browser. |

A compatible record goes through location, plan, build and review. Contexts stop at plan. Uncertain dates receive only a dating task. Excluded phases stay searchable without construction tasks. Complete a dating note before reclassifying the record. A change in a source, record or upstream dependency flags affected prior work for reassessment. Changing a mesh by itself does not trigger that check. Update the plan notes and review the changed result. The journal uses an exclusive lock during writes. Use one checkout for concurrent contributors.

Work from a registered road through the adjoining block to the individual properties. Preserve distinctions between in-situ edges, published restorations and original inference. Record datum, orientation, surviving limits and check points. Treat a new road, altered slope or removed building as a change to the whole local block. Rebuild access before reviewing wear or planting.

```sh
node tools/map-registration.mjs
node pipeline/residential-paths.mjs
npm run reconstruct -- check
npm run reconstruct -- atlas
node --test --test-concurrency=4 test/*.test.mjs
npm run bake:gi -- --region=city
node tools/house-studies.mjs
```

The last command expects Blender on the path or its executable in `BLENDER`. The path audit and studies use the same terrain assets as the game. Automated tests check scene geometry, period handling and collision. They cannot establish an ancient coordinate, confirm the date of a repair or substitute for a visual walk.
