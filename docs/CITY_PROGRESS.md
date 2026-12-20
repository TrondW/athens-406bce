# Athens scene log

The [city sweep](CITY_PLAN.md) follows the ordered catalog in `tools/city-scenes.mjs`. The cursor advances after each stop. An unresolved motion, visual or historical review stays open for the return visit.

## Streets, homes and the Attic plain · December 17, 2026

The Attica rounds cover the walkable square from −3,800 to +3,800 metres on each axis. The street survey uses the player’s standing dimensions and the live ground and collision queries. It took 1,806,400 samples in 816 sectors, at intervals of 2 m in the central 2 km square, then 5 m and 10 m. Each sector supplies a clear camera position when one is available. The 09:00 atlas combines 816 sector views, 307 road views, a shop and 42 quarter turns around 14 difficult positions. It includes three views afloat and two wading. The 35 authored locations have a separate set of 163 daylight and 163 low-sun photographs at 1440 × 810. All surveys used WebGL 2 with people and animals off.

The newest road plan has 88,227 sampled cross sections. There are 24 abrupt gaps between the nearest free samples. Eight short detours connect those stretches. The validated paths total 21,180.47 m in 88,397 links on 17 roads. The probe found 1,614,167 clear positions including 10,428 water positions. Each road has at least one connected path under the survey rules. A route can pass this check while still feeling steep in play.

The Contour archive provides the reference for close views of masonry. Poros revisited all 1,166 views. Four rounds of retakes checked stairs, exposed terrace edges and seams between floors. Juniper returned to all 1,166 positions after planting. The importer checks every digest, direction, ground position and eye level. In the atlas choose **Gardens and wild plants** for 24 stops from the curbs of North Ring Street to the Long Walls, **Hewn stone** for an 18-stop route from the green door to the summit, **Field notes** for the wider landscape or **Four directions** for a turn in place. **Walk here** opens that location in the game.

### Gardens, roadsides and water

The planting pass adds 844 young olives in open plots within the walls. The earlier 8,164 trees keep their positions. Grasses, flowering mallows and low herbs gather beside stairs, beneath windows and around the edges of courtyards. The garden plots also carry lavender and Mediterranean scrub. A second planting on the same street may grow differently under a tree, on a sunny terrace or beside a worn path. Terrain color follows moisture and foot traffic. A moving 48 m contact map shades the soil at the roots of nearby clumps.

The Juniper pass found two problems with the 77,156 initial house plantings. A herb in a cultivated vineyard appeared to float above the worked earth, and a strip of tall grass narrowed the view through an alley. The planting plan now checks the distance between facing foundations and leaves the vineyard rows open. It keeps 63,060 residential plant groups in three batches. Ivy takes root in a small patch of soil and moss. Low scrub has tapering leaves connected to the woody shoots. Beach grass begins above the wet shingle.

The first ivy pass displaced an outdoor pottery shelf and drying cloth. The revised plan reserves all 1,215 work sites before fitting 3,087 climbers to the remaining supports. The grape canes follow the shade frames. The youngest olives leave the view toward the Acropolis clear from Mouseion. The road worker avoids the Dipylon fountain and drain. On the Ilissos and Eridanos, rushes and flowering herbs form irregular stands above the shingle. A separate channel mask keeps the green ground cover out of the riverbed. These placements are artistic choices for a summer landscape.

### Hand-cut stone and plaster

The builders fit walls, shutters, doors and their collision surfaces before shaping the exposed masonry. All 18 neighbourhood templates use a second set of close meshes. Foundations have deeper chips, the coping projects by slightly different amounts from stone to stone and each jamb has separate blocks. The stone courses wrap onto the returns. The finer residential stonework has smaller cuts. The monumental buildings retain their own profiles. Seven of the eight enterable fronts use the new treatment. The Choragos house retains the original faces that carry its five baked light fields.

The closest inspection points include the green door at s291, the sill at s131, the corner at s308, the underside of the gable at s115 and the raised rooms at s130. The gable, parapet and stacked walls now meet under one coat of lime. The WebGL material uses that continuous coat to mask wear on hidden edges. The nearby blocks preserve the original wall light coordinates. The renderer draws the simpler geometry again when an entire batch recedes.

The joints on the two sides of a flight are staggered. The smallest steps have a lower side wall. On high flights an exposed corner may lose stone on both sides of the coping. At the blue door at s136 the gravel now reaches the stair. A broad dark strip here had made several grounded flights appear to float. The revised soil edge narrows at both ends. On the Street of Marble Workers, the slopes of two triangles in a single bevel differed enough for only one half to catch sunlight. The two setbacks at each corner now keep their ratio down the wall. At s173 a quarter turn exposed solid panels of smoke against the sky. The WebGL woodsmoke now uses the height and drift of each puff, with fading edges.

### Repairs found through walking

The former Peripatos passed through the Odeion and two residential plots. The revised route bends around the hall and keeps the south stairs clear of houses. Eight sites stay open in the corrected layout. The northern path now rests on a graded shelf with a low stone edge. The Olympieion approach and the western gateway crossings follow the visible ground. The bench at Nikias and the herm at the Kollytos junction leave space to turn. Cart routes and grounded furniture use the revised surfaces.

The Itonian gate uses staggered joints with extra vertices at each measured change of grade. Moving the original vertices instead caused a 19 cm height mismatch. Both stairs now have tests across the stones and along five walking lines. The tread chart supplies the distance to the lip, riser and back edge for wear, dust and a different cut of stone on each course.

### Material and street detail

The house work pass includes outdoor workbenches and pottery shelves, shutters, drying cloth, patched limewash and shaded window recesses. All 601 oven domes now use fired clay, with a hollow arch and open flue. Fourteen stair footings needed deeper support. The other entry stairs keep their original ground contact. Stone beds and bevels continue around the sides. The market, sanctuary, theatre and workshop changes include shop stock, woven goods, tools, offerings, jar surfaces, the press and loom.

The two roads to Piraeus have different working areas for timber and the harvest. The barley shares a deterministic layout with the soil and distant field cover. The stems lean with the wind and settle into the soil as the detailed geometry recedes. The coast has a wet strandline, moving swash, shingle and driftwood. Deep water changes the camera height, footstep sounds and speed. The new craft, farm and domestic details are artistic interpretations.

### Playback

Sparse element buffers keep the source vertices while skipping hidden runs of stone, fittings and recesses. The renderer prepares the motion targets before movement. A fast turn that overruns twice in succession can now reach the existing two-thirds resolution sooner. The output and temporal history stay at full resolution. Static terrace batches now account for the actual width, height and depth of each platform when checking visibility. The new test checks camera and shadow visibility independently. The timing target for each leg remains at least 30 fps and a longest frame of at most 100 ms. The table includes successful and failed legs from successive runs. Fixed cameras and walking legs are assessed separately.

| Round | Approach or climb | Retreat or west entry | Turn or west exit | East entry | East exit |
|---|---:|---:|---:|---:|---:|
| Market, Cloth | 21.8 | 25.9 | 18.8 | — | — |
| Market, Loom | 31.9 | 30.5 | 26.7 | — | — |
| Parthenon, Portico | 26.6 | 35.2 | 49.8 | 39.5 | 45.5 |
| Market, Flax | 30.5 | 31.0 | 23.4 | — | — |
| Parthenon, Flutes | 24.9 | 43.0 | 41.7 | 41.5 | 43.8 |
| Market, Iris | 28.6 | 34.6 | 30.0 | — | — |

The table gives average fps at 1440 × 810. Cloth overlapped other test work. Loom ran separately. All eight movement legs in Loom and Portico completed without collisions or lost input. The Portico west entry reached 150.2 ms for one frame. In Flutes the climb hit 250.1 ms and the west entry 133.4 ms. The Iris turn met the target with a longest interval of 50.1 ms. The approach averaged 28.57 fps. No input or collision issues were recorded on the Iris walk. Static connectivity, continuous play and visual approval are separate tests. Narrow gaps, other headings, alternate weather and unvisited interiors remain outside the photographic sample.

### Checks and limits

The combined test run passed all 1,430 JavaScript and seven baker checks. The geometry circuit covered 35 stops, 163 cameras, eight doors and 5,273 houses. It reported no geometry issues or archive warnings. The independent visual review still withholds approval. Repeated residential surfaces, abrupt changes between gravel and soil, abrupt branch joints and uneven motion remain visible. The 09:00 atlas and comparison gallery retain these views for inspection.

## Shadow range, street detail and movement · December 17, 2026

The Olive passes used the quiet city with both population switches off. Each complete WebGL 2 survey covers 35 locations and 163 camera positions. The daylight views retain the catalogued hours. Their evening counterparts share 17:45. The recorded images have post-processing enabled at 1440 × 810. A survey records no performance samples.

The approach to Athena now tilts up as the walker comes nearer. The upper colonnade stays in frame on the approach. In the market film, the retreat ends closer to the flowers, so the front ribbon clears the bronze tripod. The filmed turn eases to a stop. The benchmark still uses the original full-speed turn and retreat.

The exterior pass adds distant directional shadows from the hills, houses and tree crowns, plus scattered herbs, workshop grit, worn ruts and loose verge material. Two overlaid planting patterns had produced parallel dotted lines in Melite. The later pass breaks those lines into groups near buildings and preserves the clear fork. On Mouseion Hill the shoulder of the Acropolis no longer carries three suspended crags. On the Ilissos, shorter ripples and a softer response to direct specular light reveal detail in the solar reflection. The camp now has bedding, an open kitchen, guy ropes and earth banked against the tent skirts.

The weaver’s loom carries unfinished work and the floor visibility map was regenerated under the changes. The South Stoa and the rooms behind the Ionic porch have varied bedding, serving pieces and local shading beneath the furnishings. The theatre has pinned curtains, a trestle, drum and pipes. These details are artistic interpretations. The scene histories retain their existing qualifications.

| Market walk at 17:45 | Approach | Retreat | Turn | Result |
| --- | ---: | ---: | ---: | --- |
| Attic Stride | 37.5 | 28.0 | 20.5 | Miss |
| Olive Stride | 32.3 | 35.6 | 30.7 | Pass |
| Olive Street | 31.8 | 23.8 | 28.6 | Miss |
| Olive Avenue | 30.9 | 35.8 | 33.9 | Pass |
| Olive Wreath | 37.5 | 40.7 | 41.3 | Pass |
| Olive Daphne | 19.7 | 42.7 | 38.2 | Miss |
| Olive Myrtle | 35.6 | 42.3 | 36.3 | Pass |

