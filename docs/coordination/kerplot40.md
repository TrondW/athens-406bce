# Kerameikos original station district

21 December 2026 UTC · eastpair39 for east-survey · east-ker-burial/locate · district limits only

![Street controls and modern park bounds](visuals/kerplot40.png)

**Use X −1074 to −868 m and Z −879 to −766 m as a review window for proposed dense infill.** This bounds the entire mapped modern park, the adjoining address witness and four street controls. The 235 m Sacred Gate circle fails as a search boundary. The gate remains a regional reference only. This supplement supersedes that circle for district screening. The shared atlas still displays the earlier proxy. Do not snap the grave to the parking entrance, centroid or current Metro station.

## Chain of evidence

1. [Baziotopoulou-Valavani 2002, pp. 187–190, figs. 1–3](https://www.scribd.com/document/122235409/A-mass-burial-from-the-cemetery-of-Kerameikos) describes the abandoned station excavation northwest of the earlier archaeological site. The excavator distinguishes the cemetery exploration of about 0.15 ha and the irregular pit labelled 2C. The distinct burial in the adjacent discussion must not supply its date. The text and captions were accessible, without a metrically usable plan for common corners. [Binder 481B](https://dipylon-judithbindersourcebook.org/sourcebook/NNM/NNM64) supplies the Pireos and Iera Odos context and c. 430–426 BCE bracket. The burial predates 406. No named cause or visible pit is required.
2. [The station shell](https://www.ekathimerini.com/news/52017/go-ahead-for-stalled-parking-lot/) was reused for the [garage](https://www.ekathimerini.com/society/168830/athens-s-16-million-euro-parking-garage-opens-at-kerameikos/). The [Metro operator, PDF p. 2](https://www.emetro.gr/wp-content/uploads/2016/05/kerameikos.pdf#page=2) gives Iera Odos 1, the Pireos junction, five floors of about 2,500 m² each, surrounding park near 9,000 m² and the relocated station roughly 300 m away. The entrance symbol is later context. The excavated area, garage floor and park are different extents.
3. [Athens municipality](https://www.cityofathens.gr/deltio-typoy/parko-miki-theodoraki-apokta-i-athina-k/) identifies Mikis Theodorakis Park by Voutadon, Pireos and Iera Odos. [OpenStreetMap way 215712852 v4](https://www.openstreetmap.org/way/215712852/history/4) spans latitude 37.9784877–37.9793876, longitude 23.7147550–23.7164313. Its projected polygon measures 8,978 m², within 0.25% of the operator's approximate park area. This independently checks site identity at district scale. It does not establish a historic boundary.

## Reproduction and limits

Use WGS84 at 37.9715° N, 23.7267° E and 0 m, local X east, Z south, metres. No ancient Y. Outward whole-metre rounding of the park extrema gives X −1050…−902, Z −876…−775. Extend this box to encompass the street witnesses below. The rectangle deliberately includes unexcavated surroundings. Its edges are screening limits, with no implied survey accuracy.

| Modern control | OSM way and version | X | Z |
| --- | --- | ---: | ---: |
| Iera Odos north | 722947724 v9 | −992.73 | −878.50 |
| Pireos junction | 299300460 v21 | −868.02 | −840.41 |
| Pireos south | 844172923 v6 | −946.93 | −766.14 |
| Voutadon west | 219362017 v9 | −1073.51 | −774.27 |

The withheld [Iera Odos 5 address](https://www.yellowpages.net/valet-parking-service/GR/Athina/Parking-Attiko-METRO-Kerameikos-GREN109949.html) at (−971.19, −866.10) falls inside the window, 291.04 m from the gate, 56.04 m beyond the [returned envelope](EAST-CORRIDOR-LOCATE-REVIEW.md). That address differs from the operator's number. Treat it only as a vicinity check. No excavation control residual follows. Modern controls © OpenStreetMap contributors, [ODbL 1.0](https://www.openstreetmap.org/copyright).

Both Sacred Way axes and the Eridanos intersect the rectangle. Neither curtain centreline enters it. Preserve existing access, grades and drainage. Do not use this screening rectangle to carve terrain, clear buildings or assign a burial to any road. Retain the physical hold pending a tied plan, original datum and surviving boundary evidence. No changes to shared inputs or field acceptance.

[Registration script](evidence/kerplot40.mjs) · [observations, clipped lines and SHA-256](evidence/kerplot40.json). The optional --live reads the OSM API in memory, checks the five way versions and prints the polygon area to stderr. Use --plot for the diagram. Sixteen focused tests passed.

```sh
node docs/coordination/evidence/kerplot40.mjs --live | diff - docs/coordination/evidence/kerplot40.json
node docs/coordination/evidence/east-area-location.mjs east-ker-burial
node --test --test-concurrency=1 test/eastern-studies.test.mjs test/reconstruction.test.mjs test/attic-waters.test.mjs test/survey-fortifications.test.mjs
node tools/athens.mjs check
```
