# People in Athens

Keep architecture reviews free of residents while developing the cast separately. Start with one pedestrian on the Street of the Tripods, one close conversation with Damon or Myrto and one group in the Parthenon court. Review them from the player's eye height in motion before adding density.

[Baseline crowd](http://localhost:8080/?people=1) · [Experimental pedestrians](http://localhost:8080/?people=1&gait=1) · [Stationary group on the summit](http://localhost:8080/?start=parthenon&people=1&gait=1)

## The townspeople in the live city · December 22, 2026

The default crowd now uses the film figures. `?crowd=old` shows the earlier crowd and `?crowd=film` the film path.

- **Figures.** `src/living/folk.js` bakes the recorded and constructed movements to a texture. Each person is one row of data. Bodies, heads, cloth, hair and tools are drawn in instances. There are five levels of detail, chosen from size on screen.
- **Movement.** `src/living/folk-clips.js` places hands on tools with inverse kinematics and holds the feet to the ground. `src/living/folk-feet.js` then keeps each planted sole where it landed while its owner turns, climbs or stops, and the shader bends the leg to meet it.
- **Life.** `src/living/folk-life.js` steers walkers along the streets, around walls and one another, and around the visitor. Posts hold people who talk, work, rest or play. People appear and leave out of view, by the hour. Few are out at night.
- **Places.** `src/living/folk-city.js` turns the audited standing places and seats into posts and adds work, talk and children's games along the streets and at the wells. `src/living/folk-stages.js` adds people at altars, tombs, gates, household courts and the harbour. The potters and mourners of `src/city/kerameikos-life.js` and the families of `src/city/camp-dwellings.js` use the same format.
- **Animals.** `src/living/beasts.js` gives the scanned animals legs that step, necks that graze and tails that move. A standing hoof moves back exactly as fast as the animal goes forward. Drovers lead donkeys, mules, sheep and goats, and a few men ride on the wide roads.
- **Dress.** `src/living/folk-wardrobe.js` picks tunic, exomis, himation or peplos, the dye, the woven border, hair, beard and age from a seed.

The choice of who stands where is conjectural. Potters gather in the Kerameikos and marble workers south-west of the Agora ([Young, *Hesperia* 20](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf)). Libation from a phiale, veiled women, and mourners with raised arms follow vase painting (Shapiro, *AJA* 95, 1991, 629-656). The Scythian archers near the Pnyx and Agora stand for the city's public slaves; their exact posts are invented. Knucklebones, spinning, kneading and pounding in a tall mortar appear on Attic vases and in terracottas. The theatre holds men and boys, since the presence of women there is disputed. Named residents keep their colours, places and conversations.

## The named people of the story · December 22, 2026

`src/living/cast.js` holds who they are and how they behave; `window.__CAST` is the one instance. Their faces come from the same set as everyone's (`generated/people/kin.bin`, made by `pipeline/build_kin.py`); ages, shapes and colours of all of them are the table at the top of that file.

A story calls `place(id,{x,z,yaw,clip,things,ghost})`, `look(id,'player'|otherId|point)`, `clip(id,name)`, `say(id,text)` while a line shows, `feel(id,{worry,knit,smile,lids})`, `walk`, `follow`, `head`, `prepare(ids)` before a scene. Blinks, small eye movements, breath and listening nods run by themselves. Tools appear only while a movement carries them. New movements: `write show hold point folded breath run`.

Everyone here is invented. Dress and trades follow vases and inscriptions named beside each entry in `cast.js`; the faces follow no portrait.

## What is in the project

- An audit of the 35 GLBs in `external_assets/scans/citizens` found **zero skeletal skins, exported animation clips or morph targets**. These files include seated models and repeated levels of detail. They do not represent 35 different people. Reading a file's materials or triangle count tells us little about how a person moves.
- `pipeline/build_citizen_models.py` combines models and fitted face and garment details. The loader in `src/living/crowds.js` flattens mesh transforms and groups vertices by material. Feeding a rigged GLB through this path would discard the rig. The street scene uses seven promotion slots for standing character types and an eight-model featured cast. Some slots share source geometry. At street level, approaching within 18 metres can trigger a replacement if capacity allows.
- `src/living/portrait.js` measures eye and shoe landmarks, adds contact shading, and adjusts the silhouettes. `src/living/acting.js` drives surface displacements including blinks, breathing, jaw, gaze and fingers. The people already have procedural animation. The fundamental limitation is that moving vertices based on their height and depth can accidentally pull a toe when the forearm moves or separate a hand from an object.
- Street paths advance at approximately 0.91 to 1.25 m/s. The baseline foot swing runs from a separate shader clock. Even at steady speed the foot moves on the ground. Two draped models have about 0.52 metres of existing fore/aft shoe separation, so applying the same additive walk as a standing character exaggerates their stride. Several groups labelled as a procession on the Acropolis have fixed positions in the simulation. A walking pose cannot make them progress along a path.

## WebGL 2 character study · December 16, 2026

The WebGL 2 material conversion now retains the citizen part and its per-instance dye, eye, complexion and hair attributes. The shadow pass uses the same pose as the colour pass. The street camera reports its actual view mode to crowd selection. Inspect eyes in both a close conversation and a full-body shot. The iris highlight should shrink with distance.

In the Umber study Damon and Myrto both orient toward the visitor and return to their previous pose. The walk registered nine footsteps. The 5.38 m approach measured 27.2 fps and the 5.35 m return 28.0 fps. The camera turning across the street (v100) measured 22.3 fps. These measurements predate the narrower actor selection. Keep promotion, ground contact, gaze transitions and silhouette changes under review.

### Repeated walk with the city populated

Thyme uses the paving under each sandal, the fitted grips on the jug and walking stick, and softer eye reflections in shade. It predates the correction for the dialogue camera's eye height. All three visits register nine footsteps, both conversations and a return to the previous orientation. The movie is a separate take after the timed runs, with audio from the game.

| Visit | Sun | To Myrto | To Damon | Slowest return frame |
| --- | --- | ---: | ---: | ---: |
| Thyme 1 | 15:15 | 22.5 fps | 12.6 fps | 300 ms |
| Thyme 2 | 15:15 | 22.1 fps | 18.6 fps | 250 ms |
| Thyme 3 | 09:15 | 18.2 fps | 31.3 fps | 67 ms |
| Linen 1 | 15:15 | 20.6 fps | 24.6 fps | 83 ms |
| Linen 2 | 15:15 | 22.5 fps | 16.2 fps | 133 ms |
| Verdigris film 1 | 15:15 | 22.5 fps | 18.2 fps | 265 ms |
| Verdigris film 2 | 15:15 | 24.4 fps | 20.2 fps | 83 ms |
| Myrtle cast | 15:15 | 13.1 fps | 20.4 fps | 133 ms |
| Iris centre | 15:15 | 18.9 fps | 18.9 fps | 67 ms |
| Anemone cast | 15:15 | 24.1 fps | 24.9 fps | 67 ms |
| Juniper film | 15:15 | 22.1 fps | 20.2 fps | 67 ms |
| Juniper people | 15:15 | 20.0 fps | 23.4 fps | 83 ms |
| Juniper court | 15:15 | 18.3 fps | 17.5 fps | 83 ms |
| Juniper callbacks | 15:15 | 21.3 fps | 26.3 fps | 67 ms |

Linen includes the dialogue camera height correction. On the second visit the visitor walked 5.41 m to Myrto and 5.49 m back. Even when a still portrait looks stable, the populated return leg can fall well below 30 fps.

Both Verdigris visits registered nine footfalls, reached both conversations and returned control without a cart collision. For the second visit, the path measures 5.43 m out and 5.41 m back. The independent 17.87 s screen recording includes game ambience and footfalls. Its audio and picture end 12 ms apart. The viewing copy raises the game audio by 16 dB and retains the H.264 picture. On-screen dialogue is hidden in the recording.

Myrtle cast sampled 28 views at six locations with the latest street geometry. Both conversations and a nine-step walk completed without collisions. The median cached frame skipped 183,382 actor triangles on the way out and 89,606 on the return. This did not deliver smooth movement. Recheck the wrist during speech and the 1,267 ms stall on Kydathenaion v069. The populated wall v044 averaged 32.5 fps with a 51.5 ms peak.

Iris centre includes the new wrist motion and actor selection. Both conversations focused and restored. The 5.47 m and 5.38 m legs registered nine footsteps in total and no collisions. Reusing a shadow map still left 43.6 ms of median city submission on the way out. Review the jug hand against the handle in close-up. Kydathenaion v069 ran at 46.1 fps with a 50.2 ms peak, but v070 still reached 183 ms.

Anemone cast recorded 30 views at six locations. Both conversations restored the street pose and the visitor took nine steps over 5.38 m out and 5.31 m back. The median still view ran at 25.6 fps. At the trader it fell to 10.2 fps with 3.37 million character triangles. This visit predates the final pitcher and the narrower bounds for stationary speakers.

The renderer now packs discontiguous visible actors into shared streams for skin, clothing, gaze and hair. The shadow pass can retain additional people. A separate replay of 1,800 moving frames compared stationary-body bounds with the earlier sphere. The mean saving at v027 was 60,193 character triangles per frame, with median selection time rising from 0.098 to 0.134 ms. At v028 the saving was 28,470. These CPU measurements do not predict frame rate.

Juniper film uses the new bronze pitcher and refitted grip. The 5.41 m approach and 5.34 m return logged nine steps and zero collisions. Both characters turned and returned to their previous stance. The first still took an unusually long time at 10.5 fps and the approach peaked at 100.5 ms. The separate 17.865 s movie in `out/cinema/Athens-Market-Walk.mp4` keeps the captured 1440 × 810 picture and raises the game ambience and steps by 16 dB. Audio ends 31 ms before picture. The jar beside Simos moved after this recording.

For each moving leg, `passes.fresh` records frames when the engine refreshed the sun map. `passes.cached` covers frames reusing it. The median time to submit the city on the second afternoon approach was 43.0 ms on refresh and 37.5 ms on reuse. These are CPU timings that include waits on the graphics driver. Timing the shadow refresh alone would miss much of the cost.

Check the iris direction again when a conversation starts. A head can turn toward the walker while the eyes miss the lower camera chosen for a close view. Look for backward shoe motion, wrists moving through handles, and a second copy of a promoted walker at the edge of the frame. The cast still uses procedural poses on static source meshes.

In Juniper People, the first close-up of Damon had a 16.42 s pause before measurement. The sample then contained only one frame lasting 3.885 s, with 3.117 s in the update stage. Its framing differs from Juniper Film. Keep this failure in the survey but exclude it from matched comparisons. The approach measured 5.40 m and the return 5.38 m. Both conversations focused and released, with nine footfalls and no collisions. Neither walk met the speed target.

The subsequent Juniper Court visit recorded 77 conversation frames in two seconds. At v027, Menon's white tunic beside the goat now covers his thigh throughout the sampled gesture. The arm and fingers keep their motion. Inspect the other shoulder at v029 when the mantle is absent.

Juniper Callbacks tracked 910 frames across all six stills and the walk, including the time spent settling. The first conversation produced 65 measured frames. The earlier stall did not recur in either repeat and its cause remains open. During the visit, the 95th percentile of city submission time was 50.0 ms, against 3.7 ms for updates and 1.7 ms for preparation. These measurements include any waits on the graphics driver.

### Theatre audience · December 16, 2026

The upper benches now select skin detail for each spectator. A seated body must project below 54 pixels before switching to the lighter mesh. At 60 pixels the full mesh returns. The front rows and clothing are unchanged. A Blender surface comparison of the four resting skin meshes bounded the difference at 19.86 mm. This does not bound pose deformation or foreshortening during movement.

In a replay of the same 875 upper seats, 183 visible spectators used the lighter skin in the orchestra view. The change saved 498,138 triangles in four additional draws. The sanctuary saved 185,734 triangles and the other four cameras kept their previous counts. A zoom and origin-shift sweep checked 57,514 visible seat instances for missing spectators and mismatches in pose, color and detail.

The six populated views in Anemone Benches loaded without errors. From the orchestra the renderer submitted 6.60 million character triangles at 26.0 fps, compared with 7.20 million and 22.3 fps in Juniper Crossing. A separate initial test with the lower threshold hit a 3,065 ms stall at the sanctuary. On the final visit the longest frame there was 117 ms. All six views still fell below 30 fps. Profile the front rows and clothing independently before changing any more distance thresholds.

## The first experiment

The additional `gait=1` option is for character reviews with `people=1`. Removing it restores the reference crowd. The player, seated audience and named conversation controls retain their own animation.

In `src/living/gait.js`, three stride lengths use a distance clock. Each foot has a support interval covering 56 percent of its cycle. During support it moves backward in the character's frame to cancel forward travel, then lifts and recovers with continuous velocity. An equal-length two-link solve estimates knee motion. The two legs share pelvis height. The lookup contains 128 samples per cycle in a 3 KiB half-float texture, sampled twice per participating vertex. A packed channel preserves the actor's identity seed through crowd culling and changes of detail. Both sandal meshes provide the neutral stance offset.

The trial also fixes the roots of standing conversation groups, limits the forearm mask above the legs, and gives observers a pause between glances. Existing clothes and faces still use the original meshes. The experiment does not turn the summit's fixed groups into a procession.

Run `node --test test/gait.test.mjs`. The tests check route continuity, leg reach and contact, the exported shoe positions, the filtered lookup and WGSL generation for skin, clothing, shoes, eyes and hair. On straight flat paths the largest sampled stance error was **0.227 mm** over 24, 30 and 60 Hz with three walking speeds. This measures the lookup and phase calculation only. It excludes mesh deformation, terrain changes, turns, camera blur, avoidance offsets and GPU frame cost. The trial still needs a live visual review.

## Production order

### 1. Give the nearest characters articulated bodies

Build a clothed actor with neutral shoulders, correctly aligned knees, heel and toe pivots, separate jaw and eyeballs, and finger controls. In Blender fit the human meta-rig to anatomical landmarks, then paint weights with the character posed. Test shoulder elevation, heel lift, a full elbow bend, squatting and grasping. Sculpt corrective shapes where the silhouette collapses. Keep the original control rig in Blender and bake the deforming bones, morphs and named actions for export. Add a separate near-actor loader that retains the GLB hierarchy, skeleton, expression channels and clips. Check the exported file in Three.js at the same poses before replacing any source asset.

[Blender Rigify alignment](https://docs.blender.org/manual/en/5.3/addons/rigify/basics.html) · [Blender glTF action export](https://docs.blender.org/manual/en/5.3/addons/scene_gltf2.html) · [Three.js animation and blending](https://threejs.org/manual/pages/animation-system.html)

### 2. Make contact drive the performance

Capture or author a small set of believable starts, stops, turns, walks, waits, listening and carrying movements. Use licensed motion or original performances. Annotate heel strike, toe release and object contact. Match the travel to each clip. On the final collision-adjusted path, anchor the supporting sole in world space, probe the ground beneath heel and toe, solve pelvis reach and knees, then blend off the contact. Add a dedicated step-up action for stairs. Move the upper body and free arm in response to weight and momentum. Attach the basket or roll to the hand and constrain the second hand during a two-handed action. Validate these clips before considering a larger searchable motion library.

[Kovar, Schreiner and Gleicher on footplant constraints](https://research.cs.wisc.edu/graphics/Gallery/kovar.vol/Cleanup/) · [Epic on stride and orientation warping](https://dev.epicgames.com/documentation/unreal-engine/pose-warping-in-unreal-engine) · [Holden and colleagues on learned motion matching](https://www.theorangeduck.com/media/uploads/other_stuff/Learned_Motion_Matching.pdf)

### 3. Direct the eyes, face and materials together

Choose a target from the activity, such as the paper, a listener or an arriving visitor. Let the eyes acquire it, the head follow on longer shifts and the shoulders join only for large turns. Keep blinks tied to lids covering an actual eyeball. Animate listening pauses and interrupted glances. For speech, overlap phoneme shapes with jaw and cheek movement and allow closing shapes before lip contact. Inspect the eye socket, lid line, corneal highlight, teeth, mouth cavity and eyebrow profile at conversational distance. Keep skin base colour free of baked directional light. Tune roughness by region, soften diffuse skin response and retain the specular highlight. Separate hair direction, silhouette and sheen from skin shading. Test at sunrise, overhead sun and in shade under a stoa.

[Andrist and colleagues on coordinated gaze](https://pages.cs.wisc.edu/~bilge/pubs/2012/ICMI12-W-Andrist.pdf) · [Epic's digital human material study](https://dev.epicgames.com/documentation/en-us/unreal-engine/digital-humans?application_version=4.27)

### 4. Vary the cast and give the crowd purpose

Assign adjacent people different silhouettes, faces, hairlines, age, garment lengths, colours and habitual poses. Avoid putting the same distinctive face at opposite ends of one conversation. Tailor each garment to the body's motion. Pin linen at its supports, simulate contact against a simple body proxy in Blender and transfer selected folds to reusable pose corrections. Give groups a destination and reason to pause. Let pairs share space, turn before passing, and yield before collision. At the Parthenon, separate a small approaching group from people waiting and looking up. Remove any visibly unattached carried object until it can be held properly.

[McDonnell and colleagues on crowd repetition](https://www.scss.tcd.ie/Rachel.McDonnell/papers/oldSiggraph08.pdf) · [Blender cloth collisions](https://docs.blender.org/manual/en/5.3/physics/cloth/settings/collisions.html) · [Reciprocal collision avoidance](https://gamma-web.iacs.umd.edu/ORCA/)

### 5. Scale after the close view works

Evaluate nearby speakers with full animation controls. For ordinary walkers, bake the tested actions into reusable bone palettes or deformation textures and retain identity, pose phase and costume as detail changes. Reduce distant actors by projected height with hysteresis. Preserve the silhouette and shadow. Profile animation cost, uploads, overdraw and pipeline compilation in the game. Compare against city-only and reference-crowd runs, using the same camera and time of day.

[NVIDIA on rendering animated crowds with instancing and texture-backed animation](https://developer.nvidia.com/gpugems/gpugems3/part-i-geometry/chapter-2-animated-crowd-rendering)

## Review before re-enabling the cast

| Review | Evidence to keep |
| --- | --- |
| Street of the Tripods | Side and three-quarter walks, a stop, a passing encounter and a turn. Track heel and toe positions on the rendered model. |
| Market conversation | A complete greeting, gaze change, speech and release. Inspect eyelids, finger contact, lip closure and the listener's reaction. |
| Parthenon | A low approach and high view with changed sun angle. Check repeated faces, movement through the colonnade, crowd spacing and foot contact on stairs. |
| Performance | A cold visit and two repeats at the same hour, plus another hour. Use the city's existing floor of 30 fps and 100 ms maximum frame time. Preserve failed visits even when a later run succeeds. |

Review at normal speed and frame by frame. Treat the numerical checks as diagnostics. A fast run with visible skating, changing identities, intersecting wrists or an unconvincing performance stays in the character study.
