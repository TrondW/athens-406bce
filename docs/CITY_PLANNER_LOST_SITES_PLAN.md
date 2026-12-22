# City Planner Construction Plan — Lost, Disputed & Hypothesized Sites of 406 BCE Athens

- **Companion manifest:** [lost_places_406bce.json](../data/manifests/lost_places_406bce.json) (`34` sites total)
- **Interactive browser:** [LostPlaces.html](LostPlaces.html)
- **Existing 3D builders:** [lost-places.js](../src/city/lost-places.js) (`buildLeokoreion`, `buildStoaOfTheHerms`, `buildPrytaneionHearth`, `buildPhreattoDock`)
- **Epistemic boundary (`D02` / `D13`):** Every site below carries an explicit `tier` — **`attested-unlocated`** (`18`, named directly in primary ancient texts without securely identified ruins) or **`hypothesized-conjectural`** (`16`, offices, markets, utilities, or layouts inferred from attested functions, late lexicographers, or modern topographic hypotheses). None are labelled `measured`.

## 1. Ancient Urban-Planner Zoning Principles Applied

As an *astynomos* / city planner laying out Golden Age Athens around known terrain, water runoff, gates, and processional routes:

1. **Magistrates sit at the point of oversight.** *Agoranomoi* overlook the busiest market lanes; *Metronomoi* sit directly beside the *Tholos* official standards; *Poletai* stand beside the *Bouleuterion* / *Metroon* public archives; *Pentekoste* customs officers control the narrow neck of Piraeus Kantharos Harbour.
2. **Noise, water & industry follow gravity and wind.** The *Kerameikos* communal clay-settling tanks step down toward the Eridanos bank for gravity-fed decanting; *Sitophylakes* grain sheds stand elevated immediately behind Piraeus quays to minimize sea damp and drayage.
3. **Quiet & sacred precincts tuck off cartways.** The *Gynaikeia Agora* (women's dry-goods lane) uses a linen-shaded side street; the *Leokoreion* and *Stoa of the Herms* frame the northwest Panathenaic entrance; small triangular *Hekataia* tuck into residential street forks (*triodoi*).
4. **Archaic civic memory clusters east/northeast of the Acropolis.** Rather than scattering pre-Kleisthenic institutions arbitrarily, the *Prytaneion*, *Boukoleion*, *Thesmotheteion*, *Basileion*, *Anakeion*, and *Theseion* anchor a hypothesized *Archaia Agora* forecourt linked seamlessly to the Street of the Tripods.
5. **Every built site honours `D15` / `D17` / `D18`.** Cut flat terraces where sloped (`cutSteppedTerraces`), round everyday stone edges (`RoundedBoxGeometry`), end paved courts with continuous plain borders (`pavedCourt`), and dress interiors/altars with scaled `D18` Living Museum CC0 artifacts.

## 2. Four-Wave Construction Schedule

### Wave 1 — Civic & Sacred Heart (Agora & Panathenaic Way) · `7` Sites
*Goal:* Anchor walking flow around the central square with unmistakable civic life, law registries, and processional landmarks.

| Site ID | Name | Tier | Footprint (m) | Status / Builder | D18 Artifacts |
| --- | --- | --- | --- | --- | --- |
| `lost-leokoreion` | Leokoreion | `attested-unlocated` | `4.8 × 4.8` | `buildLeokoreion()` ready | `cma-156773`, `cma-95291`, `cma-159603` |
| `lost-stoa-of-the-herms` | Stoa of the Herms | `attested-unlocated` | `11.0 × 3.8` | `buildStoaOfTheHerms()` ready | `smk-kas2373`, `cma-108882` |
| `lost-pherrephattion` | Pherrephattion | `attested-unlocated` | `4.2 × 4.2` | Plan ready | `cma-95291`, `cma-160295` |
| `hyp-agoranomeion` | Agoranomeion | `hypothesized-conjectural` | `7.5 × 5.0` | Plan ready | `cma-156773`, `cma-148008` |
| `hyp-metronomoi-pavilion` | Metronomoi Pavilion | `hypothesized-conjectural` | `5.5 × 4.0` | Plan ready | `cma-109291`, `cma-538229` |
| `hyp-poletai-yard` | Poletai Auction Yard | `hypothesized-conjectural` | `9.0 × 6.5` | Plan ready | `met-255372` |
| `hyp-perischoinisma` | Perischoinisma (temporary) | `hypothesized-conjectural` | `18.0 × 14.0` | Removable festival toggle | `cma-156773` |

### Wave 2 — Old Civic Quarter (East / Northeast Acropolis Slope) · `8` Sites
*Goal:* Form a coherent pre-Kleisthenic civic node linking the northeast Acropolis slope down to Kydathenaion and the Street of the Tripods.

| Site ID | Name | Tier | Footprint (m) | Status / Builder |
| --- | --- | --- | --- | --- |
| `lost-prytaneion` | Prytaneion | `attested-unlocated` | `7.2 × 7.2` | `buildPrytaneionHearth()` ready |
| `lost-boukoleion` | Boukoleion | `attested-unlocated` | `12.0 × 9.0` | Plan ready |
| `lost-thesmotheteion` | Thesmotheteion | `attested-unlocated` | `11.0 × 8.5` | Plan ready |
| `lost-anakeion` | Anakeion | `attested-unlocated` | `22.0 × 16.0` | Plan ready |
| `lost-theseion` | Theseion (not Hephaisteion) | `attested-unlocated` | `18.0 × 14.0` | Plan ready |
| `hyp-basileion` | Basileion | `hypothesized-conjectural` | `10.0 × 7.5` | Plan ready |
| `hyp-archaia-agora` | Archaia Agora forecourt | `hypothesized-conjectural` | `28.0 × 20.0` | Plan ready |
| `hyp-kydathenaion-krene` | Kydathenaion Springhouse | `hypothesized-conjectural` | `5.0 × 3.6` | Plan ready |

### Wave 3 — Lawcourts, Processions & Deme Fabric · `13` Sites
*Goal:* Layer homicide courts, neighborhood healing/crossroads shrines, market texture, and pottery infrastructure across daily street routes.

- **Attested unlocated (`7`):** `lost-palladion`, `lost-delphinion`, `lost-semnai-theai`, `lost-eurysakeion`, `lost-heros-iatros`, `lost-thesmophorion`, `lost-kodros-neleus-basile` (*IG* I³ 84, 418/7 BCE).
- **Hypothesized conjectural (`6`):** `hyp-kuklos-ring`, `hyp-gynaikeia-agora`, `hyp-archaic-ikria` (ghost trace), `hyp-melite-hekataion`, `hyp-kerameikos-clay-yard`, `hyp-hieropoioi-court`.

### Wave 4 — Outer Suburbs & Piraeus Port · `6` Sites
*Goal:* Complete the harbour trade economy and suburban athletic/military grounds.

- **Attested unlocated (`3`):** `lost-phreatto` (`buildPhreattoDock()` ready), `lost-kynosarges`, `lost-epilykeion`.
- **Hypothesized conjectural (`3`):** `hyp-piraeus-deigma`, `hyp-piraeus-dekateuterion`, `hyp-sitophylakes-sheds`.

## 3. Shared Execution Checklist Per Site

1. **Level the pad first (`cutSteppedTerraces`)** — never drop a rectangular plinth onto sloping street ground.
2. **Clear existing traffic lanes & doorways** — run `street-grid.test.mjs` and verify pedestrian clearance before committing.
3. **Tag every mesh** with `userData.conjectural = true`, `userData.lostPlaceId`, and `userData.tier`.
4. **Match `D15`/`D17`/`D18`** — rounded limestone edges, continuous plain paving borders outdoors, and real-world-scaled CC0 props.
5. **Verify in motion** — capture live Chrome approach frames (`1440×810`, `0` errors, `0` 404s), log a `D08` timeline milestone, and submit to an independent `period` + `construction` critic.
