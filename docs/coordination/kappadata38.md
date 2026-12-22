# House Κ · locality and accession correction · 21 December UTC

Eaststreets for east-survey. This dossier supersedes the Κ object grouping in [the earlier house study](MAKRYGIANNI-HOUSE-PLANS.md). [Comparison plate](visuals/kappadata38.png) · [source correction](evidence/kappadata38.patch) · [prior return](PLAN-READER-HOUSE-CONTEXTS-20261218.md)

## Locality

[AGO 2116](https://chronique.efa.gr/?id=2116&r=report) places fragmentary Classical house walls in the western investigation, north of Μ on the west side of Road II, below later phases. Keep that limited spatial relationship and the late-fifth-century street evidence. The [modern Museum point](https://www.religiousgreece.gr/en/attractions/acropolis-museum) from the [location record](../../data/survey/east.json) at 37.968461, 23.728522 projects through wgs84ToENU to x 160.093, z 337.317 m, east and south from the Athens origin at 37.9715, 23.7267. The saved point (160,337) differs by 0.330 m through rounding. The 110 m search radius describes area uncertainty. There is no surveyed centre or vertical datum. Keep the house marker away from claims about the pit, rooms, other parcels, roads or hydrology. This is not the similarly named Agora House K.

## The two columns

I read [Eleftheratou 2006, pp. 52–55](https://www.academia.edu/8768166/), nos. 119, 120 and 123, alongside all three linked Museum entries below. The extracted two-column text interleaves flask 119 with pots 123, then flask 120 with item 124. Reading across the extraction had collapsed two deposits. The catalogue heading associates NMA 17 with Κ. The Museum places NMA 17 on Road NMA VI, naming 1716 alongside 1715. The two descriptions do not independently fix the pit within any room. Keep the deposit buried, with no placement beneath a particular floor.

| Inventory | 2006 height / rim / base in mm | Museum height / rim / base in mm | Interpretation |
|---|---|---|---|
| [1715](https://www.theacropolismuseum.gr/node/25705) | 87 / 27 / 36 | 88 / 28 / 35 | Restored clay oil flask, body Ø 44 mm, about 425 BCE |
| 1716 | 82 / 25 / 39 | Companion named under 1715 | Separate flask, catalogue no. 120 measurements only |
| [409](https://www.theacropolismuseum.gr/en/miniature-chytra-0) | grouped 63 / 50 / — | 63 / 53 / — | House Λ, NMA 16, 300–270 BCE |
| [401](https://www.theacropolismuseum.gr/en/miniature-chytra) | grouped 63 / 50 / — | 59 / 77 / 51 | House Λ, NMA 16, 300–270 BCE |

The two miniature pots belong to a later ritual pit under House Λ. Exclude them from the 406 BCE study. No dimensions transfer to the building. Use distinct dimension bars at one SVG unit per mm, without inventing a body profile or treating a current measurement as an original dimension.

## Construction hold

Preserve only the attested wall group west of II. No continuous outline, wall return, bonded corner, surviving height, threshold, grade, roof, paving, material section or service outlet is registered by these accessions. Do not introduce a later drain, permanent roadside display, reconstructed entrance or new collider. Leave both verges free pending registered sections. Require measured walls and a phase-specific access study before any fitted build. The 425 BCE episode does not establish occupation in summer 406.

Before installation I tested the two source edits in a disposable checkout subset using [the isolated comparison](evidence/kappadata38.py). Generated history and GIS matched pre-edit files byte for byte. The earlier atlas already differed in nine journal task snapshots. Its other fields and wrapper matched. The candidate regenerated 543 records with 588 sources, passed 16 tests and changed only the four native Κ stages in the assembled desk. Survey coordinates, scene geometry and all other source entries are untouched. Repeat the installed checks with node tools/history.mjs --check, node tools/reconstruct.mjs check, node tools/athens.mjs check and node --test test/{eastern-studies,historical-register,city-history,reconstruction}.test.mjs.
