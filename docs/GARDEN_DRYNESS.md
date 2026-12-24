# Which gardens stay green in August?

17 December 2026 · Summer 406 BCE city model · Response to the [habitat](coordination/PLANTING-EDGE-REVIEW.md) and [carrying route](coordination/GARDEN-CARRY-REVIEW.md) reviews

## Changed on 23 December 2026: green ground is the rule again

The older rule below kept exposed grass straw unless a fountain stood within 36 m. It left 12 of 6,735 open patches green, and the city read as brown. That was stricter than the evidence, and the owner overruled it. One chart, [green-ground.js](../src/world/green-ground.js), now says where turf lives. The soil, the earth roads and the grass blades read it.

- **Attested:** grass to lie on by the Ilissos in summer (Plato, *Phaedrus* 229-230); shaded glades and unfailing springs at Kolonos (Sophocles, *OC* 668-719); Kimon's planes in the Agora and his watered grove at the Academy (Plutarch, *Kimon* 13); an unmown meadow as the ideal of holy ground (Euripides, *Hippolytos* 73-81, set in Troizen).
- **Plausible, not attested:** low natural turf of dog's-tooth grass (*Cynodon dactylon*) in the town. It grows in summer, keeps green with some moisture or shade, and animals crop it.
- **Not shown:** clipped, even lawns. They are not attested in antiquity.
- **Design choices:** every amount, the drifts, and the reach of 28 m along a bank.

Trodden, ploughed and rocky ground stays bare. `setSeason(1.5)` gives the green after the first autumn rain. The separately planted garden tufts read the same chart; the drier half of each patch keeps the older straw palette below.

## The older rule, 17 December

The [garden pass](../src/world/city-gardens.js) keeps the same stems and roots. Tall grass can stand dry. The old 64% choice still preserves height and caper placement. A separate [seasonal palette](../src/world/garden-season.js) now leaves most exposed grass between straw and olive, keeps muted green mixed with dry heads beneath trees, and restricts the brighter exposed patches to places where hand watering seems plausible. Sun-exposed maquis is less saturated. The model still carries leafy shrubs, olives and summer capers on dry sites.

![A blocked landing at 9603 and a straight approach at 10550](coordination/visuals/flora-carry-lines-ee7d6d60.png)

## Evidence and interpretation

