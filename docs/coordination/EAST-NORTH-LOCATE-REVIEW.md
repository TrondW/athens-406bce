# Northern approaches and oriental crafts — independent location decision

**18 December 2026 UTC · east-location-reader · R-0039 · native author east-survey.**

![Independent district locations and model/study comparison](visuals/east-north-location-20261218.png)

**Accept the explicit area-level location limits, not physical geometry.** Existing circuit and gate returns remain open. Unlike the contradictory Syntagma road/river pair, the Acharnian submission explicitly rejects interpolation from the misplaced scene gate. This approval is limited to the agreed modern excavation anchor and the stated directional uncertainty; it does not approve any scene route, gate or circuit. Likewise, the earlier paired Syntagma river/road returns are not superseded by the extramural industrial-area marker.

| Locate ID | Revision prefix | Anchor X,Z (m) | Radius (m) | Independent locality delta (m) |
| --- | --- | --- | --- | --- |
| east-bronze | 90de95012abf | 754, −420 | 125 | 0.448 |
| east-acharnai | 15f6a511a338 | 107, −1140 | 75 | 0.210 |
| east-leokoriou | cec155320bcd | −527, −855 | 55 | 0.386 |
| east-salaminos | 883da8255dd1 | −870, −1121 | 50 | 0.136 |

## Evidence and residuals

- **Extramural bronze working:** [AGO 13677 §1](https://chronique.efa.gr/?id=13677&r=report) describes three metalcraft workshops outside the city over a group chronology from the fifth century BCE through the first century CE. [Metro excavation overview](https://www.emetro.gr/?lang=en&page_id=4234) confirms bronze working in the station area's archaeological sequence. Later baths, graves and river infrastructure must be separated. The Syntagma modern station envelope is reiterated from the [modern station page](https://en.wikipedia.org/wiki/Syntagma_metro_station). It falls outside both default and research circuit, 105.64 m from the default wall, but its broad 125 m radius can straddle that line. Use only the extramural part for further investigation. None of the three individual furnace coordinates or simultaneous activity is proven. No physical plan approval.
- **Acharnai:** [AGO 19197](https://chronique.efa.gr/?id=19197&r=report) locates the exposed Acharnian road and two additional streets north of the historical gate in Kotzia Square's excavation; accompanying burials and pottery workshops span different phases. [Binder 570–572](https://dipylon.org/pdfjs/web/Judith_Binder_Monuments.html.pdf#page=231) and the [Acharnian gate locality](https://topostext.org/place/380237FAch) place the gate near the intersection of Aiolou and Sophokleous. The [Kotzia Square coordinate](https://www.geonames.org/12572217/kotzia-square.html) projects to (107.197, −1139.928), *northwest* of the gate locality (175.733, −1054.461). The actual legacy gate (−155, −865) differs by **381.156 m**, including 330.733 m west and 189.461 m south. The current road axis passes 186.34 m away from Kotzia (outside its 75 m radius); the study Acharnian route passes 39.97 m away. The latter is a directional comparison, not measured edges. The native location's explicit instruction against interpolation from the current gate is essential. Require the existing circuit and road repairs to resolve this disagreement; no continuous urban enclosure or domestic frontage across the outer cemetery.
- **Leokoriou:** [Binder 566–568](https://dipylon.org/pdfjs/web/Judith_Binder_Monuments.html.pdf#page=231) records the route from the Agora's west side through the gate near Leokoriou and Dipylou and describes a northwest fork around Lenormant and Kodratou. The at-least 11 m width relates to a second phase at 84 Lenormant, not a reliable 406 control. The [gate modern locality](https://topostext.org/place/380237FHir) matches the area point; the actual model Eriai gate is 19.73 m from the source point, while the study Kolonos road is 0.331 m from the marker. [Ficuciello §65](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=159) and the native record distinguish earlier approach and Classical layer. The location record applies to the southern end only, no exact fork fit, route width, disputed gate name, or upper-surface approval.
- **Salaminos:** [Binder 476T](https://dipylon.org/pdfjs/web/Judith_Binder_Monuments.html.pdf#page=224) references long narrow Classical burials in the Plataion/Leonidou/Salaminos/Sphakterias parcel. The excavator's public cemetery attribution is explicitly contested by Binder, who points to evidence of private burial and goods; [ToposText](https://topostext.org/place/380237GDem) labels the site a possible Demosion Sema with medium coordinate confidence. Accept the **parcel locality only**, not attribution or grave dimensions. It lies outside both modeled and study curtains. Nearest default Demosion Sema model line is 105.36 m from the marker, whereas the study Panathenaic/Academy line passes directly through the area proxy. This is a model routing hazard, not proof of a road cutting an individual ancient grave. Native plan/route owners must register parcels and keep actual graves clear before an onward radial road is physically approved. The existing note to preserve burial space remains binding.

## Verification

The [area probe](evidence/east-area-location.mjs) asserts consistent atlas/GIS geometry and area metadata and measures current and study water/road/wall distances. The [north probe](evidence/east-north-location.mjs) independently reprojects cited modern locality ties, reports actual/study gate offsets and computes point-in-polygon membership against both circuits. The diagnostic image is original; no outside plan or image copied. 17/17 focused tests passed. No redrawn curb, wall, kiln setting or playable evidence is delivered by this location review. Register hashes at review: survey ea422ab68cc149800454d4eb2564f934e13ed97b52f4a21f48d70648da9f5c29; archaeology 2de44e792d3715d0d25bdd5720d0619ea2d8a260b0e95bc0d81b617d28f94ac1.

```sh
node docs/coordination/evidence/east-area-location.mjs east-bronze east-acharnai east-leokoriou east-salaminos
node docs/coordination/evidence/east-north-location.mjs
node --test --test-concurrency=1 test/eastern-studies.test.mjs test/reconstruction.test.mjs test/survey-fortifications.test.mjs test/fortification-survey.test.mjs
node tools/athens.mjs check
node tools/reconstruct.mjs check
git diff --check
```
