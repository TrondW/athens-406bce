# Athens at street level

**Goal** — Bring each playable location to cinema-grade realism, using the treatment of light and surface wear in [Afterlight](https://afterlight-piscine-des-ormes.openai.chatgpt.site/) while preserving the people, changing light, walkable streets and historical interpretation of summer 406 BCE.

The working catalog is `tools/city-scenes.mjs`. Its 35 locations cover the original 100 views, all nine walking destinations, eight enterable buildings and additional story and material close-ups. Each view has a single owner. Extend the catalog when a walk reveals another distinct scene. Historical mode is the baseline. Older camera labels referring to imagined landmarks identify the site only. Keep speculative additions behind the existing switch.

## Two separate reviews

The city opens without people or live animals. Ground sampling, door collisions, market objects, architectural sculptures, weather and the historical journal stay active. Use `?animals=1` for the animals alone. The continuous city survey includes 163 camera slots across 35 locations. Of these, 162 record timings and the jar study provides a fixed reference. At the copyist stop it frames the street, cart and dedication without opening dialogue. The [character trial](PEOPLE.md) stays separately accessible through `?people=1&gait=1`. Use `?people=1` for the original story and controls. A single `scene=copyist` visit runs in story mode unless `people=0` is set.

Start the architecture review at [the summit](http://localhost:8080/?start=parthenon). Review each area in order while the specialists work on lighting, terrain, paving, facades, planting and objects across districts. Compare the same camera before and after each pass. Check side effects in another district and inspect contact at walking height. Retain the existing timing and visual criteria. A clean architecture pass cannot certify dialogue, pedestrian movement or the final populated city.

## Historical review at each location

Assign a specialist in Classical Athenian architecture to the current scene in parallel with the visual work. Use [the dated audit](ARCHITECTURE_AUDIT.md) to identify the building phase visible in summer 406 BCE. Compare surveyed dimensions, dated finds and alternative plans against the actual generated meshes, materials and labels. Recheck collisions, shadows and secondary objects after any removal. Use a named comparison option for a disputed reconstruction.

Record the distinction between evidence and the rendered interpretation in `docs/scene-reviews/<scene>.json`. Each `history` entry has `yearBCE` set to 406 and an array of `findings`. Each finding includes the `view`, `subject`, `status`, `evidence`, `model` and `sources` fields. Use `corrected`, `verified`, `interpretation` or `open`. Use an existing camera ID or a named Blender detail shot. Include an HTTPS reference to the relevant plan or publication.

Run `node tools/city-history.mjs` to see open and unexamined locations. The normal scene review reports historical flags alongside technical and visual checks. A corrected feature only closes that finding. Inspect the new view again in motion. The desktop survey writer also produces `Architecture-<name>.html` with the corresponding photographs, interpretations and sources.

## Order of work

| Sequence | Locations | What to establish |
|---|---|---|
| 01 | Parthenon | Walk the west flight through both colonnades. Inspect the east and west rooms separately, the painted metopes, the underside of the roof and the summit skyline. |
| 02–05 | Flower market, Damon and Myrto, street olive, avenue | The first minute of play. Weight, woven reeds, wood, painted slip, skin, grounded animals, moving foliage and a clear route to Damon. |
| 06–13 | Choragos, Nikias, loom, pottery, tavern, bakery, press, sculptor | Doorway exposure, ceiling shade, indirect light, workshop tools and traces of repeated use. Check entry, exit and room transitions. |
| 14–17 | Thaleia, theatre, Odeion, Peripatos | Garlands and cloth, a legible performance space, crowd spacing, moving between light and shade. Play both halves of the song. |
| 18–19 | Propylaea and Erechtheion | Stone, paint, bronze, human scale and the uphill reveal. Check the olive and the journal stops from both directions. |
| 20–23 | Processional road, northern stoas, council complex, Hephaisteion | Reflected light beneath colonnades, water edges, civic landmarks and wayfinding across the square. |
| 24–27 | Melite, Kollytos, Kydathenaion, Pnyx | Worn stair nosings, drainage, believable retaining walls, street-to-street variation, ridge views. |
| 28–31 | Walls, Dipylon, Kerameikos, Academy | Slope contact, gate depth, travellers, fired clay, dry ground meeting irrigated land. |
| 32–35 | Olympieion, Ilissos, Lyceum, southern roads | River transitions, ripples, foliage, terrain seams and distant silhouettes. Follow the road back to the city. |

## First location · Parthenon

Use [the west approach](http://localhost:8080/?start=parthenon) to start in the city. The standard story still starts on the Street of the Tripods. The Parthenon is first in both the survey and the acceptance queue. Keep all eleven established cameras for comparisons. Test the new arrival framing separately.

The [east porch](http://localhost:8080/?start=parthenon&door=east) faces into the longer chamber. The two rooms have independent walk tests. A clear trip up the stairs cannot certify either interior.

### What is reconstructed

The [sanctuary evidence](SANCTUARY_EVIDENCE.md) separates surviving measurements from proposed elevations and the disputed water basin. The composite Athena uses SMK’s KAS255 and KAS2918 with a remodelled arm, winged Victory and a relief of Pandora on the pedestal. The figure, lamps and pedestal decoration remain interpretations. Rebuild the compact cast from the two cached museum STLs with `blender -b --factory-startup --python-exit-code 1 -P pipeline/parthenon-cast.py`. The game uses local approximations to reflected light. The Blender studies use area lights to represent light from the doorway and a nearby wall.


The [Acropolis Restoration Service’s sculpture guide](https://www.ysma.gr/wp-content/uploads/2018/07/ParthenonSculpture_ENG.pdf#page=8) describes two compartments with different orders and functions. See the [museum catalogue](https://www.theacropolismuseum.gr/en/sculptural-decoration/metopes) for the carved panels. Refer to the [service’s monument record](https://www.ysma.gr/en/monuments/parthenon/) for the architecture. Do not date the trophy row from the older game to 406 BCE. See the discussion of later dedications in [Hesperia Supplement III](https://www.ascsa.edu.gr/uploads/media/oa_ebooks/oa_hesperia_supplements/HS3.pdf#page=69).

The footprint follows the city registry. The reconstructed flights bridge the game's sloped terrain. The west stairs align with the central opening and the bronze doors. Only the optional earlier Chalkotheke reconstruction retains the adjacent bay to clear the projecting foundation. Neither stair position is established for antiquity. The default follows La Follette’s later date. Append `&chalkotheke=early` to the summit link to inspect Stevens’s earlier hypothesis. The partition position, ceiling heights, lamps, chests, color choices, small relief groups and door positions are interpretations. The game's existing SMK Royal Cast Collection scans of Pallas Giustiniani, Sophocles and Apollo provide stand-ins for four standing figures. These do not establish the identities or original poses of the lost sculpture. The modeled route continues through the west doors. The player can also enter the eastern chamber from the opposite end of the monument. The gilded wreath on the west partition and the furnishings are conjectural. Access in the game is a means of exploring the reconstruction. It makes no claim about access in antiquity.

### Compare the east chamber floors

Start with [dry paving](http://localhost:8080/?start=parthenon) and compare [shallow water](http://localhost:8080/?start=parthenon&naos=water). The option adds two transverse marble curbs and a clear layer over the existing paving. WebGL uses the planar reflection camera. WebGPU samples the room probe, which excludes Athena. The comparison in the gallery uses Cycles for both floors and a fixed camera 1.67 m above the slabs.

To render the pair from the packed temple, run the following in the project directory.

```sh
node pipeline/naos-basin.mjs
blender -b out/parthenon/Parthenon.blend --python-exit-code 1 -P pipeline/naos-basin.py -- 1760 48 save
npm run city:loop -- --gallery
```

### Standing-height review

The offline [east chamber tour](visual-review/Sanctuary.html) has three fixed panoramic views. Drag or press the arrow keys to turn, scroll or pinch to change the lens and press 1–3 to switch viewpoints. Home restores the current composition. These Cycles panoramas cover the room from the nave, the Pandora relief and the north aisle at an eye height of 1.67 m above the floor. They exclude adjacent city buildings and cannot establish movement quality or game performance.

Use `--tour` with the release command below. For an already packed scene, render `blender -b out/parthenon/Parthenon.blend -P pipeline/naos-panoramas.py` and then run `node tools/sanctuary-tour.mjs`. Rebuild the review page last so it links to the tour.

### Reproduce the model and compare the result

1. Run `node pipeline/parthenon.mjs portico` after archiving the baseline. The game meshes, instances, terrain, camera matrices and sun vectors go into `out/parthenon`. Without a capture, the architectural cameras still work.
2. Run `blender -b --factory-startup --python-exit-code 1 -P pipeline/parthenon.py -- frieze 960 8 reliefs` when the source casts change. This step also calls `pipeline/metope_casts.py` to prepare a horse, a centaur and an additional standing figure from the existing bay horse and Artemision cast. Run the exporter again to include the nine updated casts, then rebuild summit lighting with `npm run bake:gi -- --region=summit`.
3. After changing the masonry, stairs or columns, use `blender -b --factory-startup --python-exit-code 1 -P pipeline/parthenon.py -- west 1920 48 bake save`. The four byte arrays in `src/data/parthenon-light.bin` store cosine-weighted visibility. Each shaft type shares a typical bay. Both rooms' point lights use a local falloff approximation in WebGPU. Run `npm test` before reviewing.
4. Run `node pipeline/parthenon-release.mjs portico` to regenerate the packed file, open it in a fresh Blender process, verify linked geometry and textures, bake the local sky reflection, and render the eleven studies and four detail strips. To repeat one detail, use `blender -b out/parthenon/Parthenon.blend -P pipeline/metope_study.py -- east 4 7 1400 24`. The final four arguments select the first and last panels, image width and sample count. To render one view, use the command above with `frieze`, `porch`, `treasury`, `sanctuary`, `victory`, `pandora`, `aisle`, `bearing`, `attic` or `approach`, omitting `bake save`. The approach uses a browser camera at 16:9. The other shots are wider architectural studies with separate lighting. Compare the foot of each column, contact under the steps and shadows on the carving. The Blender scene omits surrounding city buildings, crowds and gameplay effects. Add `--bake` to the release command to update the WebGPU lighting data in the same run. The scene selector in the packed file has one setup per shot. Each keeps its own lighting, exposure and output size, with edits to the architecture shared across all shots.
5. Open `/tools/city-review.html?scene=parthenon&round=pass-01&profile=1&retryHidden=1&motion=1&sound=1`. Capture the original hours, then run a separately named series with `&series=9,15.25,15.25`. Download captures and the audio walk. Archive with `node tools/import-city-review.mjs PATH_TO_JSON` and `node tools/city-walk.mjs parthenon ROUND PATH_TO_MP4`. The timed walk measures the west climb and both chamber visits, including their returns to the porch. Append `&film=east&hour=9` for a separate recording from the east entrance. The recorded walk is a separate traversal after timing. Inspect the video for a straight passage through both rows of columns and the change from sunlight to lamplight.
6. Use `node tools/city-proof.mjs parthenon portico ROUND` and `node tools/parthenon-review.mjs ROUND`. Use the earlier round as the second argument and a contrasting round as the third to switch lighting at the same viewpoint. A fourth round with the recorded eastern walk adds both videos to the review. Supply a fifth argument for an independent west recording and a sixth to link a survey. The current comparison uses `node tools/parthenon-review.mjs west-centre juniper-stone '' lion-east west-centre marble-portable`. Compare original-hour frames with matched cameras. Review notes and timings are separate. Run `node tools/city-gate.mjs` for the next open location.

## Continuous city sweep

Run `npm run city:loop` to visit each location in order. It starts at the saved cursor, wraps at the southern roads, and ends after one full circuit. Use `npm run city:loop -- --from=market` to start elsewhere. Each visit writes a record in `out/city-loop/locations` and advances `cursor.json`. When a check fails the error is recorded and the next location still runs. The final report is `out/city-loop/survey.json`. The acceptance decision is independent of this cursor.

Record a named comparison with `node tools/city-survey.mjs city-limestone --against=city-bedrock`, replacing the two round names with the current and preceding passes. The report separates camera changes from paired timings. Keep the archive beside this report. The standalone `Athens.html` gallery embeds the photographs and uses the latest valid matching comparison for each angle.

With `profile=1` the WebGL survey also samples the resolved camera’s depth after timing, before moving to the next stop. The centre 16 × 9 samples record the median distance and the fraction inside 0.5, 2 and 5 m. Check close obstructions against the actual photograph. A detail shot may intentionally fill the frame. Depth is unavailable on earlier passes and on other backends.

### Walking surface and street atlas

Use the [street survey](http://localhost:8080/tools/city-streets.html?round=patrol&hour=9&turns=1) alongside the 35 authored locations. Choose a fresh round name and keep the page visible. **Save street survey** exports the complete camera list, collision results and photographs. With the project running on port 8080, build the clickable atlas with

```sh
node tools/street-archive.mjs "$HOME/Downloads/athens-streets-patrol.json"
```

Open `out/street-review/patrol/Street-Atlas.html`. **Walk here** starts the game at the selected position, facing and hour. The player controller supplies the ground height. **Four directions** includes additional quarter turns beside known obstructions and steep banks. The original view stays visible. Gold dots mark roads, green dots mark sectors and blue dots mark water. The orange line marks a local detour where adjoining probes were blocked.

Choose **Gardens and wild plants** or add `?route=green` for a 24-view circuit through the streets, gardens, riverbank and open country. Check that the walkway stays clear and plants meet their own shadows. Look across the nearest grassy edge in a slow turn to check for flashes, floating tips and abrupt changes in density. Select **Walk here** to start the game at the photographed position.

Compare imported surveys with `python3 tools/street-green.py earlier later --areas`, using the two round names. The optional tool needs NumPy and Pillow. It checks the image digests and matches views at the same hour, position, surface and bearing. The result measures green pixels in the bottom 40% of each view and in a second band above it. A painted shutter or a shadow can affect the result. Compare the pictures before deciding whether to change a planting. Use `--views` to find individual views and `--json` to save the values.

Choose **Hewn stone** or add `?route=stone` to the atlas address for a short tour from house doors to summit paving. At the green door, move past the lintel and look along the wall to judge the actual outline. Check the steps from the foot, the landing and the exposed end. Look along the first few metres of the shaded retaining wall. Sunlight should pick out the worn corners without drawing a diagonal across the face of a stone. At the summit, compare the sharper cuts in the monumental masonry.

The square extends 3.8 km from the centre along both axes. The grid uses 2 m spacing in the central 2 km square, then 5 m and 10 m moving outwards. Each sector has one primary view at a clear point near its centre. A long clear camera ray may still face a nearby slope or canopy. Walk around any suspect object. Recheck the opposite side, the approach and the departing view.

Use `&group=plan` for the collision report alone, or `&only=shop,s210,peripatos-007` for selected photographs. For long lists, place the camera identifiers separated by commas or whitespace in `out/street-review/retakes.txt` and use `&list=retakes`. Keep `&turns=1` when the list includes a quarter turn. To merge retakes, give the importer the original full survey followed by one or more partial exports, oldest first. The first round names the output directory. Each view comes from the last export that contains it. The importer checks the solar hour, standing eye height, surface, pose, original survey order and JPEG dimensions against the replacement survey. Changed positions or headings require new frames. Archive the current round before reusing its name.

The route check uses the standing capsule in both directions at intervals of at most 24 cm. It preserves the raw gaps between nearest free positions and reports connected paths separately. A blocked connector can have a valid route around a stall. A connected path does not prove that every doorway, lateral crossing, moving cart or terrain transition works in real time. Run the motion trials separately.

### Resume a Blender pass

**Full-size stills** use the latest local Blender studies. After exporting the studies, run `npm run city:plates -- --round=laurel` to render one selected camera at each of the 35 stops in sequence. The default is 1920 × 1080, up to 64 adaptive Cycles samples and five diffuse bounces per camera. These image samples are independent of the 768 paths per receiver in the C++ lighting bake.

Open `out/city-loop/plates/laurel/Athens-Cycles.html` during the run. Keep the PNGs next to the viewer. It shows rendered stops as they finish. Each location has its own Blender log. The command leaves the source studies untouched. Repeat it with the same round name to resume after interruption, missing cameras or failed renders. A changed Blender source, selected camera, worker, resolution or sample count invalidates the affected receipt. After an edit to city geometry, re-export the affected studies before rendering the stills.

Use `--width=1600 --samples=32 --threads=6` with a separate round name for a faster review. The width must be divisible by 16. Use another round name to keep the previous set of stills for comparison. The standalone game gallery still includes the original Blender preview angles from the full sequence.

Run `npm run city:studies -- --round=daylight-1` for geometry checks and sequential Blender renders at all 35 stops. A round is a named set of receipts. Reuse its name after an interruption and use a new name after a source change. The street exporter covers the Parthenon approach and 19 other outdoor sets. Eight building interiors and seven monument sets have their own camera and material passes. The separate Parthenon chamber study is described above.

The district studies include the core heightfield, the basin beyond it and nearby houses, defenses, monuments and vegetation within each camera crop. The long southern route also includes the intervening ridge toward the Acropolis. The monument studies isolate one building. The South Slope and upper porches include the terrain. Vegetation, animated water, dirt and sky can differ from the game. Use **Game** in the gallery to inspect what the player actually saw. When an earlier capture uses the same backend, lens, sun, position and orientation, the comparison button toggles between captures and displays the timing for each.

- To focus on a stretch, add `--from=grove --through=sculptors-atelier`. To limit new renders while checking that stretch, add `--render=grove,tripods`.
- Each attempt writes to `out/city-loop/passes/<round>`. A failed attempt leaves the log and allows the next stop to run. Repeat the same command after a failure or interruption. The runner verifies that every expected PNG still decodes before skipping a finished render. Numbered study directories preserve older renders.
- Use one runner per round. Once it finishes, run `npm run city:loop -- --from=parthenon --gallery` to refresh all live geometry checks and the portable review. The two walking angles in each room can toggle to the earliest available matching view. Reverse angles and close studies have independent lenses.
- This is a bounded local rendering process. It runs until the end of the selected stretch. It does not schedule a future session, edit models, publish, or approve locations.

Use `npm run city:watch` during development to rerun checks after source changes, history updates, imported captures or Blender study receipts. Add `-- --gallery` to refresh the self-contained gallery after a circuit. The first circuit runs immediately. Later checks wait for a quiet interval between edits, and do not start a second copy while one is in progress. Keep the terminal open for updates. The watcher operates locally and does not drive the browser or sign off frames. A sweep probes standing positions against static collisions, open door paths every 8 cm and elevated camera axes against terrain every 25 cm. It checks the most recent complete, visible, city-only capture for each location, validating JPEG headers and any stored hashes. It cannot measure frame rate on changed code, canopy obstruction or contact with moving objects. The offline ground reference for outside cameras is the heightfield. Recheck stairs, roofs, foliage and animals in the running game.

Run `node pipeline/cart-study.mjs --market` for the arrival, table, vessel inspection and fixed-lens views of the market. Run `node pipeline/cart-study.mjs` for the next six angles at the copyist stop. Both studies share the packed earth, street layout, cart placement, trestle textures and glazed vessel finish. The inspection view samples the moving camera at one second. The studies omit people and the distant skyline.

Run `node pipeline/facade-study.mjs --rooms` for a sequential Blender pass with four views per room. Run `npm run city:loop -- --gallery` to include available studies and historical game captures in a self-contained `out/city-loop/Athens.html`. ImageMagick is required for this export. Each page has a specific review prompt from `docs/city-notes.json`. Older game views retain their original round name. Inspect revised viewpoints independently of earlier compositions.

## Repeat for one location at a time

1. **Record the baseline.** Use WebGL 2 with fixed poses and hours. Repeat on WebGPU for comparison. Capture each view, then walk the route. Log failures and inspect 1:1 crops. Pick the most visible defect first. Keep earlier rounds.
2. **Build a physical reference.** In a separate Blender background session import nearby game meshes in metres, preserve the camera and identify any simplified surroundings. Compare Cycles with diffuse bounce disabled and enabled. Separate lighting from albedo, investigate silhouettes and missing contact. Model only what will be visible. Keep the editable source and a reproducible exporter.
3. **Change the playable scene.** Export efficient meshes or compact material and ambient-occlusion data. Check units, UVs, normals, seams, color space and bounds. Keep direct sunlight, cast shadows, wind and people dynamic. Do not paint a fixed hour into a texture. Maintain far-distance culling and collision. Avoid global changes until more than one location warrants them.
4. **Recapture and critique.** Change one cause at a time, compare the same camera, then move past it. Inspect both the hero subject and the background. Revise or revert changes that fail. Do a second clean pass at the same hour and another at a contrasting hour. For high-contrast sites add dusk. Record frame pacing, console and missing resources, interaction tests, screenshots and limitations.
5. **Decide.** Keep an unresolved location in the acceptance queue and continue to the next location in the same sweep. Document actual evidence and outstanding defects in [the scene log](CITY_PROGRESS.md). A completed render is evidence only. If the same defect persists, change the approach and isolate it in a smaller test.
6. **Recheck.** Retest earlier affected locations after any change to shared shaders, materials, streaming or controls. Reopen failed locations. After the final location, replay the whole catalog in order, walk transitions, check story branches, and verify both default and optional skylines before closing the loop.

## Acceptance

Use the existing visual quality gate's 9/10 standard for every applicable category in two consecutive reviews. A 9 means convincing at normal walking distance, close inspection and in motion, with only incidental defects. Record the specific observed evidence behind each rating. A missing check remains open.

- **Light and depth** — A motivated light source, readable shadows, controlled highlights, local color transfer and contact under props. Recheck as sun and viewpoint change.
- **Materials and construction** — Convincing scale, silhouettes, roughness and edges. No visible grids, floating props, buried doors, coplanar flicker, UV smears or seams.
- **Composition, life and place** — Clear landmarks, distinct local colors, believable foliage, touch and wear, unobstructed faces and gestures. Detail reflects daily use. Separate evidence from invention.
- **Movement, sound and play** — Walk in, turn, pass the subject and leave. Check collision, sound cues, LOD transitions, interactions, HUD and return paths. Verify the relevant story step and preservation of saves.
- **Rendering** — Native WebGL 2 and optional WebGPU post-processing, no page or shader errors or missing assets. At 1440 × 810 require at least 30 fps in each measured view. Check sustained motion and stutters separately. Record the 95th percentile frame time and test high-resolution stills separately from play.

## Reproduction

Run `npm test`. With the project served locally, open `/tools/city-review.html?scene=parthenon&round=review-01` using a **new** round name each time. Use `&hour=9` for a morning check. Keep the review visible and save the captures and timings. Run `node tools/import-city-review.mjs "$HOME/Downloads/athens-parthenon-ROUND.json"` with the actual filename. Each round lives under `out/city-review/SCENE/ROUND`. The 2-second requestAnimationFrame samples measure static poses with live animation. The Parthenon walk checks the climb, the west chamber and the return to the porch. The market also measures a separate walk, opens inspection, and retreats using the live controller. Check the other routes manually until their walks are recorded. Check the browser console independently.

For the market, run `STUDY=study-01 node pipeline/market-study.mjs` with an unused name to retain earlier renders. Set `HOUR=9` for morning, or use the default 15.25. Add `--draft` for a quick comparison. The special camera matches the Blender optical centre and horizontal field of view. The 16:9 game frame crops the 16:10 render vertically. The reference uses the game’s solar direction. Simplified surroundings, materials, sun strength and grading differ.

After changing basket geometry, regenerate it in a fresh Blender background process with `pipeline/weave.py`. Rebuild lighting after geometry, placement or topology edits with `STUDY=bake-01 node pipeline/market-study.mjs --bake`. This writes the contact and light transfer data for the live scene. The proxy wall and ground estimate incoming light. The winding and order of vertices matter. The renderer validates vertex counts but cannot catch a permutation at the same count. Test in the game after baking.

## Resuming a pass

Run `node tools/city-gate.mjs` to inspect the earliest open acceptance decision. Use the sweep cursor to resume work. A pass remains open when an image, a second review, another hour or a technical check is missing. The file `docs/scene-reviews/<scene>.json` records the two observed reviews under `passes` and the alternate hour's round name under `contrast`. Each review contains its `round`, `consoleClean`, `checkedInMotion`, and a numerical `score` and written `note` under each of `lighting`, `materials`, `composition`, `movement` and `rendering`. The script never assigns an aesthetic score from timing data. A frame over 100 ms in the walking sample merits a separate stutter review.

One browser session can repeat a location without reloading the city. Append `&series=15.25,15.25,9` to the review URL, substituting hours appropriate to the subject. Archive the single download with the same importer. Each pass gets a numbered suffix. Keep the tab in front and run heavy offline rendering separately. Regenerate a portable comparison with `node tools/city-proof.mjs market start trestle-4 morning trestle-2` or substitute the current round pairs. The study uses a fixed pose. The inspection orbit and crowd motion can vary slightly.

### Character studies

With people enabled the copyist appears on arrival. Use the copyist and avenue cameras to investigate details visible from the market before accepting 02. The catalog now includes separate views of the offerings, steps and bronze wreath. An archive produced before a camera was added can still serve as a visual reference. A missing view prevents sign-off.

Regenerate the cut with Blender in background mode, using a factory startup and `--python pipeline/copyist.py -- --bake`. Run `STUDY=fitting node pipeline/portrait-study.mjs --bake` after changing the head, garment or hair. Use a new label with `STUDY=portrait-01 node pipeline/portrait-study.mjs` for a packed Cycles study. Use `--draft` to inspect fit first. The exporter requires the local hero GLB files. The live renderer falls back to procedural hair or the basic body bake if a file goes missing or the topology changes.

The copyist test walks from the opening area to the water seller and back. It measures both legs and checks focus and restoration for each conversation. It closes without selecting a response. Check intentional story choices independently with the playthrough tests. Add `&profile=1` to record the frustum-visible geometry after each timing sample. These are estimates of main-view submissions. They exclude shadow passes and fragment shading cost.

### Portrait and motion checks

Use `--myrto` after the Blender argument separator in the existing hair bake to fit the water seller. Run `STUDY=fit-01 node pipeline/portrait-study.mjs --myrto --draft` for her dressed pose, then `STUDY=fit-01 node pipeline/portrait-study.mjs --myrto --bake` for the live contact data. Omit `--myrto` in each step for Damon. Check the studio as well as the moving WebGPU version. Shader eyes, gestures, wind and the actual street light appear only in the latter.

Append `&profile=1` to the review URL for conservative visible geometry counts after each timed sample. These estimates exclude depth rejection, shadows and fragment work. Append `&motion=1` to a market or copyist run to record a separate repeat of the last walk. For game sound, add `&sound=1`, then use **Record with game audio** after the timing pass. The browser sends only the game mix to the movie. Use **Save walk** after the repeat. Omit `&sound=1` for a silent recording. Both modes leave out interface overlays. Check prompts and panel placement in regular play.

### Surveying shared changes

For a single daylight baseline across the full catalog, use `/tools/city-review.html?scene=parthenon&through=roads&people=0&round=survey-01&profile=1&resume=1&checkpoints=1&retryHidden=1`. A smaller interval works too. Enter the first and last IDs in catalog order. The survey opens one location at a time and closes each interior after its two poses. A lighting series or a separate motion recording still runs on a single location. If a camera throws, the survey labels the failed location, keeps every successful record and proceeds. Import the downloaded file with `node tools/import-city-review.mjs "$HOME/Downloads/athens-survey-survey-01.json"`. Reload the same URL to retry missing locations and reuse complete visible records from that round. A baseline survey never advances the review decision.

For the house behind the jar, run `STUDY=court-02 node pipeline/facade-study.mjs --bake` and repeat without `--bake` for the editable Blender file. The shell uses the local terrain and stair plan. Flat color swatches in the Cycles view make light falloff legible. The game uses its original materials. Rebuild the transfer when the construction, transform or surface order changes. The viewer rejects mismatched receiving positions.

The dedication uses its own local receivers. Rebuild with `STUDY=wreath-02 node pipeline/facade-study.mjs --prize --bake` after altering its relief, pedestal courses or light grid. Omit `--bake` for the isolated Blender study. A change to the metalwork also requires a fresh bake, since a cast shadow can change while the stone positions stay the same.

Run `node tools/city-survey.mjs circuit` to build the location index and view the recorded frames. Select a location, use the arrow keys to walk through its views and click a picture to examine it at native size. The flagged filter counts locations with capture or speed problems. Use `--portable` to embed photographs. An explicit replacement such as `market=return-1` uses a different round for that location only. Each view shows its source round.

The reference button in the local survey toggles the first archived circuit for the chosen view. Press B to toggle or use the left and right arrow keys to change frames. Bookmarks use the location and view names. The label identifies camera or hour changes. The portable export includes only the selected survey.

For an older ordered survey captured before the addition of new views, pass `--earlier-catalog` to the importer. Names must still be unique, belong to the correct location and appear in the original order. A missing camera remains open in the evidence check.

To inspect the wheel profiles, painted bands and live stems in Cycles, use `STUDY=wares-01 node pipeline/offerings-study.mjs --draft`. Omit `--draft` for the packed file. The study includes the first dedication and a patch of the local elevation grid. The gravel is a proxy for the street and there are no pedestrians or mobile shadows. The camera is composed for the planting study. The corresponding game view is `tripods / offerings`.

### Retesting selected locations

Add repeated `also` parameters after the contiguous range to check shared changes in one load. For example, `/tools/city-review.html?scene=market&through=tripods&also=theatre&also=odeion&round=limestone&profile=1` runs locations 01 through 04, 14 and 15, in order. Give each run a fresh name. The script rejects duplicate and out-of-order stops. A multi-location run includes the jar and both residents when their locations are selected. Keep recordings on a separate single-location run.

For the moving cart, use a fresh round with `/tools/city-review.html?scene=weavers-house&also=olive-press-house&also=garlands&also=propylaea&also=kydathenaion&people=1&cart=1&profile=1&round=cart-01`. At v070 the camera waits for the Acharnian wagon to reach a strip 5.25–12 m in front of it. The wait is separate from the timing sample. The frame's `cart` record carries the elapsed wait and the actual world positions. If the cart has passed before v070, retry with `scene=kydathenaion` alone and a new round. The script never resets the cart.

With `profile=1`, the frame record includes the time to the first animation callback, the largest interval while settling, a two-second display sample, the CPU time spent inside renderFrame including any driver waits, and a geometry estimate. Compare submission counts with callback counts before drawing conclusions. Browser scheduling, presentation and hardware execution can overlap. A short CPU sample with a slow display interval is insufficient to identify a GPU bottleneck.

### Matched market lighting

Run `node tools/market-lightbox.mjs burnished potters early-light burnished-3` for the saved 15:15 and 09:00 pairs. Each pair names a full Blender study followed by a market capture. The command opens each saved scene in background Blender with automatic scripts disabled. It checks the camera, hour, direction of the sun and packed textures. The game records the jar origin with the study. For earlier shots the tool uses the known base position and infers table height from the first recorded camera. Cycles uses a 36 mm sensor and a 27.5 mm lens. The comparison clips an equal amount from the top and bottom of the taller Cycles frame without stretching it.

The Blender exporters allocate a new numbered directory if a label exists. Look for the actual output directory in the render log. Intentional lighting bakes still update the live data. Review pages on the same origin use an exclusive Web Lock when supported so one camera route finishes before the next starts. Ordinary gameplay and other rendering applications do not participate in the lock. A hidden page still fails the visibility test.

Run `blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P pipeline/seated_detail.py` after a change to the original seated scans. Check the front rows at the theatre, the upper seats from the porch and the transition on approach. The Blender bake checks sampled distances in metres. Review colors and motion separately.

For the combined review, first run `node tools/city-proof.mjs market start arcade-2 morning arcade-3` to pair two daylight and two morning frames per camera. Then run the following command from the project root. Each named replacement uses the images and timings from that visit. The visits list adds the comparison table without replacing the selected market round. Only combine reports from the same machine and resolution. Use fresh names for additional captures.

```sh
node tools/city-survey.mjs horizon --name=review market=arcade-2 copyist=portico-light grove=limestone tripods=limestone theatre=upper-rows odeion=upper-rows --visits=limestone,portico-light,upper-rows,arcade-1,arcade-2,arcade-3
```

### Check clothing and light in the street

Record `/tools/city-review.html?scene=copyist&round=seam&profile=1&motion=1` at the default hour. These commands describe the archived shoot. For a new shoot, use unused study and round names throughout. These frames include the measured eye, orientation, field of view, position of the vase and the actor's stance and gaze. Keep each original clip with its own round. The movie captures a second walk and carries no audio.

Generate a new contact bake after fitting Damon's clothing. The study label used by the last command must match the actual output folder reported by the portrait export.

```sh
STUDY=seam-fit node pipeline/portrait-study.mjs --bake
STUDY=seam node pipeline/portrait-study.mjs
node pipeline/street-portrait.mjs burnished seam seam
```

The last command combines the market study, fitted character and archived WebGPU round, in that order. Use `--draft` for an initial alignment check. The full run saves the conversation scene, two camera views with direct and reflected light, and a portable comparison in `out/street-portrait`. The script checks the selected sunlight and evaluated camera. Use the comparison to study contact and lighting. The pose approximates the head and shoulder rotation. Facial expression, idle movement, background architecture and the real-time camera effects differ between renders.

In the walk, check eye contact from the normal approach and a sidelong approach to Myrto, then pass behind both figures. Inspect the collar near the neck, the tops of the covered sleeves, the two clasp shadows, the hand holding the scroll, the beard edge while speaking and the transition back to normal focus. A small logged yaw error only describes the animation target.

### Recheck the crowds

Rebuild the distant standing models with `node pipeline/standing-detail.mjs` after changes to their base meshes or fitted poses. It uses the installed Blender executable and the local source scans. Record the affected streets with `profile=1` at 1440 × 810. Check visible silhouettes, replacement shadows and costumes during a slow pan and when approaching a group. Repeat with a long lens. The street renderer keeps a group at full detail until the nearest two-metre figure projects to less than 64 pixels and returns to full detail by 74 pixels.

At the Agora, use the `thaleia` arrival to assess the story route. The shopper should stand to one side of the floor basket with a clear approach to the seller. The `flowers` camera changed after `lintels`. Compare it with `aisle` for the same framing. Inspect the cold transition, then the steady sample. A tab that lost visibility needs a repeat.

To rebuild the third complete survey, run the following command from the project root. The contact sheet lists arrivals and offers a separate view of every missed timing. The original full survey keeps its own measurements when a later street study is added.

```sh
node tools/city-survey.mjs lintels --visits=burnished-1,burnished-2,burnished-3,potters,solo-street,workshops-1,workshops-2,workshops-3,placement,lintels,return-seam
```

### Check local shadow detail

Run `node pipeline/garden-sun.mjs` after changing the fruit, cut flowers or foliage at the market. The Blender ray test uses the fitted planting in game coordinates at eight sun angles. Samples contain occlusion within 18 cm. The game interpolates the result using the current sky, preserves some transmission and leaves moving shadows to the renderer. Beyond the sampled solar arc the extra shading fades. The flowers move slightly in play. This is an estimate from their resting positions.

The earlier optical comparison is `node tools/market-lightbox.mjs --name=petals burnished petals-2 early-light petals-3`. The comparison uses the saved Cycles studies because the WebGPU lighting changed while the physical geometry stayed the same. For an earlier and later WebGPU comparison at both hours, run `node tools/city-proof.mjs market madder petals-2 burnished-3 petals-3`. For the Agora arrival use `node tools/city-proof.mjs garlands lintels madder`. Keep the seller's face and the path to her visible in the original story framing.

Rebuild the earlier combined contact sheet with the explicit replacements below. The timing history includes the interrupted passes. The location footer identifies the source round.

```sh
node tools/city-survey.mjs lintels --name=stems market=stems-2 copyist=madder tripods=madder garlands=madder procession=madder --visits=burnished-1,burnished-2,burnished-3,potters,solo-street,workshops-1,workshops-2,workshops-3,placement,lintels,return-seam,madder,petals-1,petals-2,petals-3,stems-1,stems-2
```

### Reproduce the measured market

The relative heights in `pipeline/market-levels.json` come from the `footings` visit. The export subtracts the hydria origin and checks that the table still stands at the measured height. To capture a new slope, use the `study` view in a new market round. Set `MARKET_CAPTURE` to that round for each study and compare the support coordinates before updating the saved patch. The broad background planes remain approximations.

Use the following sequence after a change to the stand or vegetation. Each bake reads the same rest pose as the game. The reverse hemisphere covers thin leaves and petals only. Changes to geometry require fresh sunlight samples. The last two commands build the animated camera study in a separate folder.

```sh
STUDY=contact node pipeline/market-study.mjs --bake
STUDY=underside node pipeline/market-study.mjs --undersides
node pipeline/garden-sun.mjs
STUDY=plaza node pipeline/market-study.mjs
STUDY=morning-plaza HOUR=9 node pipeline/market-study.mjs
node pipeline/market-take.mjs plaza --check
node pipeline/market-take.mjs plaza
```

Use the actual folder name printed by each run. The camera check renders five frames at half resolution. The full run saves a packed, editable Blender scene, 120 PNGs and a silent 24 fps MP4. Inspect the opening, focus change, rim, handles, feet and last frame. The film uses the moving stems and static surroundings. Test walking, collision, timed performance and sound in the game separately.

For a first visit, start a fresh page. A series such as `?scene=market&round=check-01&series=15.25,15.25,9&profile=1&motion=1&sound=1` measures one first visit followed by two repeats on the same loaded city. Stop competing renders before measuring. Compare the first turn and the loaded repeat, and record the launch time separately. The survey lists peak intervals and shader stage counts, with available material names on hover. An empty count does not rule out a driver stall. Discard invalid GPU passes and repeat hidden runs before using a timing result.

### Damon’s hands and the route to Myrto

Run the following from the project root. The two full-resolution hand frames share a lens, the same paper, the same lights and the original skin UVs. The first retains the source finger shapes. The deployed fit depends on the skin checksum, sandal alignment, roll profile and elbow weights. Recheck the model in motion after changing any of those. If the source mesh changes, measure a new fit before exporting. A failed intersection test leaves the last successful patch in place.

```sh
blender -b --factory-startup --python-exit-code 1 -P pipeline/copyist_hand.py
STUDY=papyrus node pipeline/portrait-study.mjs --original --grip
STUDY=hands-fit node pipeline/portrait-study.mjs --bake
STUDY=hands node pipeline/portrait-study.mjs --grip
node pipeline/street-portrait.mjs plaza hands hands --grip-before=papyrus
```

Use the actual study directories printed on each run. The two `hands` arguments in the last command identify the Blender model and the WebGPU review of the copyist, respectively. The copyist’s movement in Cycles is a still approximation. The hand comparison uses the studio pose. Check the live motion independently.

### Repeatable playback checks

Use a new round name in each local review URL. For a market series, the recorded walk belongs to the last hour. With `retryHidden=1` the page waits for the foreground, then repeats an interrupted sample at most twice. Look at the interrupted entries before attributing startup time to the next visit. A slow frame on a visible run never causes an automatic retry. Leave out this option for strict first-visit testing.

- `/tools/city-review.html?scene=market&round=cedar&series=9,15.25,15.25&profile=1&retryHidden=1&motion=1&sound=1`
- `/tools/city-review.html?scene=copyist&round=hands&profile=1&motion=1&sound=1`
- `/tools/city-review.html?scene=tripods&also=garlands&also=procession&round=spindle&profile=1`

Use **Record with game audio** after the timing sample. The camera pauses before the first step, then follows the controller. Only the game’s Web Audio output and its canvas are recorded. Dialogue here is text with animated expressions, and the HUD is hidden. Listen for changes in the footfalls and the outdoor sound bed. Save both files. Import the JSON before processing the companion MP4.

```sh
node tools/import-city-review.mjs "$HOME/Downloads/athens-copyist-hands.json"
node tools/city-walk.mjs copyist hands "$HOME/Downloads/athens-copyist-hands.mp4"
```

The MP4 check requires both tracks, H.264/AAC, matching resolution and starts and ends within 100 ms. It copies both streams. Synchronization inside the walk still needs inspection. Keep the real-time measurements separate from this second, untimed performance.

### Assemble the current evidence

The third field survey supplies the remaining 30 locations. Compare each marked replacement with its recorded sky and camera. The review only links the movie and studies when those files exist. Earlier camera positions are labelled in the comparison.

```sh
node tools/import-city-review.mjs "$HOME/Downloads/athens-market-cedar.json"
node tools/city-walk.mjs market cedar-3 "$HOME/Downloads/athens-market-cedar.mp4"
node tools/market-lightbox.mjs --name=cedar-3 plaza cedar-3 morning-plaza cedar-1
node tools/city-proof.mjs market stems-2 cedar-3 petals-3 cedar-1
node tools/city-proof.mjs copyist alcove hands
node tools/city-survey.mjs lintels --name=tripods market=cedar-3 copyist=hands tripods=spindle garlands=spindle procession=spindle --visits=burnished-1,burnished-2,burnished-3,potters,solo-street,workshops-1,workshops-2,workshops-3,placement,lintels,return-seam,madder,petals-1,petals-2,petals-3,stems-1,stems-2,alcove,velum-1,velum-2,velum-3,quarters-1,quarters-2,quarters-3,sunwell,casters-1,casters-2,casters-3,facings-1,facings-2,facings-3,footings,silks-1,silks-2,silks-3,reedlight,papyrus-1,papyrus-2,papyrus-3,spindle-1,spindle-2,spindle-3,hands-1,hands-2,hands-3,cedar-1,cedar-2,cedar-3
node tools/city-gate.mjs
```

The afternoon cut in `market/cedar-3` uses the two archived game recordings. The accompanying concat list and chapter timings are specific to those takes. The cut stream-copies the picture, trims trailing audio to each picture duration, fades the cuts and raises playback level by 16 dB. The game mix stays unchanged. Rebuild the cut only with those original inputs. Its command runs from the folder containing the concat list.

```sh
ffmpeg -nostdin -n -v warning -f concat -safe 0 -i afternoon.ffconcat -i Walk-Audio.mp4 -i ../../copyist/hands/Walk-Audio.mp4 -i chapters.txt -filter_complex '[1:a]atrim=end=6.493467,afade=t=in:d=0.04,afade=t=out:st=6.44:d=0.053[a];[2:a]atrim=end=17.935400,afade=t=in:d=0.055,afade=t=out:st=17.68:d=0.255[b];[a][b]concat=n=2:v=0:a=1,volume=16dB[mix]' -map 0:v:0 -map '[mix]' -map_metadata 3 -map_chapters 3 -c:v copy -c:a aac -b:a 192k -movflags +faststart Tripods-Walk.mp4
```
