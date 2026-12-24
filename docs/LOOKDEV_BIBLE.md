# Athens · Summer 406 BCE — Look-Dev & Visual Bible

**Authoritative look-dev contract for the live playable city** under [D01–D09](coordination/DECISIONS.md), [dated historical principles](../data/history/principles.json), [the historical bible](HISTORICAL_BIBLE.md), and [exclusions](../data/manifests/anachronisms_406bce.json).

> **Historical precedence (`D02`):** [`ART_BIBLE.md`](ART_BIBLE.md) is the **archived fantasy Athenaion reference** (nine-shot composition, lagoons, waterfalls, arched aqueducts, gilded rotundas, Dolomite snow peaks). Neither `ART_BIBLE.md` nor the legacy monumental-addition clauses of [`VISUAL_QUALITY_GATE.md`](VISUAL_QUALITY_GATE.md) govern the historical default. They remain useful only for dynamic range, colour separation, and rejecting repeating tile grids. No external game tour or render establishes ancient fact, coordinates, or building phase.

---

## 1. Six District Visual Targets (1:1 Metres · Eye Height `1.68 m`)

All scenes use real-metre scale (`X` east, `Y` up, `Z` south; origin `37.9715° N, 23.7267° E`), standing eye height **`1.68 m`** ([`walker_controller.js`](../src/core/walker_controller.js)), and late-summer Attic sun (`src/geo/ephemeris.js`). Architecture-first passes run without people/animals (`D04`); inhabited checks run separately (`?people=1`).

| District | Scale & Framing (`1.68 m`) | Period Lighting & Atmosphere | Materials & Weathering | Flora & Daily Life |
| --- | --- | --- | --- | --- |
| **1. Acropolis / Parthenon West Approach** (`scene-parthenon`) | Walk centered west flight through both Doric colonnades; preserve flank, Erechtheion & Propylaea sightlines. Zero invented trophies or later Chalkotheke shift unless `&chalkotheke=early`. | Low-to-mid golden sun (`9:00` vs `15:15–15:25` GI reference); cool sky-lit porch shadows, warm indirect marble bounce into cella/treasury. Subtle coastal haze west toward Salamis. | Stratified warm-ochre karst cliff faces (no smooth terrain ramps); finely dressed warm honey Pentelic marble (`#decfb4`–`#e0d2b8` in daylight), subtle drip streaks & lichen, Egyptian-blue triglyphs, cinnabar fillets, restrained gilded bronze. | Sacred Olive at the Pandroseion with gnarled multi-branch habit; dry herbs/caper in cliff pockets; sparse votive vessels and incense braziers (no ornamental pools). |
| **2. Classical Agora** (*Plēthousa Agora*) | Open, uninterrupted public square — **zero** Stoa of Attalos, Middle Stoa, or Odeon of Agrippa. Sightlines connect north stoas, Tholos, Council complex & Hephaisteion ridge. | Bright open daylight balanced by dappled canopy pools under timber-poled canvas shade sails; readable cool shade beneath colonnades without black crushes. | Hard-packed dusty earth & worn wheel/foot tracks across the square; dressed poros/limestone krepis & terracotta dado at Tholos; coarse utilitarian stone at arm's length with hand-cut variation. | Sloped unbleached linen, Aegean-blue, madder-crimson, saffron & ochre market sails; ceramic amphorae, baskets, wooden trestles; isolated spreading planes (no formal Hephaisteion planting grid — 3rd c. BCE). |
| **3. Kerameikos & Sacred Way** | Gate-to-peribolos corridor framing Dipylon/Sacred Gate depth, funerary precincts on built retaining walls, and **dry** artisan verge cleared of the Eridanos masonry channel. | Raking late-afternoon sun catching relief faces on stelai and *loutrophoroi*; warm atmospheric falloff outward along the Academy road. | Warm weathered poros peribolos ashlar (`#a48b6f`) with mortar/bedding variation; paler marble grave reliefs; cobble/gravel carriageway edge; **wet-vs-dry coping** along the Eridanos channel (darkened low-roughness splash band vs dry matte upper curb). | Sparse desiccated verge grass (`#999176`), occasional olive/cypress/pine framing outer burial plots; artisan stalls (shields, bronze jars, bellows) seated flush on dry earth — **never** overlapping channel coping. |
| **4. Piraeus Harbour & Long Walls** | True Attic coast distance & working stone quays (`ATTIC_COAST.md`); open Phaleron roadstead distinct from Piraeus' three harbour basins. Refugee corridor runs strictly between the Long Walls. | Crisp marine horizon haze, high-contrast directional glints on sea/harbour water, warm bounced light off limestone quay aprons. | Salt-weathered pale limestone quay blocks, dark wet waterline algae/roughness band, tarred/weathered timber bollards & hulls; worn canvas/timber shelters in the wartime corridor. | Scrub maquis & wind-beaten dry grass on rocky verges; cargo amphorae, rope coils, carts, campfires & supply stacks in the refugee corridor (daylight-calibrated embers). **Port Density Standard:** An active 406 BCE Emporion quay is intensely valuable commercial space — always dress quays densely with timber shelters, amphora racks, strapped crates, dunnage bales, barrels, timber stacks, hand-carts, coiled hawsers, gangplanks, and working sailors (never empty plazas), preserving a ~3 m working cart lane. |
| **5. Domestic Courtyard *oikia*** | Compact inward-facing urban plots ([`DOMESTIC_MATERIALS.md`](DOMESTIC_MATERIALS.md)): `~0.45 m` wide stone socles (`~0.30 m` interior / deeper retaining base on slopes), single continuous sill slab under timber jambs, open sky-lit courts. | Hard sun-and-shade contrast between open court earth and recessed doorway/porch eaves; warm bounced clay floor light indoors, zero fixed skylight blowouts. | Renewable pale lime/cream/warm-earth plaster (`#d7c2a9` lit), **zero** exposed fired-brick exteriors (unfired mud-brick faintly revealed only at deep losses), pitched terracotta pan-and-cover roofs, dark seasoned timber shutters. | Rolled-clay or selective cobble courts; *pithoi* storage jars, portable braziers, loom/workshop tools; herbs/caper only in sheltered corners. Keep four-sided peristyles out of modest 406 BCE plots. |
| **6. Attic Watercourses & Hills** | Eridanos, Ilissos (`ATTIC_WATERS.md`), Pnyx Phase I (north-facing bedrock), and Areopagus/Koile ridges at true Copernicus GLO-30 contours (modern radar — never claim LiDAR). | Clean aerial perspective separating near dry ridge grass from blue-grey Hymettus/Parnitha silhouettes; specular sky reflections across shallow water ribbons. | Exposed pale-ochre limestone strata, dusty footpaths, gravel/cobble stream beds beneath transparent water; distinct wet darkening & lower roughness along banks. | Late-summer palette: dry golden-olive hillside grasses (`#878563`), silvery-green olives, tiered dark cypresses, *Vitex agnus-castus* (lilac spikes, Jul–Sep) & spreading plane trees **strictly** near water margins ([`URBAN_FLORA.md`](URBAN_FLORA.md)). |

