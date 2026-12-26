# Athens · Summer 406 BCE

[Agent instructions](AGENTS.md) · [Shared research and handoffs](docs/coordination/README.md) · [Task board](docs/coordination/Board.html) · [Independent critics](docs/coordination/CRITICS.md)

Run `npm run athens -- status` for live assignments and `npm run athens -- board` to refresh the offline task board.

For agents outside this checkout, `python3 tools/athens-handoff.py` builds a dated reading copy in `out/coordination/Athens-Agent-Handoff.zip`. Refresh after changes. A failed check leaves the previous copy intact. Use `python3 tools/athens-handoff.py --review` to share the failures separately in `Athens-Review.zip`. Keep assignments and verdicts in the original checkout.

The version of 26 December 2026 is closed: [what it holds and what it leaves open](docs/coordination/DECISIONS.md#d39-lykos-the-way-people-talk-the-city-walk-and-the-version-of-26-december-2026-12-26). [Historical bible](docs/HISTORICAL_BIBLE.md) · [facts behind the story](docs/life/HISTORY.md) · [bug list](docs/coordination/bugs/index.html)

Explore a reconstruction of Athens on foot and on horseback, from the harbours at Piraeus to the Agora, the Acropolis and the fields outside the walls. The city uses Three.js r185 with WebGL 2 by default. [Lighting and rendering](docs/REALISM.md) covers the offline C++ bake, walking camera and optional WebGPU output.

[Reconstruction atlas](docs/Reconstruction.html) · [Archaeological inventory and work queue](docs/RECONSTRUCTION.md) · [Street evidence](docs/ROAD_EVIDENCE.md) · [Domestic construction](docs/DOMESTIC_MATERIALS.md) · [Summer vegetation](docs/URBAN_FLORA.md)

[Architectural record](http://localhost:8080/out/city-review/Architecture-latest.html) · [Parthenon walks and Cycles studies](http://localhost:8080/out/parthenon/Parthenon.html) · [City survey](http://localhost:8080/out/city-review/Athens-latest.html)

[Historical evidence and remaining questions](docs/ARCHITECTURE_AUDIT.md) · [Review workflow](docs/CITY_PLAN.md) · [Pedestrian research](docs/PEOPLE.md)

[Inside the Parthenon in 360°](docs/visual-review/Sanctuary.html) · [Earlier market captures](docs/visual-review/market.html) · [Earlier visual review](docs/visual-review/early.html)

The 360° study opens offline in a browser. Drag to turn, scroll or pinch to zoom and use 1–3 to move between the nave, pedestal and north aisle. The panoramas are Blender renders of the temple viewed from standing height.

## Play

Open the city as described below and choose from the title page.

- **Story.** Lykos, a freed slave, comes home from the sea battle at Arginousai with four things that belonged to men who drowned. "The Meal Tub" leads from Zea to the trial of the generals on the Pnyx. Four more books follow him to spring 404: a house next door, a comic chorus that is one singer short, the grain road, and the long winter of the siege. Lykos and his story are invented. The Journal separates what the sources say from what is made up.
- **His life in the city.** Between the chapters every day is his own. He takes work, learns a trade, buys and sells, pays rent on the last day of the month and builds up a ruined yard inside the Dipylon in stages that show from the street. He counts in obols, six to a drachma; the silver coin of four drachmas carries the owl. There is no fighting. What presses him is a gate that shuts at dark, a debt, the weather, the water clock in court and, in the end, the blockade.
- **Monuments.** Each has something to notice, something to do and somebody who cares about it. What he has learned there helps him later with other people. Nobody is paid for looking.
- **Free roam.** Walk or ride anywhere, starting at the Dipylon Gate. Read a label where one is offered.
- **Guided walks** and **Photo** need no story.

| Action | Keyboard | Action | Keyboard |
| --- | --- | --- | --- |
| Walk, look | WASD, mouse | Map | N or M |
| Run, sprint | Shift, twice | Journal | J |
| Stroll | Alt | Satchel and purse | I |
| Jump, climb | Space | Look about you | Q, held |
| Crouch | C | Read a label | L |
| Talk, open, work, mount | E | Look closely, sit down | X |
| What else can be done here | R, or E held | In the story: ask the way | Z |
| See Lykos, or through his eyes | V | Take a photograph | K |
| Menu and settings | Esc | Guided walks | O |

On horseback Shift goes faster, Alt slower and Space gets down. Korax waits outside the Dipylon Gate. The Settings page can change every key; a gamepad and touch work too, but neither has been tried on a real device yet.

## Run locally

Use a recent Node.js release and a WebGL 2 desktop browser. The full scene uses the separate `external_assets/` dataset, including the terrain and citizen models. This workspace already has it. A fresh Git checkout needs those files separately. See [asset sources and licensing](ATTRIBUTIONS.md).

The project is MIT licensed, except three sets of relief files in `assets/reliefs/`: they adapt scans of the Parthenon frieze and stand under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

```sh
npm ci
npm run serve
```

Open [localhost:8080](http://localhost:8080/) in Chrome. Allow time for the first load and shader compilation. WebGL limits the 3D surface to 2.07 megapixels by default. Core surface maps use up to 2048 pixels on the long edge for colour and normals and 1024 for packed occlusion, roughness and metalness. During slow walks the renderer can reduce internal resolution while retaining full-size output and temporal history. It returns to native rendering when still or inspecting a vessel. Use `?dynamic=0` to keep the internal resolution fixed. Ultra preserves the original texture resolution and disables motion scaling. Use [higher resolution](http://localhost:8080/?quality=ultra) for a limit of 8.29 megapixels on fast GPUs.

### Architecture and characters

People and animals are there by default. For work on the buildings open [the city without them](http://localhost:8080/?people=0&animals=0). A picture link skips the title page: `?view=7&walk=0&hour=9`. See the [character study](docs/PEOPLE.md), the [city review plan](docs/CITY_PLAN.md) and the [audit of the model](docs/MODEL_AUDIT.md).

### A painted jar in the market

Approach the flower stall on the Street of the Tripods, look down at the painted jar and press **E**. Switch between the model and the Met photograph. The journal describes the parts that have been reconstructed. The resting goat under the olive tree uses a mesh from Three D Scans.

To prepare these two optional objects on another machine, run `python3 pipeline/fetch_market.py`. It checks the source files against [the manifest](data/manifests/market.json) and runs Blender in the background. Set `BLENDER` to the Blender executable if needed. Tested with Blender 5.3. The city still runs without these two assets, with the jar visit omitted.

### View the game frames

Open [the review site](docs/visual-review/market.html) for the current scorecard, Chrome frames and previous rounds. See [the review workflow](docs/visual-review/WORKFLOW.md) to publish another tab or [the previous gallery](docs/visual-review/early.html) for six early views and an older street capture. The earlier frame has different lighting, camera framing and interface settings.

On macOS, double-click `Review-Athens.command` in Finder to record a fresh set. The launcher opens a tab named **Athens · Camera review** in Google Chrome. Keep it in front while the six views load. Allow several minutes. When the camera returns to the street, click to walk. The Terminal window shows the local game URL and the new gallery path under `out/chrome-review/`. Press Ctrl+C there when finished. Each review uses a temporary local port, separate from your regular game save.

For an iterative review, run `node tools/round.mjs market opening hydria goat conversation myrto` from the repo, then open [the camera review](http://localhost:8080/tools/studio.html). Select the named links to save the frames. Issue each new round with a unique name. Set `REUSE=1` to retain the current build or `HOUR=16` to compare lighting. Run `node tools/round.mjs play` to resume exploring. The macOS launcher `Live-Athens.command` uses a separate local server and saves the rounds automatically.

## A Song for Two

An earlier, separate little quest. Open the menu, then the Journal, and choose it there. A copyist needs to know who deserves credit for a song. Learn a call and an answer from two sisters and bring both to the Theatre of Dionysus. The dedication changes the performance, offerings and what people tell you afterwards. Progress is saved in this browser when local storage is available.

| Action | Controls |
| --- | --- |
| Walk, look, sprint | WASD, mouse or arrow keys, Shift |
| Change perspective | V |
| Talk, inspect the jar or open a door | E |
| Select a reply, leave | Arrows and Enter, Esc |
| Play the lyre, listen again | 1 through 5 or click the strings, R during a lesson |
| Open the journal, travel to a speaker, revisit the ending or read field notes | J |
| Map, controls, mute | N, H, M |
| Toggle the HUD or developer panels | F2 or F3 respectively |

## What is where

| Folder | What it holds |
| --- | --- |
| `index.html`, `src/athens_main.js` | The page, and the start of the program. `src/preload.js` and `src/data/baked/` are written by tools; do not edit them. |
| `src/city`, `src/world`, `src/arch`, `src/streaming` | Streets and houses, ground and monuments, building parts, rooms |
| `src/geo`, `src/data` | Coast, harbours and terrain; positions, dates and sources |
| `src/plants`, `src/sculpt`, `src/materials`, `src/sound` | [Plant library](docs/PLANT_LIBRARY.md), statues, surfaces, [sound](docs/SOUND.md) |
| `src/living` | Townspeople and animals |
| `src/game`, `src/life`, `src/ui` | Lykos, story and controls; work, money and homestead ([design](docs/life/DESIGN.md)); the interface ([its rules](DESIGN.md)) |
| `src/core` | Drawing, loading, collisions |
| `test`, `test/support`, `test/fixtures` | The tests; helpers they share; recorded results |
| `tools`, `pipeline` | Servers, bakes, measuring and review tools; Blender and Python preparation of assets |
| `docs/coordination` | Tasks, decisions, reports, activity log and [bug list](docs/coordination/bugs/bugs.json) |

`src/main.js` with `src/modules`, `src/acropolis`, `src/aqueducts`, `src/flora`, `src/ruins`, `src/sets`, `src/terrain`, `src/vegetation`, `src/water` and some files elsewhere is the earlier Athenaion prototype. No visitor to Athens loads it. The [audit of the model](docs/MODEL_AUDIT.md) explains what else is known to be untidy. The [load and speed check](docs/PERFORMANCE.md) has the latest measurements.

## Evidence and interpretation

The characters, music and events are fictional. The street layouts, clothing, vegetation and reconstructed buildings include artistic choices. The journal offers three short visits that explain what the reconstructions draw on.

- [The Acropolis Restoration Service](https://www.ysma.gr/en/monuments/erechtheion/) dates the Erechtheion to 421–406 BCE. This scene treats the temple as newly finished.
- [Columbia’s Acropolis plan](https://projects.mcah.columbia.edu/svg/ParthenonGlossary/AcropolisPlan/TermsToPlan/) places Athena’s sacred olive in the Pandroseion. The tree’s shape, steps and floral offerings are imagined.
- [Choral victories and the monument of Lysikrates](https://penelope.uchicago.edu/encyclopaedia_romana/greece/architecture/lysicrates.html) inform the tripod dedications. The surviving monument dates to 335–334 BCE. The default street uses conjectural smaller bases. [The alternate skyline](http://localhost:8080/?fantasy=1) restores the later shrine style and other imagined structures.
- [The Getty’s account of Euphronios](https://www.getty.edu/art/collection/person/103JQ7) places his career earlier. The pottery workshop is anonymous.

## Checks

Run `npm test` for the story, camera, streaming, geometry and shader generation checks. It takes some twelve minutes. Tests that need scans from `external_assets/` are skipped where those are missing. After a change to the plan of the city, the solids or a shader, `node tools/preload.mjs --check`, `tools/bake-city.mjs --check`, `tools/bake-solids.mjs --check` and `tools/bake-shaders.mjs --check` say which prepared file is out of date. [Hosting](docs/HOSTING.md) describes the online build. For the live macOS browser playtest, run `node tools/verify-controls.mjs --round 1` with Chrome installed and local server access. The harness writes screenshots and telemetry to `out/controls_audit/`.

If the eight hero meshes change, regenerate the optional skin shading data with `blender --background --factory-startup --python-exit-code 1 --python pipeline/bake_citizen_light.py`. Each entry is matched to the source vertex positions.

---

<details>
<summary>Original Athenaion prototype · archived description and renders</summary>

## Athenaion

A massive ancient Greek world built entirely in code with three.js. There are no external assets: every mesh, texture, shader, tree, statue and waterfall is generated procedurally. Claude Code (Opus 5.5) built it over about 2 days to match 9 reference images, and it was rendered in 4K on an integrated laptop GPU (AMD Radeon 780M).

![teaser](media/teaser.gif)

![all shots](media/overview.jpg)

## What's in it

- An acropolis on a limestone cliff massif with terraces, retaining walls, a podium and a grand stair
- A Parthenon-style Doric temple with gilded acroteria, sculpted pediments, metopes and owl banners
- Colossal Athena statues and dozens of smaller statues, all sculpted as signed distance fields and meshed
- 57 traced waterfalls with spray, mist and foam, plus a lagoon, a river with rapids and a sea with planar reflections
- Aqueducts and bridges, a city of procedural houses, a harbour with ships, a tholos on an island
- 149k cypress, olive, pine and broadleaf trees and shrubs, with ivy, grass and flowers
- An eroded snowy mountain range, volumetric clouds, cloud banks and aerial perspective
- A giant fallen marble head and a ruined portico in the foreground
- An offline renderer with jittered accumulation (AA, soft shadows, motion blur), AgX tone mapping, local tone mapping, bloom and colour grading

| | |
|---|---|
| ![](media/shot5.jpg) | ![](media/shot2.jpg) |
| ![](media/shot4.jpg) | ![](media/shot8.jpg) |

## Numbers

| | |
|---|---|
| Total time | ~45 h wall clock (Oct 16, 03:36 to Oct 18, 00:34) |
| Building and iterating | ~27 h across 9 multi-agent rounds |
| Agents | 55 subagents (up to 12 in parallel), ~147 agent-hours |
| Final rendering | 4K stills plus a 54 s 4K 30fps video, ~13 h of GPU rendering |
| Code | ~45k lines of JavaScript in 168 modules |
| Tokens | ~11M output tokens, ~3.8B cache-read tokens, ~161M cache-write tokens |
| API-equivalent cost | ~$1.8k to $2.3k at Opus 5.5 API prices (actually run on a Claude Max subscription) |

## References

The 9 AI-generated reference images the world was built to match are in [`refs/`](refs). Left: reference, right: final 4K render.

![reference vs render](media/reference_vs_render.jpg)

## How it was made

The whole session prompt is in [docs/PROMPT.md](docs/PROMPT.md).

1. Claude Code wrote the engine first: the render harness, atmosphere, sky, shadows and the accumulation pipeline.
2. It wrote an art bible and module contract (`docs/`), then ran 12 specialist agents in parallel: terrain, water, sky, architecture, acropolis, aqueducts, statues, ruins, trees, flora, city and props. Each agent rendered its work, compared it against the references and fixed it in a loop.
3. Further rounds of director, look-dev and module agents tightened composition, colour, detail density and waterfalls, using side-by-side comparisons and colour statistics against every reference.
4. The final video was rendered frame by frame (8 or 4 samples per frame with motion blur), cut with crossfades and scored.

## Running it

```bash
npm ci
node tools/serve.mjs
```

Then open `http://localhost:8080/?shot=1&quality=preview`. Keys 1-9 switch shots and the mouse orbits.

Heavy geometry (terrain meshes, statues, the giant head) is not committed. The first load builds it at runtime, which is slow. To bake it once:

```bash
node tools/bake.mjs terrain
node tools/bake.mjs statues
node tools/bake.mjs head
```

Rendering stills and video needs Chrome or Edge:

```bash
node tools/render.mjs --shot 1 --quality high --spp 16 --w 3840 --h 2160
node tools/render-video.mjs --w 1920 --h 1080 --spp 8 --quality high
```

## Credits

Built with Claude Code (Claude Opus 5.5) and [three.js](https://threejs.org).

Music in the showcase video: "Ascending the Vale" by Kevin MacLeod (incompetech.com), licensed under [CC BY 4.0](http://creativecommons.org/licenses/by/4.0/). The music is not part of this repository.

MIT licensed.

</details>