| Parthenon at 09:00 | West stair | West entry | West exit | East entry | East exit |
| --- | ---: | ---: | ---: | ---: | ---: |
| Attic Porch | 29.6 | 25.9 | 31.9 | 26.3 | 22.1 |
| Olive Porch | 34.3 | 30.7 | 32.1 | 31.4 | 26.9 |
| Olive Column | 26.9 | 29.6 | 33.4 | 34.8 | 25.1 |
| Olive Return | 27.6 | 32.3 | 32.0 | 28.5 | 33.4 |
| Olive Cache | 26.0 | 29.5 | 35.4 | 28.5 | 33.2 |
| Olive Summit | 25.3 | 32.0 | 38.8 | 25.6 | 35.1 |
| Olive Portico | 25.6 | 21.8 | 17.9 | 25.4 | 27.4 |
| Olive Shafts | 20.0 | 7.1 | 20.7 | 19.1 | 21.7 |
| Olive Temenos | 22.3 | 23.6 | 25.1 | 25.9 | 26.7 |
| Olive Naos | 29.2 | 22.2 | 21.5 | 4.3 | 12.3 |
| Olive Colonnade | 25.6 | 24.0 | 30.3 | 27.3 | 20.8 |
| Olive Stream | 33.2 | 33.7 | 28.5 | 31.2 | 21.8 |
| Olive Poros | 32.5 | 31.5 | 37.8 | 23.6 | 29.5 |
| Olive Architrave | 23.9 | 48.2 | 46.3 | 47.6 | 49.1 |
| Olive Marblehall | 22.1 | 44.8 | 48.3 | 43.2 | 43.3 |
| Olive Ridge | 23.2 | 49.1 | 46.4 | 31.4 | 29.6 |

Values are frames per second, with adaptive render resolution enabled during movement. These are successive development runs. The camera controls, hours and route are matched. Both the code and the machine load varied. No revised temple run passed all legs at a minimum of 30 fps with no frame over 100 ms. The Olive Summit ascent had a 533 ms stall and the east entry reached 601 ms. That east exit ran at 35.1 fps with a 66.7 ms peak. At the stationary east door, v014 ranged from 11.6 to 56.0 fps. Keep both the slower and faster results. Look for GPU or submission stalls separately from visibility errors. Zero recorded input losses or collisions on the timed routes do not settle motion quality.

Portico drew the opaque temple shell ahead of most other surfaces. Shafts also packed the visible columns at the front of each instance buffer, retaining the full light caster set for the shadow pass. That test included an 850 ms pause on the climb. The new packing is retained because it avoids a second submission of hidden columns on every shadow update. Restoring the ordinary material order for Temenos, we tried dropping internal dimensions to two thirds of native under sustained load. The climb used this smaller source on 229 of 239 frames and still fell below 23 fps. Both the special draw order and the smaller source were removed. The 79% motion setting remains. No single timing change establishes a cause for the stalls.

Olive Naos used the retained render settings and encountered the largest interruption. The east route stalled for 5,516.6 ms during entry. The renderer spent 5,476.8 ms submitting the city, including any driver waits. The reported texture count did not change. At this point the logger could not track linked WebGL programs or geometry allocations. Only 11.85 m of the inward route finished before the timed limit. The partial return covered 7.12 m. Retain the results for both legs as failures.

Olive Colonnade completed the full temple route. Only the west exit met both limits. The east exit had nine intervals above 100 ms, including a 950 ms pause with 936.4 ms inside the city draw. Olive Daphne reached the jar, returned and turned without a collision or lost input. The approach missed both limits at 19.7 fps with a 150 ms peak. The earlier passes illustrate how much timing can vary.

Olive Stream sent only the changed range of placement matrices and colours to the GPU. The climb passed but four other legs missed the timing limits, with a maximum gap of 550 ms on the east exit. The profiler now reads the WebGL program list and geometry count at frame boundaries. Earlier allocation logs cannot rule out a new WebGL program.

Olive Myrtle completed the market walk at 35.6 to 42.3 fps. No interval exceeded 50.1 ms. The updated counters detected four additional geometries and three textures on approach and two geometries during the turn. No new linked program appeared. The turn submitted a median of 3.11 million triangles with cached shadows, rising to 5.39 million when the sun map refreshed.

Olive Poros completed both temple routes. The climb and west entry passed. The west exit missed with one interval at 116.8 ms. East entry had six consecutive intervals over 100 ms and peaked at 416.6 ms, with a 387.4 ms city submission on a cached frame. East exit ran at 29.48 fps. Both newly observed linked programs appeared on the climb. None of the three failing legs had observable resource count changes. The timings include driver waits and cannot identify their cause.

When the entire lens is inside the Parthenon and misses the only opening, the primary view omits eight outdoor groups. Both the camera and the near plane must clear the masonry. Shadow refreshes and reflections retain the exterior. Architrave cut median cached east entry submissions from 276 draws and 1,967,817 triangles to 88 draws and 957,379 triangles. It passed west entry and both eastern legs, but the climb peaked at 166.1 ms and the west exit at 148.2 ms. Marblehall passed both western chamber legs and the east entry. Its climb peaked at 233.6 ms and east exit at 116.7 ms. Both walks reached the requested end positions with no lost input or recorded collisions.

Ridge checks low geometry against the minimum height of every intersected terrain cell. A large sphere previously let some long walls render through the summit. Median cached submissions during the climb were 298 draws and 2,201,824 triangles. The climb missed the average frame target despite an 85.1 ms peak. West entry and exit passed at 49.14 and 46.40 fps. East entry had two intervals above 100 ms, peaking at 134 ms. East exit had five, peaking at 150.6 ms. The route finished with no lost input or collisions. The median cached east entry draw used 923,284 triangles and 84 draw calls. The reduction in geometry is repeatable. Smooth motion is still unproven.

The civic pass added directional marks between the Agora stalls, contact under the Pnyx benches, shade in the colonnade and pottery on the south serving tables. In the unfinished temple yard, the front slabs already penetrated the fill by 25 mm. Their apparent separation in evening light prompted a tapered contact with shaded grit. High grilles, stone sills and a painted base enliven the blank face of the Old Bouleuterion. They are conjectural. The bread stand has scuffed earth, screened windows and worn stair edges. The rebuilt archive shades the two interior faces that could look sunlit through the grilles. Detailed secondary tree shadows now extend to 72 m. The distant crowns begin to blend in at 56 m and take over by 70 m, including in the elevated view. Door shadows respond to leaf rotation even in a quiet room. The team regrouped isolated leaf sprays in two tree species. Do not mark a site approved on the evidence of static captures and geometry alone.

The House of Nikias keeps its formal couches and rosette. The choragos has a rehearsal space with a costume rail and a single couch. The weaver has an open floor with a narrow lozenge border. The two contact maps for the rehearsal room reproduced on a second bake.

The Pnyx terrace now shares the hillside soil texture and normal map while keeping its own wear and contact shading. A new distant pine profile carries the canopy on visible forks. Cypresses now have broader lower branches and visible trunks. A worn trail passes the street bench and steps in Kydathenaion. In Tripods, the road edge has varied curb stones and clusters of sheltered fragments close to the stalls. The comparison viewer checks that all 36 before and after views match in position, direction, lens and time.

At the Agora pergola, five cone placeholders became bunches of grapes on branching stems. Twelve legs support the table and two independent benches at each of five sites. The nine frames and grape leaves now cast shadows. In Kerameikos, broken clods mark the bases of vine stakes. The field shader follows the planted rows, leaving pale paths between the banks and clear soil in the farmyard. The two targeted checks revisit six views in Kerameikos and six at the Academy in both lights. At the walls the exposed limestone has rounded edges and continuous shading across the UV seams.

In Kollytos and Pnyx a few windows have projecting cloth shades or folded textiles on a drying rail. Stone courses follow the scale of each terrace. On the sloping foundation at Kollytos v066 the first grain projection left dark diagonal stripes. The new projection follows the wall. Compacted tracks and pale dust at the edges use the existing landings and routes. At the pottery stall a smaller handled amphora and a covered jar flank the striped pot. Its canvas has a woven border. The theatre fires have individual moving tongues and the large storage jars have a second raised cordon. The olive’s central limb now shares the bole’s top ring and bark coordinates. These details are interpretive.

The light fields were regenerated for the city, summit and Tripods. The final city input contains 4,287,340 triangles including the revised council walls. The Tripods region and the separate Agora contact field reproduced their earlier bytes. The weaver’s mosaic was rebaked with the dressed loom. The production build passed 1,309 project tests, seven baker tests and the full geometry sweep across 35 locations, 163 cameras, eight doors and 5,281 houses. No visual approval was inferred from these results.

## Architecture and evening light · December 17, 2026

Two WebGL 2 surveys, Attic Scout and Attic Finish, visited all 35 locations with residents and live animals off. Each captured 163 views. The first review exposed plain stall cloth, flat fort walls and a boulder that lacked a cast shadow. The second shows the woven bands following each awning hem, separate limestone courses under the limewashed walls and contact below that rock. At the flower stall, the low sun revealed a fixed pattern along the edges of the olive shadow. Filtering in shadow texels removed it from the plaster and steps.

Attic Gold revisited 66 views at 17:45. All 229 Finish and Gold frames used the full 1440 × 810 source, with post-processing, no captured errors and no missing resources. The bright river reflection at v083 still loses some highlight detail. The long walls, exposed roads and outskirts remain sparse. The two bronze votives that share museum scans with residents now have separate request labels in review mode.

The surveys are visual records only. The separate Attic Stride market walk at 17:45 returned from the jar without advancing the story. The approach, retreat and turn averaged 37.5, 28.0 and 20.5 fps. Respectively 0 of 40, 25 of 28 and 13 of 15 frames used reduced internal resolution. The earlier fixed-size return measured 11.0 fps. Startup and stall times varied sharply, so the difference cannot be attributed entirely to resolution.

At 09:00, Attic Porch cleared the west stair, both doors and both return paths without collisions or input loss. The 7.59 m climb ran at 29.6 fps. West entry and exit measured 25.9 and 31.9 fps. East entry and exit measured 26.3 and 22.1 fps. The v011 and v014 stills measured 10.9 and 14.6 fps. Keep the motion review open. Check the summit through the columns and the street turn during the next pass. The unpopulated surveys say nothing about story-mode performance.

## Populated return visits · December 16, 2026

