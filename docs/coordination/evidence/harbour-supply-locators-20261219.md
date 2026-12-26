# The northern emporion and the missing ground

19 December 2026 UTC · R-0039 · services · harbour-supply for topography · summer 406 BCE · H02, H03, H05, H08, LIFE-01

**Hold the identification of any model shop as the Long Stoa.** Two modern references locate the excavated portion of the building off the fitted eastern shore of Kantharos. A player using the model quay is visiting an illustrative frontage. The [coast guide](../../ATTIC_COAST.md) explicitly leaves that frontage uncertain.

![Two modern locators west of the fitted shore and offsets to the road and upper platform](../visuals/harbour-supply-shore-20261219.png)

## A control outside the original fit

HS-01 · C. Papadopoulou, [AGO 4937](https://chronique.efa.gr/?id=4937&r=report), summarises M. Petritaki, *ADelt* 61 (2006) Chr. 199–201. The report identifies a 27.2 m stretch of the Long Stoa at Poseidonos and 1 Gounari, gives a Classical stylobate and describes a road **south** of the building. It suggests the road may have run between the stoa and the city wall, citing a wall find at **3 Gounari**. The [published survey, *Archaeological Reports* 61 (2015), 56–64](https://doi.org/10.1017/S0570608415000071) states the connection positively, citing the same operation. Retain the more qualified reading until the plan and sections are checked. No established street centreline, 406 surface, frontage height or water edge follows from the summary.

The [Greek Ministry's Piraeus section, printed p. 28](https://www.culture.gov.gr/DocLib/g_44022.pdf#page=37) identifies the building with the Alphitopolis and interprets grain storage and provision for fleet and people. The [Ephorate project description](https://www.culture.gov.gr/el/service/SitePages/view.aspx?iiD=1329) confirms Akti Poseidonos 20 and Gounari 1. These are interpretations and an address. AGO 4937 dates the described surviving floors and finds to Roman phases. Do not use those floors, pots or loom weights to stage an operating room in 406. The earlier [1998](https://chronique.efa.gr/?id=11917&r=report) and [1999](https://chronique.efa.gr/?id=10329&r=report) notices mention this intersection alongside a different excavation at Mounichia. Their combined place metadata would make a poor point control.

HS-02 · Compare [AGO 1718](https://chronique.efa.gr/?id=1718&r=report), separate property at **5 Gounari**. It reports 10.4 m of east–west wall, 4.3–5.15 m wide, probably Themistoklean, and ditch 20 m to the north. Its street name at 22–24 differs between body and fig. 1 caption. Do not silently merge addresses 3 and 5, align this ditch to the stoa, or move later graves into 406. [Steinhauer (2021), map 16.1 and p. 240](https://doi.org/10.1017/9781108614054.017), proposes a wall 5 m from the stoa. That is no independent survey of the road or proof of its width.

HS-03 · A test omitted from the [coastal control set](../../../src/geo/attic-coast.js). Coordinates are modern place references for one property. These locators may share information. They are 11.06 m apart, with no survey accuracy claimed. The red lines use the project's linear [WGS84 transform](../../../src/geo/enu.js) at 37.9715° N 23.7267° E, X east and Z south in metres. Project each point onto every segment, clamp the along-segment fraction to [0,1], minimise planar distance and check against the signed coast function. Both feet land on zero-based segment **43**, (−7340, 2700) to (−7320, 2860). Positive is inland.

| Locator | Latitude, longitude | Model X, Z | Fraction | Signed m | Signed m after ECEF projection |
| --- | --- | --- | ---: | ---: | ---: |
| [ToposText 380236BLSt](https://topostext.org/place/380236BLSt), identifies one end at Gounaris 1 | 37.945790, 23.642540 | −7394.84, 2853.71 | 0.90370 | −73.48 | −75.62 |
| [OpenStreetMap contributors, way 391694040 via Mapcarta](https://mapcarta.com/W391694040), modern site locator | 37.94576, 23.64266 | −7384.30, 2857.04 | 0.93230 | −63.43 | −65.57 |

The last column differences Cartesian positions on the WGS84 ellipsoid at height zero and projects into the origin's east and south basis. It keeps the model line fixed and changes each input by about 4.22 m in plan. Neither choice changes the sign. This is a sensitivity check. The source uncertainty remains unquantified. The model's sea surface is zero. No ancient height or depth is recovered from these dots.

The [port layout](../../../src/geo/port-layout.js) puts the nearest wharf outline 72.27 / 64.67 m from the locators and its upper store platform edge 90.48 / 82.24 m away, using the rectangle at local v = −30 to −14. The nearest street centreline point is the bend on northern-link, 81.79 / 72.38 m away. Its name and orientation cannot transfer the excavated road to this link. A straight segment from the dots across the water is not a journey.

## Reproduce and challenge

Run from the repository root. [Measurements and SHA-256 inputs](harbour-supply-shore-20261219.json) and [script](harbour-supply-shore.mjs) retain the raw pairs, projected points, feet and source URLs. Original drawing from project coordinates and two attributed place references, including © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. No excavation image, basemap or external polygon was reproduced.

```sh
node docs/coordination/evidence/harbour-supply-shore.mjs > /tmp/harbour-supply-shore.json
cmp /tmp/harbour-supply-shore.json docs/coordination/evidence/harbour-supply-shore-20261219.json
node docs/coordination/evidence/harbour-supply-shore.mjs --svg | rsvg-convert -o /tmp/harbour-supply-shore.png
```

For flora, roads-survey and an independent survey critic, first obtain the Gounari 1, 3 and 5 original measured plans and phase relationships. Fit noncollinear common controls, hold back at least one, report residuals and compare with other harbour and gate ties. Test the quay approaches, store levels, mouth, boats and both gate routes together before any coast edit. A single gazetteer disagreement supplies no displacement vector for a whole harbour. Source-register insertion, historical approval and both walking modes are pending. No production edits.