---

## 2. Colour, Exposure & Material Weathering Rules

**Measured daylight swatch anchors** (median RGB sampled directly from existing live captures; full coordinates in [`helium-lookdev-palette.json`](coordination/evidence/helium-lookdev-palette.json)):

| Material / Element | Measured Hex | Source / Target Rule |
| --- | --- | --- |
| Lit Pentelic marble | `#decfb4` – `#e0d2b8` | Warm honey-cream (`REF-01` steps/wall). Never cold blue-white or flat `#ffffff`. |
| Aegean zenith sky | `#51678a` | Clean Mediterranean cobalt fading smoothly to warm coastal horizon haze (`REF-01`). |
| Sunlit lime plaster | `#d7c2a9` | Pale warm mineral tone (`REF-03`), varied subtly per plot — avoid beige soup and saturated mint/green walls. |
| Weathered poros ashlar | `#a48b6f` | Warm buff-ochre masonry (`REF-08`); hand-cut block variation, chipped edges, dust in lower courses. |
| Late-summer dry grass | `#878563` – `#999176` | Desiccated golden-olive turf on exposed slopes and verges (`REF-08`, `REF-10`); strong green restricted to stream banks, irrigated plots, and canopy shade. |
| Wet channel coping | `#3b546a` (reflected) | Lower roughness (`~0.12–0.28`) + darkened albedo band above waterline contrasting sharply against dry matte stone (`roughness ~0.78–0.92`). |
| **Defect: flat pink ember** | **`#ffd2be`** *(REJECT)* | Measured in `REF-08` (`101 px`, `R=255, G=210, B=190` clipped peach-pink). Calibrate daylight hearth/forge embers as deep charcoal bed with tight incandescent orange-amber crevices (`#ff6a18`–`#ffb347` localized bloom) — **never** flat pink, magenta, or neon domes. |