Iris Road and Iris Centre recorded 16 and 31 timed views. Neither produced console or resource errors. At 12 matching cameras the Road median rose from 31.1 fps in Myrtle Cast to 37.7 fps. At 20 matching cameras Centre rose from 20.3 to 30.1 fps. Nineteen of the 31 Centre views still missed a frame rate or hitch limit. Keep these routes separate from the eight architecture passes below.

At the loom, the renderer submitted zero character triangles inside the empty room, down from 992,213. The threshold fell from 1,087,589 to 108,926 and improved from 14.4 to 30.5 fps. The hillside steps and roadside camp now sit on their ground. The wagon in v070 shows both wheels resting on the road, lashings and loaded jars. Check the flat rear plank and streetside plaster on the next visit. At the garlands, v027 still submitted 4.68 million character triangles. Both legs of the copyist walk ran at 18.9 fps.

Iris Cart recorded 22 views at five populated sites. It waited 65.6 s for the moving cart, then measured v070 at 39.0 fps with an 83.4 ms peak. The wheel bottoms and road shadow are visible at close range. The olive press ran at 50.5 fps at the door and 45.5 fps inside, with a 117 ms peak inside. In the sacred approach v020, the dark marks on the column shafts largely disappeared. The loom room still submitted 155,400 character triangles on this pass and its threshold dropped to 22.6 fps. The eight garland views all missed the 30 fps limit. In total 13 of 22 missed at least one limit. The adjusted market roofs, ox motion and actor compaction landed after this load.

Anemone Cast shows the cloth covering the rail at v029 and the new soil below the drum at v082. The copyist walk reached 24.1 fps outbound and 24.9 fps returning. At the loom both views cleared 30 fps. Seven of the eight flower market views still fell below that limit.

Changes after that shoot include individually selected distant skins in large Agora groups, the wagon tailgate, street shadows, festival counter collisions, vessel contact on the four dining tables and a newly baked atelier floor. The new pitcher's outline required moving the tavern keeper back 45 mm and turning her to the customer. Check both her hand and Myrto's after the refit. In a replay of the v027 camera, 23 of 156 ordinary shoppers retained the close skin and 133 used the distant one. This saved 483,863 triangles in eight additional draws. Check the live view and turns for missing or changing faces before interpreting the savings as a speedup.

Juniper Crossing revisited six populated sites after the workshop bake. All 24 views rendered without console or resource errors. Seventeen missed the speed or hitch limit. The loom and tavern thresholds both ran at 26.3 fps. Inside, the separate weights, supported marble chips and clearance beside the tavern counter are visible. At Simon's shop all five speakers stand clear of the stairs and turn toward the group. At v027 submitted character triangles fell from 4,775,918 in Myrtle Cast to 2,930,695. The stall still ran at 17.0 fps. At v070 the wagon reached the trigger after 52.95 seconds. The rear gate now has three fitted planks, and both wheels meet the road at 29.5 fps.

The 29 views in Juniper Stone cover the Parthenon, theatre, Kerameikos and Ilissos after the summit bake. All matched the cameras in Anemone City. Median frame rate rose from 34.8 to 45.6 fps across those poses. Eight of 29 still missed a timing limit. At v014 the visible figure now has a small gilt bed where the feet meet the palm. Its form is an interpretation. The east chamber crossings each exceeded 100 ms at least once. Retain the comparison with the full circuit because isolated shots can run faster. At v059 the road surface is now continuous across the verge. Check the shallow water reflections from both banks in motion.

Juniper People covered 42 populated views at eight locations. The median was 23.9 fps. Thirty fell below 30 fps and 20 had a frame longer than 100 ms. The two groups overlap, leaving 31 views outside at least one limit. The 24 matching views against Anemone Cast moved from 22.1 to 22.3 fps. The median submitted geometry fell from 8.96 to 8.09 million triangles. All six theatre views still fell below 30 fps. The orchestra measured 25.0 fps and 6.59 million character triangles. The first conversation stalled and is documented in [the cast log](PEOPLE.md). There were no console or resource errors.

At the tavern, the isolated hand at the left edge of the frame has disappeared. Check the approach again at full speed. The inside view reached 37.5 fps but the threshold ran at 22.5 fps with a 267.5 ms peak.

The south stoa hides the Aiakeion from v038. Two extra cameras close to the stair found ivy hanging in front of the closed doors. Juniper Ivy repeats both Juniper Court angles. The doors and all of the steps are clear, with shorter trails of ivy under the stone coping. Five stalls now stand back from the enclosure and the nearest browsing groups have more space. The stair and side views still ran at 20.6 and 22.0 fps. These two cameras are supplementary and do not count toward the 163 views. The matched v010 view also shows a gradual transition from the distant sea into haze at the far edge of the scene.

Juniper Gates rechecked the walls, Dipylon, Kerameikos and Academy without people. The renderer now skips objects hidden behind intact sections of the city wall, using the actual faces on both sides of openings. All 24 cameras matched Anemone City. Median submitted geometry fell from 3.16 to 2.72 million triangles. Median frame rate rose from 45.4 to 47.5 fps. Six views missed at least one timing limit and no resource or console errors were recorded. The view through the gateway at v047 still ran at 27.0 fps. Recheck it while moving through the gate with the cart in view.

The extended collision tests exposed three overlaps at Simon's street and the Zeus precinct. The shop now has its own narrower retaining courses and a new position for the three baskets. At the summit the stoneworkers' drums and blocks stand 4.10 m farther west. The nearest point is over 1.4 m clear of the projecting stonework. All 35 focused tests passed, including 81 walking positions behind the precinct.

These changes follow the Juniper Ivy captures. The next visit should inspect the shop from the road, the Zeus court from the rear and both edges of the Aiakeion stair. The light tracer now uses the same four court profiles as the renderer and includes the workpieces and their timber supports. The summit field has 28,512 texels and 29,565 probes, and the city field has 53,900 texels and 36,450 probes. Both use 768 samples and five diffuse bounces.

## Street and indoor reviews · December 16, 2026

Eight city passes cover 35 locations, 163 frames and eight enterable buildings. Each includes one untimed hydria study. All use the people-free 1440 × 810 WebGL 2 route. A view can miss both timing thresholds. The last column counts it once. This table excludes moving legs and conversations.

| Pass | Median fps | Under 30 fps | Peak above 100 ms | Either limit missed |
| --- | ---: | ---: | ---: | ---: |
| Daybreak | 50.3 | 15 | 34 | 35 |
| Tamarisk | 50.6 | 9 | 27 | 27 |
| Cypress | 46.6 | 11 | 34 | 38 |
| Ochre | 44.4 | 24 | 50 | 52 |
| Laurel | 45.9 | 18 | 37 | 39 |
| Marjoram | 45.8 | 9 | 17 | 21 |
| Myrtle City | 46.7 | 11 | 21 | 28 |
| Anemone City | 43.6 | 18 | 39 | 43 |

The separate Anemone Summit repeat covered the Parthenon, garland stalls, sacred approach and Olympieion. All 28 camera and sun settings matched Anemone City. The median rose from 34.7 to 48.3 fps and the median submitted geometry fell from 4.86 to 4.37 million triangles. The east chamber v014 rose from 2.3 to 41.8 fps, the west stair v096 from 2.3 to 56.6 and the valley v082 from 27.0 to 31.7. These repeats do not replace any of the full circuit results. The west climb and outward east crossing still paused for 200 and 183 ms respectively.

Of the 28 still views, the flower stall had a 100.2 ms peak and the potter’s canopy v029 ran at 25.5 fps with a 267 ms peak. In v029 the Stoa of Zeus columns now use 81,500 triangles, down from 179,950. The closer trader retains the full shaft profiles. A lower triangle count did not resolve the slow frame at the potter’s stall.

Anemone City matched all 162 timed cameras in Myrtle City. All locations stayed visible, with no resource or console errors. Sixteen locations cleared the technical checks. The largest hitch occurred looking into the east chamber at v014. The longest frame took 1,716 ms. In v096 the median city submission alone took 397 ms, up from 17 ms on the earlier pass with almost the same triangle count. Other work ran on the same machine. Keep these measurements separate from the repeat visits. At v082 the worn drum and the sweep of fines across the gravel are visible against the distant Acropolis. The frame rate reached 27.0 fps.

The city loaded before the renderer learned to trim both ends of long indexed sectors. Replaying the 163 cameras against the walls, curbs, embankments and tripod strips lowered the total for those batches from 30,187,714 triangles to 19,995,434. The test used the terrain and camera frustum with no shadow refresh. It does not establish a 34% saving for the whole city. The original geometry remains available to the light, reflected view and walking queries.

Myrtle City recorded no loading or console errors. Sixteen locations cleared every technical check. All 162 timed cameras matched Marjoram. Of these, 119 cleared both passes, 15 recovered, 22 newly missed a limit, and six missed both visits. The 1.32 s Kerameikos interruption did not recur. The same gate view ran at 41.0 fps with a peak of 50 ms. At the city wall v044, the median submission took 18.6 ms but the slowest took 441 ms, despite almost the same triangle count as the earlier 54 fps pass.

Check the repeat failures at Theatre v005 and theatre, council v032, Hephaisteion v036, Melite v099 and Olympieion v082. The two visits at Olympieion stayed below 24 fps. All five temple crossing legs were collision free, with a 200 ms pause on the inward east crossing. All three market movements stayed above 33 fps and below 67 ms. The rebuilt Nike hand, hemp, rotating door grain, headboards, olive, wicker, household paths and fired clay finishes came after this city loaded. Revisit them in the game. No final visual approvals have been recorded.

Marjoram cleared the technical flags at 19 of 35 locations. None has passed the full visual review. The new paving raised or lowered the eye at 16 timed poses by 5.6–9.3 cm. At the 146 unchanged cameras the median was 45.93 fps in Laurel and 46.0 fps in Marjoram. Median triangle submissions fell from 4,636,338 to 4,409,765. The worst interruption at Kerameikos v049 lasted 1.32 s. Of that, city submission consumed 1,196 ms and preparation 109 ms. The shadow map was reused. Check that view again before attributing the delay to any one mesh.

Laurel has 13 locations without technical flags. All 162 timed cameras match Ochre. The median number of submitted triangles fell from 4.88 to 4.68 million. The same view could run smoothly on one circuit and stall for multiple frames on the next. Treat the differences as observations on a shared workstation. Record first use, sustained movement and repeats under light system load separately.

