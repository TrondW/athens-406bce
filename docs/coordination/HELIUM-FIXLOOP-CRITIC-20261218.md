# Independent Critic Audit — Helium Fix Loop & D09 Update (2026-12-18)

- **Reviewer:** `helium-visual-critic` (independent; zero authorship of the audited edits or captures)
- **Author under review:** coordinator `helium`
- **Task context:** `west-gates` (plus shared rendering/tooling/orchestration changes)
- **Overall verdict:** **PARTIAL — RETURN Fix 4 (`west-gates` relocated stall/rack placement)**; **PASS** Fixes 1, 2, 3 and the `D09` orchestration documentation updates. Do not close `west-gates` until the stall/rack interpenetration, tree/canopy clearance, and uncaptured verification legs are resolved.

## Verified file fingerprints (SHA-256, first 12 hex)

| File | SHA-256 | Matches brief |
| --- | --- | --- |
| `src/core/gl-water.js` | `051d91bc363f` | Yes |
| `tools/west-gates.html` | `0693adc58ac0` | Yes |
| `src/materials/parthenon.js` | `0b9def627462` | Yes |
| `src/city/market-pitches.js` | `d16a843aff34` | Yes |
| `src/city/athens_living_props.js` | `be3740bb7081` | Yes |
| `AGENTS.md` | `11ecbdbbbb60` | Yes |
| `docs/coordination/DECISIONS.md` | `9c8961440f73` | Yes |
| `docs/coordination/README.md` | `37b39229ce84` | Yes |

## Per-item verdicts

### 1. `src/core/gl-water.js` (`051d91bc363f`) — **PASS** (minor nit)
- **Code check:** Confirmed execution order in `src/core/gl-engine.js:608-610` (`this.water.update(dt)` runs before `this.post.render(dt, stages)`). Guard at `src/core/gl-water.js:358` (`if (sun?.castShadow && renderer.shadowMap.enabled && !sun.shadow.map) return reset();`) skips frame 0 planar reflection capture until `post.render()` allocates `sun.shadow.map` with a comparison depth format, resetting `active`, `stats`, and `uWaterCoverage`.
- **Evidence check:** `GL_INVALID_OPERATION` dropped from **111** each in `circuitSurvey` and `circuitSurveyHour8` (`docs/coordination/evidence/helium-field-chrome.json`) to **0** in `circuitSurveyAfter` (`docs/coordination/evidence/helium-fixloop-after-chrome.json`).
- **Tests run:** `node --test test/gl-water.test.mjs test/chamber-light.test.mjs` — **13/13 pass**, 0 warnings.
- **Nit / limit:** `sun.shadow?.map` would be marginally safer against mock lights lacking `.shadow`. On `precompile=0` frame 0, reflection safely stays off for 1 frame and recovers on frame 1; however, `precompile=0` and `?survey&hour=8` were **not** re-captured after this edit.

### 2. `tools/west-gates.html` (`0693adc58ac0`) — **PASS**
- **Code check:** Inline SVG `<link rel="icon" ...>` on line 6 matches `index.html:6` verbatim.
- **Evidence check:** `/favicon.ico` HTTP 404 dropped from **1** (`circuitSurvey`) to **0** in both `circuitSurveyAfter` and `westGatesLast2After` (`httpErrors: []`, `failedRequests: []`).

### 3. `src/materials/parthenon.js` (`0b9def627462`) — **PASS**
- **Code check:** Line 94 guards `mesh.geometry.hasAttribute('aux')?attribute('aux','vec4'):vec4(0)` matching the `color` attribute guard on line 87.
- **Tests run:** `node --test test/chamber-light.test.mjs` — **1/1 pass**, zero `AttributeNode: "aux" not found` warnings.

### 4. `src/city/market-pitches.js` (`d16a843aff34`) & `src/city/athens_living_props.js` (`be3740bb7081`) — **RETURN** (channel clear: **PASS**; new site: **RETURN**)

#### What passed (1:1 matched pair)
- `docs/coordination/visuals/helium-westgates-last2-20261218.png` (`1440×810`) vs `docs/coordination/visuals/helium-westgates-last2-after-20261218.png` (`1440×810`): pixel-identical camera framing, sky, funerary monuments, and route table (`Z2 court` 55.2 m → 55.1 m, `Channel probe` 40.1 m, 0 airborne, `Contacts: None`, `Complete`).
- The wet Eridanos channel is **completely free** of the submerged armorer stall, canopy posts, glowing forge block, floating planks/tables, bronze vessels, and shield/spear rack. Water reflections and ashlar coping read cleanly.

#### Concrete defects found (1:1 close-up + 3D coordinate verification)
Inspecting `docs/coordination/visuals/helium-westgates-stall-relocated-20261218.png` (`1280×720`) and projecting `stall=(-757,-729, rotY=-0.41)`, `sacks=(-753,-725, ry=-0.41)`, `rack=(-761,-729, ry=-0.41)` with `guyPoints()` and `rackGeo` reveals:

1. **RETURN (Severe) — Hard 3D interpenetration between `Stall FL` post and stacked wooden crates:**
   - Transforming `Stall FL` local corner `(-2.4, +1.75)` into world space gives `(-759.90, -728.35)`.
   - In `rack` local coordinates (`ry = -0.41`), `Stall FL` lands at **`(1.27, 0.16)`** (`r = 0.084 m`), **directly inside** the stacked crates in `rackGeo` (`src/city/athens_living_props.js:3588-3589`, occupying `x ∈ [+1.04, +1.80]`, `z ∈ [-0.37, +0.37]`, heights up to `1.00 m`).
   - Confirmed visually in the close-up: the stacked brown crates are jammed right around the base of the front-left stall post behind the counter.
2. **RETURN (Moderate) — Awning roof / rear-right corner crowds foreground/midground tree trunks:**
   - In the close-up PNG, the right end of the red-brown canopy terminates directly behind/against the large dark tree trunk and secondary forked trunk with near-zero visual clearance between canopy, branches, and a live armorer's forge.
   - Move the stall clear of tree trunks/canopies (and reconsider placing an active coal forge immediately beside Kerameikos funerary precinct terrace walls and mature trees).
3. **RETURN (Moderate) — Guy-rope stake proximity & visual tangle with grain sacks:**
   - `Guy 1` (`FL`) stake lands at `(-760.55, -728.15)` — only **0.96 m** from the rack origin (`(0.75, 0.61)` in rack local space, **`0.27 m`** in front of the `z=+0.34` drying rack shelf).
   - `Guy 3` (`FR`) stake lands at `(-755.20, -725.82)`, **2.35 m** behind the sacks at `(-753.0, -725.0)`. From the capture camera `(-748.5, -721.5)`, the guy rope (`az ≈ -6.2°..-8.6°`) projects directly onto the pinched knot of the leftmost white sack, visually reading as if the awning is tied down to a flour sack.
   - Grounding note: `bags` use `ringBed(marketGround, a, b, .176 * sc)` and show contact shadows on grass, so they are seated rather than floating, though their bright unweathered white/cream silhouette stands out strongly in direct sun.
4. **Minor visual / capture-hygiene defects:**
   - Secondary foreground tree's fluted buttress roots terminate abruptly on grass (pre-existing tree mesh, exposed by this framing).
   - Emissive pink coal bed on top of the stone forge reads slightly flat/pastel in full daylight.
   - `helium-westgates-stall-relocated-20261218.png` is `1280×720` with live HUD chrome (`J Journal`, `N Map`, `H Help`, reticle) instead of a clean `1440×810` HUD-free plate.
   - **Matched-pair framing mismatch on `circuit`:** `helium-circuit-survey-20261218.png` is **`1440×870`** (all 5 rows visible), whereas `helium-circuit-survey-after-20261218.png` is **`1440×810`** (cropping the bottom 2 rows, `Western outlet` and `Eastern inlet`, below the fold).

#### Required retest for Fix 4
1. Reposition `rack` (and/or `stall` + `sacks`) so **every** stall post, guy-rope stake, crate box, shield rack, sack, and tree trunk/canopy has clean measured clearance (e.g. `≥ 1.0 m` between `rackGeo` bounding box and all stall posts/stakes, and clear sightline/separation between `Guy 3` and the sacks).
2. Re-capture at `1440×810` with HUD off (plus a second angle showing the back/right tree clearance and the rack/post gap).
3. Run `tools/west-gates.html?last=2`, `?inhabited&last=2`, and `?survey&hour=8` on the revised coordinates and attach clean matched PNGs (ensuring full results table visibility in both before and after shots).

### 5. Orchestration & guideline updates (`AGENTS.md`, `DECISIONS.md`, `README.md`) — **PASS**
- All relative markdown links in `AGENTS.md`, `docs/coordination/DECISIONS.md`, and `docs/coordination/README.md` resolve cleanly (0 broken links).
- `AGENTS.md` Rule 8, `DECISIONS.md` `D09`, and `README.md` Orchestration checklist + `D01–D09` table link are internally consistent and aligned with `D01–D08`.

## Open items & disclosures verified — **OPEN**
- **`upperEridanos` uphill slope:** Clearly visible in both `helium-circuit-survey-20261218.png` and `helium-circuit-survey-after-20261218.png` — the water channel runs starkly uphill toward the horizon sky. Correctly kept open.
- **Pre-existing `keram (-692, -772)` wall contact:** Untouched and still open.
- **Missing `__ATHENS` telemetry getters:** `getHour()` and `setCamera()` remain absent (`hour: null` in `helium-field-chrome.json`; `src/athens_main.js:711` exposes `engine` directly).
- **Uncaptured checks after these edits:** `?survey&hour=8`, full `west-gates.html` (all routes), `?inhabited&last=2`, and `precompile=0` frame 0.
- **Performance note:** `westGatesLast2After` reports `avgFps: 59.75`, `maxMs: 83.4 ms` (`westGatesLast2AfterFinal`: `59.65 fps`, `maxMs: 83.3 ms`) — passes `D03` (`≤ 100 ms`), though not directly comparable to earlier full-route `westGatesArch` (`maxMs: 700 ms`) or `westGatesInhabited` (`maxMs: 533.3 ms`).
- **Downstream SHA-256 drift / board gap:** `src/city/market-pitches.js` (`d16a843aff34`) and `src/city/athens_living_props.js` (`be3740bb7081`) drifted from prior baselines and are **not** listed in `docs/coordination/tasks.json` inputs; notify `east`, `water-port`, `roads-survey`, and `flora` owners manually when relocating again.

---

## Round 1b Addendum — Fix 4 Clearance Retest (2026-12-19)

- **Reviewer:** `helium-visual-critic` (independent)
- **Updated SHA-256 verified:** `src/city/athens_living_props.js` → **`615e9fe753c4`**; `src/city/market-pitches.js` unchanged (`d16a843aff34`).
- **Evidence inspected 1:1:** `docs/coordination/visuals/helium-westgates-cluster-fixed-20261218.png` (`1440×810`, WebGL 2, `errs=0` per `docs/coordination/evidence/helium-cluster-verify.mjs`).
- **Fix 4 Round 1b verdict:** **PASS (scoped to stall/rack/sacks 3D clearance & static visual check)** — resolves the prior Round 1 `RETURN` defects; `west-gates` board task itself remains **OPEN** pending route replays and remaining disclosures below.

### Independent 3D math verification (`stall=(-757.0,-729.0)`, `rack=(-762.6,-731.7)`, `sacks=(-752.4,-724.6)`, all `ry=-0.41`)
- **`rackGeo` crates world center:** `(-761.33, -731.06)` (brief rounded `(-761.30, -731.11)`).
- **Stall corners & stakes vs. `rackGeo` (slatted rack `x∈[-0.95,+0.95], z∈[-0.34,+0.34]`; crates `x∈[+1.04,+1.80], z∈[-0.37,+0.37]`):**
  - `FL` (`-759.90, -728.35`): **`3.06 m`** to crate center (`2.59 m` to crate box, `3.31 m` to rack box) — interpenetration eliminated.
  - `BL` (`-758.50, -731.56`): **`2.87 m`** to crate center (`2.31 m` to crate box, `3.09 m` to rack box).
  - `Guy 1` (`FL`, `-760.55, -728.15`): **`3.02 m`** to crate center (`2.55 m` to crate box, `3.15 m` to rack box).
  - `Guy 0` (`BL`, `-758.80, -732.18`): **`2.77 m`** to crate center (`2.18 m` to crate box, `2.85 m` to rack box).
- **Individual grain sacks vs. `Guy 3` (`-755.20, -725.82`) & `FR` post (`-755.50, -726.44`):**
  - Cluster center: **`3.05 m`** to `Guy 3`.
  - Closest individual bag (`-752.68, -724.79`, `r≈0.30 m`): **`2.72 m`** to `Guy 3` (`~2.42 m` edge-to-stake), **`3.26 m`** to `FR` post.

