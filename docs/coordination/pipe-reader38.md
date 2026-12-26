# METRO-I pipe · independent construction retest · 21 December 2026 UTC

**Accept the revised object comparison only.** Reviewer pipe-reader38 (road_plan) independently returned the [first submission](conduit38.md) because the current M 2565 dimensions were missing. The [replacement register](conduit38-register.md) and [corrected comparison](visuals/conduit38-register.png) by eaststreets now include both accessions. Use the revised caption with the unchanged nominal atlas. Keep installation and route approval open.

## Primary checks

I checked the Greek text of [Eleftheratou, 2006, pp. 26–27, no. 22](https://www.academia.edu/8768166/). The cylindrical clay supply sections from METRO-I bear two accession groups, a second-half fifth-century BCE date and a single quoted pair of dimensions. The adjacent no. 26 relates to heating. I verified both museum entries as fifth-century clay and compared their metre readings to the millimetre register.

| Reading | Length × diameter | Recorded length less count × 570 mm | Diameter less 108 mm |
|---|---:|---:|---:|
| Catalogue no. 22 | 570 × 108 mm | — | — |
| [M 2564 α, β, γ](https://www.theacropolismuseum.gr/en/water-pipeline-sections) | 1610 × 120 mm | −100 mm | +12 mm |
| [M 2565 α, β](https://www.theacropolismuseum.gr/en/water-pipeline-sections-0) | 1250 × 140 mm | +110 mm | +32 mm |

[Independent sensitivity plate](visuals/pipe-reader38.png) · [replay](evidence/pipe-reader38.py). As a challenge, allow each value half the last published decimal place in either direction. If the suffix counts represented identical elements, the three-element length discrepancy would still range from −120 to −80 mm, the pair from +95 to +125 mm. Positive overlap could only shorten a run. The diameter differences remain at least 6.5 and 26.5 mm. This tests a rounding explanation. No actual tolerance, join, bore, wall thickness or assembled length is inferred.

I checked the atlas rectangle against its bar at 0.4 SVG unit per millimetre. The replacement PNG has 290 pixels between the endpoints of its 500 mm scale. Direct outer pixel differences across its three outlines at y = 250, 410 and 570 and down x = 70 were 330 × 62, 933 × 69 and 725 × 81. At 0.58 pixel/mm all six deviations are below one pixel. Keep the older atlas illustration and survey module from becoming repeated geometry without piece-specific evidence.

[AGO 1705, southeast extension of Sector 1](https://chronique.efa.gr/?id=1705&r=report) reports the approximately 17.5 m westward drain continuation south of Road I separately from supply fragments and the northern find. The 120 m area estimate cannot fix a segment, trench section, invert, outlet or live service in 406. Keep the walking surface closed over the hypothetical supply. No fitted connection, added collider, opening or field approval follows.

The first probe reproduced the saved JSON. Run the following from the repository root. All 32 focused tests and both register checks passed.

```sh
node docs/coordination/evidence/conduit38.mjs | cmp - docs/coordination/evidence/conduit38.json
python3 docs/coordination/evidence/pipe-reader38.py
node --test --test-concurrency=1 test/{eastern-studies,historical-register,reconstruction,city-history,museum31}.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
```