- **Summit and theatre** — The west and east chamber paths are clear, but the west climb and outward east crossing still stall. Check Athena’s shoulder locks, the north outcrop and the western approach at another solar angle. Historic precision of the figure remains open.
- **Market and rooms** — The corrected loom pattern, oven fuel and pottery wheel read from their approach and interior views. Contact fields cover the furnished floors and the central Agora. Check the drinking cups, lamp supports and sacks in motion. Verify the changing cast in a separate populated review.
- **Hills and gates** — Melite v062 no longer shows the stretched diagonal grain on the ochre house. Check the stone plinths separately. The repaired v069 terrace edge and the Sacred Way depth correction are visible in Laurel. Repeat the Olympieion, river and city wall stutters. Inspect the new riverbank ground cover at dusk.

Run `node tools/city-details.mjs myrtle-city attic-film` to compare twelve named views from the local archive. The tool checks the original JPEGs and only pairs equivalent camera and lighting records. Preserve round names when reviewing work that landed after Marjoram loaded. Every new lighting or motion change needs a fresh visit.

### Review after the seventh circuit

The last capture of the summit predates the local repair where two vessels had been cut from the small figure of Nike. Its pose and the four shoulder locks remain interpretations. The summit was rebaked at 768 samples with five diffuse bounces. The room contact fields now include the headboards in their corrected orientation. WebGL door grain follows each moving cedar plank. The optional WebGPU wood projector still needs the same moving-door check.

The new cart code fits both wheels to the paving and turns within the free space at route ends. Review the marble workers’ wagon in motion beside the houses on v070. Look for finger compression at Myrto’s left wrist, highlights down the flutes at v020, slivers in the cooking-pot handles, and contact where the long Itonian flight approaches the gate at v093. Revisit these details before assigning any visual score.

### Morning follow-up

Copper revisited eight locations at 09:15 without residents. Of 45 timed views, five fell under 30 fps and 16 missed one or both timing limits. The two slowest frames were the trader and Thaleia cameras facing the flower stall. Both were empty of people. In that light the bright joints on the north wall and the partly buried stairs at Agrai were easier to find. Retest those exact angles after the repairs. The [populated street study](PEOPLE.md) has its own timings.

The later contact bake sampled 704,384 points in the central market with 768 rays per point. It includes the updated amphora racks and the two forecourt altars. Rebuild room contacts after changing the gathered loom cords, and market contacts after moving the stalls or their stock. Recheck both in motion.

## Return circuit · December 15, 2026

The route now starts its next visual pass at **01 · Parthenon**. Check the east and west sculpture groups from below, including the light on their reflected poses. Walk both approaches past the new working stones. Continue down the street, through the rooms, then around the remaining districts in numerical order. Keep a failed check open on the next visit.

Every stop now has a Blender study and a game capture. Select Game or Blender in the gallery to change views. The same named angle is selected where it exists. The earlier capture button compares games only when resolution, renderer, eye, direction, field of view and sun time agree. A matched camera does not demonstrate that a scene is historically or visually complete. **Play city walk** cycles through the game views every five seconds. Press Escape to pause for inspection.

### Current circuit

- **01 and 18–19 · Summit** — Fitted outer and porch shafts to the top course, checked the Ionic bases, corrected the relief winding on reflected pediment casts and recomputed column visibility in Blender. Reworked the gate approaches and the Erechtheion levels. The interpretation of the lost Athena remains open.
- **14–17 · Market and south slope** — Fitted wreaths, ceramics, canvases and cart loads. Resurveyed all five theatre aisles and the Odeion. The Asclepieion now has views into the porch, water court and couch room. Compare the south cliff behind the seating against the surrounding slope.
- **20–23 · Agora** — Rerouted the processional street around the stoas. Separated the roofs of the council houses, kept the south entrance accessible and removed six generated house overlaps inside South Stoa I. Check the law tablets, the steps and the tight spaces between shops with people disabled.
- **24–27 · Streets and hills** — Reset the Poros Building on its long axis, fitted house thresholds in Melite, cleared four residential flights from the lane, and rebuilt the assembly slope and platform. Test the route to the Pnyx with the foreground cypresses in leaf.
- **28–31 · Gates and workshops** — Checked the wall footings, gate passages, pottery kiln, vineyard shoots and the Dromos. The named kiln and west gate captures had previously looked into nearby surfaces.
- **32–35 · Outer country** — Restored an unfinished Olympieion precinct, anchored the Ilissos steps, and fitted a conjectural timber crossing at Agrai. Check the dry river shoulders, the far edge of the basin and the passage between the Long Walls.

### WebGL 2 walkthroughs

The first seven people-free walks each include 160 captures at 1440 × 810. One is a still study, leaving 159 timed views. The peak-frame target is 100 ms. Blender, the baker and tests ran during parts of the first six walks. The Saffron circuit ran with the offline renderers idle. Use matching camera pairs and a quiet machine to investigate individual stalls before attributing a speed change to a renderer edit.

| Circuit | Median fps | Below 30 fps | Over 100 ms |
| --- | ---: | ---: | ---: |
| Terrain | 47.5 | 30 | 71 |
| Bedrock | 50.6 | 21 | 48 |
| Limestone | 46.1 | 45 | 71 |
| Attica | 47.1 | 33 | 53 |
| Marble | 48.5 | 33 | 59 |
| Cypress | 46.0 | 36 | 67 |
| Saffron | 52.6 | 2 | 15 |

Saffron had 16 distinct timed views outside limits. The east front and south peristyle fell below 30 fps. The longest single interval on the Tripods lane was 483 ms. All 160 views returned depth samples and none reported an obstruction or a page error. Of 159 timed views, 153 matched the Cypress cameras. Six changed framing or time of day.

After Saffron the route gained three eye-level details. The hearth sits inside the Agora enclosure, clear of the stele that cuts across the exterior view. The early Dipylon water supply has a low clay outlet and open drain. The materials and exact setting are interpretive. The Eridanos deck looks downstream across the planking. The two decks and the alignment of the channel are reconstructions. Preserve the older views when comparing the new circuit.

Marble includes depth measurements on all 160 views. None triggered the severe central obstruction rule. Visual review still caught the tree cutting into the base in v028, the altitude of the trader camera and the dark stripe inside Room II. The depth flag alone cannot validate composition or physical support.

The latest city irradiance bake used 5,277 house placements and the rebuilt civic geometry. The three fields together contain 122,156 lightmap texels and 112,215 probe locations. Each field uses 768 samples and five diffuse bounces. Some distant structures are simplified. Small movable objects still need local shadow checks. In the Blender archive the fourth Royal Stoa render was black, although it was a complete PNG. New receipts and gallery selection reject frames whose RGB channels contain only black and dither.

### Earlier details

- **01 · East chamber** — Compared the dry floor with a proposed shallow basin in two fixed-camera Cycles renders. The opt-in WebGL material reflects the room at grazing angles. WebGPU uses an indirect light probe. The interpretation of the cult figure remains open.
- **02 · Market** — Replaced the isolated still in the gallery with four views of the current street. Shared the timber, glaze and petal finishes with the lighting study. The phone lens had cropped the lip of the vessel. The projection test now checks every vertex against the view and the caption area.
- **03 · Copyist street** — Rebuilt the six street views with the same trestle and stall. Matched the wicker load to the slope of the deck on all ten handcarts. Lowered the handles 4 mm to clear the flat base of the basket.
- **04–05 · Street olive and Tripods** — Fitted the olive roots, resting goats, pottery, cut stems and tripod feet to the sloping street. Rebuilt the leaf canopy and added fallen leaves and stone chips. Reframed the wreath and moved the goat camera clear of the trunk. The Blender export now loads the neighbouring trees and the road beyond the bend.
- **06–08 · Choragos, Nikias and weaver** — Hung a folded mantle over the couch, separated the cloth shader from the wall hangings and rebuilt both looms with suspended weights, threads and dyed bands.
- **09–13 · Workshops and tavern** — Shaped the wet vessel and its trimmings. Replaced the solid tavern counter with pegged joinery around four covered jars. Seated the pin and scoop on the bakery board. Tucked the binding ends into seven olive-press mats. Roughened the faces of the stone blanks while keeping the bearing surfaces level.
- **15–18 · South slope to gateway** — Opened the timber stage house and cleared the five entrances to the seating. Replaced the Odeion lantern and wraparound portico with a continuous roof and southern porch. The second review found coincident porch and parapet faces, now joined at the corners. The Propylaia now has a five-opening cross-wall and six Ionic shafts to its west.
- **20–24 · Agora and Melite** — Moved the conjectural early Eponymous Heroes monument clear of the road. Reconstructed the Stoa of Zeus section, South Stoa I and the porches and chamber of the Hephaisteion. The default chamber is open. The older two-tier interpretation is selectable with `?hephaisteion=stevens`. A widening and patches of marble aggregate break up the road in Melite.
- **28–35 · Walls to the southern roads** — Added coursed masonry near the gates and stepped six burial enclosures into the slope. Removed the duplicated enclosures that crossed the Dromos. A continuous moulding replaces the generic dentils over the Ilissos frieze. Four boulders no longer intrude on the eastern roads.

The C++ bake ran at 768 samples and five diffuse bounces for all three regions. The theatre stage and Odeion use production geometry. City-scale receivers still rely on simplified envelopes for several other buildings. After the roof and drapery checks the city and summit fields were baked again. The Athena cast, gateway wings and ceiling, and Ilissos relief are still open historical findings.


## City circuit · December 15, 2026

The first complete offline circuit covered 35 stops and 160 camera definitions. We inspected 154 earlier city-only frames. The copyist street had no earlier city-only record. All six of its camera slots now work independently of dialogue. The Blender studies show geometry and lighting choices. They cannot establish new game performance.

- **01–05** · Corrected contact and proportion on the hydria, rebuilt the market light fields, seated the cart on the road, and widened the framing around the olive. The historical street uses compacted earth with separate wear at cart routes.
- **06–13** · Rendered the eight rooms in sequence. Revised the water jars, suspended warp weights, clay wheel, tavern marks, hopper mill, press and carving bench. The detailed light field includes all eight exterior shells.
- **14–23** · Removed iron-hooped storage barrels from the historical streets. Reframed the theatre court, east Odeion, cliff and bastion. The shrine chronology and the shape of several rooflines remain under review.
- **24–30** · Sampled the actual doorsteps before seating pots, wool baskets and stone work. Rebuilt the vineyard with individually grounded trunks and gave gate and curtain masonry local contact shading.
- **31–35** · Separated the Eridanos passage from the gateway. Replaced the late arch with a timber crossing and corrected the proportions and eaves of the Ilissos temple. Realigned the Mouseion view, separated the Peiraic and Koile routes, and checked both road edges and the centre against the gate towers, wall lines and houses. Inspect vegetation and distant road repetition on the return circuit.

