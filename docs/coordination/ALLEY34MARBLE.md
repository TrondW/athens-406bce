# The workshop junction on a modern map

20 December 2026 Pacific · alley33 · 87fd175 · advisory for agora-marble-workers/locate and roads-f049/locate

**Keep the shared junction under review near X −491, Z −279.** The three-site estimate differs from the [earlier grid result](NIGHT-VALLEY-GRID-20261219.md) by 0.91 m. It misses the shared survey point (−445, −315) by 58.46 m, the nearest segment of the Marble Workers line by 11.48 m and that of F049 by 46.43 m. Editing one endpoint would leave the [frontages](MARBLE-LOCATE.md) unresolved.

![Residuals on the fixed-scale translation](visuals/alley34marble.png)

## Independent checks and their limits

I kept the [Meritt 1996 fig. 5](https://www.ascsa.edu.gr/uploads/media/hesperia/148455.pdf#page=22) sheet, junction reading and scale from the grid study. I replaced the single Tholos reference with the mean translation to three modern mapped centres. I used the mean of non-closing vertices, taking only the first four corners on the Aiakeion to avoid weighting intermediate wall nodes. WGS84 origin 37.9715° N 23.7267° E, metres east and south, no heights. Full sheet at 167 dpi, upper left origin, junction (246.4, 884.8), 300/580 m per pixel. The grid rises 6 pixels per 960 to the right so I rotated clockwise 0.358° into the north-up frame.

| Site | Sheet pixel | OSM way | Residual |
|---|---|---|---:|
| Hephaisteion | 296.5, 545.5 | 27917370 | 1.21 m |
| Tholos | 383.5, 700 | 145662892 | 1.33 m |
| Aiakeion | 476, 830 | 145662891 | 1.39 m |
| New Bouleuterion, held out | 363, 638 | 145662894 | 2.79 m |
| Strategeion candidate, held out | 330, 762 | 145662915 | 13.60 m |

The three controls lie nearly in a line. Fixing both rotation and scale avoids inferring either from their geometry. The lower west enclosure used for the Strategeion has uncertain limits and may represent a different feature. Its discrepancy stays in the record. These checks are independent of the translation fit. The modern outlines lack an independent excavation datum and could share source material with the grid.

I transferred the five Poros vertices from [Young 1951 fig. 1](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=2) at its printed scale and north using only the junction. All five fall within the larger State Prison polygon (way 145662930) at the new estimate and under each training tie separately. Zero fall inside at the shared survey junction. Only two fall inside with the Strategeion alone. This polygon spans a broader area and its vertices cannot serve as wall corners.

For the survey critic, identify two independently surveyed surviving western corners on the excavation grid before relocating the line. Check the phase of the early cut against Young pp. 150–151, 160–165 and figs. 5 and 7 with the plots and square together. Preserve the western Th108 and Aristoboule limits and both gate alternatives. Stop F049 at the junction. No confirmed crossing in summer 406 BCE, 8.60 m later bridge, curved conglomerate parapet, fourth-century channel or Roman relocation is proposed. No register, scene or owner changes.

## Reproduction

[Map data © OpenStreetMap contributors, ODbL](https://www.openstreetmap.org/copyright). The [probe](evidence/alley34marble.mjs) checks way versions. A fresh download may differ in node positions or metadata. Original XML SHA-256 ca082de92168101055b121dfb0f996e6a105640ad5389d3ae41bc471ece9e6cb. Local run passed 26 tests. No visual scene claim.

```sh
export ALLEY34_OSM="$(mktemp)"
curl -fLs 'https://api.openstreetmap.org/api/0.6/map?bbox=23.7197,37.9724,23.7239,37.9769' > "$ALLEY34_OSM"
node --test --test-concurrency=1 docs/coordination/evidence/alley34marble.mjs test/{industrial-houses,agora-drain-approaches,peiraic-street,historical-register,reconstruction}.test.mjs
node tools/athens.mjs check
```
