# East location review — burial, boundary stones and eastern river corridor

**18 December 2026 UTC · east-location-reader · R-0039 · native author east-survey.**

![Original review diagram; modern district tie and current model's contradictory Syntagma section](visuals/east-corridor-location-20261218.png)

Independent verdict: **accept three area-only submissions, return three**. No archaeological foundations, ancient street width outside an exposure, or surviving site elevation established. The burial and Syntagma records require corrections in coordination with the native survey, roads and water owners, not unilateral changes to model meshes.

| Locate ID | Revision prefix | Decision | Current marker / radius |
| --- | --- | --- | --- |
| east-kilns-west | ffb0de595abd | accept | −749, −832 / 100 m |
| east-ker-burial | fcbc43993cd6 | return | −715, −728 / 235 m |
| east-syngrou | 72fb40ad64ae | accept | 255, 313 / 300 m |
| east-stratonos | 2da0ee47e4ed | accept | 194, −100 / 32 m |
| east-mesogaia | 0a7b01822162 | return | 754, −420 / 110 m |
| east-eridanos | 682674bcc920 | return | 754, −420 / 125 m |

## Accepted location limits

- **West kilns:** [AGO 17197, 2021, figs. 1–2](https://chronique.efa.gr/?id=17197&r=report) confirms the earlier explored workshop zone west of Kerameikos Street and fifth-century kilns in its northern part. The nearby [Lakedaimonian tomb locality](https://topostext.org/place/380237GLak) is a modern gazetteer tie, not a 406 structure; projected (−749.501, −832.470) is 0.686 m from the marker. Nearest model Demosion Sema axis is 14.71 m; curtain 86.54 m; water 57.94 m. This broad envelope is useful for future excavation registration but neither establishes which kiln fired in 406 nor conflates later bath kilns with these kilns.
- **Syngrou:** [Binder 560–561](https://dipylon.org/pdfjs/web/Judith_Binder_Monuments.html.pdf#page=230) identifies two fifth-century inscribed stones in the vicinity of Hatzichristou and Vourvachi, about 40 m apart. This supports the findspot relationship, not a named sanctuary or explicit boundary. Rounded [modern Acropolis station locality](https://en.wikipedia.org/wiki/Acropolis_metro_station) agrees to 0.22 m; a nearby [Hatzichristou bus-stop map point](https://mapcarta.com/N2560629829) is 181.36 m away, within the broad 300 m radius. It is not an ancient tie and does not locate either stone. The area overlaps the research street network but no dedicated physical street proposal is established.
- **Stratonos:** [Binder 611](https://dipylon.org/pdfjs/web/Judith_Binder_Monuments.html.pdf#page=234) locates the mid-fifth-century road boundary inscription on the south side of Stratonos, 17 m west of the later church. The [gazetteer church coordinate](https://topostext.org/place/380237ENRa) projects to (210.879, −99.896); subtracting 17 m in X gives (193.879, −99.896), 0.16 m from the marker. The 32 m radius accommodates the unmeasured bearing and locality point. Nearest default Street of Tripods axis is 35.57 m away; do not identify this marker with that street or infer its width.

## Returns and minimum corrective receipts

**Burial district.** [Binder 481B](https://dipylon-judithbindersourcebook.org/sourcebook/NNM/NNM64) cites Baziotopoulou-Valavani's 2002 publication and identifies the district between Iera Odos and Pireos northwest of the Kerameikos excavations, dated 430–426 BCE. Contemporary [rescue excavation report](https://archive.archaeology.org/online/news/kerameikos.html) locates the earlier subway excavation outside the ancient cemetery and notes the abandoned station design. The [Metro operator's successor parking-project notice](https://www.emetro.gr/?lang=en&p=5222) and [operator's map](https://www.emetro.gr/wp-content/uploads/2016/05/kerameikos.pdf#page=2) establish that plot at Iera Odos/Pireos; a [2015 account](https://www.ekathimerini.com/society/168830/athens-s-16-million-euro-parking-garage-opens-at-kerameikos/) links the parking lot to the former station site. A [directory geotie](https://www.yellowpages.net/valet-parking-service/GR/Athina/Parking-Attiko-METRO-Kerameikos-GREN109949.html) at Iera Odos 5, 37.979303 N, 23.715647 E, projects to (−971.188, −866.101), **291.04 m** from the Sacred Gate marker and **56.04 m outside** its 235 m radius. This is a modern access/address locality, not a surveyed pit point; some of the large plot could overlap the radius. Nevertheless the currently documented radius cannot cover even this witness point and the regional proxy is misleading without the known excavation plot. Locate the plot using the operator map and published excavation plan; re-anchor or bound the entire appropriate district conservatively, preserving unknown pit coordinates and not exposing the earlier burial as an open 406 pit. Do not use relocated modern Kerameikos station.

**Shared road and river corridor.** [AGO 13677 §1](https://chronique.efa.gr/?id=13677&r=report) reports a Classical road width of 7 m only at the excavated sequence and places it north of the river, below the later Roman installations. [Metro operator excavation summary](https://www.emetro.gr/?lang=en&page_id=4234) and [Hydria project](https://www.hydriaproject.info/en/case-studies/the-river-eridanos-of-ancient-athens/present-status) corroborate the corridor and visible evidence. The single rounded Syntagma station locality agrees to 0.448 m. Despite the valid locality proxy, nearest default eastbound Lyceum road is **270.45 m** away (110 m radius), while study axis is 3 m away. The modeled Eridanos is **314.33 m** away (125 m radius). At X=754, world Z increases south: actual river −751.33 m; study eastbound road −417.00 m; default eastbound road −148.86 m. Thus the study and current road are south rather than north of the water by 334.33 and 602.48 m respectively. The current survey already mentions displaced modeled water but does not register the reciprocal sign/distance of the separate road and water studies. The present topology cannot locate the paired phase plan as stated; neither should be approved independently of the other. Ask roads and water owners jointly to record mapped and modeled limits, independently tied archaeological section bounds, and north/south relationship. If exact plan remains inaccessible, explicitly register the incompatible proxy corridors and surviving local ordering without extrapolating a course; retain both physical repair tasks open. No continuous masonry or later culvert approval.

## Reproduction

Area/site geometry, matching atlas and GIS marker meanings and model vs study routes are reproduced by the [generic probe](evidence/east-area-location.mjs). [Corridor probe](evidence/east-corridor-location.mjs) independently transcribes accessible modern controls and computes equal-X intersections of actual model polylines, without editing their geometry. The original visual uses output from both. Date and area decisions remain distinct. 16/16 focused tests passed, but the tests' successful collision checks do not prove historic road/water arrangement. Register hashes at review: archaeology 2de44e792d3715d0d25bdd5720d0619ea2d8a260b0e95bc0d81b617d28f94ac1; survey ea422ab68cc149800454d4eb2564f934e13ed97b52f4a21f48d70648da9f5c29.

```sh
node docs/coordination/evidence/east-area-location.mjs east-kilns-west east-ker-burial east-syngrou east-stratonos east-mesogaia east-eridanos
node docs/coordination/evidence/east-corridor-location.mjs
node --test --test-concurrency=1 test/eastern-studies.test.mjs test/reconstruction.test.mjs test/attic-waters.test.mjs test/survey-fortifications.test.mjs
node tools/athens.mjs check
node tools/reconstruct.mjs check
git diff --check
```