The individual passages below retain the original capture history. For current issues use `npm run city:loop` and the per-location records, then repeat the full visible survey against the latest build.

## 01 · Parthenon — in progress

The [first scene in the plan](CITY_PLAN.md) is the Parthenon. Use `/?start=parthenon` for the playing view. The story still opens on Tripods. Keep the market work below as the next location.

**West Centre · 16 Dec 2026.** The default flight moved 4.31 m to the doorway axis. The optional early Chalkotheke keeps the side bay to clear its foundation. Both are reconstructions. Rebuilt stone visibility and summit lighting (768 samples, five bounces). All 11 cameras match Juniper Stone. The [west view](../out/city-review/parthenon/west-centre/v011.jpg) and [walk](../out/city-review/parthenon/west-centre/Walk-Audio.mp4) show a straight passage through both rows. The separate WebGL 2 climb rose 7.59 m at 60 fps, peaking at 17.7 ms. All five legs cleared collision and input checks. This architecture pass excludes citizens and does not close the visual or historical review.

- **Portico** captured the existing eleven shots. A 24-step limit left a ledge under the western approach. The standing camera at the west end showed a floating brazier. The old collision proxy used a regular grid and ignored the inner rows.
- **Courses** brought the steps down to grade. The new platform follows the terrain. The gate now checks the ascent with real player movement in addition to the stills. Earlier still-only rounds predate that check.
- **Sill** revealed the Chalkotheke footing on the axis. The character dropped before climbing and stood 5.08 m higher at the end. The revised walking line uses the open bay beside the treasury. Both registered buildings retain their positions. The current flight has 35 courses including the ones buried at the toe. Its 18 cm rise and 39 cm tread fit the slope.
- **Marble** brought Blender visibility back into the live stone. The new profile covers the floor landings, terrace edges, treads and both banks of shafts. The climb gained 7.73 m with no contact but the walk ended against a wall.
- **Lintel** added twelve paired compositions to the 92 panels, using compact reductions of six character meshes. A diagonal between the outer and inner colonnades reached the doorway. The footage exposed the through-view into the other chamber and flicker where two floor surfaces coincided.
- **Naos** separated the chambers and added four Ionic supports in the west and two tiers of 21 columns in the east. The three measured walks averaged 33.2, 31.4 and 39.0 fps with no collision or shader allocations. The first repeat included a 1.97 s pause on approach. The separate afternoon recording exposed an overly dark west room.
- **Lamps** added bronze stands, warm light and coffers. Across the eleven legacy shots the frame rates ranged from 35.2 to 42.5 fps. The slowest frame of the climb was 133.4 ms. The camera still submitted the theatre audience from above the slope.

- **Ridge** checked lines of sight to the theatre with the terrain and tier geometry. All 11 fixed views met the timing criteria at 34.5–46.1 fps. Submitted crowd counts did not change in those views, so the difference cannot be attributed to the sightline test. The 37.64 m approach rose 7.73 m and averaged 35.0 fps with 33 footstep events. One frame took 116.6 ms, with p95 at 50.1 ms. The first frame arrived after 39.1 s. The movie reached the doors. The actual room beyond them still had a solid collision box.
- **Interior visit** replaced the box with two portals, four angled leaves, individual column and furnishing collisions, and a separating wall. Tests sample the centreline and both sides through both openings. A recessed stone backing now covers bright cracks in the west flight and platform. The lamp wall uses offset courses and a dedicatory wreath. The bronze chests have ring pulls. The timed route now measures movement into the west chamber and back out separately. The audio recording holds inside the room.

- **Pentelic** ran at 09:00 and twice at 15:15. All 33 views met the technical limits. The climbs averaged 34.2, 35.9 and 40.5 fps. Each visit went a further 12.8–12.9 m into the room and back to the porch, with no reported collisions, dropped input or program allocations. Peak frame time across all three walks was 50.8 ms. The recording revealed identical triangular flames and clipping rock scans in the paved court. Direct entry with the journal visible held the west front, with the marker pointing back to Damon.

- **Hearth** cut the decorative outcrops out of the paved court. The same view of the stele no longer shows rock breaking through the flagstones. The lamps now have a darker foot, separate wicks and independent motion. The west wall wreath and chest hardware are readable through the open doors. The evening climb measured 29.4 fps and entering the room averaged 29.5 fps. The first afternoon visit exceeded 100 ms on the stairs and at the door. All eleven frames and the full return walk passed on the final afternoon repeat. Keep the two misses in the review.
- **Stair inspection** showed black vertical risers in Cycles because the stone and core were flush. The core now ends 32 mm inside each riser. Collision tests sample the centres and edges of the walking line. A separate ray test checks the clearance of the backing on both flights. Repeated rendering from the reopened Blender file confirmed the correction. When the camera is behind the partition, the opposite room’s columns can now be skipped. The room also damps the outside ambience when the camera crosses the inner jamb.