**Additional weathering & shading constraints:**
- **Polychromy (406 BCE):** Use mineral pigments sparingly on monumental stone (Egyptian blue, cinnabar, ochre, restrained gold leaf) — grounded with dust, rain-wash, and crevice AO.
- **Zero tiling / checkerboards:** Break up cobbles, courtyards, plaster, and terrain with multi-scale procedural noise, edge wear, grime drips, and macro-value variation. Any visible checkerboard or Voronoi turtle-shell pattern fails immediately.
- **Exposure balance:** Target grounded shadows (`p02 ≈ 20–45`), crisp midtones (`p50 ≈ 100–145`), and controlled warm highlights (`p98 ≈ 190–236`) without clipped white marble walls or flat high-key framing (`REF-01`'s `p02 = 85.7, p50 = 200.8` shows why front-lit unshaded marble needs shadow framing and lower key contrast).
- **Anachronisms forbidden in default:** Unfinished Olympieion = Peisistratid unfluted poros Doric drums (no Corinthian capitals); zero Lysicrates monument (334 BCE, seen in `REF-07`); zero Stoa of Attalos / Agrippa Odeon; zero fantasy aqueducts, waterfalls, or gilded dome rotundas (`D02`).

---

## 3. Locked Reference Frames (Measured sRGB Luminance)

Every path below is verified on disk. Luminance percentiles use **BT.709 sRGB code values (`0–255`)**: $Y = 0.2126R + 0.7152G + 0.0722B$. For UI-wrapped captures (`REF-09`, `REF-10`), percentiles are measured **strictly inside the embedded `960×540` WebGL canvas** (`bbox [240, 73, 1200, 613]`). Machine-readable hashes and full stats live in [`helium-lookdev-palette.json`](coordination/evidence/helium-lookdev-palette.json).

| ID | PNG Reference | Crop (`W×H`) | District / Role | `p02` | `p10` | `p50` | `p90` | `p98` | Mean RGB | SHA-256 (12) | Look-Dev Note |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | --- | --- | --- |
| `REF-01` | [`gateway.png`](visual-review/gateway.png) | `1440×813` full | Acropolis / Olive Gateway | 85.7 | 109.4 | 200.8 | 213.1 | 217.0 | `182.9, 174.3, 160.4` | `6ef9473372b0` | Warm marble & cobalt sky anchor; **high-key warning** (`p50=200.8`). |
| `REF-02` | [`olive.png`](visual-review/olive.png) | `1440×813` full | Acropolis / Olive & East Colonnade | 21.6 | 35.3 | 105.9 | 179.3 | 207.6 | `115.3, 103.4, 79.0` | `39bbd96f5762` | Target contrast & warm shadow balance; blue triglyphs visible right. |
| `REF-03` | [`street.png`](visual-review/street.png) | `1440×813` full | Tripods / Market Lane (HUD-free) | 24.0 | 58.6 | 127.0 | 198.7 | 205.8 | `143.5, 126.2, 108.1` | `e9d494a8b129` | Primary street look-dev target; Classical tripod replaces Lysicrates. |
| `REF-04` | [`damon.png`](visual-review/damon.png) | `1440×813` full | Tripods / Shop Frontage & Cart | 31.9 | 66.2 | 152.6 | 204.5 | 210.4 | `166.6, 144.2, 120.7` | `dbfa0eaf4ff1` | Close plaster, shuttered timber, cobbles & cart grounding. |
| `REF-05` | [`myrto.png`](visual-review/myrto.png) | `1440×813` full | Tripods / Cloth & Roofs | 28.2 | 71.2 | 143.8 | 200.5 | 208.2 | `162.7, 138.7, 112.1` | `136f9f4b361f` | Draped shade cloth & terracotta; audit sage background house tint. |
| `REF-06` | [`theatre.png`](visual-review/theatre.png) | `1440×813` full | South Slope / Theatre of Dionysus | 24.4 | 37.1 | 110.4 | 169.4 | 181.2 | `126.8, 103.6, 79.1` | `4f5b67d62bc6` | Strong karst/retaining wall contrast; check crowd/stone colour variance. |
| `REF-07` | [`previous-street.png`](visual-review/previous-street.png) | `1280×720` full | **Negative baseline** (HUD + Lysicrates) | 26.6 | 49.9 | 122.4 | 192.8 | 206.1 | `145.1, 117.0, 87.3` | `ac06660617dd` | Retired WebGPU capture; proves removal of 334 BCE monument & HUD. |
| `REF-08` | [`helium-westgates-cluster-fixed-20261218.png`](coordination/visuals/helium-westgates-cluster-fixed-20261218.png) | `1440×810` full | Kerameikos / Dry Verge Stall | 25.0 | 58.8 | 140.1 | 198.1 | 211.9 | `135.7, 132.2, 121.6` | `33cdaf3b39e4` | Dry grass & poros reference; **open defect: `#ffd2be` flat-pink ember**. |
| `REF-08-R3` | [`helium-r3-shields-fixed-20261218.png`](coordination/visuals/helium-r3-shields-fixed-20261218.png) | `1440×810` | Kerameikos / Sacred Way (HUD-free, Round 3) | 36.7 | 49.1 | 117.6 | 202.0 | 217.9 | `131.2, 120.7, 106.8` | `1adb6e5512be` | Supersedes `#ffd2be` pink wash & overlapping shields (`REF-08`): 2 spaced *aspides*, dark charcoal/orange ember cracks, grounded stall & rack. |
| `REF-09` | [`helium-westgates-last2-after-20261218.png`](coordination/visuals/helium-westgates-last2-after-20261218.png) | `960×540` crop | Kerameikos / Eridanos Channel (after) | 44.0 | 60.0 | 135.2 | 215.8 | 235.2 | `132.5, 134.1, 134.4` | `e0aa709b836b` | `D09` proof pair vs submerged [`before`](coordination/visuals/helium-westgates-last2-20261218.png) (`p50=106.2`); wet coping vs dry stone. |
| `REF-10` | [`helium-circuit-survey-after-20261218.png`](coordination/visuals/helium-circuit-survey-after-20261218.png) | `960×540` crop | Attic Watercourse / Outer Hills | 54.8 | 70.6 | 108.5 | 161.1 | 177.0 | `110.1, 112.7, 118.0` | `7519bf26ae60` | Late-summer dry hills, low-sun reflection, distant tree silhouettes. |
| `REF-11` | [`helium-r3-ref-agora-20261218.png`](coordination/visuals/helium-r3-ref-agora-20261218.png) | `1440×810` | Classical Agora open square (16:00, HUD-free) | 18.8 | 46.0 | 161.7 | 210.6 | 219.8 | `144.7, 141.2, 134.4` | `fdc46855c620` | Open beaten-earth *Plēthousa Agora*, market sails, ox-cart, tripod column, distant stoas. |
| `REF-12` | [`helium-r3-ref-piraeus-20261218.png`](coordination/visuals/helium-r3-ref-piraeus-20261218.png) | `1440×810` | Piraeus Kantharos Harbour quay (16:30, HUD-free) | 32.3 | 107.8 | 155.7 | 196.7 | 205.4 | `152.4, 153.6, 153.3` | `b35015d20c2d` | Baseline coastal anchor; flags unsupported pointed amphorae, thin grey awning slab & sparse/repeating quay paving for Round 4. |
| `REF-12-R4` | [`helium-r4-ref-piraeus-after-20261218.png`](coordination/visuals/helium-r4-ref-piraeus-after-20261218.png) | `1440×810` | Piraeus Kantharos Harbour quay (Round 4, HUD-free) | 20.2 | 95.3 | 155.7 | 201.6 | 209.4 | `150.3, 148.3, 146.4` | `29faf14bc7b8` | Passed shelters, amphora racks & varied quay paving; Round 5 targets crowding, smoothed amphorae, chamfered bollards & crew silhouettes. |
| `REF-13` | [`helium-r3-ref-courtyard-20261218.png`](coordination/visuals/helium-r3-ref-courtyard-20261218.png) | `1440×810` | Domestic *oikia* threshold, House of Nikias (10:00, HUD-free) | 20.2 | 31.8 | 71.4 | 177.2 | 193.7 | `110.3, 89.0, 77.7` | `1ee360f40417` | Gold-standard close-up material anchor: oak double door, oxidized bronze knockers/hinges, oil lamp, wreath, shuttered window, wicker & ivy. |
| `REF-13-R4` | [`helium-r4-ref-nikias-after-20261218.png`](coordination/visuals/helium-r4-ref-nikias-after-20261218.png) | `1440×810` | Domestic *oikia* threshold, House of Nikias (Round 4, HUD-free) | 20.5 | 32.0 | 70.4 | 177.3 | 194.1 | `109.8, 88.6, 77.6` | `f9a2f85efab3` | Refines `REF-13`: wall cleat added & daylight lamp halo removed. |
| `REF-14` | [`helium-r4-ref-oikia-interior-20261218.png`](coordination/visuals/helium-r4-ref-oikia-interior-20261218.png) | `1440×810` | Domestic *oikia* interior courtyard, House of Nikias (SE-Diagonal, HUD-free) | 15.9 | 38.6 | 99.0 | 198.1 | 234.9 | `117.6, 103.5, 95.2` | `b5d55b8e9d95` | Interior *oikia* courtyard hero (`house-of-nikias` SE-Diagonal): all 12 landmarks + open lightwell. |

All six districts now carry live full-bleed `1440×810` (or `960×540` crop) PNG anchors, including the `REF-14` interior *oikia* courtyard hero and Round 4 updates (`REF-12-R4`, `REF-13-R4`).

> **Round 5 target (`REF-12-R4` Kantharos quay):** achieve Emporion **Port Density Standard** crowding, smoothed amphorae, chamfered bollards & crew silhouettes; [`helium-r3-refs-chrome.json`](coordination/evidence/helium-r3-refs-chrome.json) provides Round 3 look-dev proof only (no rAF `frameStats`, not `D03` perf-certified).

---

## 4. Standard 6-View Look-Dev Loop & Pass Checklist (`D09`)

Every visual round runs the tight **render → inspect 1:1 → fix worst 3 → re-render matched pair → independent critic** loop ([`WORKFLOW.md`](visual-review/WORKFLOW.md), [`RENDERING.md`](coordination/RENDERING.md), [`CRITICS.md`](coordination/CRITICS.md)):

1. **Camera & Capture Rules**
   - Baseline backend: **Three.js r185 WebGL 2** at **`1440×810`**, standing eye height **`1.68 m`**, **HUD hidden** for clean pixel inspection.
   - Capture **6 keyed views** per district round (1. Hero arrival, 2. Reverse look-back, 3. Material/threshold close-up, 4. Water/flora/terrain edge, 5. Elevation/skyline check, 6. Contrasting-hour shot — e.g. `9:00` vs `15:25`/`17:00`), plus **walk legs** in motion.
   - Record **unique filenames** (never overwrite prior PNGs) and pair matched before/after renders. Verify `__ATHENS` telemetry (pose, grounding, renderer, hour, counts); flag missing getters explicitly.
2. **Hard Pass Gates (any failure returns the round)**
   - **Performance (`D03`):** `≥ 30 FPS` per view & walk leg (aim `60 FPS`), **`max rAF ≤ 100 ms`** — report hardware, cold start, renderer & motion scale.
   - **Hygiene:** **`0` console errors**, **`0` HTTP 404s** (including `/favicon.ico`), **`0` `GL_INVALID_OPERATION` / shader attribute warnings**.
   - **Grounding & History:** Live visual check in Chrome confirms zero submerged/floating props (headless `Contacts: None` never suffices), zero checkerboards, zero flat-pink embers, zero post-406 BCE anachronisms.
   - **Luminance & Color:** Compare crop percentiles against §2–§3 (`tools/colorstats.mjs` targets legacy `refs/refN.png`; use the BT.709 script pattern recorded in [`helium-lookdev-palette.json`](coordination/evidence/helium-lookdev-palette.json) for live captures).
   - **Drift & Accountability:** List short SHA-256 hashes of every modified shared file, post **one milestone** on `docs/coordination/timeline.html` (`D08`), and submit matched evidence to an **independent critic** (`CRITICS.md`) — never self-approve.

---

## 5. Fire, Embers & Smoke (one kit for every fire)

Every flame, bed of coals, lamp and wisp of smoke comes from [`src/materials/fire-kit.js`](../src/materials/fire-kit.js). A maker says what burns and how wide its bed is, and gets the flame, the fuel, the smoke and the light at night:

```js
import {fires} from '../materials/fire-kit.js';
root.add(fires([['altar',{x,y,z,bowl:.4}],['wick',{x,y,z}]],'my-altar:fire'));
```

- **Kinds:** `wick`, `torch`, `brazier` (charcoal), `altar` and `hearth` (split wood), `coals`, `oven`, `incense`, and `flue` for smoke from a vent. `y` is the top of the fuel or the mouth of the lamp, `bowl` the inner radius of the vessel in metres. `height` and `smoke` can be set by hand.
- `fire(kind,where)` gives one fire as a geometry, to merge or to copy in an `InstancedMesh` that wears `fireMaterial()`. It keeps its kind and size through merging, turning and scaling.
- `mesh.userData.fireStill=true`: no wind reaches it. `mesh.userData.fireLean=[x,z]`: the bearer walks. `mesh.userData.indoors=true`: it does not light the street.
- **Drawing:** [`src/materials/gl-fires.js`](../src/materials/gl-fires.js) draws all fires in view in four draws: smoke, flames, wood, charcoal. A flame is walked through as a body of gas, so it does not turn with the eye. Smoke and flames share one wind.
- **Light:** [`src/core/night-lights.js`](../src/core/night-lights.js) reads the same fires.
- [`src/arch/temple-fire.js`](../src/arch/temple-fire.js) keeps its old names and now asks the kit.
- `test/fire-kit.test.mjs` fails when a maker declares a flame, wick or smoke of its own.

Beds of coals built into a vessel may keep the `ember` finish. The older shaders (`gl-brazier.js`, `gl-wick-fire.js`, `gl-hearth-smoke.js`) stay for ember beds, the two far smoke columns over the town and old names. Do not start new work with them.

*Companion data:* [`docs/coordination/evidence/helium-lookdev-palette.json`](coordination/evidence/helium-lookdev-palette.json) · *Historical source of truth:* [`docs/RECONSTRUCTION.md`](RECONSTRUCTION.md) · *Scene catalogue:* [`tools/city-scenes.mjs`](../tools/city-scenes.mjs)

---

## Interface

The interface is a museum label laid over a view. Code: `src/ui/experience.{js,css}`, with `atlas.js` (map), `photo.js`, `touch.js`, `settings.js`; words and citations: `src/data/places.js`.

- **Two surfaces only.** Short words (a place name, a direction, a button) stand straight on the picture with a soft shadow. Anything to read sits on a pale card (`#f6efdf`, ink `#22282a`). No glass panels, borders, glows, meanders or imitation Greek letters.
- **Type.** Iowan Old Style or Palatino for names and reading; Optima or Gill Sans for controls. Greek names are set in Greek. No capitals with wide spacing.
- **One accent**, Attic clay `#a8432a`, for the next step and the evidence marks. Aegean blue-green `#1f5a63` marks places visited and links.
- **Evidence marks.** Full disc: known. Half disc: inferred. Open ring: invented. Always with the word beside it. Every label has all three statements and a list of sources.
- **Quiet by default.** While walking there is a compass, a dot in the middle and three small buttons. A place names itself on arrival, then the name leaves. Labels open only when asked.
- **The title comes first.** `src/ui/threshold.js` shows it within a second, over the still picture; a choice made then is carried out when the city opens.
- **Three quiet offers**, one at a time, at the bottom of the picture (`src/ui/moments.js`): look closely at an object (`src/data/objects.js`), sit down and let the day go by, look at a view (`src/data/outlooks.js`). Each guided walk ends at a view.
- **Sound levels are measured**, not guessed: `tools/sound-levels.js`. From three metres nothing is louder than people talking; places lie between -35 and -25 LUFS.
- **The title is the city.** The loading picture is the live title view, taken again with `tools/title-picture.sh`. Retake it when the Dipylon changes, or the two will not match.
- **Story talks** (`src/game/talk.js`; words in `story-text.js`, quests in `story-acts.js`, both plain data). Full picture, two 5 % bars, words low on a soft dark gradient. Hero and partner 1.15 to 1.5 m apart, eyes a third from the top, background soft, every second line of the other person over a shoulder. The camera stays on one side of the pair. A warm lamp beside the lens (`talkFill` in `src/living/folk.js`) sits about one and a half stops under the sun and gives way where the sun already falls. One line of text at a time: a control hint waits until the narration has gone.
- **Motion.** Slight head movement by default, none if the system or the visitor asks. A system request for reduced motion also stops the opening camera move.
- **Check** at `1440×900`, `390×844` and `844×390` with `tools/ui-shots.mjs`, with text at its largest once.
