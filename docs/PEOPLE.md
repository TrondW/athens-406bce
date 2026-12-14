# People in Athens

Keep architecture reviews free of residents while developing the cast separately. Start with one pedestrian on the Street of the Tripods, one close conversation with Damon or Myrto and one group in the Parthenon court. Review them from the player's eye height in motion before adding density.

[Baseline crowd](http://localhost:8080/?people=1) · [Experimental pedestrians](http://localhost:8080/?people=1&gait=1) · [Stationary group on the summit](http://localhost:8080/?start=parthenon&people=1&gait=1)

## What is in the project

- An audit of the 35 GLBs in `external_assets/scans/citizens` found **zero skeletal skins, exported animation clips or morph targets**. These files include seated models and repeated levels of detail. They do not represent 35 different people. Reading a file's materials or triangle count tells us little about how a person moves.
- `pipeline/build_citizen_models.py` combines models and fitted face and garment details. The loader in `src/living/crowds.js` flattens mesh transforms and groups vertices by material. Feeding a rigged GLB through this path would discard the rig. The street scene uses seven promotion slots for standing character types and an eight-model featured cast. Some slots share source geometry. At street level, approaching within 18 metres can trigger a replacement if capacity allows.
- `src/living/portrait.js` measures eye and shoe landmarks, adds contact shading, and adjusts the silhouettes. `src/living/acting.js` drives surface displacements including blinks, breathing, jaw, gaze and fingers. The people already have procedural animation. The fundamental limitation is that moving vertices based on their height and depth can accidentally pull a toe when the forearm moves or separate a hand from an object.
- Street paths advance at approximately 0.91 to 1.25 m/s. The baseline foot swing runs from a separate shader clock. Even at steady speed the foot moves on the ground. Two draped models have about 0.52 metres of existing fore/aft shoe separation, so applying the same additive walk as a standing character exaggerates their stride. Several groups labelled as a procession on the Acropolis have fixed positions in the simulation. A walking pose cannot make them progress along a path.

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