- **Threshold** ran with Blender closed at 18:30 and twice at 15:15. The three climbs averaged 40.2, 38.7 and 38.6 fps. All visits completed the round trip without collision, lost input or program allocations. The afternoon visits both passed all eleven fixed views. The east column batches disappeared from the west approach and remained visible from the east. The final west approach submitted an estimated 12,240,782 triangles versus 12,500,678 at the same hour in Hearth. The difference in timing cannot be assigned to one change.
- **Still open** at 01. The first frame took 41.5 seconds. The evening paving and east elevation peaked at 100.8 and 115.2 ms respectively. Improve the procession poses, variation between the carved panels, contact in the lamplit chamber and motion coverage from the east door. Keep the current [three-way comparison and walkthrough](http://localhost:8080/out/parthenon/Parthenon.html) as the baseline. The last recording is a separate 20.19 s traversal, with a 49 ms difference between the track ends. The measured route ends back on the porch.
- Rebuild the review with `node tools/city-proof.mjs parthenon portico threshold-3 naos-1 pentelic-1 hearth-1 threshold-1` and `node tools/parthenon-review.mjs threshold-3 portico threshold-1`. The linked Blender source is `out/parthenon/Parthenon.blend`. Save edits to a separate copy before running the release command again.

### East sanctuary and roof

The [new studies](http://localhost:8080/out/parthenon/Parthenon.html#east) follow [the historical audit](SANCTUARY_EVIDENCE.md). The packed Blender file has 23 linked scenes. The new cameras are `victory`, `pandora` and `aisle`. The chamber has a higher ceiling, a wider pedestal with a narrative relief and a new bearing arm for Nike. The sculpture combines two SMK casts. The gable now meets the rake at all four corners and both ridge ends close against the cap tiles.

The summit bake covers 1,787,459 triangles at 768 paths per active texel and five diffuse bounces. A separate sky-return panorama supplies reflections on the sculpture. Doorway visibility now omits hidden shafts, sculpture and chests on eligible frames. Frame times still require a new foreground run. The archived `lion-east` and `stone-walk` videos predate these changes.

### Chamber floors and historical review

The [architectural record](ARCHITECTURE_AUDIT.md) explains the 406 BCE reconstruction. Each eastern tier now has 23 Doric supports. The first drums meet separate bearing stones along the two aisles and the return. The four western Ionic bases stand on bedding slabs. Compare the [two chambers and their column feet](http://localhost:8080/out/parthenon/Parthenon.html#bases). The original floor studies used the earlier statue. Their measurements remain archived below.

| Pass | Western climb | East entry and exit | Conditions |
| --- | ---: | ---: | --- |
| naosstone-1 | 29.8 fps | 25.6 / 24.5 fps | Morning. Cycles was rendering concurrently. |
| naosstone-2 | 38.9 fps | 27.7 / 36.4 fps | Afternoon with Cycles running. A frame on entry took 167 ms. |
| naosstone-3 | 37.1 fps | 34.4 / 36.2 fps | Afternoon after the render. West entry and exit averaged 41.3 and 43.1 fps. |

The last run measured 31.3–48 fps at the eleven still cameras. The five walking legs cleared the collision checks and the longest frame on those walks was 67 ms. Keep the slower runs in the record. The east video comes from an earlier morning pass (`stylobate`), before the latest precinct changes. The west video is from `naosstone-3`. People remain disabled in the architecture passes. The copyist route needs the characters, so its absence is deliberate.

Rebuild the illustrated records from the matching local captures with these commands.

```sh
node tools/city-proof.mjs parthenon portico naosstone-3 before-cast stylobate
node tools/parthenon-review.mjs naosstone-3 portico naosstone-1 stylobate
node tools/city-survey.mjs marblecity --name=latest tripods=perikles choragos-house-south=perikles house-of-nikias=perikles garlands=perikles theatre=perikles peripatos=perikles propylaea=perikles erechtheion=grille procession=perikles stoas=perikles council=perikles hephaistos=perikles melite=perikles kollytos=perikles dipylon=outerwall kerameikos=perikles olympieion=outerwall roads=perikles parthenon=naosstone-3 odeion=terraces pnyx=phaseone ilissos=outerwall walls=outerwall lyceum=outerwall
```

### First historical review across districts

The [illustrated audit](http://localhost:8080/out/city-review/Architecture-latest.html#parthenon/bearing) records 13 corrections, three interpretations and eight open questions across 12 locations. The other 23 locations still need historical review. The Parthenon remains open. The casting, sculptural repetition and pavement evidence still need work.

In [the southeast circuit comparison](http://localhost:8080/out/city-review/Architecture-latest.html#olympieion/v081/2), switch to the earlier model to see the wall crossing the sanctuary. Moving the wall cleared the platform and the path between the courses. Gate collision checks now sample the passage between each pair of towers. The position of the wall remains an interpretation.

The [combined survey](http://localhost:8080/out/city-review/Athens-latest.html) draws on several runs. All 154 frames across 34 sites were captured with people off and without recorded browser or resource errors. One camera is an untimed Blender match. Of 153 timed views, 32 missed at least one timing target. A wall view peaked at 683 ms and the Erechtheion porch at 1,033 ms. Of the 145 frames with earlier counterparts, 106 matched camera position, orientation, field of view and hour. The median on that subset rose from 23.9 to 42.5 fps. Changes to crowd visibility, geometry and system load all affect these figures.

### WebGL 2 and Cycles review

The [morning and afternoon review](http://localhost:8080/out/parthenon/Parthenon.html) pairs a western climb at 52.8 fps with a morning entry from the east at 50.3 fps. Both movies have audio and people remain off. The morning run averaged 55.1–60 fps at the eleven cameras. View v012 and the west entry peaked at 100.1 and 101.2 ms, just outside the limit. Keep this scene open.

In the [56-view survey](http://localhost:8080/out/city-review/Athens-marble-portable.html), six of 55 timed cameras missed a target. The Ilissos, Tripods and Erechtheion passed their timed views. The market and grove still had long frames.

The subsequent Cycles review covers the raised bearing stones, moulded bases, four sets of carved panels and the revised summit light field. The light bake includes 1,727,757 triangles and traces 768 paths at each of 28,512 texels and 29,565 directional probes. The nine sculpture models are reused. The [historical audit](ARCHITECTURE_AUDIT.md) records the uncertainties. Recheck the new panels in motion from the four corners. The two recordings above predate the floor finishes and narrative metopes.

```sh
node tools/city-survey.mjs rooms-02 --name=marble parthenon=lion-east market=olive-shore grove=olive-shore tripods=olive-shore ilissos=olive-shore --portable
node tools/parthenon-review.mjs lion-east pallas stone-walk lion-east stone-walk marble-portable
```

## 02 · Tripods flower market — queued for further refinement

- The initial Cycles comparison is in `out/market-light/final`. The wall and pavement are stand-ins. The game has its own light, weather, surrounding architecture and tone mapping.
- The first WebGPU pass (`before`) showed table leg tops breaking through the planks, a stack of rings in place of wicker, uniformly bright materials and weak contact at the jar. The three gameplay views measured 45.5, 46.6 and 54.0 fps over two seconds. The first study image was stale and is excluded.
- Reframed the study after a stale GPU capture and a camera intersection with Damon. Use `start` for the first valid baseline. It measured 59.0, 46.5 and 46.0 fps. Frame order in this log is arrival, look down, inspect. The fourth frame uses a still camera with no timing claim.
- `weave` removed the visible leg tops and replaced both stacks of rings with an indexed Blender mesh shared by two baskets. 55.0, 49.5 and 45.5 fps. The jar still floated above a smooth tabletop.
- `timber` added individual bevelled planks and pins, photographic wood surfaces and 256 × 100 ambient visibility samples from Blender. 54.1, 43.6 and 53.1 fps. The cast shadow was still missing.
- `sun` restored the near shadow by replacing a normalized depth bias equivalent to about 34 cm with a 12 mm bias on the street’s first cascade. 53.5, 42.6 and 51.1 fps. Check other locations for self-shadowing. The Cycles reference now uses the game’s solar direction.
- `lens` added a depth-aware inspection lens. The walking test moved 3.56 m in, opened the hydria and returned 3.19 m with the same story stage. 39.3 and 38.9 fps in motion. No reported resource failures.
- `garden` and `morning` added curved petals and stems, fallen petals, and pomegranates in three staggered layers. Afternoon static range 50–54 fps, morning 43–51 fps. The slowest walk averaged 34.9 fps with 50 ms p95. The shaded morning jar was too dark. The basket lining and poles looked flat.
- `out/market-light/canvas` tested the awning extension. The first geometry version used the wrong corner and an almost identical comparison exposed it. The corrected extension shades the back of the flowers, leaving the jar sunlit at 15:15.
- `reflect` at 09:00 introduced light transfer from sky, ground, plaster and timber. In the 310 × 230 crop at (376, 282) mean grayscale increased from 0.124 to 0.179, with standard deviation rising from 0.068 to 0.115. The calibrated awning also changed between these two runs.
- `awning` at 15:15 recorded one short return of only 1.17 m. Inspection and close succeeded. The first harness did not record collisions or dropped input, so the cause is unknown. This run failed the travel check.
- `fired` and `golden` revised the actual jar geometry, moved the UV seam to each side of the body, separated the unpainted back, corrected the height of the rear handle, and closed the basket bases. 41.0–54.0 fps and 40.5–52.0 fps respectively. Both walks covered over 3 m each way with no lost input or reported collisions. Five and four stone footstep events were issued respectively. These verify cue dispatch only.
- `trestle-1` through `trestle-4` combined wooden poles with the trestle material and added rope bindings. All 12 normal poses met the frame rate floor. The new turn test caught a 350 ms frame at 29.1 fps on the first pan. Two consecutive successful warm walks were insufficient to close the location.
- `lintel-1` through `lintel-3` moved an oil lamp out of the stair wall onto the cap with a contact shadow. A fresh run with no offline rendering confirmed a 450 ms first-turn stall. `sweep-1` and `sweep-2` enabled the engine's four-quadrant warmup. Both passed. The first turn's longest frame fell to 50.1 ms. Time from boot start to first frame was 23.25 s, including the initial shader compilation. The street entry now takes that path by default. Use `?precompile=0` to isolate it.
- `out/market-light/tripods` contains the packed 1600 × 1000 Blender source and the matched diffuse bounce comparison. Proxy paving and plaster now use the same asset collection as the game. The study includes no people, cart or other streets. The wicker mesh shares one lighting attribute between two differently rotated basket instances, so the secondary basket's indirect light is approximate.
- `proving-1` through `proving-4` verified default street entry, twice at 15:15, then 09:00 and 17:00. The load to first frame took 23.77 seconds. Static gameplay views measured 33.0–57.0 fps, walking and turning 34.7–38.9 fps. All four interactions returned with the same story stage, with no recorded collisions or dropped input. The worst turn frame was 51 ms. Five or six footstep cues were dispatched per pass. Browser errors and failed resource lists were empty. The comparison under `proving-1` loads two 1440 × 810 images per view, including the alternate hour.
- The painted vessel, weave and flower silhouette hold together at close range. The first wide frame still exposes the copyist’s hair and rigid tunic. Resolve these in his overlapping views and check the arrival again. Keep 01 open.

### Opening dependencies · Damon and Myrto

- `copyist/close` recorded six original WebGPU views. The repeated hair loops, dark diagonal beard edge, smooth cloth and locally patterned sun shadow were obvious in the 1:1 conversation crop.
- `waves` tested a scalp fit exported from Blender, additional strands and a softer transition onto the cheeks. `focus` changed the speaker's framing, added optical depth of field and tested the dialogue camera reset. The patterned shadow remained.
- `linen` tested a steady near-field shadow kernel. The stipple disappeared, but the tighter sleeve and collar intersected the skin in Cycles and in the browser. The initial full shader rebuild took the load to 110.08 seconds. The following `mantle` run reached its first frame in 24.58 seconds. A cold start is still a concern.
- The dressed pose under `out/copyist/tripods` uses the actual game geometry with studio lights, simplified materials, the original eye texture and no performance animation. Blender compares the shoulder and arm silhouette and traces contact at 14,517 skin and 29,708 garment vertices. The renderer checks vertex positions before applying either set of values. The bake omits the optional mantle from the skin and tunic receivers, so their shading is also usable by the unwrapped costume.
- `mantle-1` to `mantle-3` confirmed the sleeve and neckline fixes at 15:15, 09:00 and 17:00. Morning and late afternoon faces were dark. The former capture caught a blink at 15:15.
- `paving-1` to `paving-3` added a localized estimate of diffuse return from the paving, plaster and open side of the street. At 09:00 the 134 × 109 face crop at (399, 230) increased from .186 to .314 mean grayscale. The daylight view went from .462 to .450. Expression and blink timing vary. The new walk opened conversations with both characters, restored focus and returned without changing the stage three times. Travel was 5.18–5.39 m per leg, 31.6–40.4 fps in motion. Eight or nine footstep cues per run and no reported collisions. Static range 33.7–49.1 fps. Hair edges, facial performance and the rest of the cast still need attention.

### Opening dependencies · Pottery and tripod

- `market/olivebands` showed six distinct thrown profiles, foot rings and decorative bands, plus older jars and a basket occupying the same ground. Removed the redundant decorations from the historical mode. Keep the alternate skyline's original layout.
- `tripods/base` added the two approaches from the offerings and the steps. Myrto turned into the second shot. This view measured 23.3 fps despite 49.0 fps on the other approach. `tripods/wreath-1` and `wreath-2` added a bronze lyre, foliage, carved borders, dentils and another view facing the dedication. It is an imagined reference to the song. The slower view repeated at 24.4 and 25.5 fps. The original v075 was inside the House of Nikias. Shifted the eye toward the road and added a camera clearance regression test.
- `tripods/sightline` verified the new v075 and profiled the steps. The camera frustum included about 26.5 million triangles. Splitting the main residents by district kept one material per shared role and reduced the steps to 24.3–24.5 million triangles in `district-1` through `district-3`. The steps ran at 25.8–26.8 fps.
- `stands-1` through `stands-3` partitioned large stands for frustum culling while retaining the parent streaming bounds. The estimate fell to 23.4–23.6 million triangles. The steps measured 35.5, 25.6 and 41.0 fps. The second uphill view also fell below 30 fps. This remains a failure.
- `out/myrto/first` used the water seller’s original game pose and exposed two partially buried pins. `fillet` tested the centre part, woven band, fitted bindings and pins. `under` tucked the white linen inside the mantle and `rest` lowered the fabric over the shoulders. The final studio study at `out/myrto/market` uses simplified materials and the original eye texture. The live street uses the fitted garment, 34,262 new hair and band vertices, and Blender visibility at 13,475 skin and 28,316 cloth vertices. In `tripods/fillet`, the pins and binding were intact at the steps. The uphill view still measured 29.3 fps and the lane had a 132 ms frame. Of the 23.63 million estimated triangles at the steps, 2.15 million belonged to individual non-casting trees outside the field of view.

### Return to the stall

- The resting cat ignored the moving tree and awning shadows. Re-enabled reception and used the local cobbles for the curled animal’s footprint. The first four `portico` runs passed the timing checks at 15:15 twice, 09:00 and 17:00. The additional 17:00 canvas recording showed two passers-by crossing the view at once.
- `tripods/groves-1` to `groves-3` reduced the estimated submitted geometry at the steps to 21.4–21.6 million triangles. The third step frame set still averaged only 25.3 fps. The first and third runs showed long pauses in other views.
- `footpath-1` through `footpath-3` moved the approach along the west side of the plinth. All three market tests passed. The silent 09:00 walk reached the jar, entered inspection, backed out and turned uphill with the stall visible. The cat is in the canopy shade. The house behind the stall still needed depth at the sill and on the steps.
- Both conversations in `copyist/water` returned to play in all three passes. The walk dropped to 28–29 fps and the third pass stuttered. `copyist/static` compared a full rerun with only static tree groups. All three still failed the walk test. Kept the per-tree frustum check for non-shadow-casting groves.
- `choragos/court` is the isolated house shell, omitting mobile doors, separate props and the street. The Blender bake stores a 15.5 cm and 1.1 m visibility term. Distances are smooth falloff scales. The pale poros stone uses a map directly and needed the renderer’s base-color path. After that fix, `market/poros-1` and `poros-2` showed contact at the stair corners, behind the bench and below the projecting stonework. The two pans still measured only 28.1 and 27.4 fps.

### City baseline and return to 01

- `copyist/volume-1` and `volume-2` bounded the close character pools. The walk back measured 29.3 and just under 30 fps. The morning pass cleared the movement checks. The first full `circuit` survey subsequently exposed long pauses. Read [the 35-location survey](CITY_SURVEY.md) for the visual findings.
- The first city run used the 152 cameras in the catalog when the page loaded. Four summit views were added during development. Keep the original photos, hours and timings unchanged. `--earlier-catalog` permits an ordered subset of the known view names for archiving. The gate still requires the full current set.
- The two original low thresholds were 2.3–2.5 m below the interior eye heights. In `landing` each room uses the centreline of the real porch at 67% of the top landing depth beyond the facade. All eight rooms are visible from the landing. The tavern threshold rose from 0.3 to 17.2 fps but the samples differed in both position and workload. The western rooms still draw much of the Acropolis behind the wall.
- The first dedication in `out/prize/wreath` has its own Blender transfer on 20,580 marble and 58,637 trim vertices. The metalwork shades the stone. The studio isolates the relief. The avenue remains lit by the changing sun. The changes leave later pedestals at their usual resolution.
- `market/return-1` through `return-4` compacted the crowd submissions, preserving individual motion, clothing and hair. The estimated visible geometry in the 15:15 opening fell from 15.4 million to 12.6–12.8 million triangles. The two openings measured 28.3 and 17.1 fps. Morning and 17:00 also failed. The 6.54 s late afternoon clip shows a passer-by crossing the final turn.
- `market/orchard-1` through `orchard-3` split the two light fields on the wicker, kept one set of weave buffers, turned the leaf and petal fronts outward for hemisphere sampling and differentiated waxy fruit from cloth and stems. Cycles traced 40 rays at each of the 19,896 vertices per basket. The second afternoon inspection measured 43.1 fps, with a 27.3 fps retreat. The repeat morning movie shows the jar from approach to exit. The walking tests record footstep events. The movies are silent.
- `copyist/lenspass-1` through `lenspass-3` rejected out-of-focus samples whose optical blur disc could not reach the current pixel. This reduced the extra shoulder outline. The morning test still had a 1,865 ms frame approaching Myrto. Both residents focused and returned to play. The trimmed beard and hair silhouette still break into fine dots.
- `horizon` checks the new tiled terrain, non-casting rock, reed and shaft visibility, and shared upper and lower stair heights. The first survey revealed that the Propylaea destination stood underneath stonework. The current approach follows the centre track. The newer river arrival uses the bank shown in v086. Preserve the alternate rotunda position in the optional skyline.

### Second city survey

- `horizon` covers all 156 current views at 35 locations. There were no captured page errors. Of the 155 timed poses, 143 fell below 30 fps or exceeded 100 ms for a frame. Only one location cleared the technical checks. The untimed fourth market image uses the study camera.
- The first survey shared 151 timed view names. Matching by eye within 2 mm, orientation by quaternion, solar hour, and field of view within 0.01 degrees left 123 pairs. The median estimate fell from 18.45 to 14.10 million triangles, with a median decrease of 23.13% per pair. Median fps **fell** from 22.82 to 15.25, with 150 ms the median of the new worst frames. The geometry calculation excludes shadows, skinning and overdraw. These are two unisolated runs of a changing build, so no speedup or cause follows from the difference.
- All eight thresholds, including the tavern and sculptor, look into their rooms. The Propylaea walk starts on the approach axis with daylight above the pediment. The river is visible on arrival. The Caryatid porch is readable in v015 and the council stairs are visible in v039. The full survey still exposes blotchy stone on the Odeion and theatre, a wall across v018, an awning across v040, a featureless flank in v058 and repeated stray tufts around the Ilissos. Compare each with `circuit` using the first survey toggle. A changed camera is labelled separately.
- `out/offerings/harvest` is a 1920 × 960 isolated Cycles study at 16:39 solar time. It uses the game's wheel profiles, slip masks, flower stems, cuttings, relief and measured slope. The gravel stands in for the street. It omits people, the surrounding buildings and the tree. The first draft cropped the near flask and bowl. The 43 mm lens and lower framing leave both feet in view. This reference does not change the street lighting.

### Controlled retests

- The six stops in `limestone` covered 31 cameras. Submission counts matched the timed animation callbacks. Of 30 timed poses, 27 cleared both frame thresholds. The market opening, table and inspection ran at 40.5, 49.1 and 46.5 fps, with 41.6, 41.5 and 44.8 fps approaching, retreating and turning. Both conversations returned focus, with nine steps on the route. Outbound and return runs measured 29.0 and 27.3 fps without input loss. The offering baskets now contain both cuttings and flowers. The offerings and stair views reached 34.0 and 35.1 fps. Theatre v004 still submitted an estimated 26.96 million triangles and ran at 24.1 fps.
- The initial limestone treatment softened the mottling on the Odeion but left visible patches, particularly at the neighbouring sanctuary. In `portico-light`, each block samples one continuous region of the stone photograph. Course offsets retain the grain through explicit texture gradients. Darkening follows the joints. The enclosure and footing of the new temple use the same treatment. Columns and roofing retain their own finishes. The conspicuous round marks are gone in v003 and v005. Keep the side view and use the additional `sanctuary` camera to inspect the porch.
- At the stall, light from the sky and paving now limits the broad plaza fill so the same bounce is counted once. Direct light and shadows still move. The topmost white flowers at 15:15 are brighter than in the isolated Blender scene. The stall remains quite dark at 09:00, also visible in the Cycles draft in `out/market-light/early-sky`. The two scenes have different backgrounds and tone curves. In `portico-light` both conversations passed. The market turn ran at 29.4 fps and the opening had a 165 ms frame.
- In `upper-rows`, Blender produced 13 smaller parts for four seated scans in 268,270 bytes. Both directions of the sampled vertex-to-surface distance had to stay within 21 mm. The front rows keep their original detail. In the upper rows the simplified parts appear below 42 projected pixels and the originals return by 48. Materials, garment colors and movement stay shared. Comparing v004 and v005 to `portico-light`, estimated submissions fell from 26.96 and 28.29 million triangles to 23.76 and 25.10 million. Rates went from 26.6 fps in both to 31.3 and 32.5 fps. The close view kept 11.52 million crowd triangles out of 26.53 million total and ran at 29.0 fps. The auditorium ran at 29.8 fps. Both theatre tests included time in the background, so these timings are inconclusive.
- The market opened at 38.5 fps in `upper-rows`, with 42.3, 42.3 and 35.2 fps during the walk. Repeats `arcade-1` and `arcade-2` opened at 18.8 and 21.1 fps. Only the latter stayed visible throughout. The first two openings submitted identical estimated counts of 11,693,274 triangles and 976 meshes. Median time in renderFrame varied from 25.0 to 52.1 ms including driver waits. Among fully visible visits, the same measurement rose from 24.4 ms in `limestone` to 35.4 ms in `arcade-2` despite a slightly lighter submission. There is no isolated cause yet. In `arcade-3` at 09:00 the opening reached 24.3 fps. The three movements reached 27.2, 23.2 and 34.1 fps with a 333 ms frame returning from the table. Keep the market open.

### Tripods street and conversation light

- The `burnished` hydria shares its handle normals across the ring seams. The black slip and exposed clay respond differently to light. Blender regenerated contact and sky transfer for all 8,645 jar vertices. The 09:00 and 15:15 comparisons in `out/market-light/burnished/Athens-Light.html` let the reviewer switch between the actual game and Cycles, or between direct light and three diffuse bounces in Cycles. The plaster and paving in the latter are proxies.
- Three `burnished` market runs passed the frame and interaction checks. The separate `potters` afternoon clip shows the tied ribbons, approach, inspection and turn. The opening recorded a 117 ms frame. The subsequent `solo-street` opening reached 152 ms. Pedestrians now use closing speed to step aside before meeting the player. Each review on the same browser origin waits for the previous one to finish.
- All eight rooms fit the current cache. Street arrivals now build those rooms during loading, keeping distant ones detached. A smaller cache still prepares just the nearest two. The `workshops` series recorded openings of 37.2, 41.0 and 37.5 fps, with peak intervals of 50, 67 and 69 ms. The first run lost visibility and is excluded. The other two passed. First frame took 23.6 s, versus 27.6 s in `solo-street`. The later `placement` first frame took 63.9 s, with a 117 ms market turn and a 550 ms frame at Myrto. Keep all observations. Workload and launch conditions vary.
- In `cheek`, the lower edge of Damon's beard has overlapping locks and finer roots. In `glance`, the head leads the shoulders. When greeted on arrival, Damon now turns his head 14.5 degrees while keeping his stance. Longer turns bring the body around. Myrto notices the player at her side. The early approach in `glance` left her facing away, which prompted the close peripheral response in `selvedge`.
- The first shoulder fit left a skin gap above the sleeve. A revised crown closed it. The matched Blender camera then exposed the gap below the bronze pin. The `clasp` fitting presses the local pleats down under each pin, follows the slope of the weave and treats bronze separately from yarn. The updated bake covers 14,517 skin vertices and 31,826 garment vertices. At the outer edge of the mantle there is still a small white intrusion at some angles.
- `out/street-portrait/clasp/Athens-Portrait.html` compares the 46.4 mm conversation camera and the 19.0 mm walk camera. The Cycles throat shadow is deeper, the game skin looks smooth, and the beard outline still shimmers. The six `clasp` views measured 34.0–47.2 fps. The walk measured 31.3/32.3 fps with both conversations opening and restoring focus. The separately recorded 1440 × 810 movie is silent. Sound and facial motion still require review.
- An early rerun reused the intermediate `slip` market study directory. The prior draft could not be recovered. All four study exporters now reserve a fresh output directory on repeated names. The named finals and game comparisons remain available.

### Third city survey and follow-up checks

- `lintels` includes 35 locations and 157 WebGPU frames in two ordered captures. Of 156 timed views, 123 met both frame targets. There were 27 slow views, 11 with a frame over 100 ms, and five with both problems. The additional market study uses the Blender camera and carries no timing. No page errors or missing resources were recorded. The procession lost visibility, so its figures are provisional. The full technical checklist cleared 21 locations. No location has two passing visual reviews.
- The new filter avoids drawing out-of-view parts of static houses that cast no shadows. It retains their original bounds, transforms and colours. At 155 cameras matched to `horizon`, the median estimated triangle reduction per view was 16.9%. Median frame rates were 17.3 and 38.7 fps. Changes in system load confound timing across these sessions. The estimate excludes shadow passes and pixel cost.
- `seam` fits the linen around the shoulders under the mantle. The contact bake and the two Cycles comparisons were rebuilt. The blue edge on Damon's left shoulder now runs continuously over the sleeve. His skin looks smooth in the close view. The beard still breaks into small, shifting points. The conversation movie shows focus returning after both speakers. It is silent. The six views measured 35.7–55.0 fps. The outbound and inbound peaks were 150 and 133 ms.
- `return-seam` repeated 24 poses. The opening, jar and inspection recorded 38.7, 54.5 and 48.0 fps. The approach, retreat and turn passed. Conversations also passed, with walks of 31.3 and 32.0 fps and peak intervals of 83.3 and 99.5 ms. The later Tripods and procession checks lost tab visibility. Retain the long waits before the first callback, including 9.6 seconds at the steps and 21.1 seconds at v021. These delays occur before the two-second timing sample.
- While preparing a montage I replaced an older sculptor's workshop image in `horizon`. The original browser export restored it byte for byte. All 156 earlier images and all 157 from `lintels` were checked against the downloads. Imports now check native JPEG dimensions and store SHA-256 checksums. The review, comparison and acceptance tools check the archived frames before use.

### Agora arrival and distant crowds

- At the original story arrival a listener was standing between the player and Thaleia. Moving her to the loose flowers in `aisle` exposed the seller's face, but their dark blue dresses and stance still looked alike. The separate `flowers` camera was inside a pale obstruction. Reframing that camera exposed the whole tabletop. Only the story arrival is a matched comparison of this pair of views. The first retest lost visibility.
- The new Blender bake covers seven standing crowd models. It starts from the fitted pose with the ankle positions and facial masks used in play. The greatest sampled vertex-to-surface discrepancy in either direction was 19.1 mm, on a sandal. The original geometry remains available for nearby actors, narrow fields of view, missing data or an incompatible fit. The wardrobe and gestures remain attached to their own actors.

- `madder` moves the shopper onto a different model in an ochre dress. The seller, her face and the path from the story start are now unobstructed in the matched frame. The separate flower camera still crops the goat. The rigid arms and repeated hand gestures remain visible.
- At Thaleia's arrival the estimate for people dropped from 7.79 to 6.11 million triangles. Across the seven unchanged stall cameras, the median reduction for people was 20.7%. The stall lost visibility during the round. Four stall views measured below 30 fps, including the arrival at 23.0 fps. The initial wait for the stall was 36.2 seconds, partly or entirely affected by the interruption. The procession was visible this time. Its v021 view still measured only 20.0 fps, with 4.45 seconds to the first callback.
- All three market views exceeded 50 fps and the motion checks passed. The conversation walk reached 34.2 and 34.7 fps with peak intervals of 51 and 50 ms. The steps remained just below target at 29 fps. The combined review using these five later visits and the other 30 locations from `lintels` has 30 misses in 156 timed views. It describes multiple builds. The original survey retains its own results.

### Lit and shaded flowers at the Tripods market

- The first stall now uses eight directions of short-range sunlight visibility for 53,298 vertices in Blender. Six rays per vertex and angle sample nearby fruit and overlapping leaves. In the afternoon, the stems separate against the darker basket lining and the red petals cast onto one another. In the morning the sky still supplies too little return light inside the basket and the white petals become grey. Check the green leaves against the darker Cycles reference and the bright edges of the white blossoms.
- The first afternoon `petals` run lost visibility and the turn peaked at 100.1 ms. The second passed at 47.0, 54.5 and 48.0 fps for opening, jar and inspection. The 09:00 pass reached 43.6, 54.5 and 48.0 fps. Both visible runs passed the approach, return and turn. The morning movie is 6.62 s at 1440 × 810. It records a separate, silent pass and excludes HUD elements.

- `stems-1` and `stems-2` repeated the 15:15 walk. Both turns stayed under 100 ms. The first run lost visibility. The second passed all the technical checks with a 99.0 ms peak on the turn. In the separate afternoon movie the post and the seller crowd the approach. The shaded wall makes the brightest white flowers look luminous. The morning and afternoon recordings run at about 17 captured frames per second. Measure live frame rates from the independent timing samples.
- The current review combines the opening from `stems-2`, the four other `madder` locations and the rest of `lintels`. In this combined set 126 of 156 timed views met the two thresholds. The stall at the Agora still needs a fully visible repeat. Keep the 35 locations open for visual review. The first active location remains the Tripods flower market.

### Measured Tripods market and street portraits

- The `alcove` visit moved Damon 86 cm along the stall and exposed the painted jar between his body and the post. The journal pose now clears the post. Both conversations focused and restored the camera. The market turn peaked at 183 ms.
- The first two-sided bouquet exceeded WebGPU’s eight vertex buffers. That capture was discarded. The four lighting fields now share a single stride. The capture page also records device validation errors. On the repaired `velum` visit the first turn still reached 433.4 ms. The repeats peaked at 83.6 and 50.1 ms.
- Refreshing the crowd during the camera sweep in `quarters` left a first-turn peak of 149.9 ms. Preparing all shadow views in `casters` still gave 183.4 ms. The program list included distant workshop details and distinct roof, plaster and stone variants. The retained change prepares the active masonry on the first draw and applies the street prop range to the forge. The next two fresh turns, `facings-1` and `footings`, took 84.8 and 66.6 ms at worst. Each created two shadow stages. First frames took 36.4 and 78.3 seconds respectively. Those load times still need work.
- The first `footings` camera measured the awning base 30.55 cm above the table’s ground point and the lower flower pot 10.57 cm above it. The matched Cycles study moved the upper flowers into direct afternoon light. The two new diffuse transfers and board contact bake use those heights. The fixed wall and paving remain simplified. The support sample is independent of the movie and can be reused without the original capture.
- The `sunwell` portrait has more separation between the eyes, nose and shaded cheek. The return walk hit 116.7 ms. A later `footings` copyist walk completed both conversations but lost tab visibility. Neither result qualifies as a full technical pass for that location.
- The `surveyed` camera move follows the geometry at the measured heights. Its keyframes carry the live wind weights into Blender. The later `plaza` stills add a darker basal spot on the poppies. The dynamic game includes surface detail, other people and architecture outside the scope of the film.

### Matched hands, camera motion and field recordings

- Blender Cycles rendered all 120 frames of `out/market-take/surveyed/Tripods.mp4`. The five-second move at 24 fps uses a moving camera and wind on the game plants. The saved scene has eight packed images. The film is a silent study of the stall with proxy surroundings. The 1440 × 810 browser walks include the city, moving crowd, contact and game sound.
- `silks-1` and `silks-2` passed in the afternoon. `silks-3` lost focus, missed the jar and had about two seconds of excess audio. The timed `reedlight` visit passed, but the picture in its second walk was still 223 ms shorter than the sound. These clips are excluded. Waiting for a canvas frame, warming the initial walking view before recording and monitoring visibility improved the subsequent recordings. The measured walking legs remain separate.
- Blender showed that the original vertical roll intersected a finger by roughly 16 mm at its worst sampled vertex. The revised roll rests between four curled fingers and the thumb. It has stepped cut edges, directional fibres, a separate turned spindle and a common transform with the grip. The free hand moves on a different arc. The right elbow and left elbow pivots are specific to the fitted copyist model. Other models retain their own animation.
- The first disk fit collapsed the distal pads behind the paper despite zero self-intersections. The adjusted mapping puts the fingertip at the disk centre before wrapping the fingers around the roll. At the original skin topology, Blender counted 998 intersecting pairs of non-adjacent triangles in the two selected hand regions and zero after quantization. The patch changes positions and normals on 3,423 vertices. The test does not check contact with the paper or movement. The hands still look soft and lack convincing nails at macro distance.
- The `papyrus-2` turn peaked at 134 ms with new material programs for the Kerameikos meadow and Acropolis fires. Street mode now separates the forecourt and summit batches and limits the cemetery detail overlay. In `spindle`, all three walks passed and turns peaked at 82.7, 83.3 and 83.3 ms. The morning clip has 326 frames with an audio tail of 21 ms. This take predates the finger repair.
- Across 22 other views in `spindle`, the steps measured 28.0 fps. Four views of Thaleia’s stall were slow, including 20.2 fps at v027. The procession’s v021 and v022 scored 19.2 and 29.0 fps. Keep all three locations open. These timings precede the final finger patch.
- `hands-1` and `hands-3` lost tab visibility. Both remain archived and excluded. The middle visit passed. The independent `copyist/hands` capture stayed visible and cleared all six cameras. The return leg was marginal at 31.6 fps and 100 ms peak. Both residents focused and released the camera, nine steps fired, and neither interaction changed the story stage. The separate 17.94 s clip has 859 frames. Its audio ends 26 ms after the picture. There is ambience and movement sound, with no spoken voice track.

### Cedar checkpoint

- Three visible runs, with no retries, at 09:00 and twice at 15:15. All six checks per visit passed. The three view samples ranged from 37.7 to 57.5 fps, and the turn intervals peaked at 50.6, 50.1 and 34.9 ms. The original first-turn problem was 433.4 ms in `velum-1`. First frame still took 78.9 s for the cedar session. The waits for assets and shaders vary considerably across loads.
- The camera and sun checks matched both 27.5 mm Blender studies. The morning scene is cool and dim in Cycles. The game keeps more of the paving and handle visible, but the greenery still loses separation inside the basket. Afternoon light brings out the reeds and the petal detail. The skin, the width of the sleeves and the smooth wrist remain visibly synthetic. Keep location 01 open.
- The interactive survey combines `cedar-3` and `copyist/hands`, three neighbouring checks from `spindle` and 30 earlier locations from `lintels`. It contains 157 views. Of 156 timed views, 31 miss a target. 21 of 35 locations have no technical flags. None has been signed off for cinema-grade realism. The comparisons and recordings cover different revisions as marked. The survey is not a fresh end-to-end pass of one build.
- The 24.429 second afternoon cut joins the jar walk and the conversation walk. The video stream retains 1,187 frames and the audio peaks at −9.2 dBFS. The original unaltered game captures remain separately accessible. The focus pull is a separate, silent Blender film.
