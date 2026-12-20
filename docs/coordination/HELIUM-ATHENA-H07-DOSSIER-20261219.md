# H07 Period-Review Evidence Dossier — Athena Parthenos & Serpent / Nike Support

**19 December 2026 UTC · `helium-athena-period` (read-only historical period analyst under `helium`) · P0 `athena` / `scene-parthenon` · H07 · summer 406 BCE**  
Owner of `athena`: `locality` · Owner of `scene-parthenon`: `fleet-summit` · Register owner: `topography` · Critic charters: [CRITICS.md#period](CRITICS.md#period), [CRITICS.md#cinema](CRITICS.md#cinema) · Decisions: [DECISIONS.md](DECISIONS.md) (`D02`, `D05`, `D08`, `D09`)

> **Read-only dossier status (no task claimed, passed, or closed; no `src/`, `data/`, `tools/`, or `docs/scene-reviews/` edited; no Chrome launched):**
> 1. **Both H07 findings (`Athena Parthenos` and `Serpent and support below Nike`) remain `status: "open"`** in [docs/scene-reviews/parthenon.json](../scene-reviews/parthenon.json) and the exported register [data/history/athens.json](../../data/history/athens.json).
> 2. **The 18 December supplement gap still exists:** `observations[0–1]` in `parthenon.json` were updated on 18 Dec, but `history.findings[6]` and `history.findings[7]` (the structured objects compiled by `tools/history.mjs` into `data/history/athens.json#study-parthenon`) were **not** synced, and `observations[0]` retains one minor precision slip on the `KAS2916` note.
> 3. **Historical defaults are safe (`D02`):** Dry marble pavement is default (`?naos=water` opt-in); Chalkotheke is omitted by default (`?chalkotheke=early` opt-in); no undocumented switch flips serpent side or arm support.
> 4. **Update since 18 Dec audit:** [src/materials/parthenon.js:94](../../src/materials/parthenon.js#L94) now guards `mesh.geometry.hasAttribute('aux')` (`SHA-256 0b9def627462...`). All **64/64** offline Athena/Parthenon tests pass with **0 warnings**. All 6 core statue/bake inputs match 18 Dec hashes (**0 drift**).

![HUD-free Parthenon west approach supporting the H07 Athena period review dossier](visuals/helium-r7-ref-parthenon-20261218.png)

---

## 1. Ground-Truth Code & Default-Switch Inspection

Verified directly on disk (19 December 2026 UTC) across the Parthenon architecture, sculpture composite, shaders, collision world, and offline packer:

| Module / File | Verified Behavior & Constants | Historical Default & Classification |
| --- | --- | --- |
| [src/arch/naos.js](../../src/arch/naos.js) (`#L4-L12`) | `pavement = 0.47 m`, `ceiling = 13.56 m` (`0.47 + 13.09`), `centre = 0.60 m`, `halfWidth = 4.0325 m` (`8.065 m`), `halfDepth = 2.05 m` (`4.10 m`), `baseHeight = 1.437 m`, `plinthTop = 1.907 m`, `plinthFront = 2.65 m`, `fieldWidth = 7.505 m`, `fieldHeight = 0.75 m`, `crest = 11.544 m`, `pandoraPosition = [0, 1.278, 2.37]`. | **Reconstructed** (Stevens 1955 pp. 255–257; only lower pedestal blocks survive; intermediate beams & courses conjectural). |
| [src/arch/naos-basin.js](../../src/arch/naos-basin.js) (`#L11-L45`) | `basin`: `width = naveWidth = 12.00 m`, `length = 90 / 12 = 7.50 m`, `start = 4.45 m` (`Z = 4.45..11.95 m`), `level = 0.50 m` (`+30 mm`), `rimTop = 0.511 m` (`+41 mm`), `rimDepth = 0.165 m`. `addBasin()` creates `Parthenon:east-basin` (`Parthenon:still-water` + `Parthenon:basin-curb`). | **Opt-in interpretation only** (de Lara 2025 90 m² / 30 mm simulation + Stevens 1955 41 mm inferred rim; curb joints conjectural; distinct from Stevens fig. 1 fifth-column proposal at `Z = 9.56 m`, ~83 m²). |
| [src/athens_main.js:164](../../src/athens_main.js#L164) & [src/world/athens_monuments.js:8453,8495](../../src/world/athens_monuments.js#L8453-L8495) | `{ waterBasin: P.get('naos') === 'water' }`; default parameter `waterBasin = false`; `if (waterBasin) addBasin(grp, beamStone, stillWater(templeSky))`. | **HISTORICALLY SAFE DEFAULT:** Dry marble pavement is default; shallow water basin requires explicit `?naos=water`. |
| [src/data/monuments_406bce.js:5,78](../../src/data/monuments_406bce.js#L5-L78) & [src/world/athens_monuments.js:8532](../../src/world/athens_monuments.js#L8532) | `earlyHall = new URLSearchParams(...).get('chalkotheke') === 'early'`. Default omits Chalkotheke, preserving centered west stair (`D02`). | **HISTORICALLY SAFE DEFAULT:** Opt-in via `?chalkotheke=early`. |
| [src/arch/parthenon.js](../../src/arch/parthenon.js) (`#L32,L48-L62,L449-L474,L560-L580`) | `eastSwing = 1.412` (staging choice framing Athena + Nike from east steps); 23 lower + 23 upper east Doric columns (`aisleTop = pavement + 0.04`); 3-course pedestal with `B.bronze` recessed backing behind Pandora relief; `eastLamps = [±4.65, 2.34, 3.7]` (explicitly labelled conjectural); `chamberVisibility()` gates `east-basin` only when present. | **Mixed:** 23 column positions follow Travlos; 40 mm aisle rise, door swing, bronze backing, and standing lamps are interpretive/conjectural. |
| [src/world/athens_monuments.js:8487-8494](../../src/world/athens_monuments.js#L8487-L8494) & [src/arch/parthenon-cast.js](../../src/arch/parthenon-cast.js) | `Parthenon:east-Athena` placed at `castPosition = [0, 1.907, 0.60]`. Uses `templeCast(cast, figures)` from `parthenon-cast.bin` + `parthenon-relief.bin`; falls back to `athenaMini` (`scale 3.9`) only if fetch fails (outside measurements). **No runtime switch** alters serpent side or arm support. | **Substitute composite (default).** Default keeps serpent at Athena's right (`-X`) and open space below palm; `athenaMini` fallback is error-only. |
| [pipeline/parthenon-cast.py](../../pipeline/parthenon-cast.py) (`#L132-L289`) | Imports `athena_promachos.stl` (**SMK KAS255**, Pallas Giustiniani), keeps serpent at feet (`-X`), cuts long upright (`#L136-L140`) with **no replacement spear**; imports `citizens/hero_woman_hebe_KAS2918.stl` (**SMK KAS2918**, Hebe), mirrors palm (`Offering hand`), adds procedural `Bearing arm` + `Repoussé bands`, removes vessels (`#L215-L216`), adds procedural `Olive wreath` (`#L236-L248`) and `Overlapping flight feathers` (`#L249-L269`), normalizes statue height to `10.107 m` (`11.544 m` incl. plinth). | **Substitute + procedural restoration.** Spear omission and Nike wings/wreath are unattested/inferred for 406 BCE. |
| [src/arch/athena-pose.js](../../src/arch/athena-pose.js) (`#L1-L152`) | Provenance header cites SMK KAS255 (missing left-hand finger) & YSMA. Cuts/releases Giustiniani left hand from folds and rotates fingertips onto shield rim (4 tested rays: `2.25, 5.83, 7.11, 8.70 mm` overlap; outer ray `27.41 mm` clearance). | **Conjectural adaptation** of damaged substitute cast; establishes geometry contact only, not ancient pose. |
| [src/arch/athena-victory.js](../../src/arch/athena-victory.js) (`#L7-L145`) | `fitVictory()` repairs vessel-cut rims on Hebe vertices `30527..36819` (hash-locked `-1307968790`). `victorySeat()` creates shallow gilt disc (`r = 0.262–0.285 m`, centre `(-2.89, 5.7705, 1.00)`, `Y = 5.717–5.824 m`, `107 mm` incl. overlap) **above** palm. | **Modern substitute-cast shim** bridging `10.6–88.7 mm` (`91` sole samples, median `65.9 mm`). Tells nothing about any armature **below** hand. |
| [src/arch/athena-roundel.js](../../src/arch/athena-roundel.js) (`#L11-L116`) | `radius = 2.25 m` (`4.5 m` diameter), central Gorgoneion + 27 reused metope casts (IDs `0, 1, 5, 8`). Back lathe profile (`#L13-L15`) is **plain** (no interior Gigantomachy). | **Interpretive / partial:** follows Harrison's proposed 27-figure exterior; omits Pliny 36.18 interior Giants. |
| [src/arch/athena-relief.js](../../src/arch/athena-relief.js) & [src/arch/athena-hair.js](../../src/arch/athena-hair.js) | Raised ivory Gorgoneion over worn KAS255 chest with 12 locks modelled by analogy with archaic/early-classical bronze `EAM X 6510`; 4 gilded shoulder locks + refined jaw/neck ivory boundary. | **Analogy & interpretation** (`EAM X 6510` is an earlier Acropolis bronze, not part of the cult statue). |
| [src/arch/pandora.js](../../src/arch/pandora.js) | 21 figures + 2 horse teams (23 entries) in gold & ivory across `7.505 × 0.75 m` recessed pedestal front, referencing Stevens 1955 pp. 255–261 & Pergamon fragment. | **Interpretive:** sequence, poses, gold/ivory split, and bronze backing are scenic/reconstructive choices. |
| [src/materials/parthenon.js](../../src/materials/parthenon.js) (`#L34-L124`) | `stillWater()` (`'Sanctuary · shallow water'`), `castMaterial()` (`'Pallas · gold and ivory'`), `floorLight()` (`'Chambers · rubbed stone'`). **Line 94 now guards `aux`:** `mesh.geometry.hasAttribute('aux') ? attribute('aux','vec4') : vec4(0)`. | **Clean compilation:** previously reported 2 `THREE.AttributeNode` warnings in `test/chamber-light.test.mjs` are **resolved** (0 warnings). |
| [src/core/collision_world.js:623-628](../../src/core/collision_world.js#L623-L628) | Solid OBB plinth collider (`sanctuary.centre / halfWidth / halfDepth`), lamp cylinders (`r = 0.43 m`), inner column cylinders (`r = 0.55 m`). **No basin curb collider** is registered (consistent with dry default; note `market-walk.js` brakes at `Z = 9.75 m`, inside `?naos=water` extent `Z = 4.45..11.95 m`). | **Matches dry default.** Static `athena-route.mjs` clears `2,032` samples across both `80.71 m` bilateral loops (max step `40 mm`). |

---

## 2. Three-Tier Epistemic Separation (Both H07 Findings)

Per [CRITICS.md#period](CRITICS.md#period), [data/history/principles.json](../../data/history/principles.json), [HISTORY.md#H07](HISTORY.md#H07), and `D02`, every claim across the two open `scene-parthenon` issues separates cleanly into three tiers:

### Issue 1 — `Athena Parthenos` (`docs/scene-reviews/parthenon.json` → `history.findings[6]`)

| Category | Verified Claims & Primary Locators |
| --- | --- |
| **Measured / Primary (dated evidence & shipped-model facts)** | • **IG I³ 458** (445–438 BCE) & **IG I³ 460** (438/7 BCE, lines 10–17, notes 1, 5–6): attest gold/ivory spending and probable installation in 438/7 BCE (establishing statue presence in summer 406 BCE; ivory entry in 460 is conjectural; accounts cannot determine exact form or prop).<br>• **Pliny, *NH* 36.18** (1st c. CE): 26 cubits; Amazons outside shield, **Giants inside shield**, Centaurs/Lapiths on sandals.<br>• **Pausanias 1.24.5–7** (2nd c. CE): helmet (sphinx + griffins), ivory chest Medusa, robe to feet, **Nike of roughly 4 cubits** (endpoint—head vs wing tips—unspecified), **spear**, shield, snake near spear, birth of Pandora on base.<br>• **Shipped model measurements (19 Dec 2026 replay):** Crest `11.544 m` above nave pavement (`Y = 0.470 m`); Nike body-only (vertices `30527..36819`) spans `Y = 5.8207–7.7443 m` = **`1.9237 m`** (`4.333` cubits on Stevens's 11.544 m / 26 cubits scale); Nike with wreath & wings (vertices `30527..42587`) spans `Y = 5.8207–8.2717 m` = **`2.4510 m`** (`5.520` cubits); `pipeline/parthenon-cast.py` cuts the right upright with **no replacement spear**; `athena-roundel.js` leaves **shield reverse plain**; left-hand contact rays overlap `2.25, 5.83, 7.11, 8.70 mm` (`27.41 mm` outer clearance). |
| **Analogy / Substitute (museum casts, later copies, published restorations)** | • **SMK KAS255** (*Pallas Giustiniani*): plaster transferred 1897 after a Roman version of an early 4th-c. BCE Greek type (NOT Parthenos; SMK notes a damaged finger on the left hand; local filename `athena_promachos` is a pipeline slug only).<br>• **SMK KAS2918** (*Hebe*): Thorvaldsen's **1816** prototype, **1990** plaster cast by Jørgen Bau & Søren Rasmussen, received **20 Feb 2018**; Henrik Holm's *Værktekst* (7 Mar 2018) ends with conflicting ID **`KAS2916`** (checked via indexed catalogue text; direct retrieval unavailable).<br>• **Acropolis Museum 1362** (150–200 CE, headless): supports straight right leg, flexed left knee, belted peplos, shoulder hair strands.<br>• **Varvakeion statuette (Athens NM 129)** & **Strangford shield fragment (BM 1864,0220.18)**: Roman-period copies; Meyer (p. 26, figs. 8–9) reviews variant helmet imagery (sphinx, winged horses, griffins).<br>• **EAM X 6510**: earlier Acropolis bronze supplying the 12 curling locks of the chest Gorgoneion by analogy.<br>• **Stevens 1955** (`11.544 m` = 26 cubits *including* `1.437 m` pedestal; `8.065 × 4.10 m` footprint; 21-figure Pandora field) & **Harrison** (`4.5 m` shield, 27 figures).<br>• **4th-c. BCE inventories (Palagia 2006, pp. 123–124)**: mention a *worn* golden olive wreath on Victory (later than 406 BCE; cannot fix a *held* wreath in 406). |
| **Conjectural / Interpretation (modern model choices & omissions)** | • Omission of spear and plain shield reverse (neither establishes ancient absence).<br>• Lowered left arm release, wrist angle, finger contact, and folds behind the arm (`athena-pose.js`).<br>• Nike's vessel-cut repairs, gathered cloth grip, curled wrist, held olive wreath, and layered wings (`parthenon-cast.py`, `athena-victory.js`).<br>• Reuse of 9 metope casts for 27 shield figures, shield tilt/spacing, 4 uneven gilded shoulder locks, ivory jaw/neck boundary, lower gold fold straightening, Pandora poses/gold-ivory split/dark bronze backing, and lampstands. |

### Issue 2 — `Serpent and support below Nike` (`docs/scene-reviews/parthenon.json` → `history.findings[7]`)

| Category | Verified Claims & Primary Locators |
| --- | --- |
| **Measured / Primary (dated evidence & shipped-model facts)** | • **Agora token MC 1353** (Camp 1996, *Hesperia* 65, pp. 241–242, no. 20, pl. 70): worn 25 mm terracotta token from Agora road deposit, **section BZ, pottery lot 661, first half of the fourth century BCE** (dates context only; attribution to Parthenos is probable). Camp reads shield, small figure on extended right hand, coils beneath right arm, no visible column.<br>• **Olynthos IV, no. 358, pl. 37**: terracotta plaque with comparable arrangement; **contested date** — Camp (p. 241 n. 17) cites excavator's **late 5th-c. BCE** date; **Williams 1977, n. 3** groups it with **4th-c. BCE** material (neither directly verified here; neither isolates summer 406 BCE).<br>• **Pausanias 1.24.7**: places the snake **"near the spear"** (Camp's placement on Athena's right is a reading, not an explicit directional statement in Pausanias).<br>• **Shipped model measurements (19 Dec 2026 replay):** `victorySeat()` gilt disc at `(-2.89, 5.7705, 1.00)`, `Y = 5.717–5.824 m` (`107 mm` incl. overlap) sits **above** the palm, bridging **91** distinct sole vertices (`10.630 mm` min, `65.903 mm` median, `88.717 mm` max without disc). Below-palm probe box `[-3.20..−2.58, 0.001..5.20, 0.68..1.32] m` (`0.62 × 0.64 m`): **`0` of `154,976`** assembled triangles intersect (`0/25` on 15 cm downward ray grid below `-X` palm vs `4/25` mirrored on `+X` shield side). Serpent coils rise beside `-X` leg (Athena's right / viewer's left). |
| **Analogy / Substitute** | • **Varvakeion statuette (Athens NM 129)** (Roman copy): serpent beside shield on Athena's **left**; column beneath right hand.<br>• **Aphrodisias vs Side coins** (~375 BCE in Camp's account): tree under hand vs open span.<br>• **Stevens 1961** (*Hesperia* 30, pp. 3–6, fig. 2, pl. 1): argues for structural/compositional support, doubts early date of Varvakeion's capital, proposes a tree.<br>• **Serpent mesh in model:** inherited from **SMK KAS255** (*Pallas Giustiniani*), whose serpent belongs to an early 4th-c. BCE type rather than Parthenos. |
| **Conjectural / Interpretation** | • Retaining serpent on Athena's right and omitting a column/tree beneath the palm (following the two small early images; cannot establish full-scale 406 BCE configuration; reduced 25 mm token could omit a prop; Camp's later relocation/repair theory remains a hypothesis).<br>• Shallow gilt disc (`victorySeat()`): circular shape, 107 mm height, and finish are a modern join solution **above** the palm between two substitute casts; it says **nothing** about any ancient armature **below** the hand.<br>• `0/154,976` box intersection excludes only a central upright crossing the sampled box in this composite; it neither excludes displaced supports nor proves ancient structural stability. |

---

## 3. Word-for-Word Audit of `docs/scene-reviews/parthenon.json` & Exported `data/history/athens.json`

Direct comparison of [docs/scene-reviews/parthenon.json](../scene-reviews/parthenon.json) (`SHA-256 42baa025382f...`) and [data/history/athens.json](../../data/history/athens.json) (`study-parthenon`, `SHA-256 f1c1e891226e...`) against [ATHENA-PERIOD.md](ATHENA-PERIOD.md), [ATHENA-REVIEW.md](ATHENA-REVIEW.md), and shipped code confirms that **all 6 disclosure gaps identified on 18 December remain unpatched in `history.findings[6–7]`** (and therefore missing from the compiled historical register and Research Map):

| # | Claim / Item | `observations[0–1]` (`parthenon.json:5-6`) | `history.findings[6–7]` & `athens.json` | Exact Gap to Close |
| --- | --- | --- | --- | --- |
| 1 | **IG I³ 458 & 460 dating limits** | Not in `obs[0–1]` (in `ATHENA-PERIOD.md`) | **Missing** (`findings[6]`) | Add `IG I³ 458` (445–438 BCE) & `IG I³ 460` (438/7 BCE) to `evidence` and `sources[]` with the limit that expenditure cannot identify a prop or exact 406 form. |
| 2 | **Spear omission** | Present (`obs[0]`) | **Missing** (`findings[6]`) | Add Pausanias's spear to `evidence`; state in `model` that `pipeline/parthenon-cast.py` cuts the upright with no replacement spear and that omission does not establish ancient absence. |
| 3 | **Plain shield reverse & Pliny 36.18** | Present & qualified (`obs[0]`) | **Partial** (`findings[6]`) | `model` only says `"The reverse remains plain."` Add Pliny *NH* 36.18 (26 cubits, Amazons outside, Giants inside) to `evidence` and `sources[]`; qualify in `model` that plainness does not establish ancient absence. |
| 4 | **SMK KAS255 / KAS2918 dating, damage & KAS2916 conflict** | Present (`obs[0]`), minor slip: `"An older note on that page says KAS2916"` | **Missing** (`findings[6]`) | Add `SMK KAS255` (1897 plaster after Roman version of early 4th-c. Greek type; damaged left finger) and `SMK KAS2918` (Thorvaldsen 1816 prototype, 1990 plaster by Jørgen Bau & Søren Rasmussen, received 20 Feb 2018; Henrik Holm's 7 Mar 2018 *Værktekst* ends with conflicting ID `KAS2916`, checked via indexed catalogue text) + SMK URLs in `sources[]`. Polish `obs[0]` wording to `"The same Værktekst note (7 March 2018) ends with KAS2916"`. |
| 5 | **Nike height bounds & Pausanias endpoint** | Present (`obs[0]`) | **Missing** (`findings[6]`) | Add `1.924 m` (`4.33` cubits, sole-to-head) vs `2.451 m` (`5.52` cubits, with wreath & wings) on Stevens's assumed `11.544 m` / 26 cubits scale, and Pausanias 1.24.7's uncertain endpoint (`~4 cubits`, wings unspecified). Note 4th-c. wreath inventory limit (Palagia pp. 123–124). |
| 6 | **MC 1353 deposit, Olynthos IV 358 split, Pausanias snake reading** | Summary only (`obs[1]`) | **Partial** (`findings[7]`) | Qualify MC 1353 as section BZ, pottery lot 661, **first half of the fourth century BCE** (replacing `"early fourth-century BCE road layer"`); add Olynthos IV 358 dating split (Camp: late 5th c. BCE vs Williams 1977 n. 3: 4th c. BCE + Williams URL in `sources[]`); note Camp's reading of Pausanias placing the snake `"near the spear"` vs Varvakeion's left side. |
| 7 | **Gilt disc above palm vs open space below palm** | Present (`obs[1]`) | **Partial** (`findings[7]`) | Explicitly state the gilt disc (`Y = 5.717–5.824 m`, `107 mm` incl. overlap) sits **above** the palm across `91` sole samples (`10.6–88.7 mm`, median `65.9 mm`), solves a modern substitute-cast join, and implies **nothing** about an ancient armature **below** the hand; add `0 of 154,976` triangles crossing the `0.62 × 0.64 m` (`Y = 0.001–5.20 m`) box beneath the disc, excluding only a central upright in this composite. |
| 8 | **Sanctuary floor (`findings[9]`)** | N/A | **Accurate (`interpretation`)** | Dry marble default & `?naos=water` (`30 mm`, `90 m²`) accurately disclosed; no edit required for H07. |

---

## 4. Exact Smallest Diff Required (Owner + Register Editor Handoff)

**Files to modify (2 files only: 1 primary source + 1 generated export):**
1. **`docs/scene-reviews/parthenon.json`** (coordinated by `locality` + `topography`): edit **only** `observations[0]`, `history.findings[6]` (`Athena Parthenos`), and `history.findings[7]` (`Serpent and support below Nike`), **keeping `"status": "open"` on BOTH findings**.
2. **`data/history/athens.json`** (and `docs/Athens.geojson` if touched): regenerated strictly via `node tools/history.mjs --write` by `topography` — never hand-edited.

### Exact JSON Replacement Values for `docs/scene-reviews/parthenon.json`

1. **`observations[0]`** (single-sentence precision fix only):
   - **Replace:** `An older note on that page says KAS2916.`
   - **With:** `The same Værktekst note (Henrik Holm, 7 March 2018) ends with KAS2916.`

2. **`history.findings[6]` (`subject: "Athena Parthenos"`, `status: "open"`, `view: "sanctuary"`):**
   - **`evidence`:**
     `"IG I³ 458 (445–438 BCE) and IG I³ 460 (438/7 BCE) record gold and ivory expenditure and probable installation before 406 BCE without determining the statue’s form or any arm prop. Pliny, Natural History 36.18, gives 26 cubits, Amazons outside the shield, Giants inside, and Centaurs and Lapiths on the sandals. Pausanias 1.24.5–7 describes an ivory Medusa on Athena’s chest, clothing reaching her feet, a spear, a shield, a Nike of roughly four cubits without specifying wing tips, and the birth of Pandora. The Acropolis Restoration Service places Nike on the right hand and the left hand on a shield. The Roman Strangford fragment (British Museum 1864,0220.18) preserves a central Gorgon and groups of the Amazonomachy. Harrison proposes a 4.5 m field and 27 figures from several conflicting copies. The headless Roman copy Acropolis 1362 (150–200 CE) supports a straight right leg, a flexed left knee, a belted garment and shoulder hair strands. Varvakeion (Athens NM 129) and later images differ on costume and headdress; Meyer discusses a central sphinx, lateral winged horses and griffins on the cheek pieces. Fourth-century BCE inventories cited by Palagia record a worn wreath on Victory and cannot fix a held wreath in 406 BCE."`
   - **`model`:**
     `"Pallas Giustiniani (SMK KAS255, 1897 plaster after a Roman version of an early fourth-century BCE Greek type, with damaged left-hand finger noted by SMK) and Hebe (SMK KAS2918: Thorvaldsen’s 1816 prototype, 1990 plaster by Jørgen Bau and Søren Rasmussen, received 20 February 2018; Henrik Holm’s 7 March 2018 Værktekst ends with conflicting ID KAS2916, checked via indexed catalogue text) remain substitutes for Athena and winged Nike. pipeline/parthenon-cast.py cuts the Giustiniani right upright with no replacement spear, and the shield reverse stays plain despite Pliny 36.18; neither omission establishes ancient absence. On Stevens’s assumed 11.544 m / 26 cubits scale (including the 1.437 m pedestal), Nike spans 1.924 m (4.33 cubits) sole-to-head or 2.451 m (5.52 cubits) with added wreath and wings. The lowered left hand touches a gilt shield on the pedestal; wrist angle, finger placement, tilt and folds behind the hand remain conjectural. The 27 exterior figures follow Harrison’s count using reused metope casts. A raised ivory Medusa adapts the Pallas face with twelve locks by analogy with bronze EAM X 6510. Nike’s vessel-cut repairs, gathered fold grip, wrist curl, held wreath, wings, four gilded shoulder locks, ivory jaw/neck boundary, straightened lower gold folds and Pandora group on the 8.065 m pedestal remain interpretations. Headdress, left arm, spear, inner shield and support remain under review."`
   - **`sources`:** keep all 10 existing `https:` URLs and append the 6 missing primary/catalogue `https:` URLs:
     - `"https://www.atticinscriptions.com/inscription/IGI3/458"`
     - `"https://www.atticinscriptions.com/inscription/IGI3/460"`
     - `"https://penelope.uchicago.edu/Thayer/L/Roman/Texts/Pliny_the_Elder/36%2A.html"`
     - `"https://open.smk.dk/artwork/image/kas255"`
     - `"https://open.smk.dk/artwork/image/KAS2918"`
     - `"https://eclass.uoa.gr/modules/document/file.php/ARCH247/Palagia%20CLASSICAL%20ATHENS.pdf#page=7"`

3. **`history.findings[7]` (`subject: "Serpent and support below Nike"`, `status: "open"`, `view: "v014"`):**
   - **`evidence`:**
     `"John Camp (1996, pp. 241–242, no. 20, pl. 70) identifies the worn 25 mm Agora terracotta token MC 1353 from road deposit section BZ, pottery lot 661 (first half of the fourth century BCE) as a probable Parthenos showing coils beneath Athena’s right arm and no visible column; omission at that scale cannot disprove a prop, and Camp’s relocation hypothesis reads Pausanias 1.24.7’s snake ‘near the spear’ directionally. Camp compares terracotta plaque Olynthos IV 358 with a late fifth-century BCE date, whereas Williams (1977, n. 3) groups it with fourth-century BCE material; neither isolates summer 406 BCE. The later Roman Varvakeion copy (Athens NM 129) places the serpent beside the shield on Athena’s left and a column beneath her right hand. Stevens (1961, pp. 3–6, fig. 2) argued for structural support (considering a tree) while questioning an early date for the Varvakeion capital."`
   - **`model`:**
     `"The Giustiniani serpent coils below Athena’s extended right arm (-X) and the composite omits a central column beneath the hand, following the two small early images; they cannot establish full-size 406 BCE construction, and the side of the serpent and form or date of any arm support remain uncertain. A shallow gilt disc (Y = 5.717–5.824 m, 107 mm including overlap) sits above the mirrored palm to bridge 91 measured sole-to-palm gaps of 10.6–88.7 mm (median 65.9 mm) between the two substitute casts; its circular shape, height and finish are a modern join solution and imply nothing about any ancient armature below the hand. Zero of 154,976 assembled triangles intersect a 0.62 × 0.64 m probe box (X = −3.20 to −2.58, Z = 0.68 to 1.32, Y = 0.001 to 5.20 m) directly beneath the disc, excluding only a central upright in this composite rather than displaced supports or ancient structure."`
   - **`sources`:** keep both existing ASCSA URLs (`148377.pdf#page=11`, `147317.pdf#page=3`) and append:
     - `"https://www.cambridge.org/core/journals/anatolian-studies/article/abs/an-athena-parthenos-from-cilicia/18373B03B5111113B7F0688125767ACC"`
     - `"https://www-current.chs.harvard.edu/description-of-greece-a-pausanias-reader/"`

---

## 5. Scoped Verdict Boundary & Unblocking Path (`CRITICS.md#period` + `D02`)

### What an Independent `period` Critic CAN Pass (Once Sync + Live Motion Walks Complete)
Per [CRITICS.md](CRITICS.md) (*"A model of an explicitly labelled hypothesis can pass while the ancient fact remains unknown"*) and [ATHENA-REVIEW.md](ATHENA-REVIEW.md#required-retest) (*"The test is whether a labelled hypothesis remains defensible and legible on foot. Certainty about the lost armature is unnecessary."*):
- **Scoped pass on task `athena`** once:
  1. `docs/scene-reviews/parthenon.json` (`observations[0]`, `history.findings[6–7]`) is synced per §4 and `node tools/history.mjs --write` refreshes `data/history/athens.json` cleanly;
  2. Live Chrome motion captures (dedicated slot, WebGL 2 baseline per `D03`, `1440×810`, 0 console/resource errors, build + input hashes logged) verify:
     - `09:30` **dry** east sill approach & turn-back (crest clearance, lintel, wing separation);
     - fifth column line & plinth approach (serpent coils, negative space under palm, left fingers, headdress);
     - **both outer-aisle bilateral returns** (`athena-route.mjs`, `80.71 m` each: oblique legibility, shield reverse, spear omission);
     - **contrasting light** pass;
     - **separate inhabited walk** (`D04`, distinct from empty architecture);
     - (for `scene-parthenon` cinema readiness per [FLEET-CRITIC-PARTHENON-20261219.md](FLEET-CRITIC-PARTHENON-20261219.md)): matched **same-light dry vs `?naos=water`** pair.

### What MUST Remain Explicitly Uncertain / Open (Never Promoted to `"verified"` or `"corrected"`)
1. **Exact 406 BCE form of Athena Parthenos** (stance details, drapery folds, facial anatomy, gold/ivory seams, 4 shoulder locks, exact placement of helmet sphinx/winged horses/griffins).
2. **Spear presence/placement** (omitted in current composite; attested by Pausanias 1.24.7; placement varies across copies).
3. **Interior shield Gigantomachy** (attested by Pliny 36.18; plain reverse here does not prove ancient absence) and exact 27-figure Amazonomachy composition.
4. **Nike scale/endpoint & held olive wreath** (`1.924 m / 4.33 cubits` vs `2.451 m / 5.52 cubits` against Pausanias's `~4 cubits`; 4th-c. inventories record a worn wreath only).
5. **Side of the serpent** (Athena's right on MC 1353 / Olynthos IV 358 vs left beside shield on Varvakeion NM 129; Pausanias's "near the spear" is contested).
6. **Presence, form, and date of any structural support below Athena's right arm/hand in 406 BCE** (open span vs column vs tree vs later repair; gilt disc above palm is purely a substitute-cast join; `0/154,976` box check measures the shipped composite only).
7. **Presence of shallow water in the naos in summer 406 BCE** (Stevens's 438 BCE–150 CE date bracket includes 406 BCE without proving it; 2.5 mm tooling ≠ proven 41 mm curb in 406; dry marble MUST remain the default).
8. **`SMK KAS2918` vs `KAS2916`** catalogue-note discrepancy (retain verbatim unless directly resolved with SMK).

### Important Gate / Test Coupling Note (`tools/city-gate.mjs` & `test/city-history.test.mjs`)
- Currently `tools/city-history.mjs:22` flags any finding with `status === 'open'`, `tools/city-gate.mjs:131` propagates those flags into `locationProblems('parthenon')`, and [test/city-history.test.mjs:16](../../test/city-history.test.mjs#L16) explicitly asserts `temple.problems.some(p => p.includes('Athena Parthenos'))`.
- **Keep `"status": "open"` on BOTH findings through the §4 sync and independent `period` review.** Only *after* an independent `period` critic issues a recorded pass on `athena` (with full live motion proof) may the coordinator, `locality`, and `topography` transition `findings[6–7]` from `"open"` to `"interpretation"` (preserving every uncertainty clause above verbatim) and update the regression fixture in `test/city-history.test.mjs:16` deliberately so `scene-parthenon` can clear `city-gate.mjs` without erasing historical uncertainty.

---

## 6. Offline Verification Summary & File SHA-256 Fingerprints (19 Dec 2026 UTC)

### Commands Reproduced (Read-Only, Exit 0)
- `node docs/coordination/evidence/athena-support.mjs` → **91** sole samples (`10.630` min / `65.903` median / `88.717` max mm), disc `Y = 5.717–5.824 m` (`107 mm`), crest `11.544 m`, **`0` of `154,976`** faces intersecting below-palm box.
- Independent Nike bounds & ray replay → body (`30527..36819`) `1.9237 m` (`4.3326` cubits); with wreath/wings (`30527..42587`) `2.4510 m` (`5.5203` cubits); 15 cm downward ray grid `0/25` under `-X` palm vs `4/25` under `+X` shield; left-hand contact rays `2.25, 5.83, 7.11, 8.70 mm` + `27.41 mm` outer clearance.
- `node docs/coordination/evidence/athena-route.mjs` → 2 symmetric **`80.713 m`** bilateral loops, **`1,016`** samples/side (`2,032` total), **`0` contacts**, max step `40 mm`.
- All 8 test suites (`athena-support`, `athena-parthenos`, `parthenon-drapery`, `parthenon`, `chamber-light`, `city-history`, `gl-parthenon`, `sanctuary-viewer`) → **64/64 passed, 0 failed, 0 skipped, 0 warnings**.
- `node tools/city-history.mjs` → `34 reviewed, 1 with open flags, 0 awaiting review` (`parthenon`: `Athena Parthenos` & `Serpent and support below Nike`).
- `node tools/history.mjs` → `543 records, 506 geolocated, 571 source entries`.
- `node tools/athens.mjs check` → `Checked 639 tasks, 10 critic charters and 548 instruction files. Register and journal checks passed.`

### SHA-256 Fingerprints (19 December 2026 UTC)

| File | SHA-256 | Drift vs 18 Dec Audit |
| --- | --- | --- |
| `src/data/parthenon-cast.bin` | `d8d407fd26e0d58ea2404f89160ee7848bab5f42fe4e9a4ecc6153302c0d28a1` | MATCH (0 drift) |
| `src/data/parthenon-relief.bin` | `68e6664a2992872e71267616218a54f563a5c95e13f4e10f3841347f559feb19` | MATCH (0 drift) |
| `src/data/parthenon-light.bin` | `3f997397c819d495e976c98ee38620767bf2114cc184ba11ef39f0b99d7a900a` | MATCH (0 drift) |
| `src/data/naos-radiance.bin` | `d1b9fe8b4842fddbee7c6f4814de1febf956f78b77fb2cfc002cdc2ca24ec90d` | MATCH (0 drift) |
| `src/arch/parthenon-cast.js` | `d02f489007bc53419d6ae6960fd36ee6f03a204ee20360a0269c7a953bb69bf3` | MATCH (0 drift) |
| `pipeline/parthenon-cast.py` | `fe70e41be97fa87730baf0feb667f42992cfc253de2dc507ce02a9a777b55cac` | MATCH (0 drift) |
| `src/materials/parthenon.js` | `0b9def627462996479ca467a28ce6b6c24c0e3ba545cd15f284d56831d758423` | **UPDATED** (`aux` guard at L94; 0 warnings) |
| `src/arch/naos.js` | `f981c073fa73a241fdc421b0976f590192870a05f40896e02fc9e967cb4b6de2` | Recorded |
| `src/arch/naos-basin.js` | `fadc64c85835aa63fa3d9159c46475a9adc08edafc58cf8a499e3ffbabe5f37e` | Recorded |
| `src/arch/parthenon.js` | `8a53c74b6242b68c26351ed03459fba43ebd5c1f5131d3791b3051c4e21b3ece` | Recorded |
| `src/arch/athena-pose.js` | `15cd353e793b868dff8b27448bacaf4f2d0a26e558d28839038db812df88a13e` | Recorded |
| `src/arch/athena-victory.js` | `e19be82f1512fb3e47b4ff7cfd3c8b80f8a84ef3ac15b6e00f7248fdb6265b4e` | Recorded |
| `src/arch/athena-roundel.js` | `0d692fb88de5aeda6ebd331d0cdd1e314f1c7d30fd86743f6a05553f00930ed` | Recorded |
| `src/arch/athena-hair.js` | `3d822ff7870e537286ea2844c52108bdc86d0ce45901a8255ebec323deb3b7a2` | Recorded |
| `src/arch/athena-relief.js` | `c7f300e16ab5a83987942d23630388c44d1b3589a943a196ccf7706424cf23f9` | Recorded |
| `docs/scene-reviews/parthenon.json` | `42baa025382f71f64d4d2b2e309cb0c9e16930a7c05e9f891e63561d52c65562` | Unsynced (`findings[6–7]` gap open) |
| `data/history/athens.json` | `f1c1e891226eae37056c161d2aee8d425d1be3fe8e3014efa39b89aa75c99d94` | Unsynced (pending `--write`) |
| `docs/SANCTUARY_EVIDENCE.md` | `260bc146c5e1de6d093d185828fa52dcf52aa91b92da9a6a984dd80a9df67028` | Recorded |
| `docs/coordination/ATHENA-PERIOD.md` | `fff45364ad6be48125f457b836d7428582a537684f0e6ea24fa5388f65215648` | Recorded |
| `docs/coordination/ATHENA-REVIEW.md` | `4a2e87bd51c406d0021b78f75dceaa032a3fd8bfaf7da22b54efbe65888fb8a3` | Recorded |
| `docs/coordination/HELIUM-ATHENA-AUDIT-20261218.md` | `04687c689b0413960bd1c9ce6395ec3a3a3836a4060934953e8f22786e13dc34` | Recorded |