The [Areopagus excavation, pp. 146–147 and plate 41a](https://www.ascsa.edu.gr/uploads/media/hesperia/147057.pdf#page=3) describes a fifth-century rubble collecting basin, 0.50 × 0.80 m, with reused terracotta pipes. The destination of the water is unknown. [Stroszeck](https://doi.org/10.1017/9781108614054.009) reviews wells, fountains and water management. These sources support water collection in the city. They do not locate irrigated plots. The [Greek vegetation survey, §2.2.1](https://www.life-adaptfor.gr/wp-content/uploads/2017/08/Guidelines_EN.pdf#page=20) describes long dry seasons in Attica. [Nair et al.](https://doi.org/10.5194/bg-16-1883-2019) describe seasonal dormancy and annual grass dieback in a modern Iberian Mediterranean system. Both modern sources guide seasonal appearance only.

**All thresholds are design choices.** Canopy patches use the already seeded tree positions as a shelter proxy. Some remain yellow. An open patch can receive the tending palette only near one of 44 [model fountain houses](../src/city/household-plan.js) or three [public wells](../src/city/civic-fixtures.js). Private jars, the course of a buried channel and gaps between houses do not qualify. The model uses the closest draw point in plan. Its maximum tending probability of one half tapers linearly with each of three factors, multiplied together.

| Model input | Full weight through | Zero at and beyond |
| --- | ---: | ---: |
| Horizontal distance to draw point | 9 m | 36 m |
| Local ground grade | 8% | 16% |
| Absolute ground height difference | 1 m | 3 m |

## Can a person bring water to the patch?

The [first pass](coordination/visuals/flora-garden-season-ee7d6d60.png) left 469 open patches eligible. The existing pigment draw selected 81. Summer-reader found that 14 direct approaches crossed a different house. All 14 now stay dry. A [second check against the atlas](coordination/evidence/garden-landing.mjs) confirmed that the 12 retained lines clear even the expanded building rectangles.

The [carrying test](../src/world/garden-carry.js) requires a unique registered approach to the nearest draw point. The distance from its centre to the landing plus a straight walk from there to the patch must fit within 36 m. I used a 0.42 m walking radius plus 0.22 m for the [model water jar](../src/city/household-water.js) with handles. This 0.64 m margin extends to square corners around each oriented footprint. It is a conservative planning assumption. It does not simulate a particular grip or search for other paths or sources.

Of the 81 candidates, three lack a landing, including two by public shafts. The approach touches a house envelope in 34 cases. Reserving whole plots including internal yards catches another 20. Three more meet platforms, seven meet stairs and two meet trees at the 0.62 m trunk allowance. The test also covers separate yards and reconstructed enclosures. A carrier may leave the last step of the source outwards. A cleared line gives no evidence of water rights, summer yield or actual watering.

Changing only the reach to 24, 36 or 48 m, with full weight through its first quarter, selects 32, 81 or 122 patches respectively before checking approaches. Just 6, 12 or 13 remain afterwards. None of these counts estimates ancient irrigation.

## What changed

The [audit](coordination/evidence/garden-audit.mjs) used the reviewed tree positions, solved house plan and original clipping rules. Of 10,419 seeded patches, 10,254 retained at least one tuft. Among 6,735 exposed patches the old tall form occurred 4,332 times. The older palettes made 5,130 appear green by the colour test, which includes one of the nominally dry tones. The revised palette leaves 12 green. Of 3,519 canopy patches, 2,682 remain green. The colour test compares the linear green and red channels before lighting, with green exceeding 1.2 times red.

These counts supersede the grass column in the [earlier planting report](URBAN_FLORA.md). Patch counts use the anchor district. Clump counts use the district at each retained root, so a single patch can contribute to two districts. Exposed and canopy clumps together still total 110,855.

| District | Open patches | Possibly tended | Canopy patches | Earlier green clumps | Revised green clumps |
| --- | ---: | ---: | ---: | ---: | ---: |
| Kollytos | 2,416 | 2 | 1,311 | 36,772 | 17,003 |
| Melite and Koile | 984 | 1 | 535 | 15,029 | 6,829 |
| Skambonidai | 1,042 | 6 | 482 | 13,536 | 6,346 |
| Inner Kerameikos | 523 | 0 | 273 | 7,459 | 3,524 |
| Industrial district | 575 | 1 | 276 | 8,176 | 3,675 |
| Kydathenaion | 1,195 | 2 | 642 | 17,743 | 7,842 |
| Total | 6,735 | 12 | 3,519 | 98,715 | 45,219 |

For comparison, the unchanged [summer meadow](../src/world/summer-meadow.js) at the Lyceum verge has zero green clumps among 2,167. The sampled Ilissos reach has 1,418 among 3,468. The projected garden counts are 95 among 51,552 open clumps and 45,124 among 59,303 canopy clumps. These are separate layers and do not measure visible ground area.

### Field checks still required

At garden 9603 (−602.1, −113.9), the direct approach crosses 2.659 m of the [neighbour's envelope](Reconstruction.html#lot--6203--1147). Only 42.2 cm separate the centre of the [fountain landing](Reconstruction.html#lot--6187--1022) at (−621, −110) from the neighbouring platform. Even a detour from that point fails the assumed carrying margin. The patch stays dry. Compare dry 16127 at (−638.6, −131.9) and the canopy at (−605.3, −122.1). Try the retained garden 10550 at (−398.25, −595.23) from (−409.75, −604.25), 20.29 m including the initial distance to the landing. Coordinates follow the [city plan](CITY_PLAN.md).

Walk the [reviewer's route list](coordination/PLANTING-EDGE-REVIEW.md) at contrasting hours with architecture alone and again among inhabitants. Check actual shade, overhangs, water access, threshold wear, distance changes and the 4245 house contact. These numerical tests confer no visual acceptance.

## Reproduce

Use the cylinder JSON from the [placement sweep](coordination/evidence/planting-sweep.mjs). Routes `ee7d6d6075a2a6dc`, cylinders `431d8d7f346d46b5` and atlas `d6670938bcba1bbb` are the reviewed inputs. The garden-only replay uses the height field in both runs. The compared garden geometry hash `e56168591f54b8a1` covers candidate saplings, shrub and caper forms and retained grass poses before and after the colour change. It omits colour and does not certify the full rendered scene. The garden source `5d32c4da1ec8994c`, [palette](../src/world/garden-season.js) `38a680d7bb027280` and carrying test `1338a491b009a5f8` yielded JSON `d547712ba60065b4`.

```sh
node --test test/garden-season.test.mjs
node --test --test-name-pattern='approach frames both sides|wet edge is local|soil beneath Vitex|temple soil' test/ilissos-shore.test.mjs
node docs/coordination/evidence/garden-audit.mjs "$out/trunks.json" "$out/garden.json"
node docs/coordination/evidence/garden-plate.mjs "$out/garden.json" "$out/garden.svg"
node docs/coordination/evidence/garden-landing.mjs "$out/garden.json" "$out/landing.svg"
```
