# The harbours in summer 406 BCE

The largest uncertainty is where a particular quay met the water. The basins and headlands are secure at the scale of the peninsula. Few shore installations can be located and dated closely enough to specify a building corner in this year. The atlas marks every constructed frontage as an inference, including the rows based on measured bays.

## How the coast was fitted

[attic-coast.js](../src/geo/attic-coast.js) gives the original latitude, longitude, locator links, notes and converted coordinates in `ATTIC_COAST_CONTROLS`. Conversion uses the project's WGS84 tangent frame at 37.9715° N, 23.7267° E. Positive x runs east and positive z runs south. The polyline vertices are hand-fitted between constraints. Decimal digits in the controls allow repeatable registration. They do not establish equivalent archaeological accuracy.

1. [Goiran et al., Geology 39 (2011), fig. 5D](https://www.archeorient.mom.fr/sites/archeorient.mom.fr/files/annuaire-du-personnel/goiran-jean-philippe/Piraeus%20-%20Strabo%20Geology%202011%20Goiran%20et%20al.pdf#page=5) distinguishes a former island, a lagoon and the later connection to Athens. For the Classical scene, a low marshy plain and beach ridge carry the Long Walls. A marine strait across the plain would represent a much earlier landscape.
2. [Papadimitriou, figs. 4–5](https://www.ancientportsantiques.com/wp-content/uploads/Documents/PLACES/GreeceContinental/Piraeus-Papadimitriou2021.pdf#page=2) and [Mauro, pp. 29–30](https://www.ancientportsantiques.com/wp-content/uploads/Documents/AUTHORS/Mauro/Mauro2019-GreekPorts.pdf#page=41) constrain the harbour plan. The three basins have different functions and approaches. The model takes the eastern emporion and southeastern naval sector in Kantharos, the roughly 450 m basin of Zea with a southern mouth and the smaller southeastern opening of Mounichia. Composite plans include later construction. The modern ferry piers, marinas and reclaimed seafront are omitted.
3. [Lovén and Sapountzis, The Ancient Harbours of the Piraeus II (2019), ch. 6](https://www.ancientportsantiques.com/wp-content/uploads/Documents/PLACES/GreeceContinental/Piraeus-Loven2019.pdf#page=15) give a relative sea level about 2.05–2.25 m below the modern one over a period spanning 406. The simulation defines the *ancient* water surface as zero. The coastline is reconstructed in plan and the shore profile is regenerated at this zero. Subtracting 2.15 m again would move every ramp. The floor of the sea is illustrative. No hydrographic soundings are implied.
4. [Amit, Athens and the Sea](https://www.ancientportsantiques.com/wp-content/uploads/Documents/ETUDESarchivees/Navires/Documents/Amit1965-ShipsAthens.pdf#page=77) supplies relief checks at Mounichia and Akte. Smoothed hill controls reach approximately 86.5 and 58 m. The rest of the peninsula uses the project landscape grid, conditioned at the waterline.
5. [Strabo 9.1.24](https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Strabo/9A%2A.html) supplies later testimony about the rivers and summer flow. [Chrysoulaki on the Delta](https://www.ascsa.edu.gr/events/details/the-cemetery-at-the-delta-of-faliron) and [the University of Ioannina project](https://bomepo.project.uoi.gr/?page_id=1068) describe the cemetery along the old strand and major modern filling. Two distinct seasonal outlets are one possible arrangement. A joined lower reach is also plausible. The course through the flats may have shifted several times. See [ATTIC_WATERS.md](ATTIC_WATERS.md).

The following checks measure displacement from a place locator to the *model* shore. They are useful for spotting gross errors in a fit. A sanctuary, a harbour label and a modern stop have different spatial meanings, so these distances are not survey residuals.

| Locator | Approximate inland distance | Interpretation |
| --- | ---: | --- |
| [Kantharos](https://topostext.org/place/379236UKan) | 17 m | Eastern waterfront district |
| [Zea](https://topostext.org/place/379237HZea) | 23 m | Northeast bank |
| [Mounichia](https://topostext.org/place/379237HMou) | 45 m | Western edge of the small harbour |
| [Artemis](https://topostext.org/place/379237SMou) | 65 m | Southern headland |
| [Phaleron](https://topostext.org/place/379237DPha) | 1,211 m | Deme locator, unsuitable as the landing |
| [Delta vicinity](https://mapcarta.com/N3131565722) | 40 m | Modern stop near the excavation, approximate only |
| [City Gates](https://topostext.org/place/379237FCit) | 702 m | Landward approach, well back from the water |

The perimeter outside Piraeus and Phaleron has much lower resolution. Keratsini, Kolias, the edge of the Eleusinian Gulf, Psyttaleia and the visible part of Salamis are generalized from modern landforms. The outer silhouettes should not be used as detailed historical maps.

## Frontages and materials

[port-layout.js](../src/geo/port-layout.js) provides the atlas traces, collision solids and support levels. [port-model.js](../src/world/port-model.js) builds them in the same frames. Each frontage has a centreline and a width. The count of bays or vessels describes the staged section of the model. Fourth-century naval inventories cannot provide a complete 406 census.

### Zea and Mounichia

[Lovén (2011), table 9.2](https://www.ancientportsantiques.com/wp-content/uploads/Documents/PLACES/GreeceContinental/PiraeusSlipways-Loven2011.pdf#page=9) is the dimensional basis for the eastern Zea study. [The revised analysis, pp. 170–171](https://www.ancientportsantiques.com/wp-content/uploads/Documents/PLACES/GreeceContinental/Piraeus-Loven2019.pdf#page=12) proposes construction of Phase 2 in the 470s–430s and removal around 404/3. Its secure upper dating constraint is only 375–350 BCE. The displayed phase could therefore be wrong for this year.

| Element | Published evidence | Geometry and uncertainty |
| --- | --- | --- |
| Bay | 6.48 m between rows, about 5.81 m clear | 0.67 m tapered column bases and vertical shafts |
| Column line | 3.97 m spacing, roughly 3.30 m clear | Fifteen positions spanning fourteen intervals |
| Length | 36.91 m preserved, possible total around 54–70 m | 55.58 m projected, with 11.91 m beyond the model waterline |
| Foundations | Approx. 1.17 × 0.87 × 0.54 m blocks | Nominal sizes repeated in the scene. The excavated blocks and cuttings vary. |
| Hauling track | A possible 1.52 m ramp, lateral spaces about 2.05 m | Raised centre strip, timber sleepers and stone side lanes. The later study further questions ramp S12:R1. |
| Incline | Phase 2 gradient unresolved | 1 in 12, close to a later observed gradient. The working profile and roof share this assumption. |

The timber ties, paired gables, cover tiles represented by a roof surface, column heights and back walls are hypotheses. The western, northern and southwestern groups use a transferred module. The northern Mounichia frontage uses the same geometry as a proxy. [Volume III on Mounichia](https://en.unipress.dk/udgivelser/t/the-ancient-harbours-of-the-piraeus-volume-iii-1-2/) gives independent evidence for early shipsheds and entrance fortifications. [The survey of the harbour heads](https://www.ancientportsantiques.com/wp-content/uploads/Documents/PLACES/GreeceContinental/Piraeus-Loven2014.pdf#page=4) supports marking this entrance more strongly. The two towers and their upper profiles remain conjectural. Each mouth has a schematic pair of rubble and dressed stone moles separated by a navigable approach.

### Kantharos and Phaleron

Three working frontages on the eastern side of Kantharos show low stone wharves, raised store floors, columned shelters, plastered walls, timber shutters and terracotta roofs. Repeated store bays, mooring lines, jars, cargo shelters and ship positions illustrate use. No particular trading house, later stone arsenal or named warship is identified. At the southeast of the basin an example naval row uses the Zea module.

At Phaleron a pair of small stone hearths and parallel earthen returns sit on a clay working floor. I. Dimaki, *Attica*, entry 38, reports the 2004 discovery near Ethnarchou Makariou and Moraitini streets, with seven hearths, a clay surface and a structure of uncertain use. The model shows two hearths, echoing the preserved portion. The platform dimensions and its alignment on the beach are illustrative. Finds span multiple periods and cannot demonstrate that the installation functioned in summer 406. [Spawforth on Phaleron](https://doi.org/10.1093/acrefore/9780199381135.013.4927) discusses the site's uncertainty. The bay stays open without a monumental artificial basin.

### Piraeus landward gates

The [city's architectural inventory](https://piraeusarchwalks.gr/ktiria/astikes-piles-arxaiou-peiraia/) distinguishes the older western Asty entrance on the external carriage road from the entrance between the Long Walls. [Thucydides 1.93](https://beta.perseus.tufts.edu/urn%3Acts%3AgreekLit%3Atlg0003.tlg001.1st1K-eng1/chapter%3A1.93/) describes large squared blocks fastened with iron and lead in the Piraeus defences. The landward returns use dressed stone. The fastenings would have been inside the masonry. The gate leaves and beams are timber reconstructions.

K. Psaraki, *Attica*, entry 25, gives 780 m² for the Middle gate, a 297 m² open court, 5–8 m walls and two opposing openings. The fitted envelope measures 26 × 30 m with a 15 × 19.8 m court. Those products and wall widths constrain one possible plan. The publication does not give these side lengths. Asty is a smaller analogue. The model turns both passages to align with the final road bearings. The orientation, heights, towers, lintels and terminal returns are provisional. The northern curtain is shown only where it meets these roads and the two Long Walls.

There is a significant disagreement. Psaraki reports 175 m between the gates. [G. Steinhauer in *The Cambridge Companion to Ancient Athens* (2021), ch. 16, p. 233](https://doi.org/10.1017/9781108614054.017), gives 100 m. The model uses the latter at approximately 100.6 m and keeps the independent 183 m spacing of the paired Long Walls. Registration to a georeferenced gate excavation plan would take priority over either summary. The *Attica* catalogue entries 25 and 38 can be compared in the digitized guide, part II, pp. 39 and 54 of the PDF. The third-party mirror found for the catalogue is unrelated to archaeology, so the atlas links to the local inventory and research institutions.

### Streets inside the land gates

[Steinhauer, map 16.1 and p. 235](https://doi.org/10.1017/9781108614054.017) reconstructs paired avenues meeting an orthogonal cross-axis between the commercial and naval sectors. Main streets are approximately 15 m wide, district streets 8.29 m and ordinary streets about 5 m. His account discusses 40 × 46 m housing blocks. [The MIT Press survey, chapter 1](https://mitp-arch.mitpress.mit.edu/pub/87ufwape/release/1), independently records an exceptionally broad street and cautions against assuming that the whole plan can be recovered.

The model sets local zero at the western gateway, takes its transverse bearing from the line joining the two fitted gates and projects the avenue pair perpendicular to it. Shorter streets allow travel between them. The 490 and 625 m offsets of the cross streets are choices that leave a dry approach to the harbour. The regular axes give way to narrower ramps alongside the store blocks, meeting the three quay decks. A branch also descends to the northern side of Zea. The twelve street traces carry the inferred flag. The 15 m widths apply to open avenues, with narrower passages at the gates. Precise inclines, junctions, pavement, gate approach widths and the alignment of the grid are provisional. This exercise does not assign residential parcels to the intervening space or assert the location of Zeus Soter.

## Geometry checks and limits

The coast has signed distance in metres, positive inland. The terrain and both optical water materials use the same sea datum. The bathymetry no longer applies a separate fill over the Phaleric outlets. Near Piraeus the terrain mesh has 15.625 m spacing. Numerical tests of each example shipshed found the working grade within 0.06 m of the rendered bank. The grade is engineered to fit and cannot verify the historic level.

Run `node --test test/attic-coast.test.mjs test/port-approach.test.mjs`. Checks cover coastline signs across the 30 km grid, bathymetry, moles, channel clearance, vessel draft, all six shipshed frontages and the arrival views. The approach test samples the two roads at five offsets every half metre, casts through both built gates, checks occupied plots and reads the terminal wall vertices. The Eridanos and Kephisos traces cross both corridors. The displayed summer pools stop short at crossings where bridge and sluice evidence is lacking. No flood-season engineering is reconstructed.

Camera bookmarks 10–13 show Kantharos, Zea, Mounichia and Phaleron. The map's harbour controls place the walker on a dry bank or quay facing the basin. Boats are static with collision proxies for hulls. The scene samples the harbour installations and land gates. The rest of the Hippodamian town, residential lanes and the full circuit remain unresolved.