### Direct 1:1 visual observations
- **Rack / post clearance confirmed:** The slatted drying rack stands visibly clear to the left of the `FL` post with open grass daylight separating it from the awning bay (the wooden crates visible under the canopy beside the jar and stone forge belong to the stall's own built-in `type: 3` furniture).
- **Awning / tree-trunk gap confirmed:** From `(-755.5, -718.5)`, clear sky and funerary precinct masonry separate the right-rear canopy corner, `BR` post, and `Guy 2` stake from the dark tree trunk on the right; the apparent overlap in the Round 1 shot was oblique line-of-sight parallax. Tree branches overhang above-right, clear of the roof fabric vertically.
- **Minor / remaining caveats (keep `west-gates` OPEN):**
  - `helium-westgates-cluster-fixed-20261218.png` shows only the leftmost edge of the cream sack cluster at the far right margin; include one frame showing the full sack trio clear of the right-side tree trunk on the next capture.
  - Capture script did not hide HUD (`J Journal`, `N Map`, `H Help`, reticle) or log rAF frame stats.
  - Re-run `tools/west-gates.html?last=2`, `?inhabited&last=2`, and `?survey&hour=8` on `athens_living_props.js` `615e9fe753c4` before submitting `west-gates` for board acceptance.
  - Art polish note: emissive pink coal bed on the stone forge still reads pastel in full daylight; `upperEridanos` uphill slope, `keram (-692, -772)`, cropped `circuit-survey-after` bottom rows, and missing `__ATHENS.getHour()`/`setCamera()` remain open.

---

## Round 2 Addendum — Forge Embers, `getHour`, `LOOKDEV_BIBLE`, Hour 8 & Inhabited Replay (2026-12-19)

- **Reviewer:** `helium-visual-critic` (independent; zero authorship of Round 2 edits or captures)
- **Round 2 overall verdict:** **PASS** on all 5 Round 2 deliverables (`LOOKDEV_BIBLE.md`, WebGL 2 charcoal ember shader, TSL alignment, `getHour()`, `README.md` checklist) and **PASS** on `?survey&hour=8` (`60.00 FPS`, `maxMs = 16.8 ms`, `0` errors) + wide HUD-free stall/sacks framing. **`west-gates` board task stays OPEN** due to the `449.9 ms` peak frame hitch in `?inhabited&last=2` (`D03` limit `≤ 100 ms`), the overlapping Olympic-ring hoplite shields (Round 3 target), and previously disclosed `upperEridanos` / `keram (-692, -772)` items.

### Verified SHA-256 fingerprints (first 12 hex)

| File | SHA-256 | Matches brief |
| --- | --- | --- |
| `docs/LOOKDEV_BIBLE.md` | `d297bb3b8c97` | Yes |
| `docs/coordination/evidence/helium-lookdev-palette.json` | `2865711c4c90` | Yes |
| `src/materials/gl-finish.js` | `addf9f8d746d` | Yes |
| `src/city/athens_living_props.js` | `75064316571b` | Yes |
| `src/athens_main.js` | `93ee861a3098` | Yes |
| `docs/coordination/README.md` | `5656599ec077` | Yes |

### Per-item verdicts & 1:1 visual inspection

1. **Forge charcoal ember shader — `src/materials/gl-finish.js` (`addf9f8d746d`) & `src/city/athens_living_props.js` (`75064316571b`): PASS**
   - **Matched 1:1 pair:** `helium-r2-stall-forge-hudfree-20261218.png` (`1440×810`) → `helium-r2-stall-forge-coals-20261218.png` (`1440×810`), pixel-identical camera/lighting/HUD-free framing.
   - **Result:** The blown-out flat pastel peach-pink dome (`#ffd2be`) is **completely eliminated**. The coal bed now renders as deep ash/charcoal lumps streaked with localized incandescent orange-amber crevices. Zero shader warnings, zero z-fighting, zero banding. Uses floating-origin-safe `afOrigin` + `modelMatrix * instanceMatrix * transformed`.
   - **Minor parity / geometry nits (Round 3+):**
     - Polarity mismatch between backends: WebGL 2 (`gl-finish.js:340`) glows in noise **valleys** (`1. - smoothstep(.26, .54, cVal)`), whereas TSL (`athens_living_props.js:548-552`) glows on noise **peaks** while `bumpMap(charcoal, 0.85)` raises peaks. Align TSL to recessed cracks when WebGPU is next inspected.
     - Coal heap mesh silhouette remains a smooth dome up close; optional vertex lumpiness would add realism.
2. **Wide HUD-free stall/sacks/rack/tree view (`helium-r2-stall-sacks-wide-20261218.png`, `1440×810`): PASS**
   - **All three cream grain sacks** are now fully visible in frame, cleanly grounded with contact shadows, spaced cleanly from each other, and well clear of `Guy 3`, `FR` post, and the dark foreground tree trunk.
   - Left slatted drying rack stands clearly separated behind/left of `FL` post; sky and funerary masonry cleanly separate the right-rear canopy corner and `BR` post from both tree trunks.
   - All visible stall props (folding X-stools, anvil stump + iron anvil, terracotta jar, built-in stacked crates, bronze pitchers/cauldron on counter, foreground small table) sit grounded with zero floating or interpenetration except the overlapping **hoplite shields** flagged below.
3. **`?survey&hour=8` `fullPage` (`helium-r2-survey-hour8-20261218.png`, `1440×870`): PASS** (except open `upperEridanos` slope)
   - All 5 route rows uncropped (`Thriasian −`, `Thriasian +`, `Sacred Way`, `Western outlet`, `Eastern inlet`), `0` airborne, `Contacts: None`, `Complete`.
   - Telemetry: **`runtimeHour = 8`**, `60.00 FPS`, `avgMs = 16.67`, `p95Ms = 16.8`, **`maxMs = 16.8 ms`**, `0` errors / target warnings / HTTP errors. Crisp morning sky, long left-bank shadows, and foreground water glint visually match `hour = 8`.
   - Disclosed open item: `upperEridanos` channel visibly slopes uphill into the horizon sky.
4. **`?inhabited&last=2` `fullPage` (`helium-r2-westgates-inhabited-20261218.png`, `1440×810`): PASS (channel & console) / OPEN (perf hitch `449.9 ms`)**
   - Both rows uncropped (`Z2 court` `55.6 m`, `Channel probe` `40.0 m`), `0` airborne, `Contacts: None`, `Complete`, `runtimeHour = 15.25`, `0` errors / target warnings / HTTP errors. Eridanos channel remains completely clear with inhabitants enabled.
   - **Performance gate (`D03`):** `avgFps = 56.45`, `p95Ms = 16.8 ms`, **`maxMs = 449.9 ms` (`> 100 ms` threshold)** — keep open until the hitch is profiled/fixed.
   - Note: no residents or animals appear inside this final channel-probe framing; inhabited storytelling review (`D04`) should still capture live actors/activity along the street/Z2 court.
5. **`docs/LOOKDEV_BIBLE.md` (`d297bb3b8c97`), `src/athens_main.js` (`93ee861a3098`), & `docs/coordination/README.md` (`5656599ec077`): PASS**
   - Zero broken markdown links across `docs/LOOKDEV_BIBLE.md` and `docs/coordination/README.md`.
   - Strong `D02` precedence (explicitly subordinates archived fantasy `ART_BIBLE.md` and `VISUAL_QUALITY_GATE.md`; notes Copernicus GLO-30 radar rather than LiDAR). Clean `D09` alignment (`__setHudVisible(false)`, `__enterWalk`, `fullPage: true`, `__ATHENS.getHour()` / `__getHour()`, `THEMISTOCLEAN_WALL_RING`, positional `resolveCapsule()`).
   - Minor doc update note: `REF-08` still cites `#ffd2be` as an open defect (accurate for that earlier PNG); update `LOOKDEV_BIBLE.md` once Round 3 fixes the shields and locks a replacement Kerameikos stall anchor.

### Open follow-ups for Round 3+
- **Round 3 defect — overlapping "Olympic-ring" hoplite shields:** Clearly visible in both `helium-r2-stall-forge-coals-20261218.png` and `helium-r2-stall-sacks-wide-20261218.png` — three bronze *aspis* shield rims on the weapon rack physically intersect one another. Space or shingle them cleanly with positive depth/lateral offset.
- **Inhabited perf hitch:** Profile/fix `maxMs = 449.9 ms` on `?inhabited&last=2` (`D03` requires `≤ 100 ms`).
- **Pre-existing art/geo items:** `upperEridanos` uphill slope, `keram (-692, -772)` wall contact, abrupt fluted tree-root bases on flat grass, TSL/WebGL ember crack-vs-peak polarity nit, smooth coal dome silhouette, `precompile=0` frame 0 check, and `setCamera()` getter if desired.
- **Downstream SHA-256 drift:** Notify owners of `src/athens_main.js` (`93ee861a3098`), `src/materials/gl-finish.js` (`addf9f8d746d`), and `src/city/athens_living_props.js` (`75064316571b`).

---

## Round 3 Addendum — Hoplite Shields, TSL Valley Parity & `REF-11/12/13` Anchors (2026-12-19)

- **Reviewer:** `helium-visual-critic` (independent; zero authorship of Round 3 edits or captures)
- **Round 3 overall verdict:** **PASS** on the hoplite shield spacing (`6.4 cm` clear gap), TSL ember valley-crack parity, and `docs/LOOKDEV_BIBLE.md` Round 3 anchor expansion (`0` broken links). **`REF-12` (Piraeus Kantharos Harbour) exposes 3 severe defects for Round 4** (unsupported pointed amphorae, paper-thin unframed grey awnings, repeating orthogonal quay paving grid). `west-gates` remains **OPEN** on the previously disclosed `449.9 ms` inhabited perf hitch, `upperEridanos` uphill slope, and `keram (-692, -772)`.

### Verified SHA-256 fingerprints (first 12 hex)

| File | SHA-256 | Matches brief |
| --- | --- | --- |
| `src/city/athens_living_props.js` | `b25d2df2a8fc` | Yes |
| `docs/LOOKDEV_BIBLE.md` | `c3230609792e` | Yes |

### Per-item verdicts & 1:1 visual inspection (`1440×810` HUD-free, `0` errors/warnings/HTTP errors)

1. **Hoplite shields & TSL valley parity — `src/city/athens_living_props.js` (`b25d2df2a8fc`): PASS**
   - **Matched 1:1 pair:** `helium-r2-stall-forge-coals-20261218.png` → `helium-r3-shields-fixed-20261218.png`.
   - **Math & pixel check:** 2 *aspides* at `[0.43, 1.31]` (`Δ=0.88 m`, outer rim `r=0.38+0.028=0.408 m`) yield **`6.4 cm` clear daylight gap** — Olympic-ring interpenetration is **100% eliminated**. Flanking spears at `[-0.20, -0.04]` and `[1.76, 1.92]` clear the bronze rims cleanly (`3.8 cm` left, `1.8 cm` right).
   - **TSL parity (`lines 548-555`):** `crackMask` / `coreMask` now glow inside recessed noise valleys, matching WebGL 2 `gl-finish.js:340`.
   - **Minor polish:** Corinthian helmets on counter still read slightly bell-like up close; shields lack painted blazon/porpax relief.
2. **`REF-11` Classical Agora (`helium-r3-ref-agora-20261218.png`, `hour=16`): PASS (minor polish)**
   - Open beaten-earth square with colonnaded stoas (zero Stoa of Attalos), market sails, Ionic tripod column, marble benches, classical bronze statues, and dappled plane-tree shade — zero checkerboard tiling.
   - **Minor notes:** Tripod bowl at top of the Ionic column is clipped by the upper frame edge; foreground wooden hand-cart shafts extend level into air without an obvious kickstand leg; distant right-midground tree trunk meets dusty ground with abrupt fluted edges.
3. **`REF-12` Piraeus Kantharos Harbour (`helium-r3-ref-piraeus-20261218.png`, `hour=16.5`): BASELINE ONLY — 3 SEVERE DEFECTS FOR ROUND 4**
   - **Severe (1) — Unsupported pointed *amphorae*:** Left foreground dark-terracotta transport amphorae balance impossibly upright on needle points on the flat stone quay, with zero wooden racks/rings and visibly faceted low-poly seams.
   - **Severe (2) — Paper-thin unframed grey shelter canopies:** Left foreground & mid-left awnings are razor-thin flat grey slabs sitting atop bare dark cylinders with zero rafters, crossbeams, cloth sag, or lashings.
   - **Severe (3) — Repeating orthogonal grid/waffle tiling across limestone quay:** Clearly visible repeating square/stripe grid violates `LOOKDEV_BIBLE.md` §2.
   - **Moderate (4) — Missing wet waterline band & block bollards:** Quay coping lacks the dark wet algae/low-roughness splash band (`LOOKDEV_BIBLE.md` §1.4); bollards are crisp unweathered rectangular blocks; anchored merchant ship crew read as stiff featureless mannequins.
4. **`REF-13` House of Nikias threshold (`helium-r3-ref-courtyard-20261218.png`, `hour=10`): PASS (gold-standard close-up; 2 minor nits)**
   - Exceptional material craft: oak double doors, verdigris bronze strap hinges & ring knockers, plaster micro-variation, shuttered window, laurel wreath, marble plinths, broom, ivy, terracotta pitcher, wicker basket.
   - **Minor nits:** Short dark diagonal timber beam stub above the right wall sconce ends bluntly mid-plaster with no visible bracket/support; hanging lamp shows an oversized radial bloom halo in `10:00` shade; left wall botanical plaque is cropped at frame edge. Properly disclosed as exterior threshold (not interior court).
5. **`docs/LOOKDEV_BIBLE.md` (`c3230609792e`): PASS** (0 broken links)
   - Cleanly logs `REF-08-R3`, `REF-11`, `REF-12`, and `REF-13` with explicit defect flags.
   - Minor historical-phrasing nit (`line 67`): qualify *"central peristyle/lightwell"* as affluent-*oikia*-only (e.g. *"court/pastas/lightwell"*) so it matches §1.5's rule against four-sided peristyles on modest 406 BCE plots.
   - Telemetry note: `helium-r3-refs-chrome.json` records console/HTTP hygiene (`0` errors) but omits rAF `frameStats` — these shots certify look-dev only, not `D03` frame-time gates.

### Prioritized Round 4 defect list
1. **Piraeus quay (`REF-12`):** Replace repeating grid paving with non-tiling dressed limestone + dark wet waterline algae/roughness band.
2. **Piraeus shelters (`REF-12`):** Replace flat paper-thin grey slabs with framed timber rafters, beams, ridge & sagging dyed/unbleached linen sails (reusing Agora `merchantFrame`/`linenRoof` craft).
3. **Piraeus amphorae (`REF-12`):** Seat pointed transport amphorae in wooden racks, lean against walls/posts, or add ring-bases/straw coils; smooth faceted profiles.
4. **Inhabited perf + residual items:** Profile `449.9 ms` hitch on `?inhabited&last=2`, fix `REF-13` blunt diagonal beam stub above right sconce, and keep `upperEridanos` uphill slope / `keram (-692, -772)` tracked.

---

## Round 4 Addendum — Piraeus Quay, Nikias Threshold, `REF-14` Interior Court & Perf Re-check (2026-12-19)

- **Reviewer:** `helium-visual-critic` (independent; zero authorship of Round 4 edits or captures)
- **Round 4 overall verdict:** **PASS** on `REF-12` Piraeus quay/shelter/rack overhaul (`src/world/port-model.js`), `REF-13` Nikias hanging-lamp bloom fix (`interior_streamer.js`) & gallows bracket cleat (`grapevine.js`), `REF-14` interior *oikia* courtyard hero, and `docs/LOOKDEV_BIBLE.md` (`34/34` valid links). **OPEN / NOT RESOLVED:** `west-gates.html?inhabited&last=2` peak frame hitch **worsened from `449.9 ms` to `683.3 ms`** (`6.8×` over `D03`'s `≤ 100 ms` gate) — do not close `west-gates` or `water-port` until remaining items below are cleared.

### Verified SHA-256 fingerprints (first 12 hex)

| File | SHA-256 | Matches brief |
| --- | --- | --- |
| `src/world/port-model.js` | `901cb49b2dfa` | Yes |
| `src/core/gl-water.js` | `c6cd14947552` | Yes |
| `src/core/gl-doves.js` | `8eee1c575a0b` | Yes |
| `src/core/gl-engine.js` | `fb6c6442b1f4` | Yes |
| `src/streaming/grapevine.js` | `d50a8f78d1cc` | Yes |
| `src/streaming/interior_streamer.js` | `9c9b19d0644e` | Yes |
| `docs/LOOKDEV_BIBLE.md` | `d2a3003f35cf` | Yes |

### Per-item verdicts & 1:1 visual inspection (`1440×810` HUD-free, `0` errors/target warnings/HTTP 404s)

1. **`REF-12` Piraeus Kantharos Harbour — `src/world/port-model.js` (`901cb49b2dfa`): PASS (night-and-day upgrade; 4 Round 5 polish notes)**
   - **Matched 1:1 pair:** `helium-r3-ref-piraeus-20261218.png` → `helium-r4-ref-piraeus-after-20261218.png`.
   - **Severe Round 3 defects resolved:**
     - Flat paper-thin grey slabs replaced by **framed Classical timber shelters** (poros plinths, square posts, bolster caps, 45° knee braces, king-posts, pitched rafters, canopy roof).
     - All 6 pointed transport *amphorae* now sit solidly **inside a mortised timber rack** (zero needle-point balancing!).
     - Repeating orthogonal waffle-grid quay paving is **100% eliminated**, replaced by distinct pale stoa flags → warm compacted earth cartway → dressed kerb → staggered wharf flags → seawall coping + coiled mooring hawser.
   - **Subtle Round 5 polish defects spotted at 1:1:**
     - Seated amphorae still show faceted low-poly horizontal bands up close (increase radial/lathe smoothness).
     - Vertical wet algae/low-roughness waterline face is mostly tucked under the coping lip from deck height; capture one oblique low-angle seawall view to verify the wet splash band visually.
     - Pre-existing merchant ship crew remain stiff smooth cylinder mannequins; timber bollards remain sharp unweathered rectangular blocks (chamfers + rope wear would elevate them).
     - Note: the claimed cargo crate/bale was not visible inside this camera crop.
2. **`REF-13` House of Nikias threshold — `src/streaming/grapevine.js` (`d50a8f78d1cc`) & `interior_streamer.js` (`9c9b19d0644e`): PASS (1 minor bracket polish)**
   - **Matched 1:1 pair:** `helium-r3-ref-courtyard-20261218.png` → `helium-r4-ref-nikias-after-20261218.png`.
   - **Lamp bloom:** Oversized orange halo over the bronze hanging lamp is **completely eliminated**; oxidized metal body, chains, and twin small flames now read crisply.
   - **Wall cleat:** The diagonal brace now lands cleanly into a vertical timber cleat (`BoxGeometry(.10, .80, .075)`), a clear improvement over the bare diagonal stub. Minor polish: the bottom of the cleat still terminates on plain plaster ~15–20 cm above the iron wall sconce; a small carved stone/timber corbel or lower peg would complete the structural read.
3. **`REF-14` Interior *oikia* courtyard hero (`helium-r4-ref-oikia-interior-20261218.png`, `1440×810` HUD-free, `hour=10`): PASS (exceptional)**
   - Museum-grade domestic interior: sunlit open sky-lit court, terracotta pan-and-cover roof & rafters, lime plaster over cinnabar dado with crisp Greek meander key border, painted/white columns, woven tapestries & upright weighted loom, marble *puteal* wellhead + wooden bucket + rope coil, wicker basket, *kline* dining couches, low krater table, bronze *thymiaterion*, and carved marble altar with burning incense bowl.
   - Minor nits: right foreground column covers ~18% of frame width (composition); uniform concentric rope coil on wellhead lid reads slightly neat; left-midground olive sapling pot and ground contact all look clean.
4. **Perf optimization & `west-gates.html?inhabited&last=2` (`helium-r4-westgates-inhabited-20261218.png`, `1440×810`): CODE CLEAN / PERF GATE STILL FAIL (`maxMs = 683.3 ms`)**
   - Channel and both table rows (`Z2 court` `55.1 m`, `Channel probe` `40.1 m`) are clean with `0` errors / target warnings / HTTP 404s.
   - `gl-water.js` (`c6cd14947552`), `gl-doves.js` (`8eee1c575a0b`), and `gl-engine.js` (`fb6c6442b1f4`) are clean, safe refactors, **but `maxMs` increased from `449.9 ms` → `683.3 ms`** (`avgMs = 17.65`, `p95Ms = 16.8`, `avgFps = 56.64`). The single large stall is **not** dove shadow cadence — keep `west-gates` OPEN and capture exact per-frame `stages.{update,prepare,water,draw,shadow}` + walker `(x, z)` + GC/compile attribution on any frame with `dt > 100 ms`.
5. **`docs/LOOKDEV_BIBLE.md` (`d2a3003f35cf`): PASS** (`34/34` links valid, `0` broken; line 67 properly qualified *"court/pastas/lightwell (peristyle in affluent houses only)"*). Note: update `REF-12`/`REF-13` and lock `REF-14` as the next Bible anchor edit.

### Prioritized Round 5 list
1. **Profile the `683.3 ms` inhabited stall** (`west-gates.html?inhabited&last=2`) with stage-timing + walker-pose logging on every frame `> 100 ms`.
2. **Piraeus polish (`REF-12`):** Smooth amphora lathe profiles, chamfer/weather square bollards, upgrade ship crew silhouettes, and capture one low oblique angle verifying the seawall wet waterline band + cargo crate/bale.
3. **Nikias & Bible polish (`REF-13`/`REF-14`):** Optional lower corbel/peg under the `grapevine.js` cleat, add `REF-12-R4`/`REF-13-R4`/`REF-14` to `LOOKDEV_BIBLE.md`, and keep `upperEridanos` / `keram (-692, -772)` tracked.

---

## Round 5 Addendum — Piraeus Emporion Bustle, Smooth Ships & Stall Trace (2026-12-19)

- **Reviewer:** `helium-visual-critic` (independent; zero authorship of Round 5 edits or captures)
- **Round 5 overall verdict:** **RETURN `src/world/port-model.js` (`9cc01b14e6f3`)** for a mathematically proven **double-push matrix bug in `mooringBollard()`** (`lines 48 & 63`) plus untextured sharp-box bales and 5-sided cone sacks. **PASS** on **`src/city/ships.js` (`c90286dc3121`)**, **`docs/LOOKDEV_BIBLE.md` (`669b7ebf8c1e`, `37/37` valid links)**, and the **root-cause perf trace (`helium-r5-stall-trace.json`)**.

### Verified SHA-256 fingerprints (first 12 hex)

| File | SHA-256 | Matches brief |
| --- | --- | --- |
| `src/world/port-model.js` | `9cc01b14e6f3` | Yes |
| `src/city/ships.js` | `c90286dc3121` | Yes |
| `docs/LOOKDEV_BIBLE.md` | `669b7ebf8c1e` | Yes |

### Per-item verdicts & 1:1 visual inspection (`1440×810` HUD-free WebGL 2, `0` errors/target warnings/HTTP 404s)

1. **`src/world/port-model.js` (`9cc01b14e6f3`): RETURN** (great Emporion density & layout; 2 severe + 1 moderate defect)
   - **What passed:** Clear `3.90 m` cart lane, staggered framed timber shelters, mortised amphora racks, chamfered octagonal timber bollards (on non-stone bays), paired wine casks on chocks, timber/oar stacks on skids, hand-carts, pierced stone anchors, coiled hawsers, and cleated quay gangplanks read lively and grounded.
   - **Severe Bug (1) — Double-push transform in `mooringBollard()` (`lines 47-48, 63`):**
     ```js
     const body=isStone?stone:fittings;
     for(const b of [stone,body,timber])b.push().translate(cx,y0,cz).rotateY(yaw);
     ```
     Because `MeshBuilder.push()` multiplies onto `this.m`, when `isStone === true` (`i % 4 === 0`), **`stone` is pushed and translated TWICE**, teleporting every 4th stone bollard's plinth + post to `~2×(cx, 1.60, 4.27)` (`y = 3.20 m`, out over the bay!) while leaving its `timber` collar ring floating alone at `1×`.
     - **Verified exact camera projection (`cam = -7293, 3.28, 3035, yaw=2.35` in `helium-r5-piraeus-bustle-20261218.png`):**
       - `emporion-centre i=8` `stone(2×)`: `depth = 10.6 m, side = +6.3 m, y = 3.20 m` — **exact match** to the giant floating "stone tower" on the far-right horizon!
       - `emporion-centre i=8` `collar(1×)`: `depth = 6.0 m, side = +3.9 m, y = 2.07 m` — **exact match** to the floating dark brown octagonal ring over the right-hand water!
       - `emporion-centre i=12` `stone(2×)`: also displaced out into the bay at `d = 53.4 m, side = -15.4 m, y = 3.20 m`.
     - No other `for (const b of [...])` loop in `port-model.js` has duplicate builder entries (all 10 loops checked).
   - **Severe / Visual (2) — Untextured sharp-edged "tofu" bales (`lines 184, 188, 199`):** Smooth pale grey/cream `boxC(canvas, ...)` cubes atop dark wooden crates read like Styrofoam/marble blocks rather than bound cloth/wool bales. Give them rounded/bulging profiles, warmer burlap/flax albedo, and crossed hemp straps.
   - **Moderate (3) — 5-sided pointy traffic-cone sacks (`lines 204, 252, 286`):** `lathe(canvas, ..., 5)` produces faceted truncated pyramids clearly visible in bottom-center of `helium-r5-piraeus-cargo-closeup-20261218.png`. Upgrade to `10+`-sided plump cinched sacks with pinched tie-necks.
   - **Minor:** Hanging rope fenders (`line 303`) also use `5` sides; hand-cart wheel discs look slightly heavy/solid; `quayCargo`/`pier` wooden rails poke cleanly into bottom-left edge of `bustle`.
2. **`src/city/ships.js` (`c90286dc3121`): PASS**
   - Smooth 14-sided Attic transport amphorae with paired curved strap handles are a huge upgrade over the faceted R4 vessels — clearly visible across all racks in `cargo-closeup` and `bustle`.
   - Articulated Classical Attic mariners (*pilos* caps, muted tunics, working postures, deck-grounded) read cleanly across all 3 views.
3. **Perf stall root-cause trace (`helium-r5-stall-trace.json`): PASS (root cause proven)**
   - **`1,634 / 1,636` frames ran locked at `16.7 ms` (60 FPS).**
   - Every stall (`f=475: dt=149.9 ms`, `f=965: dt=83.2 ms`) occurred immediately after `waterActive` flipped `false → true` and `programs.length` jumped `316 → 322 (+6) → 325 (+3) → 328 (+3)` (**+12 lazy WebGL shader compiles** triggered by the planar reflection pass).
4. **`docs/LOOKDEV_BIBLE.md` (`669b7ebf8c1e`): PASS** (`37/37` valid links, `0` broken).

### Prioritized Round 6 top-3 fix list
1. **Fix `mooringBollard()` double-push (`src/world/port-model.js:48,63`):** Use `const targets = isStone ? [stone, timber] : [stone, fittings, timber];` — immediately removes both the floating right-horizon stone tower and the floating brown collar ring, restoring every 4th quay stone bollard!
2. **Replace "tofu" box bales & 5-sided cone sacks (`src/world/port-model.js:184,188,199-205,252,286`):** Warm bulging burlap/strapped bales + `10+`-sided plump tied sacks (and smooth `hangingFender` `line 303`).
3. **Precompile planar water-reflection shader variants at boot:** Eliminate the `+12` lazy WebGL program compiles when `waterActive` toggles `false → true`, then re-run `west-gates.html?inhabited&last=2` to verify `maxMs ≤ 100 ms` (`D03`).

---

## Round 6 Addendum — Piraeus Bollards, Trade Bundles, Grain Sacks & Water Prewarm (2026-12-19)

- **Reviewer:** `helium-visual-critic` (independent; zero authorship of Round 6 edits or captures)
- **Round 6 overall verdict:** **PASS** on **`src/world/port-model.js` (`7364d49a1980`)** — every Round 5 `RETURN` defect is cleanly resolved and verified 1:1 in live Chrome! **NEAR-PASS / `16.6 ms` OPEN** on `gl-water.js` (`16da676754be`) & `gl-engine.js` (`fd21c3b2319a`): peak inhabited frame time dropped **`5.86×` (`683.3 ms → 149.9 ms → 116.6 ms`)**, leaving only **1 frame** (`f=472`) above `D03`'s `≤ 100 ms` ceiling due to `+7` remaining lazy shader compiles at `(-728.6, -696.0)`.

### Verified SHA-256 fingerprints (first 12 hex)

| File | SHA-256 | Matches brief |
| --- | --- | --- |
| `src/world/port-model.js` | `7364d49a1980` | Yes |
| `src/core/gl-water.js` | `16da676754be` | Yes |
| `src/core/gl-engine.js` | `fd21c3b2319a` | Yes |

### Per-item verdicts & 1:1 visual inspection (`1440×810` HUD-free WebGL 2, `0` errors/target warnings/HTTP 404s)

1. **`src/world/port-model.js` (`7364d49a1980`): PASS**
   - **Matched 1:1 pairs:** `helium-r5-piraeus-bustle-20261218.png` → `helium-r6-piraeus-bustle-20261218.png` and `helium-r5-piraeus-cargo-closeup-20261218.png` → `helium-r6-piraeus-cargo-closeup-20261218.png` (+ `helium-r6-piraeus-ship-crew-20261218.png`).
   - **`mooringBollard()` double-push fix (`lines 47-48, 63`):** Confirmed `const targets = isStone ? [stone, timber] : [stone, fittings, timber];`. Both the giant floating stone tower on the far-right horizon **and** the floating dark brown collar ring over the bay water are **100% gone**! The restored octagonal stone mooring bollard with its tarred brown rope-wear collar sits firmly on its poros plinth right on the quay coping. Horizon and bay reflections are completely clean across all 3 shots.
   - **`tradeBundle` bales:** Sharp white "tofu" `boxC` blocks are completely replaced by warm weathered flax/ochre bulging bundles wrapped in **3 crisp dark hemp rope lashings**, seated flush on dark wooden crates across every visible stall and wharf bay.
   - **`grainSack`s:** 5-sided concrete-cone silhouettes are replaced by smooth 10-sided plump rounded sacks with flared tied mouths.
   - **Minor polish nit:** Seen from directly above in `cargo-closeup` bottom-center, the flat circular cap inside the flared mouth of the two foreground grain sacks reads slightly wide/cup-like — narrowing the flare or recessing the tied top slightly would finish them off.
2. **Water shader prewarm — `src/core/gl-water.js` (`16da676754be`) & `src/core/gl-engine.js` (`fd21c3b2319a`): MAJOR WIN / `16.6 ms` OPEN against `D03` `≤ 100 ms`**
   - `west-gates.html?inhabited&last=2` (`helium-r6-westgates-inhabited-20261218.png`, `1440×810`): both rows uncropped (`Z2 court` `55.0 m`, `Channel probe` `40.1 m`), `0` airborne, `Contacts: None`, `Complete`, `runtimeHour = 15.25`, `0` errors / target warnings / HTTP 404s.
   - Telemetry (`1,587` samples): `avgMs = 17.65`, `avgFps = 56.65`, `p95Ms = 33.3`, **`maxMs = 116.6 ms`** (`683.3 ms → 149.9 ms → 116.6 ms`, **`5.86×` improvement!**). `f=961` dropped to **`66.7 ms` with `dProg: 0`**.
   - Remaining single hitch: `f=471` (`progs=331, dProg=+4`) → **`f=472` (`dt=116.6 ms, progs=334, dProg=+3`)** at `(-728.6, -696.0)`. Prewarming those last `7` lazy shader programs (likely streamer-activated materials entering the reflection frustum near `Z2`) should drop `maxMs` cleanly under `100 ms`.

### Open items remaining (do not hide)
- Last **7 lazy shader programs** at `(-728.6, -696.0)` (`maxMs = 116.6 ms` vs `D03` `≤ 100 ms`).
- Minor `grainSack` flared top cap nit in `cargo-closeup` bottom-center.
- Previously disclosed: `upperEridanos` uphill slope, `keram (-692, -772)` wall contact, optional low oblique seawall waterline band view, optional `grapevine.js` cleat lower corbel/peg.

---

## Round 7 Addendum — Gathered Sacks, `dProg === 0` Prewarm, Theatre & Parthenon Baselines (2026-12-19)

- **Reviewer:** `helium-visual-critic` (independent; zero authorship of Round 7 edits or captures)
- **Round 7 overall verdict:** **PASS** on `src/world/port-model.js` (`db24f5b39726`), the two new hero district baselines (**Theatre of Dionysus** and **Parthenon west approach** — AAA highlight!), and **eliminating ALL lazy WebGL shader compiles (`dProg === 0` across all 1,533 frames)**. **OPEN (`D03` perf):** `f=471` still stalls **`150.0 ms`** (`f=959` **`100.0 ms`**) at the exact same two `waterActive`/route-cut coordinates with `dProg === 0` — confirming a remaining **non-shader** (upload / reflection-pass / streamer) stall for Round 8.

### Verified SHA-256 fingerprints (first 12 hex)

| File | SHA-256 | Matches brief |
| --- | --- | --- |
| `src/world/port-model.js` | `db24f5b39726` | Yes |
| `src/core/gl-engine.js` | `ef513bbec9c4` | Yes |
| `src/core/gl-water.js` | `d952ce970e85` | Yes |

### Per-item verdicts & 1:1 visual inspection (`1440×810` HUD-free WebGL 2, `0` errors/target warnings/HTTP 404s)

1. **`grainSack()` polish — `src/world/port-model.js` (`db24f5b39726`): PASS (minor ruffle polish)**
   - **Matched 1:1 pair:** `helium-r6-piraeus-cargo-closeup-20261218.png` → `helium-r7-piraeus-cargo-closeup-20261218.png`.
   - Flat circular saucer cap is **completely gone**, replaced by a 5-pleat gathered cloth ruffle, recessed dark tucked crown, and dark hemp tie cord.
   - Minor nit: up close, the 5 vertical triangular pleats read slightly crisp/"pomegranate-crown"-like; slightly softer/shorter inward-tucked pleats would feel more like soft burlap.
2. **Emporion mid-wharf postcard (`helium-r7-piraeus-seawall-open-20261218.png`): PASS (1 framing note)**
   - Strong colonnade → staggered shelters → amphora rack → wine casks → gangplank → mooring hawser → ships composition; clean horizon and quay paving.
   - Framing note: because the camera sits on the wharf deck, the lowered `hangingFender`s (`y = 0.58..1.36 m`) and wet seawall vertical face remain hidden below the coping lip. Verify them visually from a boat-level oblique shot (the `seawallLow` shot listed in `helium-r7-districts.json` was not included in this batch).
3. **Theatre of Dionysus baseline (`helium-r7-ref-theatre-20261218.png`, `hour=16`): PASS (baseline; 1 moderate defect)**
   - Authentic 406 BCE wooden *ikria* bench tiers (zero anachronistic stone cavea!), limestone *prohedria* kerb, dusty *orchestra*, grounded garland posts + fluttering ribbons, carved bedrock cliff above.
   - **Moderate defect for Round 8:** Curved retaining/bedrock ramps directly behind the top wooden rail look noticeably smooth and grey/concrete-like compared to the textured ochre cliff above them.
4. **Parthenon west approach baseline (`helium-r7-ref-parthenon-20261218.png`, `hour=16.5`): PASS (hero benchmark)**
   - Standout AAA-grade capture: warm fluted honey Pentelic Doric colonnade, Egyptian-blue triglyphs, sculpted metopes/west pediment/acroteria, centered west stair (`D02`), crisp non-tiling Acropolis paving, grounded decree stele with laurel wreath & offerings, blazing incense brazier.
   - Minor nits: vertical flame cone on the right brazier looks slightly smooth/Gaussian-blurred against sunlit marble; left-edge bronze prop clips slightly at frame margin; olive-grey plinth under the left fluted column contrasts noticeably against the warm honey marble.
5. **Precompile `dProg === 0` — `gl-engine.js` (`ef513bbec9c4`) & `gl-water.js` (`d952ce970e85`): SHADER PASS / NON-SHADER PERF OPEN (`150.0 ms`)**
   - `west-gates.html?inhabited&last=2` (`helium-r7-westgates-inhabited-20261218.png`, `1440×810`): both rows uncropped (`Z2 court` `55.1 m`, `Channel probe` `40.1 m`), `0` airborne, `Contacts: None`, `Complete`, `0` errors / target warnings / HTTP 404s.
   - **`dProg === 0` across ALL 1,533 frames** (`finalProgs = 446`, up from `334` — all 112 hidden/shadow/water programs precompiled for `+1.3 s` boot time!).
   - Remaining spikes: **`f=471`: `150.0 ms` (`dProg: 0`)** at `(-728.8, -695.8)` and **`f=959`: `100.0 ms` (`dProg: 0`)** at `(-720.0, -751.5)` — `maxMs` sits `50 ms` over `D03`'s `≤ 100 ms` gate (`avgMs = 18.35`, `p95Ms = 33.3`, `avgFps = 54.49`), pointing to a non-shader stall (e.g. texture/VBO upload, first `553`-draw reflection pass, GC, or route-leg cut).

### Prioritized Round 8 list
1. **Isolate the non-shader `150.0 ms` stall** at `f=471` (`-728.8, -695.8`) & `f=959` (`-720.0, -751.5`) by logging `stages.{update,prepare,water,draw,shadow}` + `renderer.info.memory` (now that `dProg === 0` is proven).
2. **Theatre upper bedrock/retaining bands (`helium-r7-ref-theatre-20261218.png`):** Break up smooth grey curved cliff bands behind the top wooden *ikria* rail with warm stratified ochre karst detail.
3. **Verify boat-level seawall shot (`seawallLow`)** to confirm lowered `hangingFender`s & wet algae band; optionally soften `grainSack` pleat tips and Parthenon brazier flame edge.
4. **Longer-term open items:** `upperEridanos` uphill slope, `keram (-692, -772)` wall contact, optional `grapevine.js` cleat lower corbel/peg.

---

## Scene Unblock Verification (`dProg = 0` Build) — `scene-parthenon`, `scene-market` & `H07` Dossier (2026-12-19)

- **Reviewer:** `helium-visual-critic` (independent; zero authorship of edits, captures, or dossier)
- **Overall verdict:** **PASS (unblock-evidence quality — NOT formal board closure)** for all three `scene-parthenon` runs (`01`, `02`, `am`), `scene-market` (`01`), `tools/city-review.html` favicon fix, and the `H07` Athena Period Dossier. All 4 captures hold a rock-solid **`60.00 FPS / 16.8 ms` worst** across every camera and bilateral walk leg (`0` bad cameras, `0` collisions). Formal board passes remain with the assigned owners & critics pending the explicit checklist below.

### Verified JSON telemetry, visual inspection & hashes

1. **`scene-parthenon` `helium-dprog0-01` (`16:30`, `1440×810` WebGL 2, `people=0, animals=1`): PASS (evidence)**
   - Independent JSON parse (`helium-parthenon-dprog0-01.json`): **11/11 cameras** = `60.0 fps / 16.8 ms` worst; `ascent.passed = True` (`rise = 7.590 m`, `climb`/`inward`/`outward` all `60.0 fps / 16.8 ms`); `east.passed = True` (`inward`/`outward` `60.0 fps / 16.8 ms`); `errors = []`, `failedResources = []`.
   - 1 `/favicon.ico` 404 recorded during `01` is **verified fixed** in `tools/city-review.html:2` (inline SVG favicon matching `index.html:6`).
2. **`scene-parthenon` `helium-dprog0-02` (`16:30` matched pass 2): PASS (evidence)**
   - **`errs = 0`, `http = 0`, `errors = []`, `failedResources = []`**. All **11/11 cameras + 5 bilateral route legs** = **`60.0 fps / 16.8 ms` worst** (`ascent.passed = True`, `east.passed = True`, `rise = 7.590 m`).
   - 1:1 inspection matches `01` frame-for-frame: honey Pentelic colonnade, Egyptian-blue triglyphs, sculpted pediment/metopes, centered west stair (`D02`), clean paving & clouds.
3. **`scene-parthenon` `helium-dprog0-am` (`09:00` contrasting morning pass): PASS (evidence)**
   - **`errs = 0`, `http = 0`, `errors = []`, `failedResources = []`**. All **11/11 cameras + 5 bilateral route legs** = **`60.0 fps / 16.8 ms` worst** (`sun = [+0.689, +0.696, +0.202]`).
   - 1:1 inspection: striking backlit morning sun casting long forward shadows across the west forecourt, cool shaded pronaos, crisp reliefs/acroteria. Minor visual nit: soft dark shadow/GI transition band along the upper left/right west colonnade frieze under `09:00` backlighting.
   - Harness note: `ascent.entered/returned` & `east.entered/returned` report `false` despite `passed: true` and valid `inside`/`outside` spans (`-14.44`..`-27.20`, `9.45`..`29.17`) — verify expected semantics with `fleet-summit`.
4. **`scene-market` `helium-dprog0-01` (`16:30`, `animals=1, people=0`): PASS (evidence)**
   - **`errs = 0`, `http = 0`, `errors = []`, `failedResources = []`**. `opening`, `jar`, `hydria` = **`60.0 fps / 16.8 ms` worst**; `walk.passed = True` (`60.0 / 60.0 fps`, `inputLost = False`, `collisions = []`, `reducedFrames = 0`, `allocations` show `programs: 0, textures: 0`, `geometries: 1–2`). Static `study` slot naturally carries `fps: null`.
   - 1:1 inspection (`helium-market-dprog0-01-20261219.png`): standout AAA-tier inhabited-feeling lane (doves, painted amphorae, wreathed lyre tripod, striped awning + grapes, cart, laundry, flowers, sleeping cat, stepped marble porch). Tiny nit: broom near the far-left bread oven stands slightly steep against open space.
5. **`H07` Athena Period Dossier (`HELIUM-ATHENA-H07-DOSSIER-20261219.md`): PASS (read-only handoff)**
   - **All 9 SHA-256 hashes verified exact** on disk (`parthenon-cast.bin` `d8d407fd26e0`, `parthenon-relief.bin` `68e6664a2992`, `parthenon-light.bin` `3f997397c819`, `naos-radiance.bin` `d1b9fe8b4842`, `parthenon-cast.js` `d02f489007bc`, `pipeline/parthenon-cast.py` `fe70e41be97f`, `src/materials/parthenon.js` `0b9def627462`, `docs/scene-reviews/parthenon.json` `42baa025382f`, `data/history/athens.json` `f1c1e891226e`).
   - Clean three-tier epistemic separation (`Measured/Primary` vs `Analogy/Substitute` vs `Conjectural/Interpretation`), exact drop-in JSON sync keeping `"status": "open"` (preserving `test/city-history.test.mjs:16` coupling until independent `period` review completes).

### Exact remaining items required before formal board passes
- **`scene-parthenon` (`fleet-summit`):** (1) matched same-light **dry vs `?naos=water`** pair; (2) separate **inhabited walk** (`people=1`, `D04`); (3) import full JPEG frame archives into `out/city-review/` with two consecutive `≥ 9/10` cinema reviews (`CRITICS.md#cinema`); (4) inspect `09:00` upper colonnade shadow band & confirm `entered`/`returned` booleans.
- **`athena` (`locality` + `topography`):** (1) apply §4 drop-in JSON sync to `docs/scene-reviews/parthenon.json` (`observations[0]`, `history.findings[6–7]`, keep `status: "open"`) and run `node tools/history.mjs --write`; (2) live Chrome motion proof (`09:30` dry east sill, fifth-column plinth, both `80.71 m` bilateral outer-aisle returns, contrasting light, separate inhabited walk) for an independent `period` pass.
- **`scene-market`:** (1) second consecutive same-hour pass + contrasting-hour archive; (2) separate **inhabited walk** (`people=1`); (3) import full JPEG archive into `out/city-review/`; (4) check broom leaning angle beside the far-left bread oven.

---

## Unblock Round 2 Verification — Dry/`?naos=water` Pair, Inhabited Parthenon & Complete Market Trio (2026-12-19)

- **Reviewer:** `helium-visual-critic` (independent; zero authorship of edits or captures)
- **Overall verdict:** **PASS (unblock-evidence quality — NOT formal board closure)** on the matched Dry/`?naos=water` interior pair and all three `scene-market` runs (`02`, `am`, `inhab` — all **`60.00 FPS / 16.8 ms` worst, `errs=0, http=0`**). **`scene-parthenon` INHABITED (`people=1`) PASSES perf/hygiene (`60.00 FPS / 16.8 ms`, `errs=0, http=0`) with 1 concrete spawn defect RETURNED** (lone citizen perched ~4 m up on the sheer west podium ledge left of the columns).

### Per-item verdicts & 1:1 visual inspection (`1440×810` WebGL 2, `0` errors / `0` HTTP 404s)

1. **Matched Dry vs `?naos=water` interior naos (`x=12, z=-2, yaw=1.655, hour=9.5`): PASS (museum-grade)**
   - **Pair:** `helium-ub2-naos-interior-dry-20261219.png` ↔ `helium-ub2-naos-interior-water-20261219.png`.
   - Exact identical camera, exposure, and lighting. Dry marble default (`D02`) displays crisp jointed Pentelic slabs, warm oil-lamp bounce, Athena Parthenos, Pandora frieze, serpent coils (`-X`), and gilt join disc above palm with open air below. `?naos=water` (`90 m² / 30 mm` opt-in hypothesis) cleanly mirrors Athena, the Pandora relief, both lampstands, and the inner Doric colonnade with delicate curb rim separation and zero artifacts/z-fighting.
2. **`scene-parthenon` INHABITED (`helium-ub2-parthenon-inhab-20261219.png`, `16:30`, `people=1, animals=1`): PERF PASS / 1 SPAWN DEFECT**
   - JSON (`helium-ub2-parthenon-inhab.json`): `errs=0, http=0, minCamFps=60, maxCamWorst=16.8 ms`, all 5 route legs `16.8 ms`, `ascentPassed=True, eastPassed=True, reportErrors=[], failedResources=[]`.
   - **Concrete defect (`fleet-summit` / crowd placement):** **1 lone cream-robed citizen stands stranded ~4 m up on the sheer blank west podium ledge immediately left of the leftmost outer Doric column** with no stair or walkable access. Exclude podium/stylobate ledges from crowd sampling/height snapping and re-capture.
3. **`scene-market` Pass 2 (`02`, `16:30`), Morning Contrast (`am`, `09:00`) & INHABITED (`inhab`, `16:30`, `people=1`): PASS (evidence)**
   - All 3 JSONs (`helium-ub2-market-02.json`, `helium-ub2-market-am.json`, `helium-ub2-market-inhab.json`): **`errs=0, http=0, minCamFps=60, maxCamWorst=16.8 ms, walkPassed=True, reportErrors=[], failedResources=[]`**.
   - **1:1 checks:** `02` matches Pass 1 frame-for-frame; `am` shows crisp diagonal `09:00` shadow sweep separating sunlit amphorae/tripod from cool shaded flower stall & cat; `inhab` reads vividly alive with grounded citizens around the cart, oven, tripod, and foreground bearded scroll-bearer.
   - Tiny non-blocking art nits: far-left bread-oven broom leans steeply against open space; one white/red-tunic pedestrian aligns with the foreground awning post by parallax (not clipping).

### Exact remaining items for owners before formal board passes
- **`fleet-summit` (`scene-parthenon`):** Fix the **west podium ledge citizen spawn** and re-run `people=1` `city-review.html`; inspect `09:00` upper colonnade frieze shadow band & `entered`/`returned` booleans; save full JPEG archives to `out/city-review/` and submit two consecutive `≥ 9/10` cinema reviews.
- **`fleet-market` (`scene-market`):** Evidence set is now functionally complete (`01`, `02`, `am`, `inhab`, all `60 FPS / 0 errs`) — save full JPEG archives to `out/city-review/` (compact `helium-ub2-*.json` files omit base64 frames), optionally nudge the far-left bread-oven broom angle, and submit two consecutive `≥ 9/10` cinema reviews.
- **`locality` + `topography` (`athena`):** Apply §4 drop-in JSON sync from `HELIUM-ATHENA-H07-DOSSIER-20261219.md` to `docs/scene-reviews/parthenon.json` (keep `"status": "open"`) and run `node tools/history.mjs --write`, then submit live motion proof to an independent `period` critic.

---

## Unblock Round 3 Verification — Podium Citizen Fix, Bread Peel 2-Point Rest & `market-walk.js` Cleanup (2026-12-19)

- **Reviewer:** `helium-visual-critic` (independent; zero authorship of edits or captures)
- **Overall verdict:** **PASS** on all three Round 3 fixes (`src/living/crowds.js`, `src/city/street-supplies.js` + `src/city/oven-bench.js`, `tools/market-walk.js`). Zero visual or functional regressions detected.

### Verified full SHA-256 fingerprints

| File | SHA-256 (verified on disk) | Matches brief |
| --- | --- | --- |
| `src/living/crowds.js` | `a56698acd3aece3b19fe00a6064fa43753f41b4a37125c73f84303edd6571dc3` | Yes |
| `src/city/street-supplies.js` | `883e8d1ede97020e19be52a8a9b94a737c17c90be18c2c07d11ee939cb101358` | Yes |
| `src/city/oven-bench.js` | `c9b1d0193d8bb72e2c4d71a5030f2aa107b10025d93351e97fb3221d02b046c2` | Yes |
| `tools/market-walk.js` | `da5f81679594305e32152fe93e2e46aa9101c245ea1806cccc0bab8b090d8eae` | Yes |

### Per-item verdicts & independent checks

1. **Parthenon podium ledge citizen fix — `src/living/crowds.js` (`a56698acd3ae...`): PASS**
   - Code verified (`lines 2237-2238, 2802-2803`): `canPlaceAt()` excludes `|pLocX| < 18.55 && |pLocV| < 37.85`; `acroZones` wanderer spawn excludes `|ax| < 19.65 && |av| < 39.0`.
   - **Matched 1:1 inspection** (`helium-ub2-parthenon-inhab-20261219.png` → `helium-parthenon-inhab-fixed-r2-20261219.png` + `cmp_parthenon_ledge.png`): the stranded cream-robed citizen perched ~4 m up on the sheer west podium ledge is **100% gone**. All forecourt worshippers sit grounded cleanly on the paving with crisp shadows.
   - **JSON telemetry verified:**
     - `helium-inhab-02` (`helium-parthenon-inhab-fixed-20261219.json`, concurrent host CPU/IO load): transparently records 1 hitch `116.7 ms` in `ascent.climb` (`59.44 fps`, `ascent.passed: false`, `errors: []`, `failedResources: []`).
     - `helium-inhab-03` (`helium-parthenon-inhab-fixed-r2-20261219.json`, idle host): **11/11 cams + all 5 bilateral route legs = `60.0 FPS / 16.8 ms` worst**, `ascent.passed: true`, `east.passed: true`, `errors: 0`, `consoleErrors: []`, `http404s: []`.
2. **Bread peel 2-point rest — `src/city/street-supplies.js` (`883e8d1ede97...`) & `src/city/oven-bench.js` (`c9b1d0193d8b...`): PASS**
   - **1:1 zoom check (`cmp_bread_peel.png`):** Eliminates the steep floating-in-air lean from Round 2. The shaft now leans squarely against the stone hearth corner and terracotta oven dome; the lower paddle is partially occluded behind the front-right hearth corner strictly due to `opening` camera azimuth (zero clipping).
   - **Independent final-pose geometry check (`groundAt = () => 0`):** `blade`: `x = 1.262..1.681 m`, `y = -0.002..0.503 m` (**`0.22 m` clear** of the `1.040 m` hearth slab, flush on ground, aligned with collider `x = 1.34..1.72 m`). `handle`: `x = 0.451..1.388 m`, `y = 0.392..2.123 m`; linear interpolation at pivot `y = 0.991 m` places the shaft centerline at `1.064 m` (inner edge `≈ 1.039 m` for `r=0.025 m` — **`1 mm` tangent contact** against `1.040 m` arris).
   - **Minor test-coverage note:** `test/hearth-masonry.test.mjs` (`11/11` pass) asserts the unrotated `breadPeel(1.1, .92)` helper rather than `ovenBench()`'s final rotated pose — consider adding a direct final-pose regression assertion.
3. **`tools/market-walk.js` (`da5f81679594...`): PASS**
   - Confirmed `entered=false; returned=false;` lives strictly inside `walkToMarket()` (`line 93`).
   - Verified JSON outputs: `helium-inhab-03` `ascent`/`east` omit `entered`/`returned` (`hasEntered: false, hasReturned: false`); `helium-market-peel-fixed-20261219.json` `walk` reports `passed: true, entered: true, returned: true, errors: [], failedResources: []`, `opening`/`jar`/`hydria` all `60.0 FPS / 16.8 ms` worst.

### Next highest-priority concrete defects & owner handoffs
1. **`west-gates` non-shader `150.0 ms` hitch** (`f=471` at `-728.8, -695.8`, `dProg === 0`, Round 7) — log `stages.*` + `renderer.info.memory` to drop `maxMs ≤ 100 ms` (`D03`).
2. **Theatre of Dionysus smooth grey curved upper cliff/retaining ramps** behind top wooden *ikria* rail (`helium-r7-ref-theatre-20261218.png`).
3. **Formal board-closure handoffs:** `locality`/`topography` apply `H07` §4 sync (`parthenon.json` → `athens.json`, keeping `status: "open"`) + live `athena` motion proof; `fleet-summit`/`fleet-market` archive full JPEG bundles into `out/city-review/` + two consecutive `≥ 9/10` cinema reviews; add final-pose peel unit test.
4. **Longer-term open items:** `upperEridanos` uphill slope, `keram (-692, -772)` wall contact, `seawallLow` boat-level fender/wet-face capture, optional `grapevine.js` cleat lower corbel/peg, `09:00` Parthenon upper colonnade frieze shadow band, minor `grainSack` pleat softening.

---

## Round 8 Addendum — Peripatos Retaining-Wall Ashlar, Erechtheion Wall, `ovenBench` Test & Profiler Rollback (2026-12-19)

- **Reviewer:** `helium-visual-critic` (independent; zero authorship of Round 8 edits or captures)
- **Round 8 overall verdict:** **PASS** on **`test/hearth-masonry.test.mjs`** (rotated final-pose peel test), **Erechtheion south wall** (`helium-erechtheion-wall-live-20261219.png` — spotless), and the **disciplined `gl-engine.js` rollback + frame profiler diagnosis**. **PASS WITH MINOR POLISH** on **`src/materials/gl-finish-shader.js`** (`8f1df7f06290...` — horizontal curbs clean, warmer ochre ashlar helps `peripatos-analemmata-walls`, minor distant dark-blotch speckle noted below). `west-gates` `D03` perf remains **OPEN** (`231.7 ms` baseline) for Round 9 targeted pre-upload.

### Verified full SHA-256 fingerprints

| File | SHA-256 (verified on disk) | Matches brief |
| --- | --- | --- |
| `src/materials/gl-finish-shader.js` | `8f1df7f06290635752473821e25816ca7e82be8ae3dc429b6db6a1f04a8d9845` | Yes |
| `test/hearth-masonry.test.mjs` | `cec3a6a98567416546b52e9517f0e861969e1322a964f61d4066e82a8715eb5a` | Yes |
| `src/core/gl-engine.js` | `ef513bbec9c43001d63fbb47827d91d45268662efefb762452abc277728c5205` | Yes (reverted cleanly) |

### Per-item verdicts & direct 1:1 inspection

1. **Theatre retaining walls — `src/materials/gl-finish-shader.js` (`8f1df7f06290...`): PASS (minor speckle & macro-silhouette polish)**
   - **Horizontal curb safety (`helium-r8-westgates-after-20261219.png`):** Kerameikos Eridanos horizontal stone curbs/coping are **completely clean** — zero ashlar striping bleed.
   - **1:1 Theatre check (`diag` → `after` → `polish` + `cmp_theatre_polish.png`):** Warm ochre tinting and `0.54 m` staggered ashlar courses break up the flat grey wall ramp noticeably without breaking `customProgramCacheKey` parity.
   - **Residual defect caught at 1:1:** Along the curved upper wall arch and right-hand retaining face in `cmp_theatre_polish.png` (RIGHT), `polish` introduces slightly **chunky dark grey/charcoal mottled blotches** (stronger contrast patches than `after`). Caused by combining `blockHash` (`±0.08–0.09` per-block jump), `wash`, `pores`, and `courseLossy` where `courseW < 0.40` (`lines 907, 915-922`). Softening `blockHash` on `wallSide` and smoothing the `courseLossy` transition will remove the speckle.
   - **Macro silhouette note:** The curved ribbon geometry of `peripatos-analemmata-walls` still reads somewhat smooth in silhouette against the rugged cliff above — future geometry/coping/rock-overlap work would yield a bigger leap than shader work alone.
2. **Erechtheion south wall live close-up (`helium-erechtheion-wall-live-20261219.png`): PASS (museum-grade)**
   - Spotless single-vision Pentelic ashlar coursing, staggered vertical joints, egg-and-dart moulding under Caryatid porch cornice, warm veining, clean steps & paving — confirms `coursing: 0.0` eliminated the Dec 8 double-vision grid.
3. **`test/hearth-masonry.test.mjs` (`cec3a6a98567...`): PASS**
   - Adds direct final-pose `ovenBench(() => 0)` bread-peel regression test (`L196+`) verifying rotated handle bearing & blade ground rest (closing the Unblock Round 3 test-coverage note).
4. **`src/core/gl-engine.js` (`ef513bbec9c4...`) rollback & frame profiler: PASS (diagnosis & rollback) / `D03` perf OPEN**
   - **Baseline (`helium-r8-westgates-profile-20261219.json`, `1,276` frames):** `p50 = 17.2 ms`, `p95 = 50.5 ms`, `max = 231.7 ms`; smoking gun at `f=478` (`-216.6, -184`: `dt = 231.7 ms`, `dProg = 0`, `water = 211.6 ms`, `dTex = +13`, `dGeo = +222`), `f=479` (`dt = 127.0 ms`, `draw = 114.4 ms`, `shadow = true`), `f=888` (`-208.1, -239.6`: `dt = 123.2 ms`, `draw = 96.6 ms`, `dGeo = +271`, `shadow = true`). Note also steady `water = 13–20 ms` + `draw = 35–42 ms` (`dt = 55–60 ms`) during `Channel probe`.
   - **Eager `initTexture` trial (`helium-r8-westgates-after-20261219.json`, `707` frames):** Zeroed `dTexTotal = 0`, `dProgTotal = 0`, and cut `f=478` `water` `211.6 → 20.6 ms`, **but** pushed resident textures `389 → 472 (+83)` and severely regressed `avgMs = 40.53 ms`, `p50 = 32.0 ms`, `p95 = 90.4 ms` while `dGeo = +276` still drove `draw = 169.4 ms`. Reverting `gl-engine.js` back to `ef513bbec9c4...` was the exact right engineering call.

### Top Round 9 items
1. **Targeted `west-gates` / Eridanos pre-upload (no all-city `initTexture`):** Identify & pre-upload/amortize only the `+222/+271` geometries and `+13` textures entering the reflection frustum near `(-216.6, -184)` / `(-208.1, -239.6)` so `p50` stays `~17 ms` while `maxMs` drops `≤ 100 ms`.
2. **Smooth `AF_KERB` `wallSide` dark blotches** (`gl-finish-shader.js:907,915-922`) on oblique curved retaining faces; consider adding subtle rock-edge overlap or coping breaks on `peripatos-analemmata-walls`.
3. **Owner handoffs unchanged:** `H07` §4 JSON sync (`parthenon.json` → `athens.json`) + live `athena` motion proof; full JPEG archives into `out/city-review/` + two consecutive `≥ 9/10` cinema reviews for `scene-parthenon` & `scene-market`; `upperEridanos` uphill slope, `keram (-692, -772)`, and boat-level `seawallLow` shot.

---

## Round 9 Addendum — `AF_KERB` Blotch Smoothing, Theatre GI Bounce, & Eridanos Reflection Cull (2026-12-20)

- **Reviewer:** `helium-visual-critic` (independent; zero authorship of Round 9 edits or captures)
- **Round 9 overall verdict:** **PASS** on **`src/materials/gl-finish-shader.js`** (`9325564a03a8...`) and **`src/core/gl-irradiance.js` + `src/data/irradiance/theatre.bin`** (`1f6390c4e691...` / `d66ff14717b1...`). **Visual PASS / `D03` perf OPEN (`+6.2 ms`)** on **`src/core/gl-water.js`** (`2417e50a5e45...`) — `max` dropped **`3.94×`** (`418.5 → 106.2 ms`), but strictly exceeds the `D03` / `CRITICS.md#performance` `≤ 100.0 ms` peak cap without rounding down.

### Verified full SHA-256 fingerprints

| File | SHA-256 (verified on disk) | Matches brief |
| --- | --- | --- |
| `src/materials/gl-finish-shader.js` | `9325564a03a8cbf1fae1876726b6b5ff10a3917892b19c547455117b31db5505` | Yes |
| `src/core/gl-water.js` | `2417e50a5e45eee8debac96df402bb8603b102a1fe7502f85b7297ba219bbe1a` | Yes |
| `src/core/gl-irradiance.js` | `1f6390c4e691582afdec97e595983006b3d6f244212c54b033e5e27edf58586a` | Yes |
| `src/data/irradiance/theatre.bin` | `d66ff14717b1f03583afd4da7923a207b4bd154607bc161eb57285f4809b2827` (`859,720` B) | Yes |

### Independent unit tests (executed directly on Round 9 hashes)

- **`54/54` PASS (`0` fail):** `test/gl-street.test.mjs` (`16/16`), `test/irradiance.test.mjs` (`9/9`), `test/*water*.test.mjs` (`29/29`).

### Per-item verdicts & direct 1:1 inspection

1. **`AF_KERB` `wallSide` dark-blotch smoothing — `src/materials/gl-finish-shader.js` (`9325564a03a8...`): PASS**
   - **Code verified (`L907-925`):** `courseLossy = 1.-smoothstep(.025,.20,courseW)`, `blockVar = mix(vec3(.32,.41,.53)*lossy, vec3(.08,.08,.07)*wallDetail, wallSide)`, dampened `cliffTint` (`wash`/`pores` weighted by `wallDetail`), softened `joint` (`mix(.58,.36,wallSide)`) and `courseJ` (`.30`). Horizontal road/canal curbs remain untouched; `customProgramCacheKey` parity preserved.
   - **1:1 Theatre check (`cmp_r9_theatre_smooth.png`, `polish` left vs `smooth` right):** Chunky dark charcoal blotches along the curved upper `peripatos-analemmata-walls` arch and right retaining face are visibly lightened and smoothed, matching the warm ochre Acropolis limestone above far more naturally. Faint rectangular dark patches remain at oblique distance (greatly toned down from Round 8; non-blocking). Curved ribbon macro silhouette remains a pre-existing geometry limit.
   - **Horizontal curb safety (`helium-r9-westgates-after-20261220.png`):** Eridanos stone coping/curbs remain completely spotless (zero ashlar bleed).
2. **Theatre 4th nested irradiance volume — `src/core/gl-irradiance.js` (`1f6390c4e691...`) + `src/data/irradiance/theatre.bin` (`d66ff14717b1...`, `859,720` B): PASS**
   - **1:1 GI check (`helium-theatre-gi-compare-20261219.png`, `giCount: 3` vs `4`):** Clean, natural indirect bounce lift across shadowed central wooden *ikria* bench tiers, recessed risers, dark *parodos*/stairways, and the upper retaining wall behind the top rail — lifts crushed darks into readable weathered wood grain while keeping sunlit right-side contrast, *orchestra* ground, garland posts, shield, and amphorae balanced. Zero banding or probe seam artifacts visible.
3. **Planar reflection ground-cover cull — `src/core/gl-water.js` (`2417e50a5e45...`): Visual PASS / `D03` perf OPEN (`106.2 ms`, `+6.2 ms`)**
   - **Code verified (`L316`):** `if (obj.name && /^(?:roadside|street-grass|field-stubble)--/.test(obj.name))` hides matching leaf meshes during `capture()` and restores them via `hidden`.
   - **1:1 visual check (`helium-r9-westgates-after-20261220.png`):** Rich, crisp canal reflections of sky, clouds, cypress/olive trees, and marble funerary monuments with **zero perceptible reflection loss**. Both routes clean (`Z2 court`: `55.1 m, 0 airborne, None, Complete`; `Channel probe`: `40.1 m, 0 airborne, None, Complete`; `errors: 0, http404s: []`).
   - **Telemetry comparison (`helium-r9-westgates-culprits-20261220.json` → `helium-r9-westgates-after-20261220.json`):**
     - `max`: **`418.5 → 106.2 ms`** (**`3.94×` reduction**); `p50`: `16.9 → 16.6 ms`; `p95`: `25.7 → 24.8 ms`; `avgMs`: **`17.32 ms`** (`1,646` frames).
     - `f=477` (`-216.6, -184`): `water` `400.9 → 88.0 ms`, `dt` `418.5 → 106.2 ms`.
     - `f=962/967` (`-208.1, -239.6`): `draw` `287.2 → 52.9 ms`, `dt` `301.7 → 66.1 ms` (now cleanly `< 100 ms`).
     - `f=1`: `draw` `170.6 → 70.6 ms`, `dt` `188.4 → 87.8 ms` (now cleanly `< 100 ms`).
   - **Critic catch — does `f=477` need one final targeted pass? YES.** Under `D03` / `CRITICS.md#performance` (*"peaks at most 100 ms without rounding down"*), **`106.2 ms` cannot be waived or rounded down**. Moreover, notice **`dTex: 13` and `dGeo: 222` are identical to the exact integer** before and after the cull (`tex: 391`, `geo: 2106 → 2110`)! That strongly suggests the remaining `+13` texture / `+222` geometry upload inside `f=477`'s `capture()` pass comes either from **child meshes under a named `Group`** (`gl-water.js:313` skips `obj.children.length > 0`, so line 316 only checks leaf `obj.name` rather than ancestor names) or a non-matching mesh/material set entering the reflection frustum. Logging the exact `obj.name`, `parent.name`, and `material.name` of the objects still triggering uploads during `f=477` — without re-introducing eager all-city `initTexture` — should easily shave `15–25+ ms` and put `maxMs` cleanly around `80–90 ms` with headroom.

### Broader open items carried forward
- **`west-gates` final `D03` pass:** Resolve the remaining `+13` tex / `+222` geo upload at `f=477` (`-216.6, -184`) for clean `≤ 100 ms` peak headroom.
- **Pre-existing geometry/contact/view gaps:** `upperEridanos` uphill slope, `keram (-692, -772)` wall contact, `seawallLow` boat-level fender/wet-face shot, `peripatos-analemmata-walls` curved macro silhouette (optional coping/rock overlap), optional `grainSack` pleat softening, `grapevine.js` cleat lower corbel/peg, `09:00` Parthenon upper colonnade frieze shadow band.
- **Formal board closures:** `H07` §4 JSON sync (`parthenon.json` → `athens.json`, keeping `"status": "open"`) + live `athena` motion proof; full JPEG archive imports into `out/city-review/` + two consecutive `≥ 9/10` cinema reviews for `scene-parthenon` & `scene-market`.

---

## Round 9c Addendum — `gl-water.js` Extended Ground-Cover Cull Clears `D03` `≤ 100.0 ms` (2026-12-20)

- **Reviewer:** `helium-visual-critic` (independent; zero authorship of Round 9c edits or captures)
- **Round 9c verdict:** **PASS** on **`src/core/gl-water.js`** (`eac2c57fb34662439d26f3974f974cd9840abda351d76e8623d1b31f41dfecb1`) — **`D03` `≤ 100.0 ms` CLEARED** (`93.3 ms` peak, `-325.2 ms` / `4.49×` from `418.5 ms`) with **clean reflection parity** and **`0` errors / `0` HTTP 404s**.

### Direct verification
- **SHA-256 verified on disk:** `src/core/gl-water.js` = `eac2c57fb34662439d26f3974f974cd9840abda351d76e8623d1b31f41dfecb1` (matches brief).
- **Code check (`L312-321`):** Ground-cover/pebble regex runs **before** the leaf-mesh guard (`if (!obj.isMesh || obj.children.length) return;`), so matching parent `Group` nodes are hidden before `traverseVisible` descends into children and cleanly restored in `finally` (`L345`).
- **Unit tests (executed directly):** `test/*water*.test.mjs` **`29/29` PASS** (`924.5 ms`).
- **1:1 reflection parity (`helium-r9c-westgates-after-20261220.png` vs `helium-r8-westgates-after-20261219.png`):** Crisp sky, cloud, cypress/olive tree, red-roofed house, marble funerary *naiskoi*/*loutrophoroi*, coping/curb, and underwater slab bed reflections — zero perceptible visual regression from culling `terrace-margins`, `attica-(hero-3d-grass|wildflower|lavender|fern|grass-cards|maquis-cards)`, `r47-citywide-dry-straw`, `demosion_sema-verge-oats`, and `athens-loose-pebbles`. Both routes complete cleanly (`Z2 court`: `55.2 m, 0 airborne, 15.37 m, None, Complete`; `Channel probe`: `40.1 m, 0 airborne, -3.40 m, None, Complete`).

### Live Chrome progression (`west-gates?inhabited&last=2`, `1440×810` WebGL 2)

| Run | Frames | `avgMs` | `p50` | `p95` | `max` | Peak `water` | Peak `draw` | `D03` (`≤ 100 ms`) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| R9 culprits (before) | `1,604` | — | `16.9` | `25.7` | **`418.5 ms`** | `400.9 ms` | `287.2 ms` (`f=962`) | FAIL |
| R9a | `1,646` | `17.32` | `16.6` | `24.8` | `106.2 ms` | `88.0 ms` | `52.9 ms` (`f=967`) | FAIL (`+6.2 ms`) |
| R9b | `1,659` | `17.18` | `16.6` | `24.2` | `104.1 ms` | `84.7 ms` | `56.0 ms` (`f=971`) | FAIL (`+4.1 ms`) |
| **R9c (after)** | **`1,658`** | **`17.22`** | **`16.6`** | **`24.0`** | **`93.3 ms`** | **`74.7 ms`** | **`52.0 ms` (`f=972`)** | **PASS (`-6.7 ms`)** |

- **Honest headroom caveat (non-blocking):** `f=481` (`-216.6, -184`) clears `100.0 ms` by **`6.7 ms`** (`93.3 ms`) while still logging `dTex: 13, dGeo: 221` (down 1 geo from `222`) — meaning those remaining uploads still occur on that frame (likely main-pass/non-culled tiles sampled in the same frame delta). On this host/build `D03` is a genuine **PASS** (`0` errors, `0` 404s, `p50 = 16.6 ms`, `p95 = 24.0 ms`), though slower GPUs or heavy host load could erode the `6.7 ms` margin.

---

## Round 10 Addendum — `seawallLow` Boat-Level Piraeus Emporion Proof (`water-port`, 2026-12-21)

- **Reviewer:** `helium-visual-critic` (independent; zero authorship of Round 10 capture; no source files modified — Round 9 fixes committed at `872c9b7`)
- **Evidence inspected 1:1:** `docs/coordination/visuals/helium-r10-piraeus-seawall-seaward-20261221.png` (`1,232,353` B, `1440×810` WebGL 2, `hour=16.0`, `people=1&animals=0`, `v=26, u=16, y=1.65 m` looking toward `v=11.9, y=0.90 m`).
- **Proof-gap verdict:** **PASS — `seawallLow` offshore boat-level gap CLOSED.**
- **Look-dev verdict:** **PASS WITH 2 CONCRETE SEAWALL POLISH ITEMS** (non-blocking for proof closure; high value for final Piraeus polish).

### Direct 1:1 observations
1. **`hangingFender` lanyards & seating — PASS:** All 4 visible pale-flax fenders hang flush and proud against the seaward poros wall, suspended cleanly by dark vertical hemp lanyards curving smoothly over the top coping arris. Zero floating or wall clipping; lowest tips straddle the upper dry/wet boundary cleanly in the strike zone for a moored merchantman hull.
2. **Wet algae waterline band — PASS w/ disclosed polish #1:** Rich dark-olive tone reads convincingly against the sunlit buff poros above, but the boundary is a **razor-straight horizontal cut** across the entire quay. Future polish: add irregular wave/splash-height variation and damp seepage feathering above the tide line.
3. **Seawall masonry coursing — NEW concrete polish #2:** Vertical block seams run unbroken in lockstep straight across both the upper dry course and lower wet algae course with zero horizontal running-bond stagger, reading slightly like tall precast concrete panels from boat level. Future polish: add staggered ashlar courses (2–3 horizontal courses + running-bond vertical offsets).
4. **Quay cargo, timber shelters, stoa & hawser — PASS:** Framed timber shelters (plinths, posts, bolster caps, knee braces, king-posts, rafters, sagging cream linen canopies), 14-sided terracotta amphorae seated inside their rack, strapped flax trade bundles, casks, timber & octagonal stone bollards, cart wheel on far right, taut diagonal mooring hawser running off-frame left, and long Emporion stoa behind all ground cleanly with zero floating props.
5. **Saronic Gulf water reflections — PASS:** Rippling sky, cloud, ochre poros, dark olive tide-course, and shelter reflections read naturally with crisp bright specular streaks and zero seams/clipping.
6. **Minor disclosures:** No human figures are visible along this quay stretch despite `people=1` (off-camera or unpopulated edge); far-left headland ridge is slightly smooth.

---

## Round 11 Addendum — Piraeus 3-Course Running-Bond Ashlar Seawall (`water-port`, 2026-12-21)

- **Reviewer:** `helium-visual-critic` (independent; zero authorship of Round 11 edits or captures)
- **Round 11 verdict:** **PASS** on **`src/world/port-model.js`** (`1de62a687c75cec3ab7b8ffaa5707de1721835cd959860c4a18a4371c75abe7c`) — eliminates both Round 10 boat-level defects (unbroken vertical panel seams and razor-straight horizontal tide line) with clean `hangingFender` clearance and zero regression in gulf reflections or cargo.

### Direct verification
- **SHA-256 verified on disk:** `src/world/port-model.js` = `1de62a687c75cec3ab7b8ffaa5707de1721835cd959860c4a18a4371c75abe7c` (matches brief).
- **Unit tests (executed directly):** `test/port-approach.test.mjs` **`5/5` PASS** (`3.13 s`).
- **Code check (`L516-538`):**
  - Lower wet course (`z=5.04, d=0.49` → front face `5.285 m`), middle running-bond dry course (`[0.5, 0.98], [2.0, 1.98], [4.0, 1.98], [5.5, 0.98]`, `z=5.035, d=0.48` → front face `5.275 m`), proud coping course (`z=5.048, d=0.495` → front face `5.2955 m`, casting a crisp `2.05 cm` raking drip-lip shadow).
  - Rectangular splash-patch boxes from R11 first pass cleanly stripped.
- **1:1 matched pair (`helium-r10-piraeus-seawall-seaward-20261221.png` → `helium-r11b-piraeus-seawall-after-20261221.png` + `cmp_r11b_seawall.png`):**
  - Precast tilt-up panel look completely eliminated — authentic 3-course Classical running-bond *isodomic* poros ashlar with crisp raking coping shadow, block-to-block tonal variation, and organic wave-modulated tide line.
  - All 4 `hangingFender` bodies and hemp lanyards remain flush and cleanly seated across the proud coping lip (`0` clipping, `0` floating, `0` z-fighting).
  - **Minor mathematical note (non-blocking):** `yTide` (`L522`) and `blockTide` (`L530`) use independent `rng.range` draws; where `yTide < blockTide` a `1–5 cm` horizontal shadow undercut appears (reads convincingly as worn sea-level stone undercut, though matching `blockTide` to the underlying `yTide` would guarantee zero theoretical gaps).
- **`+684` tri budget (`180,684` vs `180,000` LOOKDEV_BIBLE target, `+0.38%`, `34/36` meshes):** **ACCEPTABLE** — zero extra draw calls and a transformative boat-level realism gain. Not worth downgrading; if strict `≤ 180,000` is desired later, trimming unused interior/end faces recovers `> 1,000` tris effortlessly.

---

## Round 12 Addendum — Seawall `yTides` Seam Match & Nikias `porchVine` Corbel/Peg (2026-12-21)

- **Reviewer:** `helium-visual-critic` (independent; zero authorship of Round 12 edits or captures)
- **Round 12 verdict:** **PASS** on **`src/streaming/grapevine.js`** + **`test/rafter-stock.test.mjs`** (exact SHA-256 match, museum-grade gallows bracket). **PASS (with SHA-256 drift disclosure)** on **`src/world/port-model.js`** (`yTides` seam math verified, zero undercut slits visually).

### Verified full SHA-256 fingerprints

| File | Brief SHA-256 | Verified on disk | Status |
| --- | --- | --- | --- |
| `src/streaming/grapevine.js` | `b52e3dea8333ac4292fa68bb422b7920605c596bf5c61a73e0338aefc716191f` | `b52e3dea8333ac4292fa68bb422b7920605c596bf5c61a73e0338aefc716191f` | Exact match |
| `test/rafter-stock.test.mjs` | `655037a4dd49e144759adf530bef221a406900bb2f8d7b2a88e73ccab615e884` | `655037a4dd49e144759adf530bef221a406900bb2f8d7b2a88e73ccab615e884` | Exact match |
| `src/world/port-model.js` | `5fd0eecbf3b80fe7cbfa4c72e0e4f4ff4709c9c5be268139b394be0275a0da55` | `52f5d64360671568444eb938d9fb6b9fde902621eb143d9654bf07fe475afc0c` | **DRIFT (`cappedLathe` convex rim-fan edit present in working tree!)** |

### Independent unit tests (executed directly on disk state)
- **`11/11` PASS (`3.26 s`):** `test/rafter-stock.test.mjs` + `test/port-approach.test.mjs`.

### Per-item verdicts & direct 1:1 inspection
1. **Piraeus seawall `yTides` seam match — `src/world/port-model.js` (`L538-548`): PASS (with SHA drift disclosure)**
   - **Code verified:** `yTides` records exact tops of the 3 lower wet blocks (`x..x+2`, `x+2..x+4`, `x+4..x+6`); `midBlocks` seats `[0.5, 0.98]` on `yTides[0]`, `[2.0, 1.98]` on `Math.min(yTides[0], yTides[1])`, `[4.0, 1.98]` on `Math.min(yTides[1], yTides[2])`, and `[5.5, 0.98]` on `yTides[2]`. Mathematically guarantees zero vertical gaps; any overlap sits hidden behind the `1 cm` prouder wet face (`5.285 m` vs `5.275 m`).
   - **1:1 matched check (`helium-r11b-piraeus-seawall-after-20261221.png` → `helium-r12-piraeus-seawall-after-20261221.png`):** Clean running-bond contact across every bay, crisp coping drip-lip shadow, `hangingFender` bodies/lanyards flush, zero reflection/cargo regression.
   - **SHA-256 drift disclosure:** Working tree `port-model.js` (`52f5d6436067...`) also contains an unmentioned `cappedLathe` convex rim-fan helper (`L32-49`, applied to bollards, bundles, casks, baskets). Confirm owner provenance and verify cargo cap normals/shading if that edit landed after the R12 screenshot.
2. **House of Nikias `porchVine` gallows bracket — `src/streaming/grapevine.js` (`b52e3dea8333...`) & `test/rafter-stock.test.mjs` (`655037a4dd49...`): PASS**
   - **Code verified:** Stepped lower timber corbel block (`0.12 × 0.09 × 0.12 m` at `y-.885, z=.06`) and oak dowel peg (`0.032³ m` at `y-.71, z=.086`) appended cleanly after the arm/cleat pairs; `test/rafter-stock.test.mjs:20` checks `2 + 4 * braces.length` while preserving `braces.length === 4` and arm/cleat intersection assertions.
   - **1:1 check (`helium-r12-nikias-front-porch-20261221.png`):** Crisp, museum-grade joinery — vertical wall cleat sits flush against the sunlit limewash plaster facade, diagonal brace lands squarely with the square oak dowel peg pinning the joint, stepped corbel cleanly grounds the cleat foot, and far-left bracket sits cleanly above the door lintel. Zero floating, clipping, or z-fighting; shutter, oil lamp, wreath, vines, grape bunches, and interior glimpse all read cleanly.

---

## Round 13 Addendum — `port-model.js` `cappedLathe` Closure (`water-port`, 2026-12-21)

- **Reviewer:** `helium-visual-critic` (independent; zero authorship of Round 13 edit or capture)
- **Round 13 verdict:** **PASS — ready to commit `src/world/port-model.js`** (`52f5d64360671568444eb938d9fb6b9fde902621eb143d9654bf07fe475afc0c`). Round 12 SHA-256 drift is cleanly resolved with live cargo close-up proof, outward CCW cap winding verified, and tri count **back under `180,000`**.

### Direct verification
- **SHA-256 verified on disk:** `src/world/port-model.js` = `52f5d64360671568444eb938d9fb6b9fde902621eb143d9654bf07fe475afc0c` (exact match with Round 12 disk hash).
- **Exact budget (computed directly via `buildPortModel(() => 0)`):** **`meshes: 34, tris: 179,476`** (`-1,208` tris vs R11b `180,684`; **`524` tris under `180,000`**).
- **Unit tests (executed directly):** `test/port-approach.test.mjs` **`5/5` PASS** (`4.86 s`).
- **Winding math & call sites (`L34-49`):** Vertices `(r sin a, y, r cos a)` wind CCW around `+Y`; `(start, start+i, start+i+1)` yields outward `+Y` normal for `capTop`, flipped `(start, start+i+1, start+i)` yields `-Y` for `capBottom`. All 7 call sites verified: `L72` bollards, `L196` trade bundles, `L310` wine casks, `L345` weighing-table baskets, `L355` stone anchor blocks, `L364` handcart wheels, `L394` hanging fenders.
- **1:1 cargo close-up (`helium-r13-piraeus-cappedlathe-20261221.png`, `1440×810` WebGL 2, `hour=16.0`):** Foreground handcart wheel disc/hub, burlap trade bundle end caps, weighing-table reed basket tops, wine cask heads, stone anchor block top, and grain sacks all render solid with crisp outward shading, zero inverted faces, and zero z-fighting. (Minor non-blocking pre-existing note: right handcart pulling shaft sits close to the stacked crate corner in perspective — unrelated to `cappedLathe`.)

---

## Round 14 Addendum — Brazier Volumetric Flame & Emporion Handcart Clearance (2026-12-21)

- **Reviewer:** `helium-visual-critic` (independent; zero authorship of Round 14 edits or captures)
- **Round 14 verdict:** **PASS** on both **`src/materials/gl-brazier.js`** (`ab16206e7529...`) and **`src/world/port-model.js`** (`8542fb19c1f6...`).

### Verified full SHA-256 fingerprints & tests
- `src/materials/gl-brazier.js`: `ab16206e7529317865d4a43e0cb514f6e868b8e89244b6505fe73d907a9bdba0` (exact match)
- `src/world/port-model.js`: `8542fb19c1f69d9f2cacf0889a10a4f35a9ed510d24bc7de63b0f9fed353661c` (exact match)
- **Unit tests (executed directly):** `test/gl-finish.test.mjs` + `test/port-approach.test.mjs` **`20/20` PASS** (`3.40 s`).

### Per-item verdicts & direct 1:1 inspection
1. **Parthenon west forecourt brazier flame — `src/materials/gl-brazier.js` (`L129-135`): PASS**
   - Code verified: `fine.w` `.34`, `skin = smoothstep(-.010,.026,flame)`, `core = smoothstep(.150,.56,flame)`, extinction `4.6/7.4`, amber-orange/hot-core `heat` ramp (`vec3(1.12,.065,.003)` → `vec3(2.68,.35,.010)` → `vec3(5.20,2.24,.26)`).
   - 1:1 check (`helium-r14-brazier-flame-after-20261221.png`, `1440×810` WebGL 2, `hour=16.0`): Layered volumetric flame reads crisply against sunlit Pentelic ashlar — luminous yellow-white inner core, saturated amber-orange mid-body, and curling crimson-tipped wisps with zero flat cone silhouette, zero cardboard alpha edge, zero blow-out, and clean lip seating inside the fluted bronze bowl.
2. **Piraeus Emporion handcart clearance — `src/world/port-model.js` (`L582`): PASS**
   - Code verified: `dockHandCart(B,x+1.70,-2.65,1.6,...)` on `i%8===0` bays (`0.35 m` diagonal nudge forward/left, still well behind cart lane `v ∈ [-1.8, +2.0]`).
   - 1:1 matched pair (`helium-r13-piraeus-cappedlathe-20261221.png` → `helium-r14-piraeus-cart-after-20261221.png`): Crisp daylight gap now separates the right pulling shaft tip from the stacked crate corner; no new proximity to the weighing table, shelter plinth, or mid-ground bay props; all `cappedLathe` solid outward caps remain spotless.

---

## Round 15 Addendum — Acropolis Votive/Honorific Plinth Olive-Moss Fix (2026-12-21)

- **Reviewer:** `helium-visual-critic` (independent; zero authorship of Round 15 edits or captures)
- **Round 15 verdict:** **PASS** on **`src/materials/marble.js`** (`2264838d97e7...`) and **`src/world/athens_sculptures.js`** (`39088c9b0c04...`) — surgical minimal diff, zero cache churn for existing materials, dramatic dry-plateau realism gain across all sunlit Acropolis votive/honorific pedestals.

### Verified full SHA-256 fingerprints, diff & tests
- `HEAD`: `3b7344d`
- `src/materials/marble.js`: `2264838d97e7c8e3cd323a853c1e2bb79d49addfc1f8a99f21d72b2090232d93` (exact match; `groundLichen` defaults to `1.0`, appends `:l${groundLichen}` to `cacheKey` only when `!== 1.0`, multiplies `baseLichenAmt` cleanly while preserving `baseDustAmt` & contact AO)
- `src/world/athens_sculptures.js`: `39088c9b0c04bd055687e1a5f371eb624fd824210dfb92cefb09f74ec368abb1` (exact match; `lichen: 0` + warmed tints `0xb8a586`, `0xa89b88`, `0xc7b698` on `porosBaseMat`, `limestoneBaseMat`, `agedMarbleBaseMat`)
- **Unit tests (executed directly):** `test/summit-votives.test.mjs`, `test/summit-dedications.test.mjs`, `test/south-forecourt.test.mjs` — **`27/27` PASS** (`2.07 s`).

### Direct 1:1 matched inspection (`1440×810` WebGL 2, `hour=16.5`, `0` errors / `0` HTTP 404s)
- **Wide pair (`helium-r15-parthenon-plinth-before-20261221.png` → `helium-r15-parthenon-plinth-after-20261221.png`):** Heavy swampy olive-green cast on the foreground Ionic votive column plinth and fluted shaft is completely eliminated; honey/ochre Attic poros now integrates naturally with the Parthenon stylobate, exedra, and paving. Ochre base dust & contact AO remain intact.
- **Closeup pair (`helium-r15-plinth-closeup-before-20261221.png` → `helium-r15-plinth-closeup-after-20261221.png`):** All 4 visible pedestals (foreground Ionic plinth, left seated-bronze stepped pedestal, Erechtheion-side bronze column base, mid-right hoplite Athena pedestal) cleanly convert from olive moss to cohesive sunlit dry limestone/poros.

### Concrete next-worst defects spotted in `closeup-after` (for Round 16)
1. **Bright flat white lap card on the seated bronze figure** (mid-left, in front of Erechtheion): jarring flat white rectangle against dark bronze patina — inspect material/albedo/emissive on that tablet/scroll/drapery.
2. **Diagonal sloped cut line under the foreground square plinth base:** front-left base molding juts while the right base edge cuts obliquely into the sloped paving (`euthynteria` leveling sub-plinth or deeper buried plinth skirt would seat it solidly).
3. **Small glaring white patch on the ground right of the hoplite Athena pedestal** against the distant retaining wall — verify whether untextured marble scatter or specular blow-out.
*(Minor note: seated bronze figure silhouette reads slightly smooth/mannequin-like compared to surrounding statues.)*

---

## Round 16 Addendum — Acropolis Honorific Plinth *Euthynteria* Leveling (2026-12-21)

- **Reviewer:** `helium-visual-critic` (independent; zero authorship of Round 16 edit or captures)
- **Round 16 verdict:** **PASS** on **`src/world/athens_sculptures.js`** (`756600f8341f64caed09e998b600efb603c500f40fd608359618fb93509bf3a7`) — cleanly eliminates Round 15 defect #2 (sloped diagonal paving cut across the double-torus base moulding).

### Verified `HEAD`, SHA-256, diff & tests
- `HEAD`: `514f706` (working tree `src/world/athens_sculptures.js` modified; `src/city/athens_neighborhoods.js` confirmed cleanly reverted).
- `src/world/athens_sculptures.js`: `756600f8341f64caed09e998b600efb603c500f40fd608359618fb93509bf3a7` (exact match; `+8/-1` lines sampling center + 4 `±0.72 m` corners, `+0.02 m` margin above highest corner).
- **Unit tests (executed directly):** `test/summit-votives.test.mjs`, `test/summit-dedications.test.mjs`, `test/south-forecourt.test.mjs`, `test/side-doors.test.mjs` — **`29/29` PASS** (`2.04 s`).

### Direct 1:1 matched inspection (`1440×810` WebGL 2, `hour=16.5`, `0` errors / `0` HTTP 404s)
- **Closeup pair (`helium-r15-plinth-closeup-after-20261221.png` → `helium-r15-plinth-closeup-r16-20261221.png`):** Dramatic improvement — the entire double-torus base moulding is now 100% level, continuous, and un-sliced on all visible sides, while the `2.0 × 2.0 m` buried *euthynteria* leveling slab emerges gracefully at the downhill front-left edge and tapers flush into the higher paving on the right-rear. Zero floating, clipping, or z-fighting.
- **Wide pair (`helium-r15-parthenon-plinth-after-20261221.png` → `helium-r15-parthenon-plinth-r16-20261221.png`):** Cohesive, grounded, stately silhouette harmonizing with the Parthenon stylobate and flanking dedications.

### Concrete next-worst defects carried forward (Round 17)
1. **Bright flat white lap patch on `seatedHestia` bronze** (`src/world/athens_sculptures.js:1002`, `/external_assets/scans/citizens/citizen_seated_hestia.glb`, mid-left in front of Erechtheion) — inspect submesh/material override so the lap reads as patinated bronze (not flat white).
2. **Glaring white ground patch right of the hoplite Athena pedestal** against the distant retaining wall (`closeup-r16`).
3. **Wave 2b note acknowledged:** keep `src/city/athens_neighborhoods.js` reverted until `src/city/residential-paths.js` (`accessDoors`) is regenerated in lockstep.

---

## Round 17 Addendum — Stepped Flat Parthenon West Terraces (`cutSteppedTerraces()`, 2026-12-21)

- **Reviewer:** `helium-visual-critic` (independent; zero authorship of Round 17 edit or captures)
- **Round 17 verdict:** **PASS** on **`src/world/athens_heightfield.js`** (`62344b0265e7...`) — museum-grade Periclean flat stepped terrace grading that seats `honorifics[3]` flush with zero protruding *euthynteria* skirt, while keeping mesh, `heightAt()`, paving, pedestals, and walkers synchronized from `_core`.

### Verified `HEAD`, SHA-256, diff & tests
- `HEAD`: `af35017`
- `src/world/athens_heightfield.js`: `62344b0265e77351b74c865dca3db58fcf42d5629ae715e9ad8587bd847140f5` (exact match; clean `+42` lines adding reusable `cutSteppedTerraces()` + `PARTHENON_WEST_TERRACES`).
- **Fade-overlap check:** Lower terrace `xMax = -56.5` (`148.55`, `fade = 2.5`) and upper terrace `xMin = -51.0` (`149.75`, `fade = 2.5`) leave a `0.5 m` non-overlapping transition between `2.5 m` smoothstep ramps, and `zMin = -22.5` stays `> 6 m` clear of the Panathenaic Way gutter (`z ≈ -29..-34`).
- **Unit tests (executed directly):** `test/summit-paving.test.mjs`, `test/summit-court.test.mjs`, `test/summit-votives.test.mjs`, `test/summit-dedications.test.mjs`, `test/south-forecourt.test.mjs` — **`38/38` PASS** (`2.36 s`).

### Direct 1:1 matched inspection (`1440×810` WebGL 2, `hour=16.5`, `0` errors / `0` HTTP 404s)
- **Closeup pair (`helium-r15-plinth-closeup-r16-20261221.png` → `helium-r15-plinth-closeup-r17b-20261221.png`):** Protruding `2.0 × 2.0 m` *euthynteria* skirt tile from R16 vanishes completely into dead-flat horizontal terrace flagstones. The intact double-torus base moulding sits crisply level and grounded on every side. Existing steps behind the right edge of the plinth catch crisp shadow cleanly.
- **Wide pair (`helium-r15-parthenon-plinth-r16-20261221.png` → `helium-r15-parthenon-plinth-r17b-20261221.png`):** Ionic column plinth, curved exedra, foreground stele, bronze bowl pedestal, and Parthenon stylobate all seat solidly; Panathenaic Way curb line to the left remains continuous and undisturbed.

### Concrete next-worst defects carried forward (Round 18)
1. **Bright flat white lap patch on `seatedHestia` bronze** (`src/world/athens_sculptures.js:1002`, `/external_assets/scans/citizens/citizen_seated_hestia.glb`, mid-left in `closeup-r17b`).
2. **Glaring white ground patch right of the hoplite Athena pedestal** against the distant retaining wall (`closeup-r17b`).
3. **Walk check note:** confirm smooth foot traversal across the `x = -56.5..-51.0` terrace ramp (`148.55 → 149.75`, `1.2 m` rise over `5.5 m`) on the next inhabited Parthenon walk pass.

---

## Round 18 Addendum — Single Broad Flat West Court & Flush Plinth Seating (`b8b1299`, 2026-12-21)

- **Reviewer:** `helium-visual-critic` (independent; zero authorship of Round 18 edits or captures)
- **Round 18 verdict:** **PASS WITH OPEN ROUND 19 SEAM** — strictly improves over `r17b` inside the `17 × 17 m` court (eliminating sawtooth micro-shingles and seating the plinth flush), while honestly leaving a **prominent bare-earth blend crescent** around the court perimeter / Parthenon podium rise (`wide-r18`).

### Verified `HEAD`, SHA-256, diff & tests
- `HEAD`: `b8b1299` (`+5/-7` lines across 2 files)
- `src/world/athens_heightfield.js`: `d6192e197fb14142af86fa990ace4032318ec1fbfd7ffac7b16ea3f406b491aa` (exact match; single `17 × 17 m` flat terrace `x: -66..-49, z: -22..-5`, `level: 148.60`, `fade: 5.0`)
- `src/world/athens_sculptures.js`: `56b5def59617b9e4fc080450724fae39e3e3284f68c11b7ceaff6edf536ac752` (exact match; `y = hMax` directly, removing `+0.02`)
- **Unit tests (executed directly):** `test/summit-paving.test.mjs`, `test/summit-court.test.mjs`, `test/summit-votives.test.mjs`, `test/summit-dedications.test.mjs`, `test/south-forecourt.test.mjs` — **`38/38` PASS** (`1.92 s`).

### Direct 1:1 matched inspection (`1440×810` WebGL 2, `hour=16.5`, `0` errors / `0` HTTP 404s)
- **Closeup pair (`r17b` → `r18`):** Calm, coplanar paving across the broad flat court with sawtooth micro-shingles completely gone; foreground double-torus plinth flange now embeds firmly into the horizontal flagstones (`+0.02` removed, zero perceived float). Note a small warm bare-earth patch visible in the background right of the plinth where the eastward `5.0 m` fade rises.
- **Wide pair (`r17b` → `r18`):** Exedra, Ionic plinth, and foreground stele read much calmer and more cohesive, **but** the `5.0 m` eastward/perimeter blend drops `n.y < 0.988`, causing `summitCourses` to leave bare sandy-earth ribbons behind the exedra, along the rising Parthenon podium base (`148.60 → 150.96 m`), under the right bronze bowl pedestal, and in a small arc behind the left votives.

### Concrete Round 19 priorities
1. **Replace the bare-earth rise crescent (`wide-r18`)** with a clean wide ashlar step run (plus coordinated paving apron along the podium base and perimeter fade curves) so the sanctuary floor transitions architecturally rather than through bare sloped earth.
2. **Bright flat white lap patch on `seatedHestia` bronze** (`src/world/athens_sculptures.js:1002`, mid-left in `closeup-r18`).
3. **Glaring white ground patch right of the hoplite Athena pedestal** (`closeup-r18`).

---

## Round 20 Addendum — `seatedHestia` Multi-Primitive GLB Merge (`afc50f0`, 2026-12-21)

- **Reviewer:** `helium-visual-critic` (independent; zero authorship of Round 20 edit or captures)
- **Round 20 verdict:** **PASS on `loadMuseumScanGeometry()` merge code** (`src/world/athens_sculptures.js` `c2a165e4530d...`) / **RETURN on `seatedHestia` hero visual** (huge leap over `before`, but **2 glaring defects** remain directly visible in `after`, plus **1 failing test** in `test/summit-dedications.test.mjs` and **1 undisclosed line** at `L2969`).

### Verified `HEAD`, SHA-256, diff & tests
- `HEAD`: `afc50f0` (`feat(acropolis): flatten entire Parthenon plateau to 150.80 m & re-bake PAR2 visibility (Round 19)`).
- `src/world/athens_sculptures.js`: `c2a165e4530dcfd55deaefc6a16474e373045e22bc674d41d200c75c12635361` (exact match).
- **Undisclosed working-tree diff (`L2969`):** `if (fantasy) root.add(buildAcropolisPlanterUrns());` is also present in the working tree (matching `L2976`/`L2979` `D02` gating, safe at runtime, but omitted from the Round 20 brief — split or disclose explicitly in the commit message).
- **Unit tests (executed directly):**
  - `test/summit-votives.test.mjs`: **`11/11` PASS** (`1.95 s`).
  - `test/summit-dedications.test.mjs`: **`12/13` PASS, `1` FAIL** — `the seven level offering tables expose the dressed course above each graded court` (`L92`: `assert.ok(heightAt(cx,cz)+obstacle.h>=upper)` — investigate against Round 19 `afc50f0` plateau leveling!).

### Direct 1:1 matched inspection (`helium-r23-hestia-before-20261221.png` → `helium-r23-hestia-after-20261221.png`)
- **Fixed:** Root cause nailed — merging all 7 primitives restores torso, waist, draped *chiton*, hair bun, and leather sandals (`1,921 → 20,874` verts), completely eliminating the ghostly hollow figure and the Round 15–18 "white lap patch" (which was bright paving seen straight through her missing torso!). Also note the Round 19 flat `150.80 m` marble plateau behind her looks dramatically cleaner with zero bare-earth crescent.
- **Concrete remaining defects (RETURN on hero visual):**
  1. **Severed/missing RIGHT forearm & hand:** Her right upper arm still ends in a jagged open stump at the elbow — inspect `citizen_seated_hestia.glb` to determine whether the right forearm/hand is missing from the source scan, clipped by a garment pose mask, or backface-culled.
  2. **Floating seated posture with NO seat/stool/throne:** Now that her draped *chiton* is visible, she clearly sits in thin air above a completely bare flat stone pedestal with only her sandaled feet near the front stone edge. Add a low bronze or marble *diphros* stool / throne seat directly underneath her (or swap to a seated sculpture with its chair).
  3. **Minor crease:** Crisp dark seam ring at her left shoulder where the arm meets the *chiton* strap.
