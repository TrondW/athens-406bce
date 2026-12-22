# Where water meets the 406 BCE model

The main discrepancy was on the Sacred Way. The [Eleonas excavation locality](https://topostext.org/place/380237XEle) lies on Kephisos gravel. The nearest face of the original city road ended 1,565.90 m away. The field path beyond it covers only part of that distance. The new [western extension](../src/city/survey-fortifications.js) brings the city surface to within **12.50 m** of the locator, compared with **12.65 m** for the survey surface after the city path detours around an olive. The remaining break at the river is intentional. The nearest model pool is 46.71 m away.

The [Eleonas excavation report, fig. 10](https://chronique.efa.gr/?id=2191&r=report) records three bridge supports at the eastern ventilation shaft, 6.5 m below the excavation surface. Four courses of rectangular marly limestone blocks survived. The fifth-century pottery reported farther south belongs with walls at the emergency exit. It cannot date the supports. The [Ephorate of Antiquities of West Attica](https://www.efada.gr/en-us/Archaeological-Sites-Monuments/Eleusis/Archaeological-Site-of-Eleusis/ancient-bridge-over-the-kifissos-river-part-of-ancient-iera-odos-eleonas-metro-station-municipality-of-egaleo) also records part of an arch and the relocation of the piers during station construction. These accounts support a crossing locality. They leave the form of the crossing in 406 BCE and the date of the recovered masonry unresolved. The model therefore stops at the bank.

## What was measured

[The route map](coordination/evidence/water-port-probes.svg) compares both crossings in the east and the separate approaches to Phaleron. It draws the registered centre lines and fitted coast. The numerical checks below sample the actual rendered surfaces. Regenerate the diagram with `node docs/coordination/evidence/field-geometry.mjs water`.

Run the following from the project root to print the distances and check both scene configurations.

```sh
node --test test/attic-hydrology.test.mjs test/attic-coast.test.mjs test/attic-waters.test.mjs test/port-approach.test.mjs test/fortification-survey.test.mjs test/survey-fortifications.test.mjs test/survey-corridors.test.mjs test/long-wall-channels.test.mjs
```

[The hydrology test](../test/attic-hydrology.test.mjs) starts with latitude and longitude, converts to Earth-centred WGS84 coordinates and projects the difference from 37.9715° N, 23.7267° E onto local east and south. The game uses a first-order approximation. The largest horizontal difference between the two calculations across the 13 coast controls was 4.87 m at [Eetioneia](https://topostext.org/place/379236XEet). The independent calculation checks the coordinate transformation. Many of the sites also informed the original fit, so this cannot establish independent archaeological accuracy.

The test intersects the terrain triangles with the model sea plane at zero elevation. It casts vertical rays through the actual water, terrain and road meshes, then searches the projected edges of drawn triangles when the point falls outside. This preserves intentional cuts, missing faces and dry reaches. City and survey use separate urban stream and road builders. Both share the coast and outer streams. The test constructs the city extensions explicitly, including the opt-in Phaleron path. Browser startup and motion still need a separate check.

The distance limits in the test are regression thresholds for this model. A point on the river should remain wet where a channel is visible, a gate road should stay dry and a district label may lie well away from the channel. Numerical precision in the tables allows comparison between runs. It does not imply equivalent precision in a Classical survey.

## Shore and port

| Locator | Inland distance to mesh shore | What it locates |
| --- | ---: | --- |
| [Kantharos](https://topostext.org/place/379236UKan) | 12.45 m | Eastern harbour district |
| [Zea](https://topostext.org/place/379237HZea) | 22.83 m | Northeast bank |
| [Mounichia](https://topostext.org/place/379237HMou) | 48.97 m | Western bank |
| [Delta vicinity](https://mapcarta.com/N3131565722) | 38.65 m | Modern stop near the cemetery |
| [City Gates](https://topostext.org/place/379237FCit) | 701.22 m | Land gate complex |
| [Phaleron](https://topostext.org/place/379237DPha) | 1,211.01 m | Deme locality well inland |

These differ slightly from [the fitted plan](ATTIC_COAST.md) because both the projection and the sampled shore differ. All four basin or roadstead centres connect to their designated mouths without crossing the mesh shore. Elevations below sea level are illustrative. At the four arrival points, bare terrain stands 0.17 m, 0.32 m, 5.75 m and 0.77 m above model zero respectively for Kantharos, Zea, Mounichia and Phaleron. The first two have little elevation to spare. The two land gate centres intersect both sets of road surfaces and clear a stationary 0.4 m radius capsule in each collision model. This check omits traffic, vegetation and dynamic wave crests.

Both nominal river outlets meet the strand within one local grid interval. Kephisos ends 0.006 m from the triangle contour. Ilissos ends 4.078 m inland on terrain 0.064 m above the sea. The nearest gravel stops about 4 m from each endpoint. The [delta reconstruction](https://doi.org/10.1130/G31818.1) constrains the coastal environment but leaves the number and position of active summer mouths uncertain.

## Urban streams and springs

| Probe | Channel centreline | City wet face | Survey wet face |
| --- | ---: | ---: | ---: |
| [Eridanos in Kerameikos](https://topostext.org/place/380237WEri) | 0.81 m | 0 m | 0 m |
| [Sacred Gate road](https://topostext.org/place/380237FSac) | 13.91 m | 11.43 m | 11.41 m |
| Monastiraki model point | 0 m | 0 m | 0 m |
| Painted Stoa model point | 2.48 m | 31.94 m | 31.94 m |
| [Agrai locality](https://topostext.org/place/380237WIli) | 44.56 m | 40.31 m | 40.31 m |
| [Agia Fotini vicinity](https://religiousgreece.gr/en/attractions/church-agia-fotini) | 8.67 m | 4.42 m | 4.42 m |

The river and gate gazetteer points refer to different features. At the Painted Stoa, a covered reach accounts for the gap to exposed water. [Shear, pp. 514–518](https://www.ascsa.edu.gr/uploads/media/hesperia/148466.pdf#page=21) describes a more complicated channel history than this single line conveys. The Agrai offset merits checking against additional survey control. Moving the wet mesh onto a locality marker would give that marker undue weight. The closest sampled station to Agrai carries water 0.18 m above the terrain in both builds.

The Agia Fotini marker falls within 0.8 m of its registered locator. This checks marker placement only. The Klepsydra marker sits in the draw basin, placed from the [excavator's site plan](coordination/KLEPSYDRA-EVIDENCE-20261222.md). Its [gazetteer locator](https://topostext.org/place/380237WKle) lies about 26 m further east. The Asklepieion basin origin is 0.18 m from its model marker and 39.51 m from the [precinct locator](https://topostext.org/place/380237SAsk). The basin marker was set from the reconstruction. [Papagou and Kaisariani](ATTIC_WATERS.md) locate upland valleys through modern landmarks. Lykabettos remains a hypothesized source area.

## The returned crossings and the Phaleron route

The [survey review](coordination/WATER-REVIEW.md) identified six obstructions that checking the nearest pool missed. The closed city walls crossed the eastern Eridanos and five outer riverbeds. The [revised wall builder](../src/geo/wall-channels.js) leaves openings in the curtain and its collision volumes. Their geometry is a practical allowance for drainage. A particular culvert, arch or flood gate would require further evidence.

Each of the seven city probes in the review, including the Sacred Gate control, now clears a vertical ray through the wall geometry. Five 0.4 m radius capsule probes at and around each crossing also clear the structural solids. The same checks passed at the corresponding seven survey openings. The five external locations agree within 0.001 m because the models share alignments. The two eastern inlet positions differ by 84.06 m, and those at the Sacred Gate by 7.03 m. Both modes leave dry gaps in the pools. The city approaches to Piraeus carry the road surface across these seasonal beds. The survey roads break at the beds.

**Phaleron is an optional route.** The main scene's map offers a hypothetical footpath, also enabled by `?phaleron=1`. [Plato, *Symposium* 172a](https://topostext.org/work/528#172) describes a walk from Phaleron to Athens. This is a literary indication of travel. [Costaki and Theocharaki, p. 60](https://doi.org/10.1017/9781108614054.005) support the early approach. [Ficuciello no. 11](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=84), the [Donta and Phalirou locality](https://topostext.org/place/380237FHal) and [the excavation register](../data/archaeology/roads.json) constrain the urban sector. The form and name of the gate are uncertain. Later wheel ruts cannot establish the width in 406. A [review of the coastal plain, p. 22](https://kalligeneia-api.aua.gr/server/api/core/bitstreams/c12dd83f-beb7-489f-b760-abbe56ac1aa8/content#page=22) cautions that the alignment south toward the sea lacks archaeological confirmation.

The [optional path](../src/city/phaleron-approach.js) starts on the west shoulder of the existing southern approach, 41 m from the model river axis. It avoids tree trunks and an occupied rural plot, follows a possible corridor through the lowlands and fades into the sand at the shore viewpoint. Its 2 m width, bends, dry arrival and length of roughly 4.77 km are design choices. No additional ruts, bridge or named gate have been inferred. With the option off, the original road remains 4,577.54 m from this arrival. The study's dashed corridor ends 196.90 m away. Its hypothesized early exit at Phalirou is distinct from Iosif ton Rogon. The walking scene's inherited name `itonian_road` cannot settle either attribution.

At the Ilissos the existing city deck stands 1.21 m above the water at the test point, with the underlying road ribbon passing beneath the water. The study shows an exposed channel with 0.20 m water above the bed at its different crossing. The optional path begins downstream of the city approach on the south bank and leaves both crossings unchanged.

The two-way test follows the links to Phaleron and Eleonas at intervals of 0.12 m or less. It samples the centre and two parallel lines 0.42 m to either side with the game collision world, live tree placements and moving cart colliders. The Phaleron path returned 79,590 time steps, a maximum sampled longitudinal grade of 11.1% and a lowest centre terrain elevation of 0.77 m. The Eleonas path returned 26,396 steps and a maximum grade of 4.7%. No probe contacted a collider. These are numerical movement checks with fixed headings along each segment. They omit resident movement, visual clearance, camera dynamics and player input.

## Two-way controller check

Run `node docs/coordination/evidence/water-port-walk.mjs` with the local terrain and model data. The [replay](coordination/evidence/water-port-walk.mjs) uses the game walker, walkable surface, structural collision world, street obstacles, the 8,930 tree cylinders from city plan `9cdc8373519c6304` and moving cart colliders. It holds the forward key, aims at successive turns and advances at 60 Hz to within 0.12 m of each target. The Phaleron test begins north of the city deck, crosses the Ilissos and follows the optional path. Eleonas starts at the end of the existing field road.

| Path | Frames outward | Frames back | Largest vertical foot movement per frame, outward / back |
| --- | ---: | ---: | ---: |
| Phaleron | 84,287 | 84,287 | 8.38 / 6.70 cm |
| Eleonas | 27,528 | 27,528 | 1.40 / 1.39 cm |

All four walks reached their endpoints. The controller reported no collisions or loss of ground contact over 223,630 frames. The replay supplies the heading directly and omits people, animals and rendered frames. It cannot verify manual steering, sightlines or inhabited movement in Chrome.

## Field review still needed

In both modes approach Eleonas from the last field section, cross the dry reach and return. At both Piraeus gates follow the avenue to the quay, turn toward the harbour and inspect the water edge while moving. Repeat at Zea and Phaleron. Compare the Sacred Gate road against the adjacent river aperture and look for seepage through the covered stretch. Check the Agrai crossing from each bank. Record the empty architecture pass separately from the inhabited walk, including cart and tree clearance. The static checks above do not certify those routes or historical water levels.
