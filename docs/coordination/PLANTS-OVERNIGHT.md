# Athens botanical field book · 22 December 2026 UTC

[Compare photographs at full size](PLANTS-OVERNIGHT.html) · [Search 107 studies](../visual-review/bot1222/studies.html) · [All frame times](../visual-review/bot1222/walks.html) · [Dated August comparisons](PLANTS-ATTICA.md) · [Plant register](../PlantLibrary.html) · [Reviews and pending timeline entries](../visual-review/bot1222/posts/README.md) · [Timeline](timeline.html) · [Local list of new references](PLANTS-SOURCES.tsv)

> **Handoff, 22 December 2026.** The botany agent stopped at 08:56 Pacific, after the leek rows. The auditor reviewed and committed its work. The plant models, tests and written record are in git, with the pictures in "Results at a glance", the two companion reports and the last two study sheets. The rest of the evidence, about 2 GB in `docs/visual-review/bot1222`, stays in the working folder on Loadstar, so links to it only open there. Lines below that say nothing was committed describe the state before this note.

Late August 406 BCE. All model shapes, colours, growth stages and local abundance below are conjectural. Modern photographs inform morphology only. No outside assets incorporated. Plant positions, the city plan and public access are outside this pass. The references list is ready for notebook review. Uploading the sources and updating the shared history log fall outside the plant-only write scope.

**Use the files in this checkout.** A concurrent city commit, `86f8232` at 14:14 UTC, matches 14 of the 17 plant files now in the field book. It captured an earlier arbour draft, the first leek model, the original vineyard file and a report without its images. See the [source comparison](#source-comparison). The later corrections, the [overnight regression tests](../../test/plant-overnight.test.mjs), local comparisons and field evidence need to stay together at handoff. I did not commit, publish or change that snapshot.

[Compare the arbour approaches](../visual-review/bot1222/arbours.html) · [Walk under the canopy](../visual-review/bot1222/arbour-walks.html) · [Inspect the embedded forms](PLANTS-EMBEDDED.md) · [Check the unfinished species list](../PLANT_TODO.md)

## Morning handoff

The seven priority families are photographed and reviewed. I also catalogued plants made inside scenes, then worked on market fruit, street grasses, jars, wall climbers, arbours the shared grape leaf and the height and folds of young leeks. [The full sheet](../visual-review/bot1222/full-08.jpg) grew from 61 to 107 illustrated forms. Of the original 61 photographs, 39 now differ. The other 46 studies are first views of forms missing from the earlier sheet.

**The [combined walk](#combined-walk) remains outside the frame budget.** This was the last whole circuit before the [final leek correction](#15--leek-fans). Both versions passed 61 of 80 legs. The mean was 45.98 fps before and 45.89 after. The revised run reached 13.64 fps on its slowest leg. There were 21 moving frames above 100 ms, up from 15. The slowest revised moving frame took 266.7 ms. The three misses specific to this circuit with revised plants were at the Limnai gate and the theatre. At the [Nikias porch](#why-the-porch-paused), shader checks on the interior accounted for roughly three quarters of the longest render on all four first visits.

Start at [the well square](PLANTS-OVERNIGHT.html#trial-well), [a shaded lane](PLANTS-OVERNIGHT.html#trial-roof), [the river](PLANTS-OVERNIGHT.html#trial-river-recede) or [the vineyard](PLANTS-OVERNIGHT.html#trial-mask). Drag the divider. Open **Walk timing** under a photograph, then select a phase to see its frame intervals. The [plant studies](../visual-review/bot1222/studies.html) show each form in the same morning light. A link under the photograph leads to the source module.

## Decisions for the owner

1. **Shared files.** The [inventory of scene plants](PLANTS-EMBEDDED.md) identifies 29 forms in 17 files outside the original plant list. Their library entries let us find them. Some also have a live study. Moving the remaining geometry needs a handoff with the scene owners. I suggest starting with bankside reeds and the overlapping street grass at the Ilissos.
2. **Trees and banks.** Ask the layout owner to assign suitable yards to the fig study, retaining the moisture requirement for planes. The [806 plane substitutes in courtyards and wild groups](plant-holds79.md) cannot all be identified as figs. I also requested smaller gaps between damp bankside clumps. The placement owner should limit them to the appropriate wet band.

3. **Timing and access.** I recommend a dedicated, quiet field slot for the wall, hill streets and Nikias first approach. The mixed results below need a renderer owner and the affected scene owners. Keep the modern pot on hold. No asset purchases or downloads are requested.

### What still blocks city approval

* **On foot.** Start with the [jar survey](../visual-review/bot1222/doorways.html), [mapped wall roots](../visual-review/bot1222/climbers.html), the buried fruit basket at the Eridanos, grass through an Agora cart and its pots, shrubs in gate approaches, thyme at the stairs, and the visible plane seam. The board has the positions. The caper on the Panathenaic Way still fails the tree-clearance test.
* **Catalogue.** The independent reader passed the [82 forms illustrated at the catalogue review](PLANTS-EMBEDDED.md). The inventory added studies and located scene builders. It did not change their in-city appearance. The colour map of the grass under the Ilissos trees still draws black triangles. The [normal view](../visual-review/bot1222/ilissos-scan-0-on.jpg) and [temporary plain colour](../visual-review/bot1222/ilissos-scan-0-solid.jpg) show the difference.
* **Performance.** [Recorded walks](../visual-review/bot1222/walks.html) keep failed passes and retests separate. Several routes missed 30 fps or 100 ms. The city still needs work on the abrupt admission of whole groups. [Follow five wall plants through the detail change](../visual-review/bot1222/climber-walks.html) in both directions.
* **Coordination.** A changed masonry photograph blocks new timeline entries. The [dated submissions](../visual-review/bot1222/posts/README.md) preserve the images and reviews until the timeline owner restores a consistent record. A passed model is not approval of the street, frame budget or historical identification.

## Results at a glance

Select a family to move the divider between the original and revised views. Photographs open at 1,440 × 810. The timing columns give the **lowest moving fps and longest frame in ms** in the linked field retest. The detailed notes retain slower attempts, settling times and separate control routes. The fig is a library study. The tree walk shows the existing planes.

| Walk | Earlier view | Revised view | Architecture | Inhabited | Independent botany review |
|---|---|---|---|---|---|
| [Plane trees and figs](PLANTS-OVERNIGHT.html#canopy) | [![Before, Plane trees and figs](../visual-review/bot1222/plane-before-0-0.jpg)](../visual-review/bot1222/plane-before-0-0.jpg) | [![After, Plane trees and figs](../visual-review/bot1222/plane-after-0-0.jpg)](../visual-review/bot1222/plane-after-0-0.jpg) | [60.0 fps · 16.8 ms](../visual-review/bot1222/plane-after-0.json) | [51.2 fps · 33.5 ms](../visual-review/bot1222/plane-inhabited-1.json) | Fig study passed. Plane roots and the tree assignments need layout work after two returns. |
| [Vegetable beds](PLANTS-OVERNIGHT.html#garden) | [![Before, Vegetable beds](../visual-review/bot1222/crops-before-0-0.jpg)](../visual-review/bot1222/crops-before-0-0.jpg) | [![After, Vegetable beds](../visual-review/bot1222/crops-final-0-0.jpg)](../visual-review/bot1222/crops-final-0-0.jpg) | [42.3 fps · 33.4 ms](../visual-review/bot1222/crops-final-0.json) | [41.2 fps · 33.5 ms](../visual-review/bot1222/crops-final-1.json) | Passed after the climber and young fruit were joined to the curved soil. |
| [Yard herbs and grasses](PLANTS-OVERNIGHT.html#mallow) | [![Before, Yard herbs and grasses](../visual-review/bot1222/yards-lane-0-0.jpg)](../visual-review/bot1222/yards-lane-0-0.jpg) | [![After, Yard herbs and grasses](../visual-review/bot1222/yards-final-0-0.jpg)](../visual-review/bot1222/yards-final-0-0.jpg) | [60.0 fps · 16.8 ms](../visual-review/bot1222/yards-final-0.json) | [46.5 fps · 50.0 ms](../visual-review/bot1222/yards-profile-1.json) | Forms and timing retest passed. Earlier long frames remain unexplained. |
| [Pomegranate and oleander](PLANTS-OVERNIGHT.html#well) | [![Before, Pomegranate and oleander](../visual-review/bot1222/shrub-before-0-2.jpg)](../visual-review/bot1222/shrub-before-0-2.jpg) | [![After, Pomegranate and oleander](../visual-review/bot1222/shrub-index-0-2.jpg)](../visual-review/bot1222/shrub-index-0-2.jpg) | [33.2 fps · 83.2 ms](../visual-review/bot1222/shrub-gate-0.json) | [32.6 fps · 100.0 ms](../visual-review/bot1222/shrub-gate-1.json) | Forms passed. Paving and approach clearances need layout work after two returns. |
| [Wild scrub and thyme](PLANTS-OVERNIGHT.html#thyme) | [![Before, Wild scrub and thyme](../visual-review/bot1222/scrub-before-0-4.jpg)](../visual-review/bot1222/scrub-before-0-4.jpg) | [![After, Wild scrub and thyme](../visual-review/bot1222/thyme-budget-0-0.jpg)](../visual-review/bot1222/thyme-budget-0-0.jpg) | [**36.8 fps · 116.6 ms**](../visual-review/bot1222/thyme-budget-0.json) | [**23.1 fps · 533.2 ms**](../visual-review/bot1222/thyme-budget-1.json) | Models passed. Foliage through a stair wall and missed frame limits remain after two returns. |
| [Riverbanks](PLANTS-OVERNIGHT.html#river-recede) | [![Before, Riverbanks](../visual-review/bot1222/river-recede-before-0-1.jpg)](../visual-review/bot1222/river-recede-before-0-1.jpg) | [![After, Riverbanks](../visual-review/bot1222/river-recede-after-0-1.jpg)](../visual-review/bot1222/river-recede-after-0-1.jpg) | [48.3 fps · 33.5 ms](../visual-review/bot1222/river-recede-after-0.json) | [58.6 fps · 33.4 ms](../visual-review/bot1222/river-recede-after-1.json) | All four models passed on the river routes after the texture fix. A street control still stalls. |
| [Hanging grapevines](PLANTS-OVERNIGHT.html#grape-court) | [![Before, Hanging grapevines](../visual-review/bot1222/drape-before-0-0.jpg)](../visual-review/bot1222/drape-before-0-0.jpg) | [![After, Hanging grapevines](../visual-review/bot1222/drape-final-0-0.jpg)](../visual-review/bot1222/drape-final-0-0.jpg) | [35.5 fps · 50.1 ms](../visual-review/bot1222/drape-final-0.json) | [35.1 fps · 83.3 ms](../visual-review/bot1222/drape-final-1.json) | Corrected model passed. The 17.5 m route still missed 30 fps after two returns. One earlier settling interval was 100.1 ms. |
| [Market produce](PLANTS-OVERNIGHT.html#market-corrected) | [![Before, Market produce](../visual-review/bot1222/fruit-cup-seat-0-7.jpg)](../visual-review/bot1222/fruit-cup-seat-0-7.jpg) | [![After, Market produce](../visual-review/bot1222/fruit-cup-seat-0-6.jpg)](../visual-review/bot1222/fruit-cup-seat-0-6.jpg) | [57.8 fps · 49.9 ms](../visual-review/bot1222/fruit-cup-seat-0.json) | [40.9 fps · 33.4 ms](../visual-review/bot1222/fruit-cup-seat-1.json) | Upright loads and timing passed after a second review. A bridge basket is under the steps. |
| [Street grasses](PLANTS-OVERNIGHT.html#grass-summit) | [![Before, Street grasses](../visual-review/bot1222/drywalk-before-0-0.jpg)](../visual-review/bot1222/drywalk-before-0-0.jpg) | [![After, Street grasses](../visual-review/bot1222/drywalk-after-0-0.jpg)](../visual-review/bot1222/drywalk-after-0-0.jpg) | [58.6 fps · 33.4 ms](../visual-review/bot1222/drywalk-after-0.json) | [47.6 fps · 66.7 ms](../visual-review/bot1222/drywalk-after-1.json) | Five forms and timing passed. Grass still intersects a basket and two jars beside the Agora cart. |
| [Doorway jars](PLANTS-OVERNIGHT.html#door-herbs) | [![Before, Doorway jars](../visual-review/bot1222/feet-before-0-4.jpg)](../visual-review/bot1222/feet-before-0-4.jpg) | [![After, Doorway jars](../visual-review/bot1222/feet-final-0-4.jpg)](../visual-review/bot1222/feet-final-0-4.jpg) | [55.3 fps · 33.4 ms](../visual-review/bot1222/doors-final-0.json) | [52.5 fps · 33.4 ms](../visual-review/bot1222/doors-final-1.json) | Plants passed on retest. Stair and paving placement returned twice. One longer approach missed timing. |
| [Wall climbers](PLANTS-OVERNIGHT.html#door-narrow) | [![Before, Wall climbers](../visual-review/bot1222/wall-edge-old-0-1.jpg)](../visual-review/bot1222/wall-edge-old-0-1.jpg) | [![After, Wall climbers](../visual-review/bot1222/wall-edge-new-0-1.jpg)](../visual-review/bot1222/wall-edge-new-0-1.jpg) | [32.4 fps · 66.7 ms](../visual-review/bot1222/wall-door-after-0.json) | [51.7 fps · 50.0 ms](../visual-review/bot1222/door-far-new-1.json) | Five models, clearance, colour and timing passed on retest. Root placement and shadow changes remain open after two returns. |
| [Lane arbours](PLANTS-OVERNIGHT.html#roof-grape) | [![Before, Lane arbours](../visual-review/bot1222/arbours-control-0-2.jpg)](../visual-review/bot1222/arbours-control-0-2.jpg) | [![After, Lane arbours](../visual-review/bot1222/arbours-revised-0-2.jpg)](../visual-review/bot1222/arbours-revised-0-2.jpg) | [**25.2 fps · 83.4 ms**](../visual-review/bot1222/arbours-revised-0.json) | [31.0 fps · 50.1 ms](../visual-review/bot1222/arbours-revised-1.json) | All 24 forms passed. Timing and existing posts, rooting and water access remain open after two returns. |
| [Vineyard leaves](PLANTS-OVERNIGHT.html#wine-leaf) | [![Before, Vineyard leaves](../visual-review/bot1222/mask-final-0-12.jpg)](../visual-review/bot1222/mask-final-0-12.jpg) | [![After, Vineyard leaves](../visual-review/bot1222/mask-final-0-13.jpg)](../visual-review/bot1222/mask-final-0-13.jpg) | [**23.2 fps · 66.7 ms**](../visual-review/bot1222/mask-final-0.json) | [**11.8 fps · 266.7 ms**](../visual-review/bot1222/mask-final-1.json) | Grape leaves passed. Every approach to the east wall missed 30 fps. The first arrival at the Nikias porch still stalls after two reviews. |

<!-- END FIELD INDEX -->

## Plane trees and figs

[Before study](../visual-review/bot1222/plane-before.jpg) · [After study](../visual-review/bot1222/plane-after.jpg) · [Agora before](../visual-review/bot1222/plane-before-0-0.jpg) · [Agora after](../visual-review/bot1222/plane-after-0-0.jpg) · [Market before](../visual-review/bot1222/plane-before-0-1.jpg) · [Market after](../visual-review/bot1222/plane-after-0-1.jpg)

The [National Garden plane](https://green-athens.gr/en/platanus-orientalis/) bears summer foliage and fruit. The [canopy photograph](https://www.nextdeal.gr/epikairotita/politismos/134213/ilias-provopoylos-mathainoyme-gia-ta-platania) shows light breaking through a spreading crown. See [ancient evidence](../URBAN_FLORA.md) and [proxy audit](plant-holds79.md). The two imported scans retain their original branch shapes and generic leaves. Adjusted the material tints, cutouts and transmitted light to reveal shaded foliage and differentiate the two canopies. The study sheet loads untinted raw scans. Only the city pair shows that treatment. The Agora trunk still shows a narrow transverse crack visible against sky. Mesh and attachment repairs require the tree owner.

The [National Garden fig](https://green-athens.gr/en/ficus-carica/) gives July–August fruiting. Compare [August fruit in Attica](https://commons.wikimedia.org/wiki/File:Ficus_carica_fruits_-_ώριμα_σύκα.jpg) and [Aristophanes, Birds](https://www.gutenberg.org/files/3013/3013-h/3013-h.htm). The new fig study branches low with grey wood, successive forks, cupped lobed leaves and green and purple fruit at nodes. Near and distant crowns share a seeded skeleton. Use figTree(seed, far) only on a confirmed garden site with adequate space and water. No substitution in mixed plane batches. The city register retains Proxy pending placement and review.

**First return and correction.** botany-reader22 identified one inverted triangle on every near leaf and the persistent trunk seam. Moved the concave edge to keep the fan oriented, closed the limb ends and used a reduced lobed outline on distant shoots. [Final sheet](../visual-review/bot1222/plane-final.jpg) · [Larger fig comparison](../visual-review/bot1222/fig-final-detail.jpg). Now 29,660 and 3,640 triangles. 43 tests passed including street-flora, athens-bible and plant-overnight, with 800 sampled leaf orientations. Scans 7295889c, species 170f95dc, library d171045c, civic-plants ff561bcf. The fig study has no runtime instances.

## Measurement key

Chrome Metal on the shared host at 1440 × 810, device scale 1. The WebGL renderer can lower its internal resolution while the camera moves. The original walks left this enabled. Stationary views use the full buffer. The loosestrife turning retest records the scale during every measured interval with dynamic resolution disabled. No claim of exclusive GPU access. Each log includes camera coordinates, runtime hour, start and end positions, raw frame intervals and resource or console errors. Settling after a camera change is listed separately. The standard walks hold W then S for at least 3.6 s each, without recording video or taking stills during timing. Some alternating controls use shorter intervals. The photo viewer gives the measured displacement, frame rate, 95th percentile and peak for each leg. FPS ranges span the moving legs. Maximum times include the slowest frame in the respective sample. Other workers may change city files between visits. A faster run alone cannot establish a gain.

| Walk and mode | FPS | Worst moving ms | Worst settling ms |
|---|---:|---:|---:|
| [Agora before, architecture](../visual-review/bot1222/plane-before-0.json) | 52.8–58.1 | 49.9 | **249.9** |
| [Agora after, architecture](../visual-review/bot1222/plane-after-0.json) | 60 | 16.8 | 33.4 |
| [Agora before, inhabited, backed-up modules replayed](../visual-review/bot1222/plane-before-1.json) | 54–56.7 | 66.6 | 50 |
| [Agora after, inhabited](../visual-review/bot1222/plane-inhabited-1.json) | 51.2–52.8 | 33.5 | 33.5 |

**Independent retest, trees.** botany-reader22 accepted the corrected fig as a library study after checking 102,000 leaf faces on four seeds. Plane field approval remains on hold after two reviews. The layout owner needs to address the trunk gap and allocate fig sites before anyone can verify living fig roots or the distance switch on foot.

## Kitchen gardens

[Five crops before](../visual-review/bot1222/crops-before.jpg) · [Five after](../visual-review/bot1222/crops-after.jpg) · [Larger forms](../visual-review/bot1222/crops-after-detail.jpg)

[Theophrastus VII.1, Hort p. 59](https://upload.wikimedia.org/wikipedia/commons/b/b2/Enquiry_into_plants_%28Volume_2%29.pdf#page=75) places sowing of cabbage and lettuce in Metageitnion. This later text suggests a range of juvenile stages in late August. It cannot date an individual bed in 406 BCE. Young, open brassicas and loose salad rosettes now grow from rooted shafts with curved, folded blades. The leeks have blue-green fans with alternating nested leaves. Compare modern horticultural images of [brassicas](https://blog-fruit-vegetable-ipm.extension.umn.edu/2019/04/spring-is-great-time-for-soil-testing.html), [leaf lettuce](https://plants.ces.ncsu.edu/plants/lactuca-sativa/common-name/leaf-lettuce/) and [leeks](https://extension.umn.edu/garden-and-home/yard-and-garden/gardening-in-minnesota/growing-leeks). These guide the shapes only, with no contemporary Attic photograph of a matched August planting verified.

The old cane climber scattered leaves in empty space. A paired stem now carries each stalk and blade. The broad climbing leaf is a conjectural cucurbit proxy. A [young calabash](https://plants.ces.ncsu.edu/plants/lagenaria-siceraria/) replaces the squash-like fruit on the trailing model. [Janick, Paris and Parrish](https://pmc.ncbi.nlm.nih.gov/articles/PMC2759226/) support long-fruited bottle gourds in Mediterranean antiquity. Species identification and training here are interpretive. No new crop keys or placements. Keep the [water supply check](../GARDEN_DRYNESS.md) open for individual terraces. Species 0c7d8f74, library e3aa7dc8, civic-plants ada74eac.

| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [crops-before architecture](../visual-review/bot1222/crops-before-0.json) | [13 h](../visual-review/bot1222/crops-before-0-0.jpg) · [8 h](../visual-review/bot1222/crops-before-0-1.jpg) | 39.9–60 | 33.5 | 50.1 | 5.9 | 0 |
| [crops-before inhabited](../visual-review/bot1222/crops-before-1.json) | [13 h](../visual-review/bot1222/crops-before-1-0.jpg) · [8 h](../visual-review/bot1222/crops-before-1-1.jpg) | 38.5–60 | 50.1 | 33.5 | 5.9 | 0 |
| [crops-after architecture](../visual-review/bot1222/crops-after-0.json) | [13 h](../visual-review/bot1222/crops-after-0-0.jpg) · [8 h](../visual-review/bot1222/crops-after-0-1.jpg) | 40.7–60 | 33.5 | 33.4 | 5.9 | 0 |
| [crops-after inhabited](../visual-review/bot1222/crops-after-1.json) | [13 h](../visual-review/bot1222/crops-after-1-0.jpg) · [8 h](../visual-review/bot1222/crops-after-1-1.jpg) | 37.7–60 | 33.5 | 66.6 | 5.9 | 0 |


**Independent return.** The first 49 tests passed. botany-reader22 then measured 22 of 162 climber stems missing the tapered bed by up to 1.6 mm. The initial test checked the model origin. A new test raycasts the actual cross-section. Lowering the stem bases 14 mm and tightening the last node range left the stem tops at 1.55 m. The critic verified at least 10.7 mm burial at all 162 centres. Adjusted light across the lobes without an extra draw. This intermediate revision 8ca8c7c6 missed the frame target. Other Chrome captures were running on the host, so attribution is unresolved.

| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [crops-fixed architecture](../visual-review/bot1222/crops-fixed-0.json) | [13 h](../visual-review/bot1222/crops-fixed-0-0.jpg) · [8 h](../visual-review/bot1222/crops-fixed-0-1.jpg) | 29.9–59.7 | 150.1 | 849.9 | 5.9 | 0 |
| [crops-fixed inhabited](../visual-review/bot1222/crops-fixed-1.json) | [13 h](../visual-review/bot1222/crops-fixed-1-0.jpg) · [8 h](../visual-review/bot1222/crops-fixed-1-1.jpg) | 35.5–60 | 33.5 | 116.7 | 5.9 | 0 |


**Corrected crop run.** The reviewer also found fruit riding 9–26 mm above the rounded soil. Lowering the fruit neck by 26 mm puts the lowest rib into the soil in 24 raycast cases. [Final study](../visual-review/bot1222/crops-final.jpg) · [Detail](../visual-review/bot1222/crops-final-detail.jpg) · [50 passing tests and hashes](../visual-review/bot1222/crops-final-checks.txt). The Limnai route includes the climber and leek rows near the walker and the brassicas across the wall. Individual salad and fruit contact checks use the bed model.

| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [crops-final architecture](../visual-review/bot1222/crops-final-0.json) | [13 h](../visual-review/bot1222/crops-final-0-0.jpg) · [8 h](../visual-review/bot1222/crops-final-0-1.jpg) | 42.3–60 | 33.4 | 33.4 | 5.9 | 0 |
| [crops-final inhabited](../visual-review/bot1222/crops-final-1.json) | [13 h](../visual-review/bot1222/crops-final-1-0.jpg) · [8 h](../visual-review/bot1222/crops-final-1-1.jpg) | 41.2–60 | 33.5 | 33.4 | 5.9 | 0 |


**Verdict.** botany-reader22 accepted the crop forms and Limnai field retest on 874b5b7c. Independent checks of 20 model templates found all 162 climber roots and 42 young gourds touching earth. Fruit burial ranged from 0.17 to 17.06 mm. Individual fruit close-ups on every terrace and the watering routes remain open.

## Courtyard herbs and grass

[Summer field register, rows 9 and 13](verdure77-plants.md) distinguishes sheltered growth from summer straw. [Greek mallow leaves](https://commons.wikimedia.org/wiki/File:Μολόχα_Malva_sylvestris_leaves.jpg) and the [Syros account](https://discover.apanomeria.org/points/malva-sylvestris/) show palmate blades and pink bloom. [Greek Flora](https://www.greekflora.gr/el/flowers/0356/Malva-sylvestris) also records disturbed edges. The flowers here presuppose occasional water, which has not been demonstrated for these lanes. The [Greek sage photographs](https://wildflowersofskopelos.org.uk/Pink/Pages/Salvia_fruticosa.html) and [Lesvos description](https://visitagiasos.gr/our-projects/agiasos-lesvos-food-festival/greek-sage-herb/) inform a silvery, opposite-leaved shrub. Compare [wild oat spikelets](https://commons.wikimedia.org/wiki/File:Animated_Oat_Avena_sterilis_spikelets.jpg). Dried heads, mixed straw and surviving green at sheltered roots are a seasonal interpretation. These references show form and habitat. No exact August 406 population or watering regime is known.


[Original study](../visual-review/bot1222/yards-before.jpg) · [Original close views](../visual-review/bot1222/yards-before-detail.jpg) · [First pass](../visual-review/bot1222/yards-after-detail.jpg) · [Revised study](../visual-review/bot1222/yards-final.jpg) · [Revised close views](../visual-review/bot1222/yards-final-detail.jpg)

Mallow now uses one shared palmate blade, smaller upper leaves and attached cups with dark throats. Sage has opposing pairs and a few spent spikes. A separate conjectural register entry distinguishes it from thyme. The yard clump reuses the Blender oat ribbons. The original oat panicles missed the bent stems by up to 14.88 mm. Seed arms now share cross sections with the stem, including in the wind shader. Reoriented faces on the baked grass and both herbs to keep the lit side facing out. Grass uses 214 triangles, sage and mallow 218 each, with template heights within 0.1 mm of the originals above ground. No added draw or texture.

The [first city load](../visual-review/bot1222/yards-before-0.json) stopped at a geometry merge on the Parthenon. The [first revised load](../visual-review/bot1222/yards-after-0.json) hit a missing borderLift export on the Acropolis. Both recovered during work by other owners. A basin and an outside wall obscured two exploratory views. The replacement route checks a sunlit mallow at 09, a shaded sage at 17:45, the lane from 5.5 m at 13 and the opposite north-house court corner at noon. [Initial house checks](../visual-review/bot1222/yards-base-0.json) · [Populated repeat](../visual-review/bot1222/yards-base-1.json).

First iteration passed 101 tests. Lowered one final leaf pair after the height check caught 15 mm of excess. The revised build passed the margin and model checks. Two shared suites then failed. [Control evidence](../visual-review/bot1222/yards-issues.txt) reproduces both failures with the old plant modules. A rock caper intrudes 0.49 m into the Panathenaic Way clearance and a civic test imports the retired summit paving predicate. Reported to the respective owners.

| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [yards-lane architecture](../visual-review/bot1222/yards-lane-0.json) | [9 h](../visual-review/bot1222/yards-lane-0-0.jpg) · [17.75 h](../visual-review/bot1222/yards-lane-0-1.jpg) · [13 h](../visual-review/bot1222/yards-lane-0-2.jpg) · [12 h](../visual-review/bot1222/yards-lane-0-3.jpg) | 59.2–60 | 33.4 | 33.4 | 1.6 | 0 |
| [yards-lane inhabited](../visual-review/bot1222/yards-lane-1.json) | [9 h](../visual-review/bot1222/yards-lane-1-0.jpg) · [17.75 h](../visual-review/bot1222/yards-lane-1-1.jpg) · [13 h](../visual-review/bot1222/yards-lane-1-2.jpg) · [12 h](../visual-review/bot1222/yards-lane-1-3.jpg) | 58.1–60 | 133.4 | 33.3 | 1.6 | 0 |
| [yards-final architecture](../visual-review/bot1222/yards-final-0.json) | [9 h](../visual-review/bot1222/yards-final-0-0.jpg) · [17.75 h](../visual-review/bot1222/yards-final-0-1.jpg) · [13 h](../visual-review/bot1222/yards-final-0-2.jpg) · [12 h](../visual-review/bot1222/yards-final-0-3.jpg) | 60–60 | 16.8 | 16.8 | 1.6 | 0 |
| [yards-final inhabited](../visual-review/bot1222/yards-final-1.json) | [9 h](../visual-review/bot1222/yards-final-1-0.jpg) · [17.75 h](../visual-review/bot1222/yards-final-1-1.jpg) · [13 h](../visual-review/bot1222/yards-final-1-2.jpg) · [12 h](../visual-review/bot1222/yards-final-1-3.jpg) | 8.7–60 | 2099.9 | 2033.2 | 1.8 | 0 |

[Tests and hashes](../visual-review/bot1222/yards-final-checks.txt) · [Lane approach](../visual-review/bot1222/yards-final-0-2-motion-2.jpg) · [Passing the corner](../visual-review/bot1222/yards-final-0-2-motion-5.jpg). The first inhabited run failed the timing test. Up to six Chrome processes were active together, and the camera in the third view moved only 5.95 m forward during that interval. Treat that sample as a failure under load. The 133 ms pause in the inhabited baseline also exceeds the limit.

**Independent review.** botany-reader22 accepted the clump geometry and four architecture views. The reviewer checked all 54 sage leaves, 27 mallow petioles, three flower centres and eight oat branches. Fourteen focused tests passed independently. The populated timing remains open. No claim about the 55 m visibility switch or water at every site. [Template builds](../visual-review/bot1222/yards-build.json) measured each form 50 times. The slowest 95th percentile among the three yard templates was 0.44 ms.

The repeat had a long interval on the forward leg of the inhabited lane, at about the same point as the old models. These logged intervals do not identify the cause.

| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [yards-repeat inhabited](../visual-review/bot1222/yards-repeat-1.json) | [9 h](../visual-review/bot1222/yards-repeat-1-0.jpg) · [17.75 h](../visual-review/bot1222/yards-repeat-1-1.jpg) · [13 h](../visual-review/bot1222/yards-repeat-1-2.jpg) · [12 h](../visual-review/bot1222/yards-repeat-1-3.jpg) | 54.8–60 | 250 | 33.2 | 1.6 | 0 |


| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [yards-profile inhabited](../visual-review/bot1222/yards-profile-1.json) | [9 h](../visual-review/bot1222/yards-profile-1-0.jpg) · [17.75 h](../visual-review/bot1222/yards-profile-1-1.jpg) · [13 h](../visual-review/bot1222/yards-profile-1-2.jpg) · [12 h](../visual-review/bot1222/yards-profile-1-3.jpg) · [13 h](../visual-review/bot1222/yards-profile-1-4.jpg) | 46.5–60 | 50 | 16.8 | 1.7 | 0 |

**Timing retest passed for this walk.** The critic reviewed 2,079 moving intervals on ten populated legs, including two 8.56 m approaches. The 95th percentile was 16.8 ms overall, 33.4 ms on the slowest leg. On the fifth view the longest render call was 49.4 ms, with no streamer update above 25 ms. This does not clear the earlier unexplained pauses. The civic test now uses the revised summit function. The rerun passed 100 of 102 tests, with the caper clearance failing a subtest and its parent.

## Pomegranate and oleander

[Before](../visual-review/bot1222/shrub-before.jpg) · [Larger originals](../visual-review/bot1222/shrub-before-detail.jpg) · [First branching study](../visual-review/bot1222/shrub-trial-detail.jpg) · [Fuller crowns](../visual-review/bot1222/shrub-after-detail.jpg)

[Valamoti on pomegranates](https://portal.greekfarms.gov.gr/en/pomegranates/) traces the fruit in the Aegean before the classical period. Compare modern Athens [May flowers](https://commons.wikimedia.org/wiki/File%3APomegranate_Flower_%28Punica_Granatum%29_in_Athens_on_May_10%2C_2023.jpg) and [fruit on 6 August](https://commons.wikimedia.org/wiki/File%3APomegranate_fruit_%28Punica_granatum%29_in_Athens_on_August_6%2C_2023.jpg) with the [botanical description](https://plants.ces.ncsu.edu/plants/punica-granatum/). A few scarlet flowers among the turning fruit are conjectural. [The summer register, row 25](verdure77-plants.md) favours courts. Distribution in squares follows the artistic direction in [D20](DECISIONS.md).

The [July oleander photograph in Athens](https://commons.wikimedia.org/wiki/File%3APink_Oleander_%28Nerium_Oleander%29_in_Athens_on_July_3%2C_2023.jpg) and [description of Nerium oleander](https://plants.ces.ncsu.edu/plants/nerium-oleander/) inform the narrow whorled leaves and pink and white flower clusters. These references do not establish a variety, colour ratio, water supply or bloom density in August 406 BCE. The diocharous-1-b451 well square has both species growing through solid paving, one aligned with the path. The layout owner has the coordinates. The Limnai orchard gives a second view against soil.

The old models placed blades, flowers and fruit at offsets from their stems. In the four original variants, a geometric contact check found 8,234 of 9,568 pomegranate faces and 18,252 of 22,616 oleander faces with no connection to the ground. The check joins triangles across common vertices, intersecting edges and contact within a micrometre. An unintended overlap could also count, so the mesh inspection still matters.

[After study](../visual-review/bot1222/shrub-index.jpg) · [Larger models](../visual-review/bot1222/shrub-index-detail.jpg) · [Square before](../visual-review/bot1222/shrub-before-0-2.jpg) · [Square after](../visual-review/bot1222/shrub-index-0-2.jpg) · [White oleander before](../visual-review/bot1222/shrub-before-0-3.jpg) · [White oleander after](../visual-review/bot1222/shrub-index-0-3.jpg)

Bent woody stems now support short lateral shoots. Pomegranates have opposite leaves and fruits that range from green through red with pointed calyces. Oleanders carry narrow leaves in whorls of three, with pink or white flowers clustered at the tips. All eight near and eight distant variants pass the contact and facing tests. Maximum height, radius and root depth match the originals within a millimetre. The new distant forms use 5,331 and roughly 4,300 triangles. Public places still draw the full shrubs out to 95 m. The layout owner has the request to use the lighter versions.

[Original geometry and first revision](../visual-review/bot1222/shrub-geometry.json) · [Indexed models, build costs and comparison hashes](../visual-review/bot1222/shrub-index-models.json). The unindexed revision labelled shrub-final reached just 26.3 fps on a return walk at Limnai. Here 19 garden shrubs fall within 95 m, compared with six by the well. Storing shared vertices once reduced the eight near templates from 11,466,360 to 6,567,228 bytes. Expanded positions, normals and colours match exactly. These numbers compare two revisions of the fuller models. The sparse originals were cheaper.

**Tests** · 108 passed out of 111 including every shrub geometry check. The Propylaia approach assertion also failed with the old models. The tree suite reports the caper on the Panathenaic Way and counts its parent as failing too. These are layout handoffs. No test thresholds changed.

| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [shrub-before architecture](../visual-review/bot1222/shrub-before-0.json) | [9.5 h](../visual-review/bot1222/shrub-before-0-0.jpg) · [13 h](../visual-review/bot1222/shrub-before-0-1.jpg) · [16.75 h](../visual-review/bot1222/shrub-before-0-2.jpg) · [8.1 h](../visual-review/bot1222/shrub-before-0-3.jpg) · [14 h](../visual-review/bot1222/shrub-before-0-4.jpg) | 42–60 | 50 | 66.7 | 4.1 | 0 |
| [shrub-before inhabited](../visual-review/bot1222/shrub-before-1.json) | [9.5 h](../visual-review/bot1222/shrub-before-1-0.jpg) · [13 h](../visual-review/bot1222/shrub-before-1-1.jpg) · [16.75 h](../visual-review/bot1222/shrub-before-1-2.jpg) · [8.1 h](../visual-review/bot1222/shrub-before-1-3.jpg) · [14 h](../visual-review/bot1222/shrub-before-1-4.jpg) | 33–60 | 66.7 | 83.4 | 4.1 | 0 |
| [shrub-after architecture](../visual-review/bot1222/shrub-after-0.json) | [9.5 h](../visual-review/bot1222/shrub-after-0-0.jpg) · [13 h](../visual-review/bot1222/shrub-after-0-1.jpg) · [16.75 h](../visual-review/bot1222/shrub-after-0-2.jpg) · [8.1 h](../visual-review/bot1222/shrub-after-0-3.jpg) · [14 h](../visual-review/bot1222/shrub-after-0-4.jpg) | 32.4–60 | 66.6 | 83.3 | 4.1 | 0 |
| [shrub-after inhabited](../visual-review/bot1222/shrub-after-1.json) | [9.5 h](../visual-review/bot1222/shrub-after-1-0.jpg) · [13 h](../visual-review/bot1222/shrub-after-1-1.jpg) · [16.75 h](../visual-review/bot1222/shrub-after-1-2.jpg) · [8.1 h](../visual-review/bot1222/shrub-after-1-3.jpg) · [14 h](../visual-review/bot1222/shrub-after-1-4.jpg) | 34.1–60 | 66.6 | 83.3 | 4.1 | 0 |
| [shrub-final architecture](../visual-review/bot1222/shrub-final-0.json) | [9.5 h](../visual-review/bot1222/shrub-final-0-0.jpg) · [13 h](../visual-review/bot1222/shrub-final-0-1.jpg) · [16.75 h](../visual-review/bot1222/shrub-final-0-2.jpg) · [8.1 h](../visual-review/bot1222/shrub-final-0-3.jpg) · [14 h](../visual-review/bot1222/shrub-final-0-4.jpg) | 28.1–53.3 | 66.6 | 83.4 | 4.2 | 0 |
| [shrub-final inhabited](../visual-review/bot1222/shrub-final-1.json) | [9.5 h](../visual-review/bot1222/shrub-final-1-0.jpg) · [13 h](../visual-review/bot1222/shrub-final-1-1.jpg) · [16.75 h](../visual-review/bot1222/shrub-final-1-2.jpg) · [8.1 h](../visual-review/bot1222/shrub-final-1-3.jpg) · [14 h](../visual-review/bot1222/shrub-final-1-4.jpg) | 26.3–60 | 83.3 | 83.4 | 4.2 | 0 |


| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [shrub-index architecture](../visual-review/bot1222/shrub-index-0.json) | [9.5 h](../visual-review/bot1222/shrub-index-0-0.jpg) · [13 h](../visual-review/bot1222/shrub-index-0-1.jpg) · [16.75 h](../visual-review/bot1222/shrub-index-0-2.jpg) · [8.1 h](../visual-review/bot1222/shrub-index-0-3.jpg) · [14 h](../visual-review/bot1222/shrub-index-0-4.jpg) | 38.4–60 | 83.4 | 116.6 | 4.1 | 0 |
| [shrub-index inhabited](../visual-review/bot1222/shrub-index-1.json) | [9.5 h](../visual-review/bot1222/shrub-index-1-0.jpg) · [13 h](../visual-review/bot1222/shrub-index-1-1.jpg) · [16.75 h](../visual-review/bot1222/shrub-index-1-2.jpg) · [8.1 h](../visual-review/bot1222/shrub-index-1-3.jpg) · [14 h](../visual-review/bot1222/shrub-index-1-4.jpg) | 29.3–60 | 116.7 | 66.6 | 4.1 | 0 |


[Indexed tests and SHA-256 values](../visual-review/bot1222/shrub-index-checks.txt). The indexed inhabited retest still missed two limits. The white oleander return averaged 29.31 fps. The pomegranate return had a 116.7 ms frame.

[First alternating trial](../visual-review/bot1222/shrub-ab-1.json). The initial switch caught zero loaded shrubs. That incomplete trial is logged but excluded from the model comparison. Alternating the two geometries in the same inhabited scene gave 39.85 fps over six original legs and 40.00 over eight revised legs. Other Chrome processes were active, and the sample sizes differ. The camera, material and palette were held constant within each comparison. The sixth pose value selects original geometry (0) or revised geometry (1). Reported rates combine total frames and elapsed times. These results do not establish a speed gain.

[Balanced Limnai comparison](../visual-review/bot1222/shrub-paired-1.json). One original control gained a new mesh while moving. Excluding it and its counterpart, the matched trials 2/3, 4/5 and 7/6 gave 50.79 fps for revised shrubs and 43.00 for the original, over six legs each. Revised minimum 41.20 fps, maximum frame 100 ms. An original return included a 233.3 ms frame and a 229.9 ms render call. With only the two pairs that maintained a stable count the rates were 50.47 and 40.90. These shared-host timings clear the sampled retest only.

**First independent review** · botany-reader22 passed the library models and populated timing retest. They verified 32,112 leaf attachments, 876 flower centres and 120 fruit contacts within 0.3 μm. Independent scaling of near and far crowns shifted corresponding shoot tips by up to 40.64 mm. The separate city verdict is return for soil, water, approaches and distance review. The critic flagged three Limnai gate approaches in blocks b107 and b101. All three coordinates are on the board.

**Gate inspection** · [Measurements and endpoints](../visual-review/bot1222/shrub-access.json) · [Pomegranate at b107](PLANTS-OVERNIGHT.html#b107) · [Oleander at b101](PLANTS-OVERNIGHT.html#b101) · [Walking into the leaves](../visual-review/bot1222/shrub-gate-0-4-motion-3.jpg).

Approaches in the photographs start 5.5 m from the middle of each closed gate. Using the same ground triangles, tilt and yaw as public places, the nearest crown vertices are 1.5, 1.7 and 0.2 cm from the centre lines of the three approaches. All are within a walker's 84 cm width and 1.72 m height. Both original and revised crowns reach into all three approaches. No measured point crosses the final 52 cm before the threshold. The closed gates stop the walker. This tests the approach, without claiming admission to the yards. Ask the layout owner for soil pockets and clearance through the entire approach, including tree trunks.

The last three views in each gate log correspond to the three axes above. The first two check the surrounding orchard. The second architecture camera was displaced from its target, so it is excluded from visual matching.

| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [shrub-gate-before architecture](../visual-review/bot1222/shrub-gate-before-0.json) | [8.1 h](../visual-review/bot1222/shrub-gate-before-0-0.jpg) · [14 h](../visual-review/bot1222/shrub-gate-before-0-1.jpg) · [14 h](../visual-review/bot1222/shrub-gate-before-0-2.jpg) · [10 h](../visual-review/bot1222/shrub-gate-before-0-3.jpg) · [16.1 h](../visual-review/bot1222/shrub-gate-before-0-4.jpg) | 27.4–60 | 133.4 | 66.7 | 4.1 | 0 |
| [shrub-gate architecture](../visual-review/bot1222/shrub-gate-0.json) | [8.1 h](../visual-review/bot1222/shrub-gate-0-0.jpg) · [14 h](../visual-review/bot1222/shrub-gate-0-1.jpg) · [14 h](../visual-review/bot1222/shrub-gate-0-2.jpg) · [10 h](../visual-review/bot1222/shrub-gate-0-3.jpg) · [16.1 h](../visual-review/bot1222/shrub-gate-0-4.jpg) | 33.2–60 | 83.2 | 66.7 | 2.6 | 0 |
| [shrub-gate inhabited](../visual-review/bot1222/shrub-gate-1.json) | [8.1 h](../visual-review/bot1222/shrub-gate-1-0.jpg) · [14 h](../visual-review/bot1222/shrub-gate-1-1.jpg) · [14 h](../visual-review/bot1222/shrub-gate-1-2.jpg) · [10 h](../visual-review/bot1222/shrub-gate-1-3.jpg) · [16.1 h](../visual-review/bot1222/shrub-gate-1-4.jpg) | 32.6–60 | 100 | 100 | 4.1 | 0 |


**Correction after review** · [New distant silhouettes](../visual-review/bot1222/shrub-edges-detail.jpg) · [Study sheet](../visual-review/bot1222/shrub-edges.jpg) · [Model measurements](../visual-review/bot1222/shrub-edges-models.json) · [Tests and SHA-256 values](../visual-review/bot1222/shrub-edges-checks.txt). The reduced models keep the two outermost shoots in full and use the near model's scale. All retained stem bases match exactly. The lightweight examples have 5,440 and 4,444 triangles. The eight near models remain byte-identical in expanded position, normal and colour attributes to the models in the walks. The upper 95th percentile build times of the two distant examples are under 4.3 ms here. The repeated tests gave 108 of 111 again with the same two layout findings. All walkers stopped 66 cm from the gate plane. At the third gate the tree shifts the last position 29 cm off axis toward the oleander. The branch-filled frame was taken 1.85 m from the door.

**Final shrub review** · The independent critic confirmed exact alignment of 25,152 corners on 1,572 retained shoots and contact for all 32,248 leaf bases, 887 flowers and 120 fruits. The three gate walks passed the motion limits at 33.18–60 fps and up to 50.1 ms in architecture mode, 38.99–57.79 fps and up to 33.5 ms inhabited. City placement returned a second time. The paving, gate approaches and in-city distance change require the layout owner. The existing near models now draw the whole active range.

## Dry scrub and thyme

[Before study](../visual-review/bot1222/scrub-before.jpg) · [Larger originals](../visual-review/bot1222/scrub-before-detail.jpg)

The [Attic landscape at Rhamnous, figure 44](https://agathe.gr/file?field=PDF&id=Agora%3APublication%3AAgora+Picture+Book+8&path=%2FAgora%2FPDFs%2FPicture+Books%2FAgora+Picture+Book+8.pdf#page=32) shows how low scrub fills the hills in uneven patches. Compare the pale leaves of [Phlomis fruticosa in the Olympic Botanical Garden](https://olympiabotanicalgarden.ilia-olympia.org/index.php/phlomis-fruticosa-l/) and its [summer foliage](https://brill.com/downloadpdf/journals/iawa/25/1/article-p71_2.pdf#page=2). These are references for dry shrubland. Neither open pasture nor stubble received an exact species assignment. The maquis scan is a separate asset.

[Theophrastus, Enquiry into Plants 6.7](https://topostext.org/work/242#6.7.1) reports wild thyme being brought from Hymettus to Athens. This is later testimony. Neither a planting map nor an exact modern identification follows from it. See also [Hort's translation and Greek text, printed pages 44–45](https://upload.wikimedia.org/wikipedia/commons/b/b2/Enquiry_into_plants_%28Volume_2%29.pdf). The model follows the [cushion shape and terminal heads of Thymbra capitata](https://mucbo.org/en/thymbra-capitata-l-cav/). [A 9 August photograph in Crete](https://commons.wikimedia.org/wiki/File:Thymbra_capitata_kz03.jpg) shows scattered violet tips on a dense plant amid dry grass. [Skopelos in August](https://wildflowersofskopelos.org.uk/Purple_mauve/Pages/Thymbra_capitata.html) is described as much greyer after flowering. No dated late August Attica close-up was located. The few remaining pink tips on the mixed thyme and savory model are conjectural.

Before work, 77 of 234 field triangles and 29 of 189 pasture triangles faced against their normals. Just 15 of 58 thyme clusters had stems. All 522 vertices making up the 174 old blades lacked a shared mesh path to a buried point. Some touched wood geometrically. I checked shared indices because wind and foot pressure can pull separately modelled pieces apart.

[Original pair including pasture](../visual-review/bot1222/scrub-original-detail.jpg) · [Revised pair](../visual-review/bot1222/scrub-final-detail.jpg) · [Study sheet](../visual-review/bot1222/scrub-final.jpg) · [Geometry, soil and colour checks](../visual-review/bot1222/scrub-geometry.json) · [Original catalogue](BOTANICAL-LIBRARY.md) · [August field register, row 18](verdure77-plants.md)

The field plant now forks low into bent sprays. Pasture plants keep their seeded groups of straw and green, with the brightest husks toned down to stay in range. I traced the old pasture shape directly from the previous city batch for the comparison. It had no study entry of its own. Both forms now use a generated 128 × 256 cutout with a separate pattern in each half. No new ground texture slot. The white corner keeps all cut stubble opaque. The upper right maquis scan is unchanged. The low thyme has twenty woody stems, each supporting three shoots with short opposite leaves, grey spent heads and occasional colour.

| Model | Triangles before → after | Above soil | Radius | Median build after | 95th percentile |
|---|---:|---:|---:|---:|---:|
| Field scrub | 234 → 247 | 73.0 cm | 36.4 cm | 0.15 ms | 0.33 ms |
| Pasture scrub | 189 → 198 | 102.5 cm | 52.7 cm | 0.18 ms | 0.22 ms |
| Thyme | 234 → 894 | 18.3 cm | 23.8 cm | 0.39 ms | 0.56 ms |

All three retained their height, spread and planting origin. Each face now agrees with its normals. Each leaf shares a path through the mesh to a buried base. The initial mask lost the entire spray at the smallest mip level. Extending a low-opacity margin outside the leaf triangles raised the average alpha there from 0.244 to 0.384. Both patterns now stay connected in the simulated downsampling test. Initial generation took 5.12 ms on the final run. Subsequent textures reuse the pixel array.

The first pasture version exposed part of the root in 16 of 446 samples between 74 and 88 m, as the engine scales only the height on the way out. After bringing all stems to a common buried centre, the same samples stayed seated. All 85 field, 1,264 nearer pasture and 931 summit samples stayed below ground as well. Samples can include repeated views of the same plant. The latest suite passed 69 of 71 checks. Both failure lines trace to the caper in the Panathenaic Way and its parent test. All five new dry scrub checks passed.

**Scale caution** · [Figure 3 and species description](https://dergipark.org.tr/en/download/article-file/806692#page=7) give 4–10 mm leaves for *T. capitata*. [Thyme-leaved savory comparison](https://encyclopaedia.alpinegardensociety.net/plants/Satureja/thymbra) gives 9–14 mm for *S. thymbra*. The game's 3–7 cm facets represent groups of leaves viewed from the path. The study is a proxy for a mixed patch. See also the [Hymettus photographic record](https://mthymettosgreece.com/portfolio/thymbra-capitata-2/), the [rocky habitat and Amorgos photographs dated 3 August](https://www.greekflora.gr/el/flowers/2948/Thymbra-capitata), and [Kew's native range for savory](https://powo.science.kew.org/taxon/457833-1). These modern records cannot determine the ancient species mix.

[SHA-256 values and tests](../visual-review/bot1222/scrub-final-checks.txt) · [Stubble](PLANTS-OVERNIGHT.html#stubble) · [Pasture](PLANTS-OVERNIGHT.html#pasture) · [Long view](PLANTS-OVERNIGHT.html#pasture-far) · [Thyme in the sun](PLANTS-OVERNIGHT.html#thyme) · [Shade below the steps](PLANTS-OVERNIGHT.html#thyme-shadow)

The seven views run from field scrub in full sun and early light to open pasture, the roadside, the summit, the rocky slope and the steps. The first revision is called scrub-after. The mask, buried root and colour correction are in scrub-final.

| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [scrub-before architecture](../visual-review/bot1222/scrub-before-0.json) | [13.5 h](../visual-review/bot1222/scrub-before-0-0.jpg) · [7.3 h](../visual-review/bot1222/scrub-before-0-1.jpg) · [15.8 h](../visual-review/bot1222/scrub-before-0-2.jpg) · [17.65 h](../visual-review/bot1222/scrub-before-0-3.jpg) · [11.5 h](../visual-review/bot1222/scrub-before-0-4.jpg) · [17.65 h](../visual-review/bot1222/scrub-before-0-5.jpg) · [8.5 h](../visual-review/bot1222/scrub-before-0-6.jpg) | 48.1–60 | 33.4 | 16.8 | 11.2 | 0 |
| [scrub-before inhabited](../visual-review/bot1222/scrub-before-1.json) | [13.5 h](../visual-review/bot1222/scrub-before-1-0.jpg) · [7.3 h](../visual-review/bot1222/scrub-before-1-1.jpg) · [15.8 h](../visual-review/bot1222/scrub-before-1-2.jpg) · [17.65 h](../visual-review/bot1222/scrub-before-1-3.jpg) · [11.5 h](../visual-review/bot1222/scrub-before-1-4.jpg) · [17.65 h](../visual-review/bot1222/scrub-before-1-5.jpg) · [8.5 h](../visual-review/bot1222/scrub-before-1-6.jpg) | 25.1–60 | 250.1 | 50 | 11.2 | 0 |
| [scrub-after architecture](../visual-review/bot1222/scrub-after-0.json) | [13.5 h](../visual-review/bot1222/scrub-after-0-0.jpg) · [7.3 h](../visual-review/bot1222/scrub-after-0-1.jpg) · [15.8 h](../visual-review/bot1222/scrub-after-0-2.jpg) · [17.65 h](../visual-review/bot1222/scrub-after-0-3.jpg) · [11.5 h](../visual-review/bot1222/scrub-after-0-4.jpg) · [17.65 h](../visual-review/bot1222/scrub-after-0-5.jpg) · [8.5 h](../visual-review/bot1222/scrub-after-0-6.jpg) | 32.2–60 | 233.3 | 66.7 | 11.2 | 0 |
| [scrub-after inhabited](../visual-review/bot1222/scrub-after-1.json) | [13.5 h](../visual-review/bot1222/scrub-after-1-0.jpg) · [7.3 h](../visual-review/bot1222/scrub-after-1-1.jpg) · [15.8 h](../visual-review/bot1222/scrub-after-1-2.jpg) · [17.65 h](../visual-review/bot1222/scrub-after-1-3.jpg) · [11.5 h](../visual-review/bot1222/scrub-after-1-4.jpg) · [17.65 h](../visual-review/bot1222/scrub-after-1-5.jpg) · [8.5 h](../visual-review/bot1222/scrub-after-1-6.jpg) | 13.8–60 | 866.7 | 150 | 7.2 | 0 |
| [scrub-final architecture](../visual-review/bot1222/scrub-final-0.json) | [13.5 h](../visual-review/bot1222/scrub-final-0-0.jpg) · [7.3 h](../visual-review/bot1222/scrub-final-0-1.jpg) · [15.8 h](../visual-review/bot1222/scrub-final-0-2.jpg) · [17.65 h](../visual-review/bot1222/scrub-final-0-3.jpg) · [11.5 h](../visual-review/bot1222/scrub-final-0-4.jpg) · [17.65 h](../visual-review/bot1222/scrub-final-0-5.jpg) · [8.5 h](../visual-review/bot1222/scrub-final-0-6.jpg) | 33.7–60 | 50.1 | 33.4 | 11.2 | 0 |
| [scrub-final inhabited](../visual-review/bot1222/scrub-final-1.json) | [13.5 h](../visual-review/bot1222/scrub-final-1-0.jpg) · [7.3 h](../visual-review/bot1222/scrub-final-1-1.jpg) · [15.8 h](../visual-review/bot1222/scrub-final-1-2.jpg) · [17.65 h](../visual-review/bot1222/scrub-final-1-3.jpg) · [11.5 h](../visual-review/bot1222/scrub-final-1-4.jpg) · [17.65 h](../visual-review/bot1222/scrub-final-1-5.jpg) · [8.5 h](../visual-review/bot1222/scrub-final-1-6.jpg) | 26.3–60 | 200.1 | 116.7 | 11.2 | 0 |


The architecture retest passed. One populated leg still missed both limits. At the steps near (−51.77, 15.1), the longest moving render calls were 168.5 ms originally, 860.3 ms on the first revision, then 205.1 ms on the latest walk. The sites of those three calls are less than 8 cm apart. These logged CPU times include driver waits. Frame intervals and CPU calls may overlap. The first revision also recorded a 1,207.7 ms call outside its measured motion interval near the roadside.

**Inhabited profile** · [Stage timings](../visual-review/bot1222/scrub-profile-1.json). With the engine's profile option, the third approach included a 2,126.1 ms render at (−51.32, 18.55) and 17,076,592 submitted triangles on a shadow refresh. The city draw took 2,123.0 ms. Updating all civic plants took at most 8.4 ms in the sampled slow calls. The 222 thyme instances would contribute 198,468 triangles in a single visible pass. The returned render call includes driver waits and cannot apportion that time to individual objects. On the next approach with fewer Chrome processes the peak render still took 312.3 ms at (−51.76, 15.18).

The first [alternating test](../visual-review/bot1222/thyme-pairs-1.json) did not reach a playable state after 160 seconds, with no measured legs. It is excluded from speed comparisons.

| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [scrub-profile inhabited](../visual-review/bot1222/scrub-profile-1.json) | [7.3 h](../visual-review/bot1222/scrub-profile-1-0.jpg) · [17.65 h](../visual-review/bot1222/scrub-profile-1-1.jpg) · [8.5 h](../visual-review/bot1222/scrub-profile-1-2.jpg) · [8.5 h](../visual-review/bot1222/scrub-profile-1-3.jpg) · [17.65 h](../visual-review/bot1222/scrub-profile-1-4.jpg) · [7.3 h](../visual-review/bot1222/scrub-profile-1-5.jpg) | 10.4–60 | 2133.2 | 166.7 | 5.2 | 0 |


**First independent review** · botany-reader22 passed the geometry, materials, seasonal proxy and architecture walks. They counted 2,040 vertices in 31 rooted components, seven pink terminal points and 19 passing targeted tests. The inhabited timing was returned for a controlled comparison. The reviewer also requested [a step flank check](../visual-review/bot1222/scrub-final-0-6-motion-4.jpg). The placement rule tests 13 cm times the instance size while the template reaches 23.8 cm. This difference warrants measuring the actual clearance.

**Parthenon court steps** · [Wall face in Chrome](../visual-review/bot1222/thyme-wall.png) · [Original triangle check](../visual-review/bot1222/thyme-wall-original.json) · [First revised check](../visual-review/bot1222/thyme-wall-first.json)

At (−50.612, 13.636) the thyme origin is 9.9 cm from the poros side of the stairs. The visible plant has scale 1.232 and a 29.3 cm crown radius. I picked the step meshes from the game camera, transformed their faces and the thyme instances to the same world coordinates and tested triangle edges in both directions. The original had 25 intersecting triangle pairs and the first revision had 89. Their differing mesh density affects the counts. Neither clears the vertical side. The next thyme 39 cm from the stone cleared it in both checks. The layout owner needs a reservation along the stair flank, including the lower courses. No change to positions or terrain here.

**Alternating test** · [Original and revised geometry in the same scene](../visual-review/bot1222/thyme-cross-1.json) · [Computed rates](../visual-review/bot1222/thyme-cross-results.json) · [Draw trace](../visual-review/bot1222/scrub-draw-1.json)

Eight original legs averaged 37.10 fps with a maximum frame of 50.1 ms. The eight revised legs averaged 35.30 fps and included one 28.20 fps leg with a 133.3 ms frame. Both 95th percentile times were 33.4 ms. The order was reversed between the two approaches. On each, the outer two runs used one mesh and the inner two used the other. The first stair approach used the revised model. A separate, instrumented draw showed 200,256 thyme triangles out of 12,661,550 for the city pass. The trace has extra CPU overhead. It motivates a lighter template without establishing which draw caused the delay.

**Lighter summit template** · [Before](../visual-review/bot1222/scrub-original-detail.jpg) · [After](../visual-review/bot1222/thyme-budget-detail.jpg) · [Study](../visual-review/bot1222/thyme-budget.jpg) · [Measured shapes and roots](../visual-review/bot1222/thyme-budget-measures.json) · [Step clearance](../visual-review/bot1222/thyme-wall-budget.json)

I compared a few shapes on the same study stand. [Cutting back entire shoots](../visual-review/bot1222/thyme-forks-detail.jpg) exposed the stem pattern. [A shallower crown](../visual-review/bot1222/thyme-dome-detail.jpg) gave a better basis for the final model. Sixteen rooted stems now carry 36 forks, a few remaining pink tips and 32 individual small terminal leaves. Broader facets stand for clusters of foliage. These proportions are conjectural. The radius remains 23.8 cm and the highest point 18.3 cm above the datum. The template went from 234 to 894 to 566 triangles. For 224 clumps the latter two cost 200,256 and 126,784 triangles in one pass. The new checks cover attachment, upper leaf area and terminal leaf length.

All 29,792 buried vertices in 931 sampled thyme clumps stayed below ground. No change to the stair reservation. The latest model still intersects the same stone with 85 triangle pairs. I sent the coordinates, checks and new file hashes to the shared desk. The full run passed 70 of 72 tests. The two outstanding results come from the same Panathenaic Way planting at (−362.739, −524.840). [Test names and hashes](../visual-review/bot1222/thyme-budget-checks.txt).

| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [thyme-budget architecture](../visual-review/bot1222/thyme-budget-0.json) | [11.5 h](../visual-review/bot1222/thyme-budget-0-0.jpg) · [17.65 h](../visual-review/bot1222/thyme-budget-0-1.jpg) · [8.5 h](../visual-review/bot1222/thyme-budget-0-2.jpg) | 36.8–60 | 116.6 | 33.4 | 11.2 | 0 |
| [thyme-budget inhabited](../visual-review/bot1222/thyme-budget-1.json) | [11.5 h](../visual-review/bot1222/thyme-budget-1-0.jpg) · [17.65 h](../visual-review/bot1222/thyme-budget-1-1.jpg) · [8.5 h](../visual-review/bot1222/thyme-budget-1-2.jpg) | 23.1–59.2 | 533.2 | 33.5 | 10.1 | 0 |


The lighter summit walk averaged 52.27 fps with people off and 38.84 fps with people on. A 116.6 ms frame on the steps and three populated frames above 100 ms keep both walks open. The slowest populated call at (−51.3, 18.6) spent 533.3 ms in the city draw. Updating the civic plants took at most 8.6 ms in sampled slow calls. These measurements do not isolate the time to draw just the thyme.

**Same-scene retest** · [Twenty-four inhabited legs](../visual-review/bot1222/thyme-balanced-1.json) · [Per-leg comparisons](../visual-review/bot1222/thyme-balanced-results.json)

| Thyme mesh | Legs | Weighted fps | Slowest leg fps | p95 ms | Worst frame ms | Frames above 100 ms |
|---|---:|---:|---:|---:|---:|---:|
| Original | 12 | 44.4 | 22.47 | 33.4 | 150.0 | 3 |
| Lighter revision | 12 | 40.82 | 24.5 | 33.5 | 150.0 | 2 |

Four approaches at 17:39 on the slope and eight at 08:30 by the steps, each out and back. I switched the geometry on live instances, checked triangle counts at the start, during settling and at the end, then reversed the order of trials. Both meshes missed the limits by the stairs. Host load varied and the check cannot assign a delay to one clump. Keep the stair case open for the renderer and layout owners.

Chrome process counts rose from two to five, then returned to two. Every moving breach in this alternating test occurred at the higher count. At the lower count the original stayed within 41.75–58.34 fps with a 33.4 ms peak and the lighter version within 34.96–58.90 fps with a 100.0 ms peak. One of the latter settling frames took 116.7 ms. Starting with fewer competitors does not guarantee an isolated run.

**Second verdict** · botany-reader22 passed the field, pasture and thyme meshes and returned both field modes for clearance and timing. All 20 focused tests passed. The critic measured the 32 terminal blades at 8.11–9.72 mm. The tips form narrow V shapes. These represent shoots on a mixed cushion, without a precise botanical arrangement. They counted 201 of 915 vertices beyond the stair face plane, with a maximum depth of 18.05 cm. The 32 buried vertices of that plant cleared the plane. This confirms the foliage collision by a separate method. Check the stair collision surface as well as the radius. Even the present 13 cm × 1.232 allowance is larger than the centre gap.

The critic recomputed the moving rates at the lower process count as 51.11 fps on the original and 50.88 fps on the revision. Each passed all six of those moving legs. Two settling frames with the revision took 116.6 and 116.7 ms. **Two returns.** The layout owner needs to protect the lower courses and retest for zero cuts. The renderer owner needs a cold approach and a low-contention repeat. Further plant changes alone cannot certify these sites.

At 07:41 UTC the timeline tool rejected publication after a changed masonry visual. Two earlier weathered-edges records refer to the same file with different hashes. The original evidence and both verdicts are retained here with the [author submission](../visual-review/bot1222/posts/05-thyme-2.json) and [independent submission](../visual-review/bot1222/posts/05-thyme-review-2.json). I alerted the coordination owner.

## Riverbanks

[Original study](../visual-review/bot1222/banks-before.jpg) · [Matched study after](../visual-review/bot1222/banks-after.jpg) · [Larger originals](../visual-review/bot1222/banks-before-detail.jpg) · [Larger revisions](../visual-review/bot1222/banks-after-detail.jpg) · [Bridge comparison](PLANTS-OVERNIGHT.html#river-bridge)

The two stream margins are conjectural. [Summer habitat evidence](../URBAN_FLORA.md), [earlier measurements of the bank herbs](bank79.md) and [the chaste-tree audit](SUMMER-SHRUBS.md) inform these models. Plato's summer scene in the [Phaedrus](https://classics.mit.edu/Plato/phaedrus.html) is a later literary witness for agnos near the Ilissos. The other species are modern analogues. The abundance, exact location and balance of fruit and flowers in late August are conjectural.

| Form | Reference and changes | Triangles before → after |
|---|---|---:|
| Purple loosestrife | The [Attica Botanical Park photograph and summer description](https://www.votanikoparkoattikis.gr/gallery/lythro-iteomorfo) show dense magenta clusters above paired leaves. [Leaf dimensions](https://www.nzpcn.org.nz/flora/species/lythrum-salicaria/) inform the 9.4 cm upper length, independent of local season. I kept both square stems, folded one blade of each pair and added small rising shoots. Older brown calyces, coloured whorls and green tips share an atlas with the veined leaves. | 108 → 108 |
| Hard rush | [Greek occurrence](https://filotis.itia.ntua.gr/species/d/5007/) and [June–August identification photographs](https://www.irishwildflowers.ie/pages-rushes/r-18.html) inform the wiry blue-green stems and lateral fruit. The [diagnostic plate](https://niwa.co.nz/sites/default/files/juncus_inflexus_factsheet.pdf#page=1) shows the dark sheath and capsule. Eight main culms share their buried bases with 13 smaller, two-sided stems. Three fertile stems bear a side spray and a projecting bract. | 108 → 110 |
| Bank sedge | [Sarlis, flora of Attica, p. 256](https://filoiparkon.org/wp-content/uploads/2024/10/SARLIS-1994-Flora-of-Attica.pdf#page=28) includes *Carex hispida*. The [Mediterranean specimen and flowering calendar](https://herbarivirtual.uib.es/en/comunitat-valenciana/748/especie/carex-hispida-willd-) and [Sardinian photograph](https://www.mgflower.altervista.org/carexhispida.html) inform a dry spike and both upright and arching blades. The mixed form remains unidentified. Twelve inner blades and a single fruiting stem fill the original outline. | 119 → 119 |
| Chaste tree | The [Hellenic Botanical Society photographs](https://www.hbs.gr/en/pom/2018-09-vitex-agnus-castus-l) give July to September flowering in seasonal stream beds. [Compound leaf detail](https://www.treesandshrubsonline.org/articles/vitex/vitex-agnus-castus/) supports the five narrow leaflets. Three lower pairs bring each shape to 56 fans. Middle leaves keep their bend. The young flowers are a paler lilac. | 844 → 834 |

The study previously omitted the chaste tree's cutout and used the wrong loosestrife threshold. The [first corrected sheet](../visual-review/bot1222/banks-first-detail.jpg) shows the original chaste tree with its city material. Compare that with [the fuller shrub](../visual-review/bot1222/banks-forms-detail.jpg) to isolate the extra low leaves. In the near bridge view, tall rushes stand in front of a chaste tree and two purple loosestrife spikes.

The second sedge in the foreground of the first Ilissos view comes from ilissos-shore.js. It remains a separate form. The shared sedge appears in the gravel and reed batches on the Ilissos. The road builder skips the Eridanos for that batch. Rushes and loosestrife grow on both rivers. The placement owner has a request for closer spacing inside damp patches, keeping the ford, work paths and dry channel clear.

**Lighting and attachment** · The ground-flora shader gives the two sides of each tuft the same outward and upward light direction. Negative dot products with individual triangles alone do not show inverted rendering. The new tests sweep 16 phases of the actual leaf sway and check all visible pixels within each flower or blade outline for a path back to the axis. All 30,286 and 31,794 visible pixels in the flower panels and 3,500 in the leaf panel connect. The original roots, flower positions, height and radial reach match for each of the four city chaste-tree seeds and the study seed. Very fine blades still narrow to a pixel at a distance. The extra rush shoots represent stems with narrow strips, and the old sedge spike stands in for grouped fruit.

| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [banks-before architecture](../visual-review/bot1222/banks-before-0.json) | [9 h](../visual-review/bot1222/banks-before-0-0.jpg) · [16.2 h](../visual-review/bot1222/banks-before-0-1.jpg) · [17.75 h](../visual-review/bot1222/banks-before-0-2.jpg) · [12 h](../visual-review/bot1222/banks-before-0-3.jpg) · [15 h](../visual-review/bot1222/banks-before-0-4.jpg) · [8 h](../visual-review/bot1222/banks-before-0-5.jpg) · [11 h](../visual-review/bot1222/banks-before-0-6.jpg) · [15.8 h](../visual-review/bot1222/banks-before-0-7.jpg) · [17.2 h](../visual-review/bot1222/banks-before-0-8.jpg) | 31.4–60 | 533.3 | 400 | 6.8 | 0 |
| [banks-before inhabited](../visual-review/bot1222/banks-before-1.json) | [9 h](../visual-review/bot1222/banks-before-1-0.jpg) · [16.2 h](../visual-review/bot1222/banks-before-1-1.jpg) · [17.75 h](../visual-review/bot1222/banks-before-1-2.jpg) · [12 h](../visual-review/bot1222/banks-before-1-3.jpg) · [15 h](../visual-review/bot1222/banks-before-1-4.jpg) · [8 h](../visual-review/bot1222/banks-before-1-5.jpg) · [11 h](../visual-review/bot1222/banks-before-1-6.jpg) · [15.8 h](../visual-review/bot1222/banks-before-1-7.jpg) · [17.2 h](../visual-review/bot1222/banks-before-1-8.jpg) | 28.5–60 | 233.3 | 83.3 | 6.8 | 0 |
| [banks-after architecture](../visual-review/bot1222/banks-after-0.json) | [9 h](../visual-review/bot1222/banks-after-0-0.jpg) · [16.2 h](../visual-review/bot1222/banks-after-0-1.jpg) · [17.75 h](../visual-review/bot1222/banks-after-0-2.jpg) · [12 h](../visual-review/bot1222/banks-after-0-3.jpg) · [15 h](../visual-review/bot1222/banks-after-0-4.jpg) · [8 h](../visual-review/bot1222/banks-after-0-5.jpg) · [11 h](../visual-review/bot1222/banks-after-0-6.jpg) · [15.8 h](../visual-review/bot1222/banks-after-0-7.jpg) · [17.2 h](../visual-review/bot1222/banks-after-0-8.jpg) | 58.3–60 | 116.7 | 33.3 | 6.8 | 0 |
| [banks-after inhabited](../visual-review/bot1222/banks-after-1.json) | [9 h](../visual-review/bot1222/banks-after-1-0.jpg) · [16.2 h](../visual-review/bot1222/banks-after-1-1.jpg) · [17.75 h](../visual-review/bot1222/banks-after-1-2.jpg) · [12 h](../visual-review/bot1222/banks-after-1-3.jpg) · [15 h](../visual-review/bot1222/banks-after-1-4.jpg) · [8 h](../visual-review/bot1222/banks-after-1-5.jpg) · [11 h](../visual-review/bot1222/banks-after-1-6.jpg) · [15.8 h](../visual-review/bot1222/banks-after-1-7.jpg) · [17.2 h](../visual-review/bot1222/banks-after-1-8.jpg) | 41.8–60 | 200 | 33.4 | 6.8 | 0 |


[Before and after measurements](../visual-review/bot1222/banks-after-measures.json) include body dimensions, repeated construction times, attachment and paired walk summaries. The seven river starts are the Ilissos flowering patch in two lights, the bridge up close, the upstream Eridanos, the open ford, the waterline and a longer bridge approach. The shaded control and dry lane test places outside the banks.

| River only · 14 legs each | Moving fps | Weighted fps | Frame p95 ms | Worst moving ms | Legs outside limits |
|---|---:|---:|---:|---:|---:|
| Original architecture | 35.23–60 | 52.10 | 33.3 | 266.7 | 1 |
| Revised architecture | 60 | 60 | 16.8 | 16.8 | 0 |
| Original inhabited | 28.48–60 | 51.57 | 33.4 | 66.6 | 1 |
| Revised inhabited | 56.68–60 | 59.59 | 16.8 | 33.4 | 0 |

These runs had different levels of competition for the GPU. The measurements establish what happened on these walks, without proving an improvement in engine speed. The most expensive plant to build was the loosestrife, which includes its 512 px procedural texture. Median construction took 3.45 ms with a 5.50 ms 95th percentile over 50 builds, compared with 1.38 and 1.69 ms before. The city shares the texture between loosestrife stands.

**Control failure** · On the route beginning at (214.45, 57.87), slow render calls repeated within 10 cm near (217.5, 61.1). Before editing, the longest frame intervals were 533.3 and 233.3 ms in architecture and inhabited mode. After editing they were 116.7 and 200.0 ms. The respective revised city draw calls took 117.1 and 186.0 ms. No river patch appeared in the nearby plant inventory. This site still needs renderer review.

**Ground contact** · [Original clearance](../visual-review/bot1222/banks-before-roots.json) · [Revised clearance](../visual-review/bot1222/banks-after-roots.json)

I checked every plant in the river test fixture on the actual height field. Its rush and loosestrife batches use an empty wear mask and no building exclusions. Its sedges use the road and gravel builders. All 807,666 root vertices in 32,633 revised instances were below the surface. All 47,213 sedge tip vertices cleared the ground, including the two views of each spike. The 9,300 tips on the 300 gravel tufts also cleared the raycast gravel surface. The narrowest gap was 13.5 mm. This checks full-size templates before any distance fade.

**Tests** · [101 of 103 passed](../visual-review/bot1222/banks-after-checks.txt). All three new tests passed. The Panathenaic Way planting failed tree coverage and its parent test. The [replay with all five original river modules](../visual-review/bot1222/banks-tree-control.txt) failed at the identical coordinates. The field book retains the [visual submission](../visual-review/bot1222/posts/06-bank-1.json). At 08:00 UTC the timeline also rejected publication because the excavated-homes photograph had changed.

**Morning shade and turning** · [Below the bridge](PLANTS-OVERNIGHT.html#bridge-shade) · [Morning flowers](PLANTS-OVERNIGHT.html#ilissos-shade) · [Afternoon gravel](PLANTS-OVERNIGHT.html#sedge-turn)

I replayed the five saved river modules in Chrome against the same city as the revised models. Both versions ran at 60 fps over six more river legs. Each had a longest moving frame of 16.8 ms. The fourth location was the city control above. It again stalled, for 333.3 ms with the original modules and 116.7 ms with the revised ones. The inventory of visible river batches was empty there. Each river view includes six additional frames from a stationary turn, separate from the timed walks. The logs record the eye, heading and nearby batches for every frame.

| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [banks-turn-before architecture](../visual-review/bot1222/banks-turn-before-0.json) | [7.25 h](../visual-review/bot1222/banks-turn-before-0-0.jpg) · [7.25 h](../visual-review/bot1222/banks-turn-before-0-1.jpg) · [16.75 h](../visual-review/bot1222/banks-turn-before-0-2.jpg) · [15 h](../visual-review/bot1222/banks-turn-before-0-3.jpg) | 35.2–60 | 333.3 | 16.8 | 10.9 | 0 |
| [banks-turn-after architecture](../visual-review/bot1222/banks-turn-after-0.json) | [7.25 h](../visual-review/bot1222/banks-turn-after-0-0.jpg) · [7.25 h](../visual-review/bot1222/banks-turn-after-0-1.jpg) · [16.75 h](../visual-review/bot1222/banks-turn-after-0-2.jpg) · [15 h](../visual-review/bot1222/banks-turn-after-0-3.jpg) | 58.3–60 | 116.7 | 16.8 | 11.2 | 0 |


### Distance check on loosestrife

**First independent review** · botany-reader22 passed hard rush, the shared sedge and chaste tree as conjectural August models. The reviewer checked the 28 actual chaste trees in a shore fixture, with 1,008 root vertices at least 27.35 mm below the surface and 24,864 leaf vertices at least 1.75 mm above it. All 25 focused checks passed. The reviewer returned the loosestrife for a gap in the reduced flower texture. This is a filtering defect that can be smaller than a pixel on screen. The 54-triangle shore tuft and the spacing request are separate. [Review submission](../visual-review/bot1222/posts/06-bank-review-1.json)

**How to read the replays** · The log field `hashes` records the files on disk at startup. For an original version replay, `old` lists the modules read from the backup. Use `served` for their hashes. In the first bridge turn, I replayed five files including the plant library. The visible chaste trees had 844 triangles and the rushes had 108 before the edits, then 834 and 110. The later distance comparison changes only bank-herbs.js from b288cc22 to ec4decd2. The two loosestrife models have identical geometry and 108 triangles.

**Repair** · [Before study](../visual-review/bot1222/banks-after.jpg) · [After study](../visual-review/bot1222/river-recede-after.jpg) · [Larger sheet](../visual-review/bot1222/river-recede-after-detail.jpg) · [Read the opacity graph](../visual-review/bot1222/river-recede-chart.html) · [Raw GPU results](../visual-review/bot1222/river-recede-gpu.json)

The 16 × 16 texture lost the first 28 to 28½ rows along the flower axes in original image pixels, enough to leave a gap beyond the 9 mm neck overlap. A new regression test also found a narrow break at row 136 on the first axis at 32 × 32. I padded the axes and leaf node with faint colour below the existing 0.32 cutoff. Chrome on Metal now retains continuous coverage in the tested intervals across all ten sizes and the intervening quarter levels. The original missed 20 of the 37 levels. The lowest opacity rose from 0.137 to 0.349. Neither the full-size outline nor any of its 74,642 visible pixels changed. This preserves the fine gaps between petals up close. Crossed flower planes and the thinnest rush blades remain approximations.

The [original CPU sampler](../visual-review/bot1222/river-recede-before-alpha.json) and [revised sampler](../visual-review/bot1222/river-recede-after-alpha.json) record the base opacity, minimum on the axis, first surviving row and count of missed rows. The [first build series](../visual-review/bot1222/river-recede-before-build.json) and [repeated series](../visual-review/bot1222/river-recede-after-build.json) used 50 builds each. Median construction took 1.94 then 2.21 ms. The 95th percentile was 3.51 then 4.00 ms. This includes making the texture once per test build.

**Matched walks** · [Near the gravel](PLANTS-OVERNIGHT.html#river-recede) · [Across the water](PLANTS-OVERNIGHT.html#river-across) · [Back into the shade](PLANTS-OVERNIGHT.html#river-under)

The original architecture walk ran at 60 fps. The ten corresponding legs with the repaired texture ran at 48.33–60 fps with a 33.5 ms peak. With people present the original ran at 57.51–60 fps and the revision at 58.62–60 fps. Both peaked at 33.4 ms. The first populated control and first oblique test timed out before city readiness. I retained both empty logs and repeated the controls with the saved bank-herbs.js served directly on localhost. The populated control recorded one request for the original module and zero runtime errors. All ten pairs had the same settled horizontal coordinates. The largest vertical difference was 0.013 mm. Compare the end of the settling interval, just before each photograph. The walking interval starts after the movement key goes down. The six-frame sequences were collected on a separate walk backward.

| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [river-recede-before architecture](../visual-review/bot1222/river-recede-before-0.json) | [9 h](../visual-review/bot1222/river-recede-before-0-0.jpg) · [16.6 h](../visual-review/bot1222/river-recede-before-0-1.jpg) · [7.25 h](../visual-review/bot1222/river-recede-before-0-2.jpg) · [7.25 h](../visual-review/bot1222/river-recede-before-0-3.jpg) · [15.8 h](../visual-review/bot1222/river-recede-before-0-4.jpg) | 60–60 | 16.8 | 16.8 | 11.2 | 0 |
| [river-recede-control inhabited](../visual-review/bot1222/river-recede-control-1.json) | [9 h](../visual-review/bot1222/river-recede-control-1-0.jpg) · [16.6 h](../visual-review/bot1222/river-recede-control-1-1.jpg) · [7.25 h](../visual-review/bot1222/river-recede-control-1-2.jpg) · [7.25 h](../visual-review/bot1222/river-recede-control-1-3.jpg) · [15.8 h](../visual-review/bot1222/river-recede-control-1-4.jpg) | 57.5–60 | 33.4 | 33.3 | 11.2 | 0 |
| [river-recede-after architecture](../visual-review/bot1222/river-recede-after-0.json) | [9 h](../visual-review/bot1222/river-recede-after-0-0.jpg) · [16.6 h](../visual-review/bot1222/river-recede-after-0-1.jpg) · [7.25 h](../visual-review/bot1222/river-recede-after-0-2.jpg) · [7.25 h](../visual-review/bot1222/river-recede-after-0-3.jpg) · [15.8 h](../visual-review/bot1222/river-recede-after-0-4.jpg) | 48.3–60 | 33.5 | 16.8 | 11.2 | 0 |
| [river-recede-after inhabited](../visual-review/bot1222/river-recede-after-1.json) | [9 h](../visual-review/bot1222/river-recede-after-1-0.jpg) · [16.6 h](../visual-review/bot1222/river-recede-after-1-1.jpg) · [7.25 h](../visual-review/bot1222/river-recede-after-1-2.jpg) · [7.25 h](../visual-review/bot1222/river-recede-after-1-3.jpg) · [15.8 h](../visual-review/bot1222/river-recede-after-1-4.jpg) | 58.6–60 | 33.4 | 16.8 | 11.2 | 0 |


**Full-resolution comparison** · [Along the shingle](PLANTS-OVERNIGHT.html#river-turn) · [Across the river](PLANTS-OVERNIGHT.html#river-turn-wide) · [Below the trees](PLANTS-OVERNIGHT.html#river-turn-trees) · [Camera and scale audit](../visual-review/bot1222/river-recede-after-native.json)

I locked the internal scale to 1 on both versions. All three starting eye positions matched exactly. The 1,289 original and 1,149 revised moving intervals, plus all 36 turning frames, used the full 1,440 × 810 view. Weighted fps fell from 59.40 to 52.87 in this comparison. The 95th percentile rose from 16.8 to 33.4 ms. The longest moving frame was 33.4 ms in both versions. This run met both limits. It cannot establish the cause of the lower rate.

**Checks after the repair** · [102 of 104 passed](../visual-review/bot1222/river-recede-after-checks.txt). The caper clearance and parent test are still open. The shared desk still reports the timeline index. [Saved submission](../visual-review/bot1222/posts/06-bank-2.json) · [Camera audit of the first 35 pairs](../visual-review/bot1222/gallery-river-positions.json)

| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [river-turn-control architecture](../visual-review/bot1222/river-turn-control-0.json) | [9 h](../visual-review/bot1222/river-turn-control-0-0.jpg) · [16.6 h](../visual-review/bot1222/river-turn-control-0-1.jpg) · [7.25 h](../visual-review/bot1222/river-turn-control-0-2.jpg) | 58.1–60 | 33.4 | 16.8 | 11.2 | 0 |
| [river-turn-final architecture](../visual-review/bot1222/river-turn-final-0.json) | [9 h](../visual-review/bot1222/river-turn-final-0-0.jpg) · [16.6 h](../visual-review/bot1222/river-turn-final-0-1.jpg) · [7.25 h](../visual-review/bot1222/river-turn-final-0-2.jpg) | 45.1–60 | 33.4 | 33.4 | 11.3 | 0 |


**Second independent review** · botany-reader22 passed the revised riverbank models on the sampled routes. All 26 focused checks and 26 moving legs passed. The reviewer resampled at eighth-row intervals and measured a minimum opacity of 0.350 on the CPU. No isolated heads or obvious swaps appeared on the retreat. The fine rush stems can still break into individual pixels. Still sequences cannot rule out subpixel shimmer. A thin bright slit on the large tree at the right occurs in [the old view](../visual-review/bot1222/river-turn-control-0-2-turn-5.jpg) and [the revised view](../visual-review/bot1222/river-turn-final-0-2-turn-5.jpg). Track it with the tree follow-up. The shared sedge remains unidentified and local abundance is conjectural. [Independent submission](../visual-review/bot1222/posts/06-bank-review-2.json) · [Full-resolution follow-up](../visual-review/bot1222/posts/06-bank-fullres.json)

## Grapevines

[Plant study before](../visual-review/bot1222/vine-before.jpg) · [Larger forms](../visual-review/bot1222/vine-before-detail.jpg) · [Cane and berry reference](https://www.epocalibera.com/2012/08/wine-grapes-harvest-attica.html)

The Stamata harvest pictures were **published** on 28 August 2012. The photographer gives no separate shooting date. I used the dense irregular bunches, bluish bloom, broad green blades and a few yellowing margins as visual analogies. Compare [grape anatomy](https://ucanr.edu/sites/intvit/files/24344.pdf#page=1), [teeth and sinuses](https://www.plantgrape.fr/en/varieties/fruit-varieties/342) and [leaf photographs](https://plants.ces.ncsu.edu/plants/vitis-vinifera/). The [Greek Ministry of Culture overview](https://leivithra.culture.gov.gr/en/park-of-leivithra/archaeological-information-building/viticulture-vinification/) puts the start of the harvest window in late August. [Aristophanes, *Birds*](https://www.gutenberg.org/files/3013/3013-h/3013-h.htm) supplies period context for fruit picking. Training, abundance, the mixture of ripe and turning fruit and both wall locations are conjectural. No modern cultivar has been assigned.

### Vineyard and pergolas

The vineyard and porch sprigs use one 192-pixel mask. Four blades merge and their edges step at close range. Automatic approval review blocked an edit to `grapeLeafMap()` in `src/city/vineyard.js` because the same file builds the vineyard. The [plant library](../../src/plants/library.js) names the mask. At 13:50 UTC the owner authorised changing the function alone. These first measurements predate that permission. The field book returns to the authorised mask in section 14.

On the original east-facing view, [an additional four walks](../visual-review/bot1222/vine-time-old-0.json) alternated intact, suppressed, suppressed, intact draws. In two intact frames 82,679 of 17.36–17.38 million submitted triangles came from vineyard stock, fruit, foliage and soil contacts. The intact runs gave 17.26–17.97 fps. The two runs suppressing these draws gave 16.04–17.53 fps. This diagnostic only shows that excluding the vineyard did not recover 30 fps on that route. No model was removed from the project. The diagnostic [intact view](../visual-review/bot1222/vine-time-old-0-0.jpg) and [comparison](../visual-review/bot1222/vine-time-old-0-1.jpg) are separate from the following ordinary, unmodified walks.

| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [vine-before architecture](../visual-review/bot1222/vine-before-0.json) | [9.25 h](../visual-review/bot1222/vine-before-0-0.jpg) · [16.75 h](../visual-review/bot1222/vine-before-0-1.jpg) · [7.5 h](../visual-review/bot1222/vine-before-0-2.jpg) · [14.6 h](../visual-review/bot1222/vine-before-0-3.jpg) · [17.35 h](../visual-review/bot1222/vine-before-0-4.jpg) · [9.25 h](../visual-review/bot1222/vine-before-0-5.jpg) · [16.75 h](../visual-review/bot1222/vine-before-0-6.jpg) | 27–60 | 66.7 | 66.5 | 11.2 | 0 |
| [vine-before inhabited](../visual-review/bot1222/vine-before-1.json) | [9.25 h](../visual-review/bot1222/vine-before-1-0.jpg) · [16.75 h](../visual-review/bot1222/vine-before-1-1.jpg) · [7.5 h](../visual-review/bot1222/vine-before-1-2.jpg) · [14.6 h](../visual-review/bot1222/vine-before-1-3.jpg) · [17.35 h](../visual-review/bot1222/vine-before-1-4.jpg) · [9.25 h](../visual-review/bot1222/vine-before-1-5.jpg) · [16.75 h](../visual-review/bot1222/vine-before-1-6.jpg) | 20.5–60 | 133.3 | 66.7 | 11.2 | 0 |


### Hanging vines at the Aiakeion and Odeion

[Original study](../visual-review/bot1222/vine-before-detail.jpg) · [Revised study](../visual-review/bot1222/drape-after-detail.jpg) · [Original drawing](../visual-review/bot1222/drape-map-before.png) · [Revised drawing](../visual-review/bot1222/drape-map-r2.png) · [Compare on the wall](PLANTS-OVERNIGHT.html#grape-court)

I kept five seeded canes, the model origin, both layers, eight triangles and one material. Ninety leaves now have curved stalks starting on the wood. Their blades vary in width, tilt and colour. Each has five lobes, a notch, teeth and branching veins. Tendrils curl beside the canes. Six bunches hang on curved stalks, with irregular shoulders and a blue-grey bloom. The shorter layer now runs across the longer one. The same arrangement repeats on all five walls. The 1,024-pixel drawing costs about **4 MiB extra** for the shared RGBA8 texture with all distance levels. It uses no new texture slot.

[Original GPU test](../visual-review/bot1222/drape-map-before.json) · [First pass](../visual-review/bot1222/drape-map-r1.json) · [Revised test](../visual-review/bot1222/drape-map-r2.json)

The original card sampled 11 disconnected pieces at full size. Its canes started below the upper texture edge. The first revision still lost the connection of the left group at eight pixels. I changed the hidden margin at the top and separated the alternate stalks. In Chrome WebGL 2 the area passing the existing 0.40 cutoff grew from 16.3% to 32.8% at full scale. All five stems reach the top at full size. Every visible group touches it at each of 21 tested scales including blends. The last, one-pixel level is empty. This texture test cannot establish contact with the actual masonry. The older support tests raycast both layers at all five sites. The wall photographs and walks address material, angle and occlusion.

[First test run](../visual-review/bot1222/drape-after-checks.txt) · [Original modules on failing suite files](../visual-review/bot1222/suite-river.txt)

85 of 87 checks passed. The same Panathenaic Way planting and its parent test failed with original plant modules. The full suite after river work ran 1,917 tests, with 1,892 passes, 24 failures and one skip. Replaying the 19 affected files with the earlier plant modules reproduced 22 of the 23 reported failure locations. The Eridanos footbridge test did not fail on replay. Other owners were editing this checkout. The replay narrows the cause and cannot establish why the bridge test changed. The shared desk reported a stale visual index and 49 changed tasks.

The original inhabited Odeion run recorded a 550 ms frame during the retreat. The city draw took 553 ms in a nearby instrumented frame. Six Chrome processes were open at that stop. The counts include ordinary windows. I retained the run and treated the concurrent load as a possible confounder.


| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [drape-before architecture](../visual-review/bot1222/drape-before-0.json) | [13.2 h](../visual-review/bot1222/drape-before-0-0.jpg) · [8 h](../visual-review/bot1222/drape-before-0-1.jpg) · [8.7 h](../visual-review/bot1222/drape-before-0-2.jpg) · [16.75 h](../visual-review/bot1222/drape-before-0-3.jpg) · [12.75 h](../visual-review/bot1222/drape-before-0-4.jpg) | 48.7–60 | 33.4 | 33.5 | 1.7 | 0 |
| [drape-before inhabited](../visual-review/bot1222/drape-before-1.json) | [13.2 h](../visual-review/bot1222/drape-before-1-0.jpg) · [8 h](../visual-review/bot1222/drape-before-1-1.jpg) · [8.7 h](../visual-review/bot1222/drape-before-1-2.jpg) · [16.75 h](../visual-review/bot1222/drape-before-1-3.jpg) · [12.75 h](../visual-review/bot1222/drape-before-1-4.jpg) | 18–44 | 550 | 233.3 | 1.7 | 0 |
| [drape-after architecture](../visual-review/bot1222/drape-after-0.json) | [13.2 h](../visual-review/bot1222/drape-after-0-0.jpg) · [8 h](../visual-review/bot1222/drape-after-0-1.jpg) · [8.7 h](../visual-review/bot1222/drape-after-0-2.jpg) · [16.75 h](../visual-review/bot1222/drape-after-0-3.jpg) · [12.75 h](../visual-review/bot1222/drape-after-0-4.jpg) | 26.3–60 | 66.6 | 50.1 | 1.7 | 0 |
| [drape-after inhabited](../visual-review/bot1222/drape-after-1.json) | [13.2 h](../visual-review/bot1222/drape-after-1-0.jpg) · [8 h](../visual-review/bot1222/drape-after-1-1.jpg) · [8.7 h](../visual-review/bot1222/drape-after-1-2.jpg) · [16.75 h](../visual-review/bot1222/drape-after-1-3.jpg) · [12.75 h](../visual-review/bot1222/drape-after-1-4.jpg) | 14–60 | 1116.6 | 83.3 | 1.7 | 0 |


**Independent findings** · [Observed widths and heights](../visual-review/bot1222/drape-berries-r2.json) · [Route measurements](../visual-review/bot1222/drape-routes.json) · [Original vineyard timing](../visual-review/bot1222/drape-baselines.json)

botany-reader22 found that round berries in the drawing became wide ovals on the wall. At the Aiakeion a typical berry on the larger layer measured 42 mm across, about 1.64 times its height. Across five sites, 386 of 390 exceeded 25.4 mm in width. Dimensions here are drawn diameters scaled by the card width or height and the site transform, divided by the 512-unit drawing span and the 0.98 texture range. The critic also flagged the lack of a visible route from the trained canes to soil.

All six inhabited legs below 30 fps in the revised run also failed on the original. The revised Odeion retreat included 1,116.6 ms between frames. The profiler recorded 1,125.1 ms in a city draw with 14.09 million triangles. The shared host changed load between poses. In the [first locked-resolution comparison](../visual-review/bot1222/drape-compare-0.json) I kept the city loaded and switched the leaf map and short layer texture direction at the same five positions. The aggregate was 26.64 fps before and 27.57 after. Both missed the target. The first comparison preceded the berry correction.

**First return and correction** · The critic traced all 50 cane starts into the stone. Of six bunches, three started on the side of the leaf. Two fruiting joints had a separate tendril. [Bud development in Vitis](https://www.journals.uchicago.edu/doi/abs/10.1086/337894) describes tendril and inflorescence origins opposite leaves. [NC State](https://plants.ces.ncsu.edu/plants/vitis-vinifera/) gives fruit length and width below an inch. Compare the modern [Agricultural University of Athens table, PDF page 33](https://kalligeneia.aua.gr/files/57fb7cef-2bcb-407c-906d-d1aff9f546ac/download/Xronopoulou_E.pdf#page=33). Modern dimensions are analogies. Berry size and yield in these gardens remain conjectural.

I narrowed each painted berry, shortened it, drew two ranks using the same thirteen random pairs and tightened the bunch. Earlier foliage sits behind the clusters. The [revised measurements](../visual-review/bot1222/drape-final-berries.json) give 14.22–17.29 mm median width by site on the longer layer. The five maximum widths run from 17.20 to 20.92 mm. Each of 26 berries per bunch is now tested for a continuous chain of contact to the stalk. Six fruiting joints now carry a bunch opposite a single leaf and have no independent tendril. The visible route to soil is with the wall owner.

**Corrected study** · [Full plate](../visual-review/bot1222/drape-final.jpg) · [Individual models](../visual-review/bot1222/drape-final-detail.jpg) · [Transparent drawing](../visual-review/bot1222/drape-final-map.png) · [WebGL samples](../visual-review/bot1222/drape-final-map.json)

At the final size the opaque area is 32.5%. All five canes reach the edge. Every visible group still reaches the support across 40 levels and blends sampled in quarter steps, before the empty one-pixel level. Painting the texture took 0.9–3.6 ms in the study. That CPU figure excludes uploading and drawing the city.

The ten architecture legs ran at native resolution. The ten inhabited legs used normal adaptive resolution. All twenty moving legs met both limits. One stationary frame in the shaded Aiakeion stop took **100.1 ms**. This misses the limit. The [inhabited replay at native resolution](../visual-review/bot1222/drape-repeat-1.json) switched only the two atlas versions and the direction of the short layer in one running city. The six moving legs averaged 38.95 fps before and 39.07 after. On the original they ranged from 28.29 to 47.26 fps. On the corrected model they ranged from 32.64 to 49.74 fps. The latter's longest moving and settling frames were 66.6 and 33.5 ms. I see no reliable throughput change.

The [first distant replay](../visual-review/bot1222/drape-retreat-0.json) stopped before the scene loaded. Chrome reported an undefined `councilCourt` during concurrent work on that part of the city. It contributes no timing samples.


| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [drape-final architecture](../visual-review/bot1222/drape-final-0.json) | [13.2 h](../visual-review/bot1222/drape-final-0-0.jpg) · [8 h](../visual-review/bot1222/drape-final-0-1.jpg) · [8.7 h](../visual-review/bot1222/drape-final-0-2.jpg) · [16.75 h](../visual-review/bot1222/drape-final-0-3.jpg) · [12.75 h](../visual-review/bot1222/drape-final-0-4.jpg) | 35.5–60 | 50.1 | 66.7 | 1.7 | 0 |
| [drape-final inhabited](../visual-review/bot1222/drape-final-1.json) | [13.2 h](../visual-review/bot1222/drape-final-1-0.jpg) · [8 h](../visual-review/bot1222/drape-final-1-1.jpg) · [8.7 h](../visual-review/bot1222/drape-final-1-2.jpg) · [16.75 h](../visual-review/bot1222/drape-final-1-3.jpg) · [12.75 h](../visual-review/bot1222/drape-final-1-4.jpg) | 35.1–60 | 83.3 | 100.1 | 1.7 | 0 |


**Distance** · [Aiakeion at 17.5 m](PLANTS-OVERNIGHT.html#grape-square) · [Odeion at 30.4 m](PLANTS-OVERNIGHT.html#grape-over-roofs) · [Native timing](../visual-review/bot1222/drape-retreat-b-0.json)

These are distances from the measured eye to the model origin. Collision moved both eyes to the same point near the Odeion. The shoots read much more densely at distance and retain the open gap by the left stem. At 30.4 m both models missed 30 fps. At 17.5 m the new model had one 133.3 ms frame on approach. The recorded draws around the gap took about 26 ms for the city plus 15–17 ms for water. They do not explain the full pause. The most expensive measured frame of the distant approach included a 77.3 ms city draw with 11.48 million triangles. The number of open Chrome processes changed halfway through the comparison.


**Second verdict** · [Distance repeat](../visual-review/bot1222/drape-late-0.json) · [Timing summary](../visual-review/bot1222/drape-final-times.json) · [Tests and hashes](../visual-review/bot1222/drape-final-checks.txt) · [Camera check](../visual-review/bot1222/gallery-drape-distance.json)

botany-reader22 **passed the wall grape model and the five ordinary paired views**. The reader saw no loose leaves or sudden loss in motion. The berries are often hidden and the outline repeats. It looks flat up close. In the second distance check the Odeion passed, including 34.64–41.35 fps on the revised model. At the Aiakeion the first corrected pair ran at 44.15 and 42.28 fps. The second ran at **29.07 and 28.91 fps**, against 29.22 and 38.86 on the original. The repeat's worst revised frame was 66.7 ms. The reader returned that distance budget. No consistent cost attributable to the grapes was established. I stopped after the second return and referred the timing and the conjectural training route to their owners.

Tests on the correction gave 85 passes in 87. The tree collision and the enclosing test still fail. The desk checked 672 tasks, requested 50 rechecks and reported a stale visual index. The publication issue remains open.


## Plants still made inside scenes

[Inventory and sources](PLANTS-EMBEDDED.md) · [Earlier selection](../visual-review/bot1222/catalogue-other-before.jpg) · [Same selection with the new entries](../visual-review/bot1222/catalogue-other-after.jpg) · [Festival before](../visual-review/bot1222/catalogue-before.jpg) · [Festival after](../visual-review/bot1222/catalogue-after.jpg) · [First full sheet](../visual-review/bot1222/full-01.jpg)

The catalogue can now point to a maker in a scene without adding the scene to the list of editable plant files. This is a partial integration. Those scenes still construct their own geometry and set some colours locally. I used the exported builders for the festival arbour, split straw and both basket spills. These studies reproduce the models in the city. They do not change their placement or make the fruit more realistic.

The independent reader and I measured all six festival spans. [Full-size berry widths](../visual-review/bot1222/catalogue-canes.json) range from 30.81 to 42.96 mm, median 36.66 mm. I initially took the lower of the two central observations. The repeated measurement averages them. Each of 16 stalks ends in timber and lies 99–243 mm from the nearest cane surface at nominal span. I reported the missing connections, fruit size, the rows of spilled fruit and the stiff sheaves to the scene owners. No location or crop type follows from those measurements.

**First review** · botany-reader22 matched all four forms and returned the inventory. It missed several painted ground forms and models in the festival, street and market scenes. A metal relief had been counted as greenery. The [first olive studies](../visual-review/bot1222/missing-forms-after-detail.jpg) also exposed about 1.27 m of buried wood. The current study viewer aligns the floor with the lowest vertex, so ground extensions inflate the measured height.

The first catalogue run passed 198 of 200 tests. The Panathenaic Way collision and its parent test failed. The desk checked 672 tasks, requested 50 rechecks and reported the stale timeline index. Below, map views five and seven look into the base of the offering and the stonework at the Olympieion. The slope walks approach them from above and show the plants. I kept the missed views and the slowest frames in the record.


| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [catalogue-before architecture](../visual-review/bot1222/catalogue-before-0.json) | [9.25 h](../visual-review/bot1222/catalogue-before-0-0.jpg) · [16.75 h](../visual-review/bot1222/catalogue-before-0-1.jpg) · [12.5 h](../visual-review/bot1222/catalogue-before-0-2.jpg) · [15.6 h](../visual-review/bot1222/catalogue-before-0-3.jpg) | 28.9–60 | 66.7 | 199.9 | 7 | 0 |
| [catalogue-before inhabited](../visual-review/bot1222/catalogue-before-1.json) | [9.25 h](../visual-review/bot1222/catalogue-before-1-0.jpg) · [16.75 h](../visual-review/bot1222/catalogue-before-1-1.jpg) · [12.5 h](../visual-review/bot1222/catalogue-before-1-2.jpg) · [15.6 h](../visual-review/bot1222/catalogue-before-1-3.jpg) | 30.1–60 | 66.7 | 50.1 | 7 | 0 |
| [catalogue-after architecture](../visual-review/bot1222/catalogue-after-0.json) | [9.25 h](../visual-review/bot1222/catalogue-after-0-0.jpg) · [16.75 h](../visual-review/bot1222/catalogue-after-0-1.jpg) · [12.5 h](../visual-review/bot1222/catalogue-after-0-2.jpg) · [15.6 h](../visual-review/bot1222/catalogue-after-0-3.jpg) | 58.3–60 | 33.4 | 33.4 | 7 | 0 |
| [catalogue-after inhabited](../visual-review/bot1222/catalogue-after-1.json) | [9.25 h](../visual-review/bot1222/catalogue-after-1-0.jpg) · [16.75 h](../visual-review/bot1222/catalogue-after-1-1.jpg) · [12.5 h](../visual-review/bot1222/catalogue-after-1-2.jpg) · [15.6 h](../visual-review/bot1222/catalogue-after-1-3.jpg) | 38–60 | 50.1 | 50.1 | 7 | 0 |
| [catalogue-map-before architecture](../visual-review/bot1222/catalogue-map-before-0.json) | [9.5 h](../visual-review/bot1222/catalogue-map-before-0-0.jpg) · [16.25 h](../visual-review/bot1222/catalogue-map-before-0-1.jpg) · [12 h](../visual-review/bot1222/catalogue-map-before-0-2.jpg) · [13.75 h](../visual-review/bot1222/catalogue-map-before-0-3.jpg) · [8.75 h](../visual-review/bot1222/catalogue-map-before-0-4.jpg) · [9 h](../visual-review/bot1222/catalogue-map-before-0-5.jpg) · [16.75 h](../visual-review/bot1222/catalogue-map-before-0-6.jpg) | 12.1–60 | 1183.2 | 116.7 | 0.6 | 0 |
| [catalogue-map-before inhabited](../visual-review/bot1222/catalogue-map-before-1.json) | [9.5 h](../visual-review/bot1222/catalogue-map-before-1-0.jpg) · [16.25 h](../visual-review/bot1222/catalogue-map-before-1-1.jpg) · [12 h](../visual-review/bot1222/catalogue-map-before-1-2.jpg) · [13.75 h](../visual-review/bot1222/catalogue-map-before-1-3.jpg) · [8.75 h](../visual-review/bot1222/catalogue-map-before-1-4.jpg) · [9 h](../visual-review/bot1222/catalogue-map-before-1-5.jpg) · [16.75 h](../visual-review/bot1222/catalogue-map-before-1-6.jpg) | 33.2–60 | 66.6 | 66.7 | 1 | 0 |
| [catalogue-map-after architecture](../visual-review/bot1222/catalogue-map-after-0.json) | [9.5 h](../visual-review/bot1222/catalogue-map-after-0-0.jpg) · [16.25 h](../visual-review/bot1222/catalogue-map-after-0-1.jpg) · [12 h](../visual-review/bot1222/catalogue-map-after-0-2.jpg) · [13.75 h](../visual-review/bot1222/catalogue-map-after-0-3.jpg) · [8.75 h](../visual-review/bot1222/catalogue-map-after-0-4.jpg) · [9 h](../visual-review/bot1222/catalogue-map-after-0-5.jpg) · [16.75 h](../visual-review/bot1222/catalogue-map-after-0-6.jpg) | 51.2–60 | 50.1 | 83.3 | 0.9 | 0 |
| [catalogue-map-after inhabited](../visual-review/bot1222/catalogue-map-after-1.json) | [9.5 h](../visual-review/bot1222/catalogue-map-after-1-0.jpg) · [16.25 h](../visual-review/bot1222/catalogue-map-after-1-1.jpg) · [12 h](../visual-review/bot1222/catalogue-map-after-1-2.jpg) · [13.75 h](../visual-review/bot1222/catalogue-map-after-1-3.jpg) · [8.75 h](../visual-review/bot1222/catalogue-map-after-1-4.jpg) · [9 h](../visual-review/bot1222/catalogue-map-after-1-5.jpg) · [16.75 h](../visual-review/bot1222/catalogue-map-after-1-6.jpg) | 24.9–60 | 83.4 | 133.4 | 1 | 0 |
| [catalogue-slope-before architecture](../visual-review/bot1222/catalogue-slope-before-0.json) | [12.5 h](../visual-review/bot1222/catalogue-slope-before-0-0.jpg) · [16.75 h](../visual-review/bot1222/catalogue-slope-before-0-1.jpg) · [9.5 h](../visual-review/bot1222/catalogue-slope-before-0-2.jpg) · [16.75 h](../visual-review/bot1222/catalogue-slope-before-0-3.jpg) · [8.5 h](../visual-review/bot1222/catalogue-slope-before-0-4.jpg) · [15.75 h](../visual-review/bot1222/catalogue-slope-before-0-5.jpg) | 45.1–60 | 33.4 | 33.3 | 7.5 | 0 |
| [catalogue-slope-before inhabited](../visual-review/bot1222/catalogue-slope-before-1.json) | [12.5 h](../visual-review/bot1222/catalogue-slope-before-1-0.jpg) · [16.75 h](../visual-review/bot1222/catalogue-slope-before-1-1.jpg) · [9.5 h](../visual-review/bot1222/catalogue-slope-before-1-2.jpg) · [16.75 h](../visual-review/bot1222/catalogue-slope-before-1-3.jpg) · [8.5 h](../visual-review/bot1222/catalogue-slope-before-1-4.jpg) · [15.75 h](../visual-review/bot1222/catalogue-slope-before-1-5.jpg) | 47.8–60 | 33.5 | 16.8 | 7.5 | 0 |
| [catalogue-slope-after architecture](../visual-review/bot1222/catalogue-slope-after-0.json) | [12.5 h](../visual-review/bot1222/catalogue-slope-after-0-0.jpg) · [16.75 h](../visual-review/bot1222/catalogue-slope-after-0-1.jpg) · [9.5 h](../visual-review/bot1222/catalogue-slope-after-0-2.jpg) · [16.75 h](../visual-review/bot1222/catalogue-slope-after-0-3.jpg) · [8.5 h](../visual-review/bot1222/catalogue-slope-after-0-4.jpg) · [15.75 h](../visual-review/bot1222/catalogue-slope-after-0-5.jpg) | 52.8–60 | 33.4 | 33.3 | 7.5 | 0 |
| [catalogue-slope-after inhabited](../visual-review/bot1222/catalogue-slope-after-1.json) | [12.5 h](../visual-review/bot1222/catalogue-slope-after-1-0.jpg) · [16.75 h](../visual-review/bot1222/catalogue-slope-after-1-1.jpg) · [9.5 h](../visual-review/bot1222/catalogue-slope-after-1-2.jpg) · [16.75 h](../visual-review/bot1222/catalogue-slope-after-1-3.jpg) · [8.5 h](../visual-review/bot1222/catalogue-slope-after-1-4.jpg) · [15.75 h](../visual-review/bot1222/catalogue-slope-after-1-5.jpg) | 29.5–60 | 50.1 | 100 | 7.5 | 0 |


### Corrections after the first review

[Original study](../visual-review/bot1222/catalogue-grade-before-detail.jpg) · [Corrected study](../visual-review/bot1222/catalogue-grade-detail.jpg) · [Full sheet with 82 forms](../visual-review/bot1222/full-02.jpg) · [Both offerings in their vessels](../visual-review/bot1222/catalogue-repeat-0-5.jpg)

The register now covers 101 entries, comprising 120 forms including 29 tied to 17 scene files. There are 82 photographic specimens. Four olives meet the soil on the plate. Every vertex above the cut survived the independent check. The grove examples stand 5.42 m and 5.81 m above grade, the Tripods olive 5.42 m and the sacred olive 4.81 m. The study cut does not touch city roots. The red bar spans half a metre. Other captions can include underground support wood.

I added the street olive and its floor litter, two votive sprays, the mixed court plantings and painted Dipylon leaves. Nine leafy stems in the amphora carry three berry forms each. Fifteen flowering stems are in the bowl. Seven ground textures are now distinguished. The existing potted scan is **on hold**. The table also distinguishes the water-supported grass scan from dry verge tufts. The first and current editable-file and placement lists have identical SHA-256 digests when serialized as two arrays. No outside maker has been reassigned.

[Original test and study files](../visual-review/bot1222/catalogue-after-checks.txt) · [All original and first replay times](../visual-review/bot1222/catalogue-after-times.json) · [Tests and digests after correction](../visual-review/bot1222/catalogue-grade-checks.txt) · [Comparison on original plant modules](../visual-review/bot1222/catalogue-grade-replay.txt) · [Second field measurements](../visual-review/bot1222/catalogue-repeat-times.json)

The 30-file run passed **199/202**. The Peripatos carrier test measured 341 exposed routes and 156 west routes, against 268 and 122 expected. The other two failures are the tree at −362.739, −524.840 on the Panathenaic Way and its enclosing test. A control with all the earlier city sources gave different results. Replacing only the 15 changed plant modules in the test process reproduced all three failures at the same two assertions. I left the geometry of the streets and all test limits alone. The five offline register and atlas checks passed again after the wording corrections.

For these catalogue changes the photographed live city is a control. The study module is absent from the running city. All 34 moving architecture legs and 29 of 34 inhabited legs passed the first replay. In the second run, the South Stoa was first, the downhill Itonian view second and third, and its clear uphill angle fourth. The next four show the Tripods, offerings, grass and Olympieion. **25/32 moving legs passed**. The architecture run missed 30 fps at the two identical downhill Itonian views and at the Olympieion. One inhabited South Stoa approach missed, and a stationary Itonian frame took 100.1 ms. The lowest stationary rates were 20.00 and 21.01 fps.


| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [catalogue-repeat architecture](../visual-review/bot1222/catalogue-repeat-0.json) | [13.75 h](../visual-review/bot1222/catalogue-repeat-0-0.jpg) · [8.75 h](../visual-review/bot1222/catalogue-repeat-0-1.jpg) · [8.75 h](../visual-review/bot1222/catalogue-repeat-0-2.jpg) · [12.5 h](../visual-review/bot1222/catalogue-repeat-0-3.jpg) · [15.6 h](../visual-review/bot1222/catalogue-repeat-0-4.jpg) · [10.15 h](../visual-review/bot1222/catalogue-repeat-0-5.jpg) · [16.85 h](../visual-review/bot1222/catalogue-repeat-0-6.jpg) · [9.5 h](../visual-review/bot1222/catalogue-repeat-0-7.jpg) | 27.5–58.1 | 100 | 66.7 | 1 | 0 |
| [catalogue-repeat inhabited](../visual-review/bot1222/catalogue-repeat-1.json) | [13.75 h](../visual-review/bot1222/catalogue-repeat-1-0.jpg) · [8.75 h](../visual-review/bot1222/catalogue-repeat-1-1.jpg) · [8.75 h](../visual-review/bot1222/catalogue-repeat-1-2.jpg) · [12.5 h](../visual-review/bot1222/catalogue-repeat-1-3.jpg) · [15.6 h](../visual-review/bot1222/catalogue-repeat-1-4.jpg) · [10.15 h](../visual-review/bot1222/catalogue-repeat-1-5.jpg) · [16.85 h](../visual-review/bot1222/catalogue-repeat-1-6.jpg) · [9.5 h](../visual-review/bot1222/catalogue-repeat-1-7.jpg) | 27.4–60 | 66.7 | 100.1 | 0.9 | 0 |


**Second verdict.** botany-reader22 passed the catalogue, register and 82 illustrated forms. All 13 focused checks passed. The reader returned field timing, with 10 of 16 architecture legs and 15 of 16 inhabited legs clearing the budget. The camera facing the plinth stopped within a metre. The visible uphill sprig and both Tripods views passed. This is the second return for the field issue. It remains with the performance and scene owners.

### Black blades below the Ilissos trees

[Normal view](../visual-review/bot1222/ilissos-scan-0-on.jpg) · [Grass draw hidden](../visual-review/bot1222/ilissos-scan-0-absent.jpg) · [Solid-colour diagnostic](../visual-review/bot1222/ilissos-scan-0-solid.jpg) · [Native proportions only](../visual-review/bot1222/ilissos-scan-0-proportion.jpg) · [Restored control](../visual-review/bot1222/ilissos-scan-0-return.jpg) · [Draw and camera record](../visual-review/bot1222/ilissos-scan-0.json) · [Pixel counts](../visual-review/bot1222/ilissos-scan-0-analysis.json)

In one temporary Chrome tab I isolated the existing 385 grass instances without moving the camera or the planting. The 512 × 512 diffuse texture is fully opaque. Its 222,226 pure black texels include samples at 105 of 1,399 triangle centres. The actual WebGL material uses the ordinary leaf finish with a 0.2 alpha threshold. It lacks the colour clamp and custom lighting nodes in the scene code. A higher alpha threshold alone cannot remove opaque black.

In the same foreground rectangle there were 13,819 dark pixels in the first control, 16 with the draw hidden, 193 with a flat straw map, 11,738 with only the axis stretch removed and 14,089 in the restored control. Wind changes a few edges. The texture and material need attention even at native proportions. The browser experiments are diagnostic. No scene, shader or asset file was changed. I reported this to the scene owners.

## Upright baskets of olives, figs and pomegranates

[Full library sheet used to select the baskets](../visual-review/bot1222/full-02.jpg) · [Original study](../visual-review/bot1222/fruit-before.jpg) · [Revised study](../visual-review/bot1222/fruit-after.jpg) · [Larger original](../visual-review/bot1222/fruit-before-detail.jpg) · [Larger revision](../visual-review/bot1222/fruit-after-detail.jpg)

| Original fills in the wicker | Revised fills in the same wicker |
| --- | --- |
| [![Old fruit, large and compact](../visual-review/bot1222/fruit-before-baskets.png)](../visual-review/bot1222/fruit-before-baskets.png) | [![Revised fruit, large and compact](../visual-review/bot1222/fruit-after-baskets.png)](../visual-review/bot1222/fruit-after-baskets.png) |

The studio pair uses the real woven shell with a plain material so its surface finish cannot obscure the fruit. Top row shows the full geometry. The lower row is the compact load from a lower angle. The study images above use the library's isolated specimens. The extra studio render used a private copy of each builder. All eight geometry and colour digests, including both bread loads, match the corresponding files in this checkout.

### August references and interpretation

- **Figs.** The [August photograph in Attica](https://commons.wikimedia.org/wiki/File:Ficus_carica_fruits_-_ώριμα_σύκα.jpg) and [Markopoulo harvest calendar](https://www.atticafigs.gr/en/home-page/) support ripe figs in August. The [green Markopoulo fig](https://www.atticafigs.gr/wp-content/uploads/2019/07/SykaVasilika.jpg) has soft ribs and an angled neck. The [dark Markopoulo fig](https://www.atticafigs.gr/wp-content/uploads/2019/07/SykaMayra.jpg) is squat with a pale stalk. Both informed the varied skins and waxy bloom. Assigning a modern cultivar to a Classical stall would be speculative.
- **Olives.** The [Athens National Garden description and photographs of olive](https://green-athens.gr/en/olea-europaea/) show the range from nearly round to elliptical. On the tree, the summer crop stays green. I treated the baskets as a conjectural mixture of preserved olives. [Aristophanes, Peace](https://topostext.org/work/61) mentions baskets of fresh and dried figs and lists olives separately. [The Acharnians](https://www.gutenberg.org/files/3012/3012-h/3012-h.htm) also includes olives as food. Neither fixes a local preservation method or the quantities shown here.
- **Pomegranates.** An [Athens photograph from 6 August 2023](https://commons.wikimedia.org/wiki/File%3APomegranate_fruit_%28Punica_granatum%29_in_Athens_on_August_6%2C_2023.jpg) shows warm cheeks, yellow-green shoulders and a persistent pointed calyx. Compare [NC State on pomegranate form and scale](https://plants.ces.ncsu.edu/plants/punica-granatum/) and [Valamoti on the pomegranate in Greece](https://portal.greekfarms.gov.gr/en/pomegranates/). Bulk sale by late August is uncertain. The mixed colours suggest early fruit. The number, ripeness and arrangement of the fruits and the choice of five sepals are conjectural.

### First revision

The old loads showed regular concentric rows on a flat-coloured cap. Small pomegranate necks all faced up. Figs were the same purple at every stall. In `basketFill` the same crop seeds now produce a settled layer of individually tilted fruit over darker, partly buried pieces. Both detail levels share the centres, tints and orientations. The second layer uses only its visible shoulders, so the darkest gaps still show some simplified fill. Some pieces overlap where their simplified surfaces meet. A single instanced load still repeats within each crop. Existing stall rotation and tint are unchanged.

| Load | Full triangles, before → after | Compact triangles, before → after | Exposed backing in full model | Exposed backing in compact model |
| --- | ---: | ---: | ---: | ---: |
| Olive | 9,090 → 9,016 | 9,090 → 5,800 | 15.22% → 13.90% | 15.22% → 17.55% |
| Fig | 6,834 → 6,628 | 2,214 → 2,200 | 19.47% → 14.32% | 33.02% → 19.27% |
| Pomegranate | 2,834 → 2,645 | 1,154 → 1,145 | 37.70% → 13.12% | 42.54% → 16.55% |

[Old surfaces](../visual-review/bot1222/fruit-original-shape.json) · [New surfaces and contacts](../visual-review/bot1222/fruit-final-shape.json) · [Original mesh data](../visual-review/bot1222/fruit-original.json) · [Revised mesh data](../visual-review/bot1222/fruit-final.json)

The backing percentages sample a 320 × 320 overhead projection within 205 mm of the centre. Compact olives trade 2.33 percentage points of cover for 3,290 fewer triangles. All 417 components across the three crops contact the pile at both sizes. Each revised load has its old base and maximum to the precision of the vertex buffer. Bread and wicker are unchanged by hash. The separate tipped basket spills, loose drops, flowering pots and altar pile are untouched.

**Tests.** 103 of 105 passed across the five required files, overnight regressions, bible, market frames, stock, allocations, flower dressing, GL market, festival and garland stalls and market arrival. Only the existing Panathenaic Way planting at (−362.739, −524.840) and its parent test failed. The desk reported 672 tasks, 50 rechecks and the stale timeline index. The original 44 moving legs include nine below 30 fps and one additional leg above 100 ms.
### Market walks

[Camera matches](../visual-review/bot1222/gallery-fruit.json) · [Frames and aggregate results](../visual-review/bot1222/fruit-all-routes.json) · [Settling, load and moving percentiles](../visual-review/bot1222/fruit-final-times.json) · [Checks and source hashes](../visual-review/bot1222/fruit-after-checks.txt)

Move the divider over the [compact figs](PLANTS-OVERNIGHT.html#market-fig), [full fig load](PLANTS-OVERNIGHT.html#market-figs-full), [olives in shade](PLANTS-OVERNIGHT.html#market-rack) or [mixed ripeness beside the pots](PLANTS-OVERNIGHT.html#market-pome). Walk toward the [florist](PLANTS-OVERNIGHT.html#market-away) or the [crossing](PLANTS-OVERNIGHT.html#market-bridge). The [stair camera](PLANTS-OVERNIGHT.html#market-stone) records an obstruction. A projected centre inside the camera does not prove the object can be seen.

Native 1440 × 810 WebGL 2. All 22 starting views matched in mode, time and angle. Distant and obstructed approaches stayed in the timing set. Overall, 34/44 moving legs met both limits before, 43/44 after. Weighted rates were 44.37 and 57.61 fps and moving p95 fell from 50.0 to 16.8 ms. The longest moving interval fell from 133.4 to 83.4 ms. The longest stationary interval after the change was exactly 100.0 ms. Load and timing differences on a shared computer cannot be attributed to the baskets alone.

The remaining miss was the inhabited return from behind a wall at (−350.68, −469.30), 26.70 fps compared with the original 17.46 fps. One slow render call there recorded 16.67 million city triangles, 25.8 ms drawing the city and 19.3 ms on water. The civic growth update took 2.7 ms in that call. Static meshes such as the fruit are included in the city draw, so that growth measurement alone cannot isolate their cost.

| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [fruit-before architecture](../visual-review/bot1222/fruit-before-0.json) | [9.5 h](../visual-review/bot1222/fruit-before-0-0.jpg) · [9.5 h](../visual-review/bot1222/fruit-before-0-1.jpg) · [15.75 h](../visual-review/bot1222/fruit-before-0-2.jpg) · [12.25 h](../visual-review/bot1222/fruit-before-0-3.jpg) · [16.75 h](../visual-review/bot1222/fruit-before-0-4.jpg) · [13.5 h](../visual-review/bot1222/fruit-before-0-5.jpg) · [9.5 h](../visual-review/bot1222/fruit-before-0-6.jpg) | 26.2–60 | 66.7 | 50.1 | 2.6 | 0 |
| [fruit-before inhabited](../visual-review/bot1222/fruit-before-1.json) | [9.5 h](../visual-review/bot1222/fruit-before-1-0.jpg) · [9.5 h](../visual-review/bot1222/fruit-before-1-1.jpg) · [15.75 h](../visual-review/bot1222/fruit-before-1-2.jpg) · [12.25 h](../visual-review/bot1222/fruit-before-1-3.jpg) · [16.75 h](../visual-review/bot1222/fruit-before-1-4.jpg) · [13.5 h](../visual-review/bot1222/fruit-before-1-5.jpg) · [9.5 h](../visual-review/bot1222/fruit-before-1-6.jpg) | 17.5–54.4 | 83.4 | 83.3 | 2.6 | 0 |
| [fruit-after architecture](../visual-review/bot1222/fruit-after-0.json) | [9.5 h](../visual-review/bot1222/fruit-after-0-0.jpg) · [9.5 h](../visual-review/bot1222/fruit-after-0-1.jpg) · [15.75 h](../visual-review/bot1222/fruit-after-0-2.jpg) · [12.25 h](../visual-review/bot1222/fruit-after-0-3.jpg) · [16.75 h](../visual-review/bot1222/fruit-after-0-4.jpg) · [13.5 h](../visual-review/bot1222/fruit-after-0-5.jpg) · [9.5 h](../visual-review/bot1222/fruit-after-0-6.jpg) | 59.2–60 | 33.4 | 33.4 | 2.6 | 0 |
| [fruit-after inhabited](../visual-review/bot1222/fruit-after-1.json) | [9.5 h](../visual-review/bot1222/fruit-after-1-0.jpg) · [9.5 h](../visual-review/bot1222/fruit-after-1-1.jpg) · [15.75 h](../visual-review/bot1222/fruit-after-1-2.jpg) · [12.25 h](../visual-review/bot1222/fruit-after-1-3.jpg) · [16.75 h](../visual-review/bot1222/fruit-after-1-4.jpg) · [13.5 h](../visual-review/bot1222/fruit-after-1-5.jpg) · [9.5 h](../visual-review/bot1222/fruit-after-1-6.jpg) | 26.7–60 | 83.4 | 100 | 2.6 | 0 |
| [fruit-stalls-before architecture](../visual-review/bot1222/fruit-stalls-before-0.json) | [10.75 h](../visual-review/bot1222/fruit-stalls-before-0-0.jpg) · [15.25 h](../visual-review/bot1222/fruit-stalls-before-0-1.jpg) · [10.25 h](../visual-review/bot1222/fruit-stalls-before-0-2.jpg) · [12.5 h](../visual-review/bot1222/fruit-stalls-before-0-3.jpg) | 21.3–60 | 133.4 | 99.9 | 9.2 | 0 |
| [fruit-stalls-before inhabited](../visual-review/bot1222/fruit-stalls-before-1.json) | [10.75 h](../visual-review/bot1222/fruit-stalls-before-1-0.jpg) · [15.25 h](../visual-review/bot1222/fruit-stalls-before-1-1.jpg) · [10.25 h](../visual-review/bot1222/fruit-stalls-before-1-2.jpg) · [12.5 h](../visual-review/bot1222/fruit-stalls-before-1-3.jpg) | 21–59.5 | 83.4 | 83.3 | 9.1 | 0 |
| [fruit-stalls-after architecture](../visual-review/bot1222/fruit-stalls-after-0.json) | [10.75 h](../visual-review/bot1222/fruit-stalls-after-0-0.jpg) · [15.25 h](../visual-review/bot1222/fruit-stalls-after-0-1.jpg) · [10.25 h](../visual-review/bot1222/fruit-stalls-after-0-2.jpg) · [12.5 h](../visual-review/bot1222/fruit-stalls-after-0-3.jpg) | 59.2–60 | 33.4 | 33.5 | 8.7 | 0 |
| [fruit-stalls-after inhabited](../visual-review/bot1222/fruit-stalls-after-1.json) | [10.75 h](../visual-review/bot1222/fruit-stalls-after-1-0.jpg) · [15.25 h](../visual-review/bot1222/fruit-stalls-after-1-1.jpg) · [10.25 h](../visual-review/bot1222/fruit-stalls-after-1-2.jpg) · [12.5 h](../visual-review/bot1222/fruit-stalls-after-1-3.jpg) | 55.3–60 | 33.5 | 33.5 | 8.7 | 0 |

### First independent return and correction

[Original load by the trough](../visual-review/bot1222/fruit-cross-0-3.jpg) · [First revision](../visual-review/bot1222/fruit-cross-0-2.jpg) · [First counter comparison](PLANTS-OVERNIGHT.html#fruit-shade) · [Architecture](../visual-review/bot1222/fruit-cross-0.json) · [Inhabited](../visual-review/bot1222/fruit-cross-1.json) · [Same-tab results](../visual-review/bot1222/fruit-cross-summary.json) · [Frame rates](../visual-review/bot1222/fruit-cross-times.json)

At the Eridanos footbridge, the loaded basket at **(−433.8, −548.4)** is buried. I cast vertical rays against the actual bridge stones. Every original fruit vertex (2,229) and every vertex in the first revision (1,431) was 17.12–392.67 mm below a tread. Only 30 of 864 wicker vertices cleared the steps. The centre tread is at 57.3384 m, above the highest fruit at 57.3213 m. The adjacent empty basket also enters a step. Recorded with the roads and stock owners. Both the counter and the ground basket by the trough provide unobstructed views elsewhere.

The same-tab comparison switched only the three district crop loads, the florist mounds and the compact shop pomegranates. It retained the existing instance tints and positions. The merged ground and tipped baskets stayed revised. All ten moving legs in architecture passed in both conditions. In the inhabited scene the old load passed ten and the first revision passed nine. The reverse at the wall dropped from 37.73 to 26.91 fps in that order. The alternative order is tested below. This effect is confounded by load, shadows and the moving crowd.

**botany-reader22 returned the first revision.** The reader accepted the skin variation, summer interpretation, scale and fruit-to-pile contact. The hidden backing left a roughly 2.5 mm gap inside the tall baskets. Three of twenty pomegranate crowns at the florist had no front-facing sepals. The reader also requested a repeat of the slow return in the opposite order. The crossing needs a separate placement fix.

[Corrected study](../visual-review/bot1222/fruit-cup.jpg) · [Enlarged study](../visual-review/bot1222/fruit-cup-detail.jpg) · [Corrected wicker comparison](../visual-review/bot1222/fruit-cup-baskets.png) · [Mesh data](../visual-review/bot1222/fruit-cup-mesh.json) · [Packing](../visual-review/bot1222/fruit-cup-shape.json)

- The backing grew from 250 to 254.5 mm radius under the shoulder. [Before](../visual-review/bot1222/fruit-shell-first.json) and [after radial measurements](../visual-review/bot1222/fruit-cup-wall.json) use actual high, low and florist basket geometry plus the district profile. All revised supports reach the weave. The minimum sampled distance to the **outside** face is 6.695 mm.
- Each calyx now folds over its own dark centre. Both sizes have five tips visible along the fruit axis, with no open edges or inverted average normals on the tested pieces. See the [first](../visual-review/bot1222/fruit-first-crowns.json) and [revised orientation checks](../visual-review/bot1222/fruit-cup-orientation.json). Those are facing tests. The wall and the other fruit can still hide a crown.
- The full pomegranate load now has **2,445 triangles** and the compact one **1,148**, both below the original budgets. The overhead backing measurements are 13.02% and 18.52%. A deeper dry calyx colour and a smaller yellow flush keep all six existing shop multipliers within the linear colour range before lighting. [First palette](../visual-review/bot1222/fruit-first-pigment.json) · [Revised palette](../visual-review/bot1222/fruit-cup-pigment.json).
- Two new regression tests cover the tall shell fit, five closed tips and their lighting normals. 105 of 107 passed. The Panathenaic Way planting and its parent test are still red. The coordination check still reports the stale visual index and 50 tasks to recheck.

### Matched walks with the corrected loads

[Full counter](PLANTS-OVERNIGHT.html#market-corrected) · [Compact shop](PLANTS-OVERNIGHT.html#market-small) · [Florist](PLANTS-OVERNIGHT.html#market-sepals) · [Ground load](PLANTS-OVERNIGHT.html#market-trough) · [Wicker under the bridge](PLANTS-OVERNIGHT.html#market-stair) · [Architecture record](../visual-review/bot1222/fruit-cup-seat-0.json)

Each of the six architecture pairs has identical eye coordinates. Only the upright district, florist and shop loads switch. The separate merged and tipped meshes remain revised. The measured key presses in this alternating test last at least 3.2 seconds each. Original loads ran at 60 fps with a 16.8 ms peak. The corrected loads ran at 57.83–60 fps with a 49.9 ms peak. In four warm construction samples, building the set took 7.0–7.5 ms originally and 4.9–5.7 ms after. These samples exclude initial game loading. All **1,331** revised fruit vertices by the bridge are still under a tread. The highest point is unchanged.

The [first inhabited comparison](../visual-review/bot1222/fruit-cup-pass-1.json) raised two diagnostic errors. The visibility check knew the district and florist names. The [original shop](../visual-review/bot1222/fruit-cup-pass-1-12.jpg) and [revised shop](../visual-review/bot1222/fruit-cup-pass-1-13.jpg) were both present at 1.69 m in the recorded scene. I added a shop-specific check that requires the actual compact batch, the expected triangle count (1,154 or 1,148) and a distance below four metres. I repeated the whole comparison. The earlier wall returns were 41.97, 42.06 and 41.66 fps originally and 40.42, 41.04 and 41.66 fps with the correction.


[Populated counter](PLANTS-OVERNIGHT.html#market-staff) · [Wall control](PLANTS-OVERNIGHT.html#market-audience) · [Inhabited record](../visual-review/bot1222/fruit-cup-seat-1.json) · [Combined checks and hashes](../visual-review/bot1222/fruit-cup-checks.txt) · [Movement, scale and p95](../visual-review/bot1222/fruit-cup-times.json) · [Construction, cameras and tread heights](../visual-review/bot1222/fruit-cup-summary.json)

All 14 comparisons have identical measured eye coordinates, fixed native scale, no capture errors and **56 of 56 passing moving legs**. Loading the tab took 28.50 s in architecture and 31.37 s with people present. With people, the original range was 41.04–60 fps and the revision ran at 40.94–60 fps. The moving 95th percentile was 33.3 ms in both conditions. The longest frames were 33.5 and 33.4 ms moving and 33.4 and 50 ms settling respectively. The warm construction samples took 6.5–6.9 ms originally and 4.3–5.2 ms revised.

| Return at the wall | First load shown | Original fps | Revised fps | Original / revised displacement |
|---|---|---:|---:|---:|
| 1 | Revised | 41.04 | 42.28 | 8.73 / 8.73 m |
| 2 | Original | 42.59 | 40.94 | 8.78 / 8.63 m |
| 3 | Revised | 42.59 | 41.75 | 8.68 / 8.77 m |

The earlier 26.91 fps return did not recur. The measured differences change sign. The bridge fixture is still a placement problem. At the scale of this test, the measurements support the corrected upright loads on these walks only.


**Second independent verdict at 10:50 UTC** · botany-reader22 passed the upright olive, fig and pomegranate meshes and the sampled timing. The reader traced all 417 pieces per size into the support. The minimum overlap was 2.58 mm and the smallest outer clearance was 6.69 mm. In the [first florist view](../visual-review/bot1222/fruit-after-0-3.png), three crowns read as dots. Rays from the same [corrected camera](../visual-review/bot1222/fruit-cup-seat-0-2.png) reached all five tips of each. The reader checked all 28 camera photographs, both population modes, the six shop tints and all return samples. Maximum pre-light colour was 0.968 in the compact pomegranate. The worst individual moving-leg p95 was 16.8 ms in architecture and 33.4 ms inhabited.

The compact load still shows some angular faces and dark backing at [shop distance](../visual-review/bot1222/fruit-cup-seat-1-13.jpg). Early pomegranate sales and olive preparation remain conjectural. The critic excluded the buried basket from the placement verdict. Its relocation and the existing street-tree failure remain with the layout owners.


## Street grasses and the low sward

[Original study](../visual-review/bot1222/drywalk-before.jpg) · [Enlarged](../visual-review/bot1222/drywalk-before-detail.jpg) · [Summit](../visual-review/bot1222/drywalk-before-0-0.jpg) · [Market turf](../visual-review/bot1222/drywalk-before-0-3.jpg) · [Baseline timing](../visual-review/bot1222/drywalk-before-times.json)

The 82-form sheet and views beside the fruit stalls showed three problems. Smilo radiated around a hole and lost the whole spray at the distance change. The wall barley had four evenly spaced bristles along a vertical line below a leaning tip. On the ground, wide pale wedges made repeated stars beside the florist. This pass includes the fine interstitial sward and the trampled mat. It leaves cultivated barley and straw props unchanged.

### Evidence for the summer interpretation

- [Agricultural University of Athens, Environments 11, 16, Table 6](https://www.mdpi.com/2076-3298/11/1/16) records *Oryzopsis miliacea* (smilo) at 12.42% and *Hordeum murinum* at 2.48% in the modern Agora column. *Cynodon dactylon* was absent from that column. The sample concerns vegetation of current archaeological monuments. It cannot provide street densities or species locations in 406 BCE.
- The [Kavousi botanical trail photograph](https://sentierbotaniquekavousi.com/piptatherum-miliaceum-2/) shows a tight, tangled pale crown and green blades under the taller shoots. The [July Mediterranean stand at La Mata](https://commons.wikimedia.org/wiki/File%3APiptatherum_miliacium_Habitus_2010-7-11_LagunadelaMata.jpg) has sprays bending over living foliage. [AusGrass, Piptatherum miliaceum](https://keys.lucidcentral.org/keys/v3/AusGrass/key/AusGrass/Media/Html/Piptathe/PIPMIL.HTML) gives 5–10 mm blades, open panicles with branches in whorls and 3 mm spikelets. I used that key for dimensions. The 3 cm spikelet figure on the trail sign conflicts with it. The lower, cropped city stature is retained.
- The [April grass in Karéas, Attica](https://2steps.gr/index.aspx?lang=fr&xkey=3101) shows the sweep of a long-bristled spike. [Grace and Jeffree, wall barley photographs](https://botsoc.scot/2023/08/27/plant-of-the-week-28th-august-2023-wall-barley-hordeum-murinum/) show the close-set triplets and how the awns thin as spikelets fall. Their observations are from Britain. I used the forms at right in their shedding sequence for the dry proxy. The [2 September Drosiá photograph](https://2steps.gr/index.aspx?lang=fr&xkey=913) has a green, short-bristled head and no clear long two-rowed pattern. I excluded it as a colour and identity guide.
- The [Attica Botanical Park description and photograph of agriada](https://www.votanikoparkoattikis.gr/gallery/agriada) support a low, drought-tolerant spreading grass. [University of Texas, Cynodon dactylon](https://w3.biosci.utexas.edu/prc/K12/pages/Cynodon%20dactylon.html) describes slender runners, rooted nodes and alternating leaves. The trampled mat represents a mixed turf. Its name also mentions knotgrass, without a separate identified broadleaf. The green fraction and extent of wear in August are conjectural.

### Runtime diagnosis

In [civic-growth.js](../../src/world/civic-growth.js) the smilo draw changes from `straw` to `strawFar` at **17 m horizontal distance**. The draw can stay queued out to 58 m. [The finishing code](../../src/materials/gl-finish.js) uses the [stubble vertex shader](../../src/materials/gl-finish-shader.js). It scales the plants down from 12 to 20 m using three-dimensional camera distance, independently of the growth queue. At 17 m, the mathematical scale is 31.64%. The two meshes keep their respective original height limits. Roots, wind, camera and instance tint are considered separately. No shader, camera, density, collision or placement changes.

The [first survey](../visual-review/bot1222/smilo-before-0.json) placed one [long camera inside masonry](../visual-review/bot1222/smilo-before-0-4.jpg). I excluded that route from comparisons. [This approach](../visual-review/bot1222/drywalk-before-0-1.jpg) starts on the summit grass and moves 12.2 m. In the seven regular baseline views, the 14 architecture legs ran at 58.33–60 fps with a 33.4 ms peak. The 14 inhabited legs ran at 48.11–60 fps with a 66.7 ms peak. All used fixed 1,440 × 810 and all 28 passed.

### What changed and what the slope exposed

[Study before](../visual-review/bot1222/drywalk-before.jpg) · [Study after](../visual-review/bot1222/drywalk-after.jpg) · [Large before](../visual-review/bot1222/drywalk-before-detail.jpg) · [Large after](../visual-review/bot1222/drywalk-after-detail.jpg) · [Geometry and trial measurements](../visual-review/bot1222/drywalk-geometry.json)

The smilo tussock has 84 bent blades around nine flowering stems. Short, pale sprays open at two heights. Some blades keep a green base. Seven of the 34 wall barley stalks retain substantial awns. The rest have broken or shed most of theirs. The low sward grows in small fans. The trampled mat now spreads along 13 dark runners with alternating narrow blades. In the [morning shade beside the olives](../visual-review/bot1222/drywalk-after-0-3.jpg) they break up the pattern of [repeated straw stars](../visual-review/bot1222/drywalk-before-0-3.jpg). These proportions are conjectural.

| Form | Triangles, earlier → revised | Vertices, earlier → revised |
|---|---:|---:|
| Smilo | 333 → 331 | 627 → 571 |
| Distant smilo | 20 → 20 | 60 → 48 |
| Wall barley | 204 → 199 | 476 → 335 |
| Low sward | 74 → 74 | 222 → 167 |
| Trampled mat | 219 → 219 | 657 → 403 |

I discarded a first sward trial with 0.0406 m² of blade surface above soil at unit scale. It overwhelmed the ground between tufts. The revision has 0.0093 m², up from 0.0031 m². The outer radius contracts from 46 to 23 cm. All five templates keep their earlier top and bottom heights, origin, material keys and seed draws. Every leaf and head now has a path of shared vertices to a buried base.

The [17 m projection test](../visual-review/bot1222/drywalk-switch.json) estimates how much of the plant remains when the renderer switches models. It uses 16 bearings, three wind values and 12 samples per pixel axis on level ground. Average covered area went from 5.01 to 0.73 square pixels at the old switch. It now goes from 7.55 to 7.64. Broad overlapping leaves in the distant study account for that result. **Visible height still falls from 7.8 to 4.1 pixels** because the distant template must keep its shorter height. Fine blades can still flicker in the real image. The projection omits light, shading and pixel aliasing.

[Close roots and basket](../visual-review/bot1222/drywalk-anchor.json) · [All slope samples](../visual-review/bot1222/drywalk-slope.json) · [Live draw records](../visual-review/bot1222/turf-field-0.json)

The first reduced sward still left separate roots up to 9.9 cm above the slope. Wall barley had the same problem up to 2.4 cm. Bringing the bases inward kept blade tips spread apart. I checked 605,866 below-origin vertices in 7,443 distinct draw transforms, including repeats of a physical root viewed at different distances. At least one vertex in each connected part now reaches the sampled ground by 7.9 mm or more. The calculation uses the core terrain triangles and the shader scale. It cannot certify access or contact with other objects.

**Placement remains open.** [The wicker basket](../visual-review/bot1222/dryedge-before-0-4.jpg) at (−341.5, −435.6) has smilo rooted just 9.5 mm from its centre. The top of that plant is 33.2 cm above the rim. Both meshes pierce the inside floor in still air, with 71 earlier and 119 revised triangles intersecting that face. No amount of shaping the sprays can move the root outside the basket. I notified the placement owner and left the coordinates alone.
### Live comparison

[Walk through the grass](PLANTS-OVERNIGHT.html#grass-summit) · [Compare 16 angles and three winds](../visual-review/bot1222/drywalk-switch.html) · [Check the basket](../visual-review/bot1222/dryedge-after-0-4.jpg) · [Timing and host logs](../visual-review/bot1222/drywalk-all.json) · [Hashes and tests](../visual-review/bot1222/drywalk-after-checks.txt)

All 20 camera pairs have matching eye positions and settings. The six interactive comparisons include a walk away from the close tussock, two turns under the stalls and the shaded slope. All 192 enlarged silhouettes match the measured subpixel counts. The photographs show a fuller crown in direct light. The difference between sun and deep shade is still pronounced.

All 40 earlier and 40 revised movement legs passed. The main architecture walk averaged 59.84 fps after the change, up from 59.80. With inhabitants the averages were 56.92 and 56.72 fps respectively. These small differences are within run-to-run variation. All three new regressions passed. The combined run passed 68/70 checks. The existing tree on the Panathenaic Way at (−362.739, −524.840) and the parent test still fail. The desk check counted 672 tasks, 50 to recheck, and failed the stale visual index.

| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [drywalk-before architecture](../visual-review/bot1222/drywalk-before-0.json) | [11.5 h](../visual-review/bot1222/drywalk-before-0-0.jpg) · [11.5 h](../visual-review/bot1222/drywalk-before-0-1.jpg) · [16.75 h](../visual-review/bot1222/drywalk-before-0-2.jpg) · [9.5 h](../visual-review/bot1222/drywalk-before-0-3.jpg) · [10.75 h](../visual-review/bot1222/drywalk-before-0-4.jpg) · [8.5 h](../visual-review/bot1222/drywalk-before-0-5.jpg) · [17.65 h](../visual-review/bot1222/drywalk-before-0-6.jpg) | 58.3–60 | 33.4 | 33.4 | 11.2 | 0 |
| [drywalk-before inhabited](../visual-review/bot1222/drywalk-before-1.json) | [11.5 h](../visual-review/bot1222/drywalk-before-1-0.jpg) · [11.5 h](../visual-review/bot1222/drywalk-before-1-1.jpg) · [16.75 h](../visual-review/bot1222/drywalk-before-1-2.jpg) · [9.5 h](../visual-review/bot1222/drywalk-before-1-3.jpg) · [10.75 h](../visual-review/bot1222/drywalk-before-1-4.jpg) · [8.5 h](../visual-review/bot1222/drywalk-before-1-5.jpg) · [17.65 h](../visual-review/bot1222/drywalk-before-1-6.jpg) | 48.1–60 | 66.7 | 66.8 | 9.9 | 0 |
| [drywalk-after architecture](../visual-review/bot1222/drywalk-after-0.json) | [11.5 h](../visual-review/bot1222/drywalk-after-0-0.jpg) · [11.5 h](../visual-review/bot1222/drywalk-after-0-1.jpg) · [16.75 h](../visual-review/bot1222/drywalk-after-0-2.jpg) · [9.5 h](../visual-review/bot1222/drywalk-after-0-3.jpg) · [10.75 h](../visual-review/bot1222/drywalk-after-0-4.jpg) · [8.5 h](../visual-review/bot1222/drywalk-after-0-5.jpg) · [17.65 h](../visual-review/bot1222/drywalk-after-0-6.jpg) | 58.6–60 | 33.4 | 33.4 | 11.2 | 0 |
| [drywalk-after inhabited](../visual-review/bot1222/drywalk-after-1.json) | [11.5 h](../visual-review/bot1222/drywalk-after-1-0.jpg) · [11.5 h](../visual-review/bot1222/drywalk-after-1-1.jpg) · [16.75 h](../visual-review/bot1222/drywalk-after-1-2.jpg) · [9.5 h](../visual-review/bot1222/drywalk-after-1-3.jpg) · [10.75 h](../visual-review/bot1222/drywalk-after-1-4.jpg) · [8.5 h](../visual-review/bot1222/drywalk-after-1-5.jpg) · [17.65 h](../visual-review/bot1222/drywalk-after-1-6.jpg) | 47.6–60 | 66.7 | 50 | 9.9 | 0 |
| [dryedge-before architecture](../visual-review/bot1222/dryedge-before-0.json) | [10.5 h](../visual-review/bot1222/dryedge-before-0-0.jpg) · [11.5 h](../visual-review/bot1222/dryedge-before-0-1.jpg) · [17.25 h](../visual-review/bot1222/dryedge-before-0-2.jpg) · [16.75 h](../visual-review/bot1222/dryedge-before-0-3.jpg) · [16.75 h](../visual-review/bot1222/dryedge-before-0-4.jpg) · [8.5 h](../visual-review/bot1222/dryedge-before-0-5.jpg) | 54.2–60 | 33.4 | 33.4 | 11.2 | 0 |
| [dryedge-after architecture](../visual-review/bot1222/dryedge-after-0.json) | [10.5 h](../visual-review/bot1222/dryedge-after-0-0.jpg) · [11.5 h](../visual-review/bot1222/dryedge-after-0-1.jpg) · [17.25 h](../visual-review/bot1222/dryedge-after-0-2.jpg) · [16.75 h](../visual-review/bot1222/dryedge-after-0-3.jpg) · [16.75 h](../visual-review/bot1222/dryedge-after-0-4.jpg) · [8.5 h](../visual-review/bot1222/dryedge-after-0-5.jpg) | 55.9–60 | 33.4 | 16.8 | 11.2 | 0 |

### Independent checks and the two nearby jars

[Enlarged view of the jars](PLANTS-OVERNIGHT.html#grass-jar-contact) · [Mesh intersections](../visual-review/bot1222/grass-jars.json) · [Replay timings](../visual-review/bot1222/grass-jar-replay.json) · [Whole library after the grass pass](../visual-review/bot1222/full-03.jpg)

The botany critic independently reproduced the basket collision and asked for the adjacent pots. I took four more views with each version. All 16 moving legs held 60 fps. The archived earlier civic-plants source `5016efa6` loaded in the live page for the control. The other run used `171829c5`. Three smilo and low sward clumps cross the plain jar at (−341.2, −436.4) in both versions. The painted vase at (−342.05, −436.2) touches three earlier clumps and two revised ones. I checked in still air and at wind coefficients −0.060, 0.068 and 0.196. The placement note now covers all three vessels.

The critic reproduced root contact across 7,443 transforms. Of 26,013 low runner nodes, 320 arched more than a centimetre above the local ground and two more than 3 cm. Each remained part of a rooted runner. The comment in `civic-plants.js` now distinguishes level ground from slopes. Only the comment changed in `ff7e1c1d`.

In a separate projection test the critic varied wind, bearing and pixel offset across 1,728 combinations. The original distant smilo missed all pixel centres 782 times. The revision missed none. Of 7.72 close and 7.61 distant covered centres on average, 3.81 were common to both. The independent sample uses a different wind set and 6 × 6 offsets. The [projection viewer](../visual-review/bot1222/drywalk-switch.html) uses the original 12 × 12 coverage measurement.

| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [grass-jar-old architecture](../visual-review/bot1222/grass-jar-old-0.json) | [16.75 h](../visual-review/bot1222/grass-jar-old-0-0.jpg) · [10.5 h](../visual-review/bot1222/grass-jar-old-0-1.jpg) · [15.35 h](../visual-review/bot1222/grass-jar-old-0-2.jpg) · [16.75 h](../visual-review/bot1222/grass-jar-old-0-3.jpg) | 60–60 | 16.8 | 16.8 | 10.1 | 0 |
| [grass-jar architecture](../visual-review/bot1222/grass-jar-0.json) | [16.75 h](../visual-review/bot1222/grass-jar-0-0.jpg) · [10.5 h](../visual-review/bot1222/grass-jar-0-1.jpg) · [15.35 h](../visual-review/bot1222/grass-jar-0-2.jpg) · [16.75 h](../visual-review/bot1222/grass-jar-0-3.jpg) | 60–60 | 16.8 | 16.8 | 10.1 | 0 |

**First verdict from botany-reader22.** The five plant forms passed and the measured walks met the budget. The critic returned cart clearance to placement. Fine pale tips sometimes resolve to dots against the shadow in a turn. In the independent wind test 12 small smilo bracts, covering 0.57% of the mesh area, could face away from the fixed normal in a peak gust. The triangles held their orientation within 37° of rest and none collapsed or flipped. The [follow-up tests and hashes](../visual-review/bot1222/grass-jar-checks.txt) again gave 68/70, with the same two tree results. After the comment edit, the SHA-256 of both files with whole-line comments omitted was `a7e88ca9f9806fbfbbd0e8ce4047b866950a2b90237d83eb5fb600159380bc3e`.
**Second and final verdict.** Botany-reader22 confirmed the comment-only change and passed all five forms and the sampled speeds. All 19 follow-up hashes matched. The critic independently reproduced the two jar collisions to 73.2 cm up the plain jar and 7.1 cm up the painted vase. **Cart clearance returned twice.** The placement owner needs to check the entire basket and jar group against the wind-swept grass and repeat those close views with and without inhabitants after moving it. The supplemental jar replay covered architecture only. I left that placement unchanged.

## Doorway herbs and rose cuttings

[Previous jars](../visual-review/bot1222/pots-before-detail.jpg) · [Corrected plantings and individual studies](../visual-review/bot1222/pots-final-detail.jpg) · [Previous sheet](../visual-review/bot1222/pots-before.jpg) · [Final sheet](../visual-review/bot1222/pots-final.jpg) · [First revision](../visual-review/bot1222/pots-after-detail.jpg)

### What can grow in a reused pot

The pots were already at these doors. There is no claim for a particular Athenian household, cultivar, planting or watering regime. I could verify neither a complete late August Attic photographic set for these three plants nor archaeobotanical evidence for this exact mix. I used the following comparisons for different parts of the reconstruction.

* **Rose.** [Herodotus 8.138](https://lexundria.com/hdt/8.138/mcly) records many-petalled roses in a Macedonian story. The later [Theophrastus 6.6.5](https://topostext.org/work/242#6.6.5) discusses differences in petal count and propagation by cuttings. Compare [Hort volume II, pp. 39–41](https://archive.org/stream/enquiryintoplant02theouoft/enquiryintoplant02theouoft_djvu.txt). The small numeral before the discussion of roses on p. 39 is a note. The register now points to the section itself. [NC State's rose photographs and description](https://plants.ces.ncsu.edu/plants/rosa/) show alternate compound leaves and hips. The [Euboean hip photograph from 20 October 2014](https://2steps.gr/index.aspx?lang=el&xkey=1394) shows warm ovoid fruit with dry tips. I used more olive fruit and some flushed hips for August. The measured petal shapes and colours of an Attic cutting are unknown.
* **Basil.** [Alain Touwaide and Emanuela Appetiti](https://www.ahpa.org/content.asp?contentid=374) identify *ōkimon* with basil and propose a fifth-century date for one occurrence in *Women's Diseases* I.93. Identification, dating and local cultivation remain uncertain. The later [sowing calendar](https://topostext.org/work/242#7.1.2), [propagation from slips](https://topostext.org/work/242#7.2.1) and [flowering sequence](https://topostext.org/work/242#7.3.1) support a mixture of young tips and flowering stems. A [Greek horticultural account of basil](https://horomidis.gr/product/ocimum-basilicum-vasilikos/) includes white flowers through August. [RHS sweet basil](https://www.rhs.org.uk/plants/11649/ocimum-basilicum/details) gives a guide to the paired blades. In a [17 August 2008 photograph](https://commons.wikimedia.org/wiki/File:Ocimum-basilicum-flowers.jpg), cream lips emerge in separated tiers of green cups.
* **Hoary stock.** [Kew's native range for Matthiola incana](https://powo.science.kew.org/taxon/286910-1) includes Greece. [Greek Flora, Matthiola incana](https://greekflora.gr/el/flowers/2772/Matthiola-incana) records March through June. Its 2 April 2010 Taínaro photograph and the [12 May close view with scale](https://commons.wikimedia.org/wiki/File:Matthiola_incana_sl7.jpg) show four violet lobes on pale narrow bases. [Theophrastus 6.6.6](https://topostext.org/work/242#6.6.6) distinguishes two forms of *ion*. Mapping these names to modern species is uncertain. The stock in the jar uses elongated grey-green leaves and narrow developing pods. Violet and Madonna lily remain separate research leads.

[The flowering calendar in book VI](https://topostext.org/work/242#6.8.1) places gilliflower and rose earlier in the year. The few late stock and rose blooms in tended pots are a conscious D20 conjecture. The pinched basil, hip colours, exact mix and small counts are artistic decisions. No imported plant, photograph or texture was added.

### From loose bouquets to rooted shoots

[Face and contact measurements](../visual-review/bot1222/doors-geometry.json) · [Dimensions of all 15 pots](../visual-review/bot1222/doors-limits.json)

The old maker attached a stalk at every third leaf station and scattered flowers above them. Across the five seed groups 5,559 of 6,840 plant triangles had no continuous route to a jar. All 3,060 flower triangles faced the wrong way for their normals. The earth appeared to be the same fired clay as the lip.

Each new shoot starts about 9–12 mm below the soil. Rose leaves branch into three or five leaflets. The outer petals curl around a yellow eye or cup smaller inner rings. Single, twelve-petalled and fuller flowers follow the existing seed choices. Some ends carry hips instead. Basil has opposed pairs below staggered cream whorls or fresh green tips. Six of the nine stock shoots in each jar carry pods only. Darker colour on the inner cap separates damp earth from the unchanged pottery.

I rejected an early sparse study. Widening the rose shoots and correcting the brown tips removed the last 13 ambiguous faces. All 18,195 plant triangles in the first revision reach a pot, have area and agree with their shading normals. That mesh test allows 1 μm for rounded positions. It cannot certify a step or street under the pot.

Each of the five groups keeps its random sequence, foot, clay profile, placement, material and individual planting heights within 1 μm. All crowns fit inside their previous radial limits. The revised groups have 3,855–4,301 triangles including three vessels, up from 1,626–1,881 in the same draw. A lighter blade and flower study also keeps the root and top. The city uses the same jar mesh from near to far. The lighter studies have no new distance switch.


### August photographs in Attica

[An Athens basil, 21 August 2021, uleus_](https://www.inaturalist.org/observations/91943191) shows low, crowded pairs and a taller upright shoot. [Basil at the Acropolis Museum café, 19 August 2018, Steven Chong](https://www.inaturalist.org/observations/16688371) has a particularly dense, rounded crown. [Basil in Glyfada, 30 August 2026, Max](https://www.inaturalist.org/observations/395808115) has broad blades tapering to a point, stronger veins and green calyces stacked above the top pairs. The model distinguishes the two habits but is still more open and lacks the fine veins. These casual records of modern plantings support the local August comparison only.

Two modern Athens roses photographed by nick11235 on [11 August 2022](https://www.inaturalist.org/observations/130392862) and [13 August 2022](https://www.inaturalist.org/observations/130625726) have relatively open stems, compound leaves and quite distinct inner and outer petals. The varieties are unknown. Those earlier dates and modern cultivation cannot establish ancient late bloom. I found no August photograph of hoary stock within the same Attica search. Lack of such a record is not evidence of absence.

### First comparison on foot

The links to the interactive viewer below now show the corrected plants. The route table and coverage figures in this section retain the first revision for audit.

[Compare the three plants](PLANTS-OVERNIGHT.html#door-herbs) · [Roses in Limnai](PLANTS-OVERNIGHT.html#door-petals) · [Across the street](PLANTS-OVERNIGHT.html#door-lane) · [Melite stair](PLANTS-OVERNIGHT.html#door-step) · [Timing intervals](../visual-review/bot1222/doors-all.json) · [Projected area](../visual-review/bot1222/doors-pixels.json) · [Foot heights](../visual-review/bot1222/doors-anchor.json)

There were two walks in each lighting and population comparison. One followed the doors out to the opposite side of the street. The other moved the camera close to the lip, sampled twelve points around each foot and one through its centre, then walked the edge in both directions. The ray queries, photographs and turns sit outside the frame samples. The 546 matched pairs of rays (including repeat views) found no change in foot, transform, first surface or height.

* At **11.6 m** in Limnai the left basil, flowering basil and rose cover 204, 157 and 142 projected pixel centres, against 170, 186 and 196 in the old pot group. The rose has fewer flowers and a smaller outline. At **8.2 m** by the North Gate the new three cover 276, 270 and 418 against 428, 403 and 468. This counts the projection of each plant by itself, before scene occlusion, with no pot. The projected sphere centres reproduce all 36 Chrome readings within 0.55 pixels. Fine details are lost in deep shade at this distance.
* At **Limnai 1-784** the centres sit within 1 mm of the ground, with a maximum difference of 1.2 mm over the 39 samples. Stone streets stand **90–116 mm over the foot centres** at North Gate 1-2407, Limnai 1-663 and 1-585, Inner Kerameikos 1-5251 and Kydathenaion 1-1592. An outer sample of the third North Gate jar hits a stepped terrace 464 mm up. One hit alone is insufficient to quantify how much it clips.
* At **Melite 8-6079** the first jar is centred at (−512.672, 56.707). The independent critic distinguished **two step heights**. Eight samples including the centre meet a face 949–951 mm above the foot and five hit a lower tread 806–807 mm up. [A single pink bloom emerges from the cheek](../visual-review/bot1222/feet-after-1-1.jpg). Twelve of thirteen samples show a gap under the middle pot, including 12.2 mm at the centre. All thirteen show gaps of 0.6–7.5 mm under the right pot. These are point samples. The stair, clearances and paving are on the placement board.

The inhabited 11.6 m return trip took the longest single moving frame in the main route. Compare [first](../visual-review/bot1222/doors-before-0-7-motion-0.jpg), [middle](../visual-review/bot1222/doors-before-0-7-motion-3.jpg) and [last](../visual-review/bot1222/doors-before-0-7-motion-5.jpg) approaching in the architecture pass with the [revised start](../visual-review/bot1222/doors-after-0-7-motion-0.jpg), [middle](../visual-review/bot1222/doors-after-0-7-motion-3.jpg) and [end](../visual-review/bot1222/doors-after-0-7-motion-5.jpg). The timed part uses actual key travel. The motion photographs are separate samples along the route.

| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [doors-before architecture](../visual-review/bot1222/doors-before-0.json) | [11.75 h](../visual-review/bot1222/doors-before-0-0.jpg) · [11.4 h](../visual-review/bot1222/doors-before-0-1.jpg) · [16 h](../visual-review/bot1222/doors-before-0-2.jpg) · [8.5 h](../visual-review/bot1222/doors-before-0-3.jpg) · [12.5 h](../visual-review/bot1222/doors-before-0-4.jpg) · [10.4 h](../visual-review/bot1222/doors-before-0-5.jpg) · [17 h](../visual-review/bot1222/doors-before-0-6.jpg) · [10 h](../visual-review/bot1222/doors-before-0-7.jpg) · [16 h](../visual-review/bot1222/doors-before-0-8.jpg) | 55.6–60 | 33.5 | 33.4 | 2 | 0 |
| [doors-before inhabited](../visual-review/bot1222/doors-before-1.json) | [11.75 h](../visual-review/bot1222/doors-before-1-0.jpg) · [11.4 h](../visual-review/bot1222/doors-before-1-1.jpg) · [16 h](../visual-review/bot1222/doors-before-1-2.jpg) · [8.5 h](../visual-review/bot1222/doors-before-1-3.jpg) · [12.5 h](../visual-review/bot1222/doors-before-1-4.jpg) · [10.4 h](../visual-review/bot1222/doors-before-1-5.jpg) · [17 h](../visual-review/bot1222/doors-before-1-6.jpg) · [10 h](../visual-review/bot1222/doors-before-1-7.jpg) · [16 h](../visual-review/bot1222/doors-before-1-8.jpg) | 53.6–60 | 33.4 | 33.4 | 2 | 0 |
| [doors-after architecture](../visual-review/bot1222/doors-after-0.json) | [11.75 h](../visual-review/bot1222/doors-after-0-0.jpg) · [11.4 h](../visual-review/bot1222/doors-after-0-1.jpg) · [16 h](../visual-review/bot1222/doors-after-0-2.jpg) · [8.5 h](../visual-review/bot1222/doors-after-0-3.jpg) · [12.5 h](../visual-review/bot1222/doors-after-0-4.jpg) · [10.4 h](../visual-review/bot1222/doors-after-0-5.jpg) · [17 h](../visual-review/bot1222/doors-after-0-6.jpg) · [10 h](../visual-review/bot1222/doors-after-0-7.jpg) · [16 h](../visual-review/bot1222/doors-after-0-8.jpg) | 55.3–60 | 33.4 | 33.4 | 2 | 0 |
| [doors-after inhabited](../visual-review/bot1222/doors-after-1.json) | [11.75 h](../visual-review/bot1222/doors-after-1-0.jpg) · [11.4 h](../visual-review/bot1222/doors-after-1-1.jpg) · [16 h](../visual-review/bot1222/doors-after-1-2.jpg) · [8.5 h](../visual-review/bot1222/doors-after-1-3.jpg) · [12.5 h](../visual-review/bot1222/doors-after-1-4.jpg) · [10.4 h](../visual-review/bot1222/doors-after-1-5.jpg) · [17 h](../visual-review/bot1222/doors-after-1-6.jpg) · [10 h](../visual-review/bot1222/doors-after-1-7.jpg) · [16 h](../visual-review/bot1222/doors-after-1-8.jpg) | 52.8–60 | 66.7 | 33.4 | 2 | 0 |
| [feet-before architecture](../visual-review/bot1222/feet-before-0.json) | [15.7 h](../visual-review/bot1222/feet-before-0-0.jpg) · [11.75 h](../visual-review/bot1222/feet-before-0-1.jpg) · [15.1 h](../visual-review/bot1222/feet-before-0-2.jpg) · [12.45 h](../visual-review/bot1222/feet-before-0-3.jpg) · [11.8 h](../visual-review/bot1222/feet-before-0-4.jpg) · [15 h](../visual-review/bot1222/feet-before-0-5.jpg) · [11.4 h](../visual-review/bot1222/feet-before-0-6.jpg) · [11.15 h](../visual-review/bot1222/feet-before-0-7.jpg) · [16 h](../visual-review/bot1222/feet-before-0-8.jpg) | 57.5–60 | 33.4 | 33.4 | 1.9 | 0 |
| [feet-before inhabited](../visual-review/bot1222/feet-before-1.json) | [15.1 h](../visual-review/bot1222/feet-before-1-0.jpg) · [11.15 h](../visual-review/bot1222/feet-before-1-1.jpg) · [12.45 h](../visual-review/bot1222/feet-before-1-2.jpg) · [15 h](../visual-review/bot1222/feet-before-1-3.jpg) · [11.75 h](../visual-review/bot1222/feet-before-1-4.jpg) | 60–60 | 16.8 | 33.4 | 2 | 0 |
| [feet-after architecture](../visual-review/bot1222/feet-after-0.json) | [15.7 h](../visual-review/bot1222/feet-after-0-0.jpg) · [11.75 h](../visual-review/bot1222/feet-after-0-1.jpg) · [15.1 h](../visual-review/bot1222/feet-after-0-2.jpg) · [12.45 h](../visual-review/bot1222/feet-after-0-3.jpg) · [11.8 h](../visual-review/bot1222/feet-after-0-4.jpg) · [15 h](../visual-review/bot1222/feet-after-0-5.jpg) · [11.4 h](../visual-review/bot1222/feet-after-0-6.jpg) · [11.15 h](../visual-review/bot1222/feet-after-0-7.jpg) · [16 h](../visual-review/bot1222/feet-after-0-8.jpg) | 57–60 | 33.4 | 33.4 | 1.9 | 0 |
| [feet-after inhabited](../visual-review/bot1222/feet-after-1.json) | [15.1 h](../visual-review/bot1222/feet-after-1-0.jpg) · [11.15 h](../visual-review/bot1222/feet-after-1-1.jpg) · [12.45 h](../visual-review/bot1222/feet-after-1-2.jpg) · [15 h](../visual-review/bot1222/feet-after-1-3.jpg) · [11.75 h](../visual-review/bot1222/feet-after-1-4.jpg) | 60–60 | 16.8 | 33.3 | 2 | 0 |


[Tests, model and image fingerprints](../visual-review/bot1222/doors-after-checks.txt) · [Same check with the three original modules](../visual-review/bot1222/doors-control.txt)

All 64 revised and 64 earlier moving legs passed the timing limits at full resolution. The earlier floor was 53.64 fps with a longest frame of 33.5 ms. The new floor was 52.84 fps with a longest frame of 66.7 ms. No settling frame exceeded 33.4 ms. The 95th percentile of pooled intervals in each run was at most 16.8 ms. An individual leg reached 33.3 ms at the same percentile. Among the 103 tests in 13 files, 101 passed. All new jar tests passed. The existing Panathenaic Way planting at (−362.739, −524.840) still fails tree clearance and its enclosing test, including with the three backed-up modules. The desk still reports 50 tasks to recheck and a stale timeline.

### First review and root correction

[Corrected study including the jars](../visual-review/bot1222/pots-final-detail.jpg) · [Fired clay](../visual-review/bot1222/doors-clay.json) · [Sloped soil](../visual-review/bot1222/doors-soil.json) · [Reach and normals](../visual-review/bot1222/doors-seated.json) · [Dimensions](../visual-review/bot1222/doors-v6-limits.json)

The independent botany critic passed the rose and basil, traced all 129 shoots to their roots and returned the hoary stock. The second leaf on the ninth shoot crossed the clay in the three stock variants. The worst depth was 11.52 mm on a deployed plant and 13 mm on a light study. The first tier also dipped through the sloping soil. I reproduced 15 clay intersections on the detailed templates and 20 on their lighter equivalents. Raising only the first tier cleared the earth but left all 35 clay crossings in place. Arching the second one up too cleared both. No other species changed.

The new regression checks three edges in each direction against each non-degenerate triangle of the vessels. It distinguishes a blade going through clay from the base of a shoot entering earth. In all 30 placements and study distances the only triangles piercing the growing medium are the intended basal stalks. None cut clay. I left the original root contact test in place. Both checks matter.

Of the 2,057 door groups in the plan, 402 use seed 0, 423 seed 2 and 414 seed 3. The correction reaches all **1,239 stock plantings**. Independent screening of the plan also flagged 305 pots at 262 doors for possible conflicts with stairs. At 113 of those pots all thirteen sampled points had a stair more than 20 mm above them. These are candidates for the layout owner. Only a subset have been walked. The 20 mm cutoff is for triage and does not excuse a smaller visible collision.

### Corrected comparison on foot

[Final timing data](../visual-review/bot1222/doors-final-timing.json) · [Foot check](../visual-review/bot1222/doors-final-anchor.json) · [Projection check](../visual-review/bot1222/doors-final-pixels.json) · [Tests and hashes](../visual-review/bot1222/doors-final-checks.txt) · [Stock in the middle jar](PLANTS-OVERNIGHT.html#door-herbs)

All 32 matched stops, seven sites, both populations and 64 moving legs were repeated after the change. No change in the camera, surface or foot transform was measured. At 8.2 m the stock covers 411 pixel centres instead of 418 in the first revision. The other two plants at this site and all three at 11.6 m kept the same coverage. No additional draw was needed.

| Version | Mean moving fps | Slowest leg fps | Pooled 95th percentile ms | Highest leg 95th percentile ms | Worst frame ms |
|---|---:|---:|---:|---:|---:|
| Original | 59.63 | 53.64 | 16.8 | 33.4 | 33.5 |
| First revision | 59.59 | 52.84 | 16.8 | 33.3 | 66.7 |
| Corrected | 59.61 | 52.54 | 16.8 | 33.3 | 33.4 |

The 32 corrected stationary samples averaged 59.90 fps. Their longest frame was 33.4 ms. The regression caught the first draft at stock face 1227 and vessel face 164. It passes against the corrected builder. **102 of 104 tests passed**. The existing Panathenaic Way clearance failure and enclosing group still fail. No test threshold was changed.

### A map for the placement crew

[Find a doorway or export readings](../visual-review/bot1222/doorways.html) · [Method and independent test](../visual-review/bot1222/doorway-method.md) · [All sampled feet](../visual-review/bot1222/doors-site-scan.json) · [Initial estimate](../visual-review/bot1222/doors-scope-clearance.json) · [Tiled terraces](../visual-review/bot1222/doors-scope-tiles.json)

The reader's calculation is reproducible. I repeated it with the same inputs, then with the four splayed corners and per-tile terrace seeds used by the game. The 2,057 groups give 6,171 feet and 80,223 sample locations. The seven reconstructed group matrices agree with the live game to within 2 × 10⁻¹⁴. Here “over” means a face was more than 20 mm above the foot point on a vertical ray.

| Geometry | Doors with any flag | Pots with any flag | Centre over | All thirteen over | All thirteen above 500 mm |
|---|---:|---:|---:|---:|---:|
| Entry stairs | 262 | 305 | 198 | 113 | 11 |
| Terraces, initial estimate | 487 | 934 | 24 | 0 | 0 |
| Terraces, tiled | 488 | 937 | 27 | 0 | 0 |

With the tiled geometry, 745 doors had one or more flags from either test. Ten of the eleven most severe stair cases are **slot 2**, the rightmost pot in local coordinates. Melite is the exception. I sent the board the list and the specific pattern. Paving, soil, furniture, walls and leaves are outside this citywide screen. An edge hit can be an overhang. A visual inspection on foot remains important.


| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [doors-final architecture](../visual-review/bot1222/doors-final-0.json) | [11.75 h](../visual-review/bot1222/doors-final-0-0.jpg) · [11.4 h](../visual-review/bot1222/doors-final-0-1.jpg) · [16 h](../visual-review/bot1222/doors-final-0-2.jpg) · [8.5 h](../visual-review/bot1222/doors-final-0-3.jpg) · [12.5 h](../visual-review/bot1222/doors-final-0-4.jpg) · [10.4 h](../visual-review/bot1222/doors-final-0-5.jpg) · [17 h](../visual-review/bot1222/doors-final-0-6.jpg) · [10 h](../visual-review/bot1222/doors-final-0-7.jpg) · [16 h](../visual-review/bot1222/doors-final-0-8.jpg) | 55.3–60 | 33.4 | 33.4 | 2 | 0 |
| [doors-final inhabited](../visual-review/bot1222/doors-final-1.json) | [11.75 h](../visual-review/bot1222/doors-final-1-0.jpg) · [11.4 h](../visual-review/bot1222/doors-final-1-1.jpg) · [16 h](../visual-review/bot1222/doors-final-1-2.jpg) · [8.5 h](../visual-review/bot1222/doors-final-1-3.jpg) · [12.5 h](../visual-review/bot1222/doors-final-1-4.jpg) · [10.4 h](../visual-review/bot1222/doors-final-1-5.jpg) · [17 h](../visual-review/bot1222/doors-final-1-6.jpg) · [10 h](../visual-review/bot1222/doors-final-1-7.jpg) · [16 h](../visual-review/bot1222/doors-final-1-8.jpg) | 52.5–60 | 33.4 | 33.4 | 2 | 0 |
| [feet-final architecture](../visual-review/bot1222/feet-final-0.json) | [15.7 h](../visual-review/bot1222/feet-final-0-0.jpg) · [11.75 h](../visual-review/bot1222/feet-final-0-1.jpg) · [15.1 h](../visual-review/bot1222/feet-final-0-2.jpg) · [12.45 h](../visual-review/bot1222/feet-final-0-3.jpg) · [11.8 h](../visual-review/bot1222/feet-final-0-4.jpg) · [15 h](../visual-review/bot1222/feet-final-0-5.jpg) · [11.4 h](../visual-review/bot1222/feet-final-0-6.jpg) · [11.15 h](../visual-review/bot1222/feet-final-0-7.jpg) · [16 h](../visual-review/bot1222/feet-final-0-8.jpg) | 57–60 | 33.4 | 33.4 | 1.9 | 0 |
| [feet-final inhabited](../visual-review/bot1222/feet-final-1.json) | [15.1 h](../visual-review/bot1222/feet-final-1-0.jpg) · [11.15 h](../visual-review/bot1222/feet-final-1-1.jpg) · [12.45 h](../visual-review/bot1222/feet-final-1-2.jpg) · [15 h](../visual-review/bot1222/feet-final-1-3.jpg) · [11.75 h](../visual-review/bot1222/feet-final-1-4.jpg) | 60–60 | 16.8 | 16.8 | 2 | 0 |


### Doorway verdict and longer approach

The botany reader passed the corrected plants and all 64 main moving legs on the second inspection. The stair conflict and the raised streets were returned twice. The owner of placement has the [map of flags](../visual-review/bot1222/doorways.html). Automatic approval review declined the reader's optional combined geometry and timestamp scan during a heavy benchmark because of the possible load. Focused geometry tests and independent checks of the photos and original logs were used for the verdict. The shared check still lists 50 rechecks and a stale visual index across 672 tasks.

I then walked from 55 m, after resetting the doors at 81 m. Each run has a 3.6 s hold, a 3.6 s approach and an 8.5 s retreat. A second, untimed approach took six photographs. The [raw distances](../visual-review/bot1222/jar-boundary.json) separate the resident group from the pixels that can actually be seen. Three sites in the architecture walk and the first two sites in the inhabited walk give five approaches per version. In those cold-page trials the earlier model was served from the saved copies of blossom and species. The SHA in the header describes the files on disk. Overrides read and resident triangle counts distinguish the two builds.

[All timings](../visual-review/bot1222/jar-extended.json) · [Per-pass geometry, switches and draw samples](../visual-review/bot1222/jar-draws.json) · [Six alternating passes on one page](../visual-review/bot1222/jar-paired-0.json)

* **31 of 32 moving legs and 16 of 16 holds passed** across the additional experiment. All 30 observed loading or removal events were within budget for the five frames either side, with a peak of 33.5 ms.
* **One failure** occurred on the first revised architecture retreat at North Gate. The group was present at 51.97 m before leaving at 65.44 m. The 133.4 ms frame included 131.6 ms in the city draw and about 0.1 ms in the plant update. Drawing includes the cost of the plants and driver waits. The cause remains unresolved.
* I repeated the same approach six times on one page in the order original, revised, revised, original, original, revised. The resident groups had 1,626 or 3,855 triangles. Mean moving rates were 39.28 and 39.37 fps respectively. The slowest legs were 38.51 and 38.91. Both had a 33.4 ms moving p95 and 33.5 ms maximum. Independent review passed the repeat timing and distance measurements only.
* At East 4 the revised group appears abruptly between [51.0 m](../visual-review/bot1222/jar-range-final-0-2-motion-2.jpg) and [48.9 m](../visual-review/bot1222/jar-range-final-0-2-motion-3.jpg) beside the central door. The [original at 51.2 m](../visual-review/bot1222/jar-range-before-0-2-motion-2.jpg) and [49.3 m](../visual-review/bot1222/jar-range-before-0-2-motion-3.jpg) shows the same jump. The retreat stopped at 57.74 m. A wall and foliage obscured the other groups on removal. The critic withheld visual transition clearance. Changing the admission distance or adding an intermediate group belongs to the public places owner.


| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [jar-range-before architecture](../visual-review/bot1222/jar-range-before-0.json) | [11.2 h](../visual-review/bot1222/jar-range-before-0-0.jpg) · [15.4 h](../visual-review/bot1222/jar-range-before-0-1.jpg) · [10.25 h](../visual-review/bot1222/jar-range-before-0-2.jpg) | 39–49.2 | 33.5 | 83.3 | 12.3 | 0 |
| [jar-range-before inhabited](../visual-review/bot1222/jar-range-before-1.json) | [11.2 h](../visual-review/bot1222/jar-range-before-1-0.jpg) · [15.4 h](../visual-review/bot1222/jar-range-before-1-1.jpg) | 38–45.1 | 50 | 33.5 | 12.3 | 0 |
| [jar-range-final architecture](../visual-review/bot1222/jar-range-final-0.json) | [11.2 h](../visual-review/bot1222/jar-range-final-0-0.jpg) · [15.4 h](../visual-review/bot1222/jar-range-final-0-1.jpg) · [10.25 h](../visual-review/bot1222/jar-range-final-0-2.jpg) | 38.4–48.3 | 133.4 | 33.5 | 12.3 | 0 |
| [jar-range-final inhabited](../visual-review/bot1222/jar-range-final-1.json) | [11.2 h](../visual-review/bot1222/jar-range-final-1-0.jpg) · [15.4 h](../visual-review/bot1222/jar-range-final-1-1.jpg) | 38.6–45.8 | 33.4 | 33.4 | 12.3 | 0 |


## 12 · Wall climbers

[Original study](../visual-review/bot1222/walls-before-detail.jpg) · [Floating pea sprays](../visual-review/bot1222/walls-before-0-0.jpg) · [Close rose](../visual-review/bot1222/walls-before-0-3.jpg) · [Bindweed](../visual-review/bot1222/walls-before-0-5.jpg) · [Vine](../visual-review/bot1222/walls-before-0-7.jpg) · [Ivy above the coping](../visual-review/bot1222/walls-before-0-9.jpg)

The plan uses 1,693 pea, 1,710 rose, 804 bindweed, 801 grape and 794 ivy groups on walls and at doors. One builder serves all 5,802. Three faults showed up on foot. The flowers and even whole clusters of leaves had no supporting twigs. The pea, rose and bindweed shared the same flat star. At distance a new set of six canes replaced the original nine and triangular sprays replaced the lobed foliage.

### What the field photographs support

* **Pea.** [Kew's range for Lathyrus latifolius](https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:501802-1) includes Greece. The [Michigan CLIMBERS photograph and description](https://climbers.lsa.umich.edu/lathyrus-latifolius/) show an upright standard, lower keel, two wings, paired leaflets and tendrils on winged stems. The August search in the same Attica box as [the dated checks](PLANTS-ATTICA.md) returned no photographed Lathyrus. This is an analogy for D20. The precise species, cultivation and watering needed to keep a wall pink in late summer remain conjectural.
* **Bindweed.** [Spata-Loutsa, 17 August 2021 by carolinemilia](https://www.inaturalist.org/observations/91510427) shows broad pink sectors divided by five pale folds. [Athens, 9 August 2024 by griffin_finding_creatures](https://www.inaturalist.org/observations/234644998) is nearly white. [Missouri's field bindweed account](https://mdc.mo.gov/discover-nature/field-guide/field-bindweed) supports a tapering funnel and arrow-shaped leaves with basal lobes. The [Pallini plant on 1 August 2023 by Alexis Tinker-Tsavalas](https://www.inaturalist.org/observations/176154379) has deeply divided upper blades and is a different species. I used the field form as an analogy. Neither date nor species settles the ancient garden choice.
* **Ivy.** The [22 August 2021 Athens photograph by uleus_](https://www.inaturalist.org/observations/92081820) shows dark, trailing leaves. Compare the [5 August 2024 Attica shoot by koililyy](https://www.inaturalist.org/observations/234280968) with a pale midrib and short alternating stalks. [Kew's ivy description](https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:90723-1/general-information) separates rooting lobed shoots and unlobed adult growth. It gives September to November for flowering. The wall study has no display of ripe berries.
* **Grape and rose.** The [28 August 2021 grape photographed by Sotirios Liakas](https://www.inaturalist.org/observations/95192244) is wild. It suggests overlapping light and dark foliage. Fruit size and training follow the caveats in the grapevine section. The [13 August 2022 rose photographed by nick11235](https://www.inaturalist.org/observations/130625726) is a garden example. I used it for the leaf arrangement and applied the petal-count evidence from the jar study. Late colour, support, number of blooms and hips at one time are all conjectural.


### Shape and contacts

[Baseline, first and second trials](../visual-review/bot1222/walls-trial.json) · [Wall controls](../visual-review/bot1222/walls-control.txt) · [All 25 original and revised forms at both distances](../visual-review/bot1222/walls-geometry.json) · [Cane bases](../visual-review/bot1222/walls-feet.json)

I traced the original seed 2 of each kind, counting a shared point, a crossing triangle edge or contact within 1 μm as a link to the ground. Even on that forgiving measure the five close models had 136,532 unconnected faces out of 175,304. Loose flower fans were the largest contributor. One leaf touching another can make this count understate the problem. I required an exact chain of shared vertices to the base for every face of every new mesh.

| Seed 2 | Unconnected original faces | Original close faces | Revised close faces | Revised distant faces |
|---|---:|---:|---:|---:|
| Everlasting pea | 43,888 | 54,206 | 50,180 | 2,864 |
| Rose | 37,661 | 44,252 | 45,301 | 4,043 |
| Bindweed | 36,591 | 40,934 | 28,860 | 3,910 |
| Vine | 4,372 | 18,308 | 23,192 | 2,224 |
| Ivy | 14,020 | 17,604 | 23,388 | 2,664 |

The first connected version left too much empty plaster. I added leafy nodes, then tested on foot at full resolution. The fixed horizontal ribbons went edge-on, leaving even physically attached flowers looking isolated. Reorienting each ribbon across its own projected branch brought the fine stalks back. I then thinned the coarsest shoots, corrected a trailing bindweed blade that extended 77 mm beneath the pavement, and gave wall-facing leaves room to bend before the backing.

* The pea has upright standards, side wings, pale keels, buds and pods. The paired leaflets carry curling tendrils. The form of branching and stem thickness are approximations for visibility.
* Rose canes bow under small clusters of cupped single or doubled flowers. Hips with a dry calyx range from green to red. Colours stay related on each plant. The bindweed winds over the wall. Five pale folds converge on the throat of each funnel.
* Ivy spreads low. The grapevine rises on a twisted stock before branching, with rounded berries on short stalks below the leaves. Each vine keeps one broad ripening colour.
* Across 25 near and 25 distant meshes there were no detached, reversed or collapsed triangles. For all 450 cane comparisons, the difference from the original near base was below 0.01 μm. The tops stay within 1 μm of the original near forms at both distances. These precision figures describe model coordinates only.
* At 40 front-view samples per metre, mean cover changed from 3.33 m² near and 1.51 m² far to 3.17 and 3.20 m². Pooling sample counts in 10 cm squares and summing the smaller counts divided by the sum of the larger gives 37% overlap before and 76% after. Each revised distant model retained 90–108% of its own close coverage. This measure cannot judge a change in colour, an intervening tree, or a shadow disappearing at the detail switch.
* The close mesh set dropped from 881,418 to 862,920 triangles. Distant meshes rose from 51,270 to 79,028 in all. A view uses only the subset admitted by the scene. See the field results below.

[Original study](../visual-review/bot1222/walls-before.jpg) · [Revised study including distant forms](../visual-review/bot1222/walls-after.jpg) · [Larger revised views](../visual-review/bot1222/walls-after-detail.jpg)

The 17 affected test files reported 116 passes of 118 on the existing version, then 117 of 119 on this one. The new wall test passed. Both times the same tree-clearance assertion flagged the existing caper at (−362.7393, −524.8400) on the Panathenaic Way, along with its parent suite. Plant placement is still with the city owner. The test, the position and the material remain unchanged. The five plant entries now have a wide wall, a door and a distant study each, with the same seed and height at both levels of detail on the wide wall.

### On foot around the walls

[Pea at arm’s length](PLANTS-OVERNIGHT.html#wall-pea) · [Pale rose](PLANTS-OVERNIGHT.html#wall-rose) · [Bindweed](PLANTS-OVERNIGHT.html#wall-bindweed) · [Grape and shutter](PLANTS-OVERNIGHT.html#wall-grape) · [Ivy against the light](PLANTS-OVERNIGHT.html#wall-ivy) · [Two doorways](PLANTS-OVERNIGHT.html#wall-two)

I recorded 12 camera positions in architecture mode and 11 with inhabitants. The two versions share the same measured eye positions, local hours, yaw and pitch. Both include near views into the foliage and the view across the street. There is some angularity to the petals and a thin twig can still disappear against the sun. The new attachment is easiest to see on the rose on turning away. On the inhabited route the pea at (−330.719, −731.144) overlaps part of the blue door. The [ivy above the step](PLANTS-OVERNIGHT.html#wall-overlap) also projects across the view of a door.

I then walked up to five plants from 32 m and backed away far enough to see the distant meshes return. A tree partly covers two targets. A second set of five less obstructed [approaches and retreats](../visual-review/bot1222/wall-walks.html) shows the switch in both directions. The timed runs used the keyboard for 3.6 seconds forward and 8.5 back. The additional moving photos come from separate walks. The mesh and its distance were queried just before each photograph. I disabled dynamic resolution in these tests. No test changed the city's switch radii.

| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [walls-before architecture](../visual-review/bot1222/walls-before-0.json) | [12.6 h](../visual-review/bot1222/walls-before-0-0.jpg) · [16.8 h](../visual-review/bot1222/walls-before-0-1.jpg) · [10.05 h](../visual-review/bot1222/walls-before-0-2.jpg) · [12.9 h](../visual-review/bot1222/walls-before-0-3.jpg) · [15.3 h](../visual-review/bot1222/walls-before-0-4.jpg) · [10.3 h](../visual-review/bot1222/walls-before-0-5.jpg) · [16.9 h](../visual-review/bot1222/walls-before-0-6.jpg) · [11.9 h](../visual-review/bot1222/walls-before-0-7.jpg) · [15.8 h](../visual-review/bot1222/walls-before-0-8.jpg) · [9.2 h](../visual-review/bot1222/walls-before-0-9.jpg) · [14.9 h](../visual-review/bot1222/walls-before-0-10.jpg) · [11.7 h](../visual-review/bot1222/walls-before-0-11.jpg) | 39.9–60 | 33.5 | 33.5 | 1.6 | 0 |
| [walls-before inhabited](../visual-review/bot1222/walls-before-1.json) | [12.6 h](../visual-review/bot1222/walls-before-1-0.jpg) · [16.4 h](../visual-review/bot1222/walls-before-1-1.jpg) · [16.8 h](../visual-review/bot1222/walls-before-1-2.jpg) · [10.2 h](../visual-review/bot1222/walls-before-1-3.jpg) · [16.7 h](../visual-review/bot1222/walls-before-1-4.jpg) · [9.9 h](../visual-review/bot1222/walls-before-1-5.jpg) · [16.8 h](../visual-review/bot1222/walls-before-1-6.jpg) · [10.5 h](../visual-review/bot1222/walls-before-1-7.jpg) · [16.9 h](../visual-review/bot1222/walls-before-1-8.jpg) · [9.1 h](../visual-review/bot1222/walls-before-1-9.jpg) · [13.65 h](../visual-review/bot1222/walls-before-1-10.jpg) | 35.7–60 | 66.7 | 66.7 | 1.6 | 0 |
| [walls-after architecture](../visual-review/bot1222/walls-after-0.json) | [12.6 h](../visual-review/bot1222/walls-after-0-0.jpg) · [16.8 h](../visual-review/bot1222/walls-after-0-1.jpg) · [10.05 h](../visual-review/bot1222/walls-after-0-2.jpg) · [12.9 h](../visual-review/bot1222/walls-after-0-3.jpg) · [15.3 h](../visual-review/bot1222/walls-after-0-4.jpg) · [10.3 h](../visual-review/bot1222/walls-after-0-5.jpg) · [16.9 h](../visual-review/bot1222/walls-after-0-6.jpg) · [11.9 h](../visual-review/bot1222/walls-after-0-7.jpg) · [15.8 h](../visual-review/bot1222/walls-after-0-8.jpg) · [9.2 h](../visual-review/bot1222/walls-after-0-9.jpg) · [14.9 h](../visual-review/bot1222/walls-after-0-10.jpg) · [11.7 h](../visual-review/bot1222/walls-after-0-11.jpg) | 40.2–60 | 50 | 33.4 | 1.6 | 0 |
| [walls-after inhabited](../visual-review/bot1222/walls-after-1.json) | [12.6 h](../visual-review/bot1222/walls-after-1-0.jpg) · [16.4 h](../visual-review/bot1222/walls-after-1-1.jpg) · [16.8 h](../visual-review/bot1222/walls-after-1-2.jpg) · [10.2 h](../visual-review/bot1222/walls-after-1-3.jpg) · [16.7 h](../visual-review/bot1222/walls-after-1-4.jpg) · [9.9 h](../visual-review/bot1222/walls-after-1-5.jpg) · [16.8 h](../visual-review/bot1222/walls-after-1-6.jpg) · [10.5 h](../visual-review/bot1222/walls-after-1-7.jpg) · [16.9 h](../visual-review/bot1222/walls-after-1-8.jpg) · [9.1 h](../visual-review/bot1222/walls-after-1-9.jpg) · [13.65 h](../visual-review/bot1222/walls-after-1-10.jpg) | 36.3–60 | 66.7 | 50.1 | 1.6 | 0 |
| [clear-wall-before architecture](../visual-review/bot1222/clear-wall-before-0.json) | [14.7 h](../visual-review/bot1222/clear-wall-before-0-0.jpg) · [16.45 h](../visual-review/bot1222/clear-wall-before-0-1.jpg) · [10.25 h](../visual-review/bot1222/clear-wall-before-0-2.jpg) · [13.45 h](../visual-review/bot1222/clear-wall-before-0-3.jpg) · [15.25 h](../visual-review/bot1222/clear-wall-before-0-4.jpg) | 51.2–60 | 33.5 | 16.8 | 12.2 | 0 |
| [clear-wall-after architecture](../visual-review/bot1222/clear-wall-after-0.json) | [14.7 h](../visual-review/bot1222/clear-wall-after-0-0.jpg) · [16.45 h](../visual-review/bot1222/clear-wall-after-0-1.jpg) · [10.25 h](../visual-review/bot1222/clear-wall-after-0-2.jpg) · [13.45 h](../visual-review/bot1222/clear-wall-after-0-3.jpg) · [15.25 h](../visual-review/bot1222/clear-wall-after-0-4.jpg) | 51.2–60 | 33.4 | 33.4 | 12.2 | 0 |


**Main field result.** Each version has 76 moving legs and 38 stationary intervals at full resolution. The elapsed-time average in motion went from 53.98 to 53.90 fps. Both had a 35.67 fps minimum, 33.3 ms moving p95 and no measured interval over 100 ms. The worst frame was 83.3 ms originally and 83.4 ms revised. The original first loads took 28.35–34.15 s and the revised loads 29.99–36.38 s on this shared machine. The figures do not establish a causal change in startup time. [Aggregate intervals](../visual-review/bot1222/walls-stats.json) · [Sessions](../visual-review/bot1222/walls-all.json) · [Detail changes](../visual-review/bot1222/walls-switch.json)

The revised detailed models appeared on all 15 timed approaches between 29.33 and 29.99 m and went back to distant geometry between 36.00 and 36.71 m. All 30 changes retained the `small-kit` material. The longest interval within five frames of a change was 50 ms with inhabitants. On the five unobstructed approaches and retreats it was 33.3 ms. The important remaining question was what you could see change.



| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [wall-range-before architecture](../visual-review/bot1222/wall-range-before-0.json) | [11.4 h](../visual-review/bot1222/wall-range-before-0-0.jpg) · [16.45 h](../visual-review/bot1222/wall-range-before-0-1.jpg) · [10.25 h](../visual-review/bot1222/wall-range-before-0-2.jpg) · [13.45 h](../visual-review/bot1222/wall-range-before-0-3.jpg) · [15.25 h](../visual-review/bot1222/wall-range-before-0-4.jpg) | 37.6–60 | 83.3 | 33.5 | 6.4 | 0 |
| [wall-range-before inhabited](../visual-review/bot1222/wall-range-before-1.json) | [11.4 h](../visual-review/bot1222/wall-range-before-1-0.jpg) · [16.45 h](../visual-review/bot1222/wall-range-before-1-1.jpg) · [10.25 h](../visual-review/bot1222/wall-range-before-1-2.jpg) · [13.45 h](../visual-review/bot1222/wall-range-before-1-3.jpg) · [15.25 h](../visual-review/bot1222/wall-range-before-1-4.jpg) | 36.2–59 | 66.7 | 33.4 | 6.4 | 0 |
| [wall-range-after architecture](../visual-review/bot1222/wall-range-after-0.json) | [11.4 h](../visual-review/bot1222/wall-range-after-0-0.jpg) · [16.45 h](../visual-review/bot1222/wall-range-after-0-1.jpg) · [10.25 h](../visual-review/bot1222/wall-range-after-0-2.jpg) · [13.45 h](../visual-review/bot1222/wall-range-after-0-3.jpg) · [15.25 h](../visual-review/bot1222/wall-range-after-0-4.jpg) | 37.3–60 | 83.4 | 83.4 | 6.4 | 0 |
| [wall-range-after inhabited](../visual-review/bot1222/wall-range-after-1.json) | [11.4 h](../visual-review/bot1222/wall-range-after-1-0.jpg) · [16.45 h](../visual-review/bot1222/wall-range-after-1-1.jpg) · [10.25 h](../visual-review/bot1222/wall-range-after-1-2.jpg) · [13.45 h](../visual-review/bot1222/wall-range-after-1-3.jpg) · [15.25 h](../visual-review/bot1222/wall-range-after-1-4.jpg) | 35.7–59.1 | 83.2 | 66.6 | 6.4 | 0 |

### Door and ground screen

The [frontage check](../visual-review/bot1222/walls-ground-gates.json) matches 1,799 planted door groups to 1,989 actual door specifications and transforms in the layout. I looked for any leaf, flower or cane vertex in an assumed clear strip 60 cm across, 92 cm forward and 2.05 m above each threshold. This is a screen for intrusion. It does not test whether a walking capsule stops. A group with a point inside fell from 193 originally to 162 in the first revision. But the count below 1.65 m rose from 74 to 109, and 24 previously clear groups had a new flag.

* The [pea beside the blue door](PLANTS-OVERNIGHT.html#wall-two) begins to enter the strip at 1.337 m. A vertex lands less than a millimetre from the centre line at 1.900 m. The ivy by the brown door has a minimum sampled lateral distance of 342 mm in the same height and depth band. The overlap there is mainly visual.
* The [cane axes and ground](../visual-review/bot1222/walls-ground.json) use the original nine planting points over the terrain triangles. At 722 of 5,801 measurable sites at least one point was more than 2 cm above the terrain. This can be covered by paving. At (−237.714, −16.589) the cliff sampler deliberately returns no height. One rose at (−613.092, 257.471) spans 17.2 cm above to 12.5 cm below terrain across the same plant. At 34 doors at least one axis falls in the plan footprint of a stair. These are checks for layout. None proves the contact with the top stone.

### Holding the camera still at 32 m

At each of five positions I hid just the plant, then rendered the close model, close with its shadow, distant, and hidden again. Each step refreshed the scene's cached light map. Both sets used the same eye, date setting and orientation. The [five fixed comparisons](../visual-review/bot1222/wall-walks.html) are below the walk controls. A separate [diagnostic log](../visual-review/bot1222/wall-light.json) gives the pixel thresholds, camera positions and hashes.

| Visible area in distant view divided by close | Original | Revised | Revised overlap | Including the switch in shadow casting |
|---|---:|---:|---:|---:|
| Pea | 52.3% | 94.2% | 75.8% | 47.7% overlap |
| Rose | 29.8% | 102.9% | 78.0% | 74.3% overlap |
| Bindweed | 48.7% | 99.1% | 75.5% | 60.1% overlap |
| Vine | 74.1% | 104.8% | 83.8% | 68.1% overlap |
| Ivy | 65.2% | 105.4% | 87.7% | 68.5% overlap |

The first three figures exclude the plant's own shadow. Overlap here is the count of shared changed pixels divided by their union, with no pooling. The city turns shadow casting off on the distant model. A substantial jump remains at the [sunlit pea](../visual-review/bot1222/wall-light-after-pea-2.png) compared with the [distant model](../visual-review/bot1222/wall-light-after-pea-3.png). Compare the [same detailed plant with casting off](../visual-review/bot1222/wall-light-after-pea-1.png). This cannot be solved by matching leaf area alone. The switch belongs to public places and rendering.

The shared check still reports a stale visual index. [First wall test results and hashes](../visual-review/bot1222/walls-after-checks.txt) · [Full sheet after the first wall pass](../visual-review/bot1222/full-05.jpg)


### First independent verdict

**Returned for two corrections** by botany-reader22 at 13:11 UTC. Attachment passed on all 50 models. The reader accepted the sampled timings and the conjectural interpretation of the summer photographs. The close ivy tips and ribbon-thin shoots remain angular. Review of the mixed route found that masonry completely hides the bindweed. Use the clear walk for that plant. Tree branches mask parts of the pea and rose on the mixed route, and a column covers part of its vine. The timing remains informative in those views.

1. The reader counted 54 new low flags in the approach strips, 19 cleared, including 17 new ones from the same pea form. Check Skambonidai 1-4112, Limnai 2-4596, Kydathenaion 1-1763 and Skambonidai 1-4062.
2. In the [close pea without casting](../visual-review/bot1222/wall-light-after-pea-1.png), 171 pixels of the 3,550 plant pixels are strongly pink, compared with 478 of 3,343 in the [distant pea](../visual-review/bot1222/wall-light-after-pea-3.png). On this 32 m view, masking with R−G over 20, B−G over 8 and B over half of R reproduces the critic’s counts. Doubling the first two thresholds gives 70 and 414. All values are 8-bit channels. The [first distant frame on retreat](../visual-review/bot1222/clear-wall-after-0-0-away-3.jpg) still has the cast shadow. The [next frame](../visual-review/bot1222/clear-wall-after-0-0-away-4.jpg) has lost it. Those are separate defects.

The original rose at (−739.076, 285.650) also needs a visible surface check. All nine axes lie above the terrain mesh. The reader made no claim of substrate, doorway or city approval.


### Door canes and distant flowers on the second pass

[Revised sheet](../visual-review/bot1222/walls-final.jpg) · [Large studies](../visual-review/bot1222/walls-final-detail.jpg) · [Each model checked](../visual-review/bot1222/walls-final-stats.json) · [All door frames](../visual-review/bot1222/walls-checked-frames.json)

The lower canes now turn up the narrow pier. A second gradual bend keeps the longest tips off the doorway. This only affects the two narrower forms used at house doors. The training is conjectural. All nine starts and the top of each plant stay in place. The original broad forms from the first pass are byte-identical, apart from the distant pea. There are still 862,920 close triangles across all 25 variations. The distant set is now 109,148 triangles. The separate flowers account for the additional 30,120. Every one of the 50 meshes passed the attachment, orientation and degenerate-face checks.

The new clearance check covers the entire mesh at both distances, including high branches, all edges and the spaces between the original vertex samples. Of 1,799 entrance groups with 1,989 doors on the same houses, **none reaches the central 60 cm strip**. The former 193 original and 162 first-pass flags used a test up to 2.05 m high. The lower 1.65 m subset had 74 and 109 respectively. Height no longer affects this result. Clearance at neighbouring buildings, stair heights and opening doors is a separate question.

| Plant | Entrance groups | Smallest distance to a door centre, cm |
|---|---:|---:|
| Pea | 509 | 45.76 |
| Rose | 519 | 51.76 |
| Bindweed | 268 | 53.18 |
| Grape | 257 | 46.26 |
| Ivy | 246 | 75.15 |

The minimum gaps for [Skambonidai 1-4112](../visual-review/bot1222/climbers.html#site-5188), [Limnai 2-4596](../visual-review/bot1222/climbers.html#site-5315), [Kydathenaion 1-1763](../visual-review/bot1222/climbers.html#site-4500) and [Skambonidai 1-4062](../visual-review/bot1222/climbers.html#site-5174) are 58.0 cm, 76.9 cm, 78.7 cm and 87.8 cm respectively, rounded to the nearest millimetre. At Kydathenaion 1-1597, the tightest case overall, the new margins are 51.11 cm at close range and 45.76 cm at distance. The [original](../visual-review/bot1222/wall-edge-old-0-1.jpg) and [corrected](../visual-review/bot1222/wall-edge-new-0-1.jpg) camera positions match. [Slide between the two versions](PLANTS-OVERNIGHT.html#door-narrow) or compare [the first pass and the correction at the blue door](PLANTS-OVERNIGHT.html#door-fix).

**Pea flowers at 32 m.** I tried [eight reduced flower shapes](../visual-review/bot1222/wall-pea-colour/pea-tests.json), [eight variations with individual stalks](../visual-review/bot1222/wall-pea-colour/second-color.json) and [eight variations on petal size and colour](../visual-review/bot1222/wall-pea-colour/third-color.json). The second shape in that last series held its colour across the four lighting tests. Keep the stalk to each flower. Turn the broad upper petal and keel separately. Let daylight show between flowers. On the one-centimetre projection test the ratio of distant to close pink area now ranges from 1.03 to 1.13 on five seeds.

[Control counts](../visual-review/bot1222/wall-pea-colour/fixed-color.json) · [Final pixel measurements](../visual-review/bot1222/wall-pea-colour/pea-final.json) · [Frames, shadow flags and camera positions](../visual-review/bot1222/wall-pea-colour/summary.json) · [Hashes](../visual-review/bot1222/wall-colour-hashes.txt)

The two counts in each cell are the critic's pink and stricter pink thresholds. Both detail levels are 32 m from the same camera with casting off. Each link opens the original 368 × 226 pixels. Foliage moves, and other objects can change between the two hidden frames. The detailed image is measured again in every run.

| Wall / hour | Detailed | Distant | Detailed with casting |
|---|---:|---:|---:|
| 2841 / 14.7, first pass | [171 / 70](../visual-review/bot1222/wall-light-after-pea-1.png) | [478 / 414](../visual-review/bot1222/wall-light-after-pea-3.png) | [View](../visual-review/bot1222/wall-light-after-pea-2.png) |
| 2841 / 14.7, revised | [144 / 52](../visual-review/bot1222/wall-pea-colour/0-1.png) | [168 / 56](../visual-review/bot1222/wall-pea-colour/0-3.png) | [View](../visual-review/bot1222/wall-pea-colour/0-2.png) |
| 2906 / 11.3, revised | [147 / 67](../visual-review/bot1222/wall-pea-colour/1-1.png) | [139 / 36](../visual-review/bot1222/wall-pea-colour/1-3.png) | [View](../visual-review/bot1222/wall-pea-colour/1-2.png) |
| 2841 / 10.2, revised | [216 / 143](../visual-review/bot1222/wall-pea-colour/2-1.png) | [239 / 147](../visual-review/bot1222/wall-pea-colour/2-3.png) | [View](../visual-review/bot1222/wall-pea-colour/2-2.png) |
| 2841 / 16.95, revised | [158 / 36](../visual-review/bot1222/wall-pea-colour/3-1.png) | [124 / 16](../visual-review/bot1222/wall-pea-colour/3-3.png) | [View](../visual-review/bot1222/wall-pea-colour/3-2.png) |

The conspicuous bright patch is reduced. The lower stems still thin out on the second wall. In late shade the smaller flowers lose saturation. The city still stops casting at distance. The [updated walking viewer](../visual-review/bot1222/climber-walks.html) puts the corrected pea next to the original. The other four broad forms were unchanged in the correction. The [first walking viewer](../visual-review/bot1222/wall-walks.html) preserves the first revision. Select **Detail change** to step across the switch. The four fixed-camera controls below the timing table isolate the plant from its shadow.

### What touches the ground

[Explore 5,802 wall plants and export readings](../visual-review/bot1222/climbers.html) · [Tightest doorway](../visual-review/bot1222/climbers.html#site-4454) · [Rose on the slope](../visual-review/bot1222/climbers.html#site-14)

The terrain screen flags 722 groups with an axis more than 2 cm high and 1,110 groups with one more than 2 cm low. A group can appear in both sets. Only 16 groups have all nine axes more than 2 cm away on the same side. Height is unavailable at site 3764. A separate plan screen flags 34 entrance plants in the footprint of a stair.

[Seven sets of nine vertical rays](../visual-review/bot1222/wall-edge-new-0.json) compare the actual rendered transform to visible static meshes before shader displacement. The rays start 135 cm above each original cane and end 31 cm below it. These are checks on particular sites. Overhangs can also return a high hit.

* At [rose 14](../visual-review/bot1222/wall-edge-new-0-5.png), all nine highest hits are 23–122 mm below the foot, on bare ground. A frontal photograph disguises the gap along the sloping wall at (−739.076, 285.650). The same axes were raised [before](../visual-review/bot1222/wall-edge-old-0-5.png).
* [Kydathenaion 1-1597](../visual-review/bot1222/wall-edge-new-0-1.png) has paving 106–112 mm above the axes. The two-step stair also crosses five of them, by 425–428 mm. At [Limnai 1-249](../visual-review/bot1222/wall-edge-new-0-6.png) the nine-step stair and terrace rise 478–958 mm above the axes. The jars on the left also need a seating check. At [Limnai 5-6248](../visual-review/bot1222/wall-edge-new-0-4.jpg) all nine axes meet a six-step stair 300 mm above the base.
* The sightline test caught a misleading count. At [site 5371 with the bindweed hidden](../visual-review/bot1222/wall-sightline/10-0.png) and [shown](../visual-review/bot1222/wall-sightline/10-1.png), the second wall still obscures the target. The [difference calculation](../visual-review/bot1222/wall-sightline/summary.json) can include unrelated movement. A measured change in geometry there is useful for timing only. The [tree-framed](../visual-review/bot1222/wall-sightline/11-1.png) and [above-gate](../visual-review/bot1222/wall-sightline/8-1.png) shots show why other viewpoints matter.

The placement owners received the coordinates, checks and model hashes. No root or placement moved. Of 121 tests across 17 files, 119 passed. Only the existing Panathenaic Way caper and its enclosing group failed again.


### Matched retest of the two corrections

[24 matched camera pairs](../visual-review/bot1222/wall-24-pairs.json) · [Frame statistics](../visual-review/bot1222/walls-corrected-main.json) · [Transitions](../visual-review/bot1222/walls-corrected-main-switch.json)

Nineteen routes compare with the original wall builder. Five compare with the first correction target, namely the four inhabited doorway views and the clear pea walk. All 24 pairs have identical settled eye coordinates, direction, hour and population. These comparisons used full resolution throughout. Other city work continued. This is a shared-host observation. The shortest displacement is only 0.83 m at a blocked view. The usable closer view of that doorway is included separately.

| Two legs per view | Mean fps | Lowest leg fps | Pooled 95th percentile ms | Worst moving ms | Over 100 ms |
|---|---:|---:|---:|---:|---:|
| Original, 38 legs | 50.36 | 32.48 | 33.4 | 133.3 | 1 |
| Corrected on those 38 legs | 50.11 | 32.35 | 33.4 | 66.7 | 0 |
| First revision, 10 legs | 59.93 | 59.45 | 16.7 | 50.1 | 0 |
| Corrected on those 10 legs | 59.90 | 59.45 | 16.7 | 50.1 | 0 |

The 24 corrected holds averaged 56.78 fps with a low of 37.88. One frame reached exactly **100 ms**. The original rose approach recorded 133.3 ms, fifteen frames after it switched. The slow sample included a 143.6 ms city draw with about 17 million triangles. The corrected approach stayed within budget, which cannot establish causation. The nearest ten measured changes at house walls on the architecture route peaked at 50.1 ms within five frames either side.

On the [inhabited vine approach](../visual-review/bot1222/door-far-new-1-3.jpg) the walker never got within 30 m. The vine stayed distant. The bindweed beside the second wall remained masked. The [clear pea](../visual-review/bot1222/clear-wall-final-0.json) changed at 29.69 m going forward and 36.34 m coming back, at 59.45 and 60 fps respectively.

| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [wall-edge-old architecture](../visual-review/bot1222/wall-edge-old-0.json) | [11.5 h](../visual-review/bot1222/wall-edge-old-0-0.jpg) · [9.45 h](../visual-review/bot1222/wall-edge-old-0-1.jpg) · [13.45 h](../visual-review/bot1222/wall-edge-old-0-2.jpg) · [15.7 h](../visual-review/bot1222/wall-edge-old-0-3.jpg) · [15.75 h](../visual-review/bot1222/wall-edge-old-0-4.jpg) · [10.4 h](../visual-review/bot1222/wall-edge-old-0-5.jpg) · [10.35 h](../visual-review/bot1222/wall-edge-old-0-6.jpg) | 41.5–60 | 33.5 | 33.4 | 2.2 | 0 |
| [wall-edge-old inhabited](../visual-review/bot1222/wall-edge-old-1.json) | [15.45 h](../visual-review/bot1222/wall-edge-old-1-0.jpg) · [14.95 h](../visual-review/bot1222/wall-edge-old-1-1.jpg) | 60–60 | 16.8 | 33.4 | 5.6 | 0 |
| [wall-edge-new architecture](../visual-review/bot1222/wall-edge-new-0.json) | [11.5 h](../visual-review/bot1222/wall-edge-new-0-0.jpg) · [9.45 h](../visual-review/bot1222/wall-edge-new-0-1.jpg) · [13.45 h](../visual-review/bot1222/wall-edge-new-0-2.jpg) · [15.7 h](../visual-review/bot1222/wall-edge-new-0-3.jpg) · [15.75 h](../visual-review/bot1222/wall-edge-new-0-4.jpg) · [10.4 h](../visual-review/bot1222/wall-edge-new-0-5.jpg) · [10.35 h](../visual-review/bot1222/wall-edge-new-0-6.jpg) | 40.9–60 | 66.7 | 33.4 | 2.2 | 0 |
| [wall-edge-new inhabited](../visual-review/bot1222/wall-edge-new-1.json) | [15.45 h](../visual-review/bot1222/wall-edge-new-1-0.jpg) · [14.95 h](../visual-review/bot1222/wall-edge-new-1-1.jpg) | 60–60 | 16.8 | 33.4 | 5.6 | 0 |
| [wall-screen-first inhabited](../visual-review/bot1222/wall-screen-first-1.json) | [16.6 h](../visual-review/bot1222/wall-screen-first-1-0.jpg) · [11.3 h](../visual-review/bot1222/wall-screen-first-1-1.jpg) · [8.9 h](../visual-review/bot1222/wall-screen-first-1-2.jpg) | 59.5–60 | 50.1 | 33.4 | 0.8 | 0 |
| [wall-screen-return inhabited](../visual-review/bot1222/wall-screen-return-1.json) | [16.6 h](../visual-review/bot1222/wall-screen-return-1-0.jpg) | 60–60 | 16.8 | 16.8 | 6.3 | 0 |
| [wall-screen-final inhabited](../visual-review/bot1222/wall-screen-final-1.json) | [16.6 h](../visual-review/bot1222/wall-screen-final-1-0.jpg) · [11.3 h](../visual-review/bot1222/wall-screen-final-1-1.jpg) · [8.9 h](../visual-review/bot1222/wall-screen-final-1-2.jpg) · [16.6 h](../visual-review/bot1222/wall-screen-final-1-3.jpg) | 59.5–60 | 50.1 | 33.4 | 0.8 | 0 |
| [wall-door-before architecture](../visual-review/bot1222/wall-door-before-0.json) | [14.45 h](../visual-review/bot1222/wall-door-before-0-0.jpg) · [11.2 h](../visual-review/bot1222/wall-door-before-0-1.jpg) · [15.15 h](../visual-review/bot1222/wall-door-before-0-2.jpg) · [10.5 h](../visual-review/bot1222/wall-door-before-0-3.jpg) · [15.65 h](../visual-review/bot1222/wall-door-before-0-4.jpg) | 32.5–42.8 | 133.3 | 100 | 12.2 | 0 |
| [wall-door-after architecture](../visual-review/bot1222/wall-door-after-0.json) | [14.45 h](../visual-review/bot1222/wall-door-after-0-0.jpg) · [11.2 h](../visual-review/bot1222/wall-door-after-0-1.jpg) · [15.15 h](../visual-review/bot1222/wall-door-after-0-2.jpg) · [10.5 h](../visual-review/bot1222/wall-door-after-0-3.jpg) · [15.65 h](../visual-review/bot1222/wall-door-after-0-4.jpg) | 32.4–41.6 | 66.7 | 100 | 12.3 | 0 |
| [door-far-old inhabited](../visual-review/bot1222/door-far-old-1.json) | [12.38 h](../visual-review/bot1222/door-far-old-1-0.jpg) · [15.56 h](../visual-review/bot1222/door-far-old-1-1.jpg) · [10.25 h](../visual-review/bot1222/door-far-old-1-2.jpg) · [14.46 h](../visual-review/bot1222/door-far-old-1-3.jpg) · [10.8 h](../visual-review/bot1222/door-far-old-1-4.jpg) | 53.1–59.2 | 66.7 | 33.3 | 1.8 | 0 |
| [door-far-new inhabited](../visual-review/bot1222/door-far-new-1.json) | [12.38 h](../visual-review/bot1222/door-far-new-1-0.jpg) · [15.56 h](../visual-review/bot1222/door-far-new-1-1.jpg) · [10.25 h](../visual-review/bot1222/door-far-new-1-2.jpg) · [14.46 h](../visual-review/bot1222/door-far-new-1-3.jpg) · [10.8 h](../visual-review/bot1222/door-far-new-1-4.jpg) | 51.7–59.5 | 50 | 33.3 | 1.8 | 0 |
| [clear-wall-final architecture](../visual-review/bot1222/clear-wall-final-0.json) | [14.7 h](../visual-review/bot1222/clear-wall-final-0-0.jpg) | 59.5–60 | 33.3 | 16.8 | 12.4 | 0 |


**Independent recount.** The reader isolated the plants more closely by using columns 115–233 and rows 76–149 of the frozen views, endpoints included. I repeated the measurement on the four corrected frames, the original and the first pass. [Full images and local counts](../visual-review/bot1222/pea-frame-counts.json) use the same colour thresholds and two hidden controls. The detailed pea in the corrected 14.7 h frame gives 140 pink pixels in that window and 144 in the full view. The distant one gives 168 either way. The four area ratios in that window are 94.47%, 97.92%, 95.15% and 94.84%. The first wall was 48.87% in the original and 93.84% in the first pass. The new [viewer](../visual-review/bot1222/climber-walks.html) uses those local ratios for the pea. Other motion had inflated its apparent close cover. The samples remain sensitive to shade and movement within the window.

Across all 1,989 matched frames the reader independently found a minimum of 496 mm to the door centre up close and 458 mm at distance. All 109 low approach flags from the first revision cleared. The root axis discrepancy stayed below nine nanometres in the mesh data. The reader found no comparable pink flare in the three other views.

The reader counted 161 of the original axes falling in the horizontal footprint of a planned stair across 34 groups. Twelve of those groups contain all nine axes within a footprint. [Limnai 5-6248 before](../visual-review/bot1222/wall-edge-old-0-4.jpg) and [after](../visual-review/bot1222/wall-edge-new-0-4.jpg) confirm the problem on one built step. The map provides separate filters for stair footprints and for terrain.

[Three additional matched views](../visual-review/bot1222/wall-27-pairs.json) supplement the primary 24. In the [third](../visual-review/bot1222/door-detail-new-1-2.jpg), the bindweed at site 2840 is about 24.25 m in front of the eye and 24 cm left of centre. The grapevine at site 5429 lies behind, 32 m from the eye. The visible flowering plant belongs to the nearer wall. Use [the first](../visual-review/bot1222/door-detail-new-1-0.jpg) for a visible change in bindweed 5364. The [second](../visual-review/bot1222/door-detail-new-1-1.jpg) shows only a partial plant over the gate. Two other automatic Chrome sessions started during the control. The [individual switch records](../visual-review/bot1222/walls-corrected-switch.json) distinguish changes in geometry from visibility.

[Repeat under comparable Chrome load](../visual-review/bot1222/wall-repeat-light.json) · [Repeat switches](../visual-review/bot1222/wall-repeat-light-steps.json)

I replayed the original modules after the alternate corrected walk with the same starting Chrome process count. No other automated session was detected at launch. All three eye positions matched exactly. The repeated control had a low of 41.22 fps and a longest frame of 33.5 ms. The corrected minimum was 37.22 fps, longest frame 50.1 ms. These are supplemental timings under changing host load.

| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [door-detail-old inhabited](../visual-review/bot1222/door-detail-old-1.json) | [10.25 h](../visual-review/bot1222/door-detail-old-1-0.jpg) · [10.25 h](../visual-review/bot1222/door-detail-old-1-1.jpg) · [14.46 h](../visual-review/bot1222/door-detail-old-1-2.jpg) | 45.4–60 | 66.8 | 33.4 | 12.2 | 0 |
| [door-detail-new inhabited](../visual-review/bot1222/door-detail-new-1.json) | [10.25 h](../visual-review/bot1222/door-detail-new-1-0.jpg) · [10.25 h](../visual-review/bot1222/door-detail-new-1-1.jpg) · [14.46 h](../visual-review/bot1222/door-detail-new-1-2.jpg) | 37.2–47.8 | 50.1 | 33.5 | 12.3 | 0 |
| [door-detail-repeat inhabited](../visual-review/bot1222/door-detail-repeat-1.json) | [10.25 h](../visual-review/bot1222/door-detail-repeat-1-0.jpg) · [10.25 h](../visual-review/bot1222/door-detail-repeat-1-1.jpg) · [14.46 h](../visual-review/bot1222/door-detail-repeat-1-2.jpg) | 41.2–56.1 | 33.5 | 33.4 | 12.2 | 0 |


### Second and final independent verdict on wall climbers

**Passed for the five library models, door clearances, pea colour and primary timings. Returned a second time for placement and shadows.** The independent botany reader completed this review at 13:48 UTC on blossom 5a940adc. [Checks, code and photograph hashes](../visual-review/bot1222/walls-final-checks.txt) · [Primary evidence](../visual-review/bot1222/wall-proof-checks.txt)

* The reader checked all 48 primary photo hashes. The 26 corrected architecture legs averaged 47.24 fps, with a 32.35 floor, 33.4 ms p95 and 66.7 ms peak. The 22 inhabited legs averaged 57.38 fps, with a 51.71 floor, 16.8 ms p95 and 50.1 ms peak. No scale drop or logged errors. The 20 measured transitions peaked at 50.1 ms in the switching windows. Five views toward masonry are timing evidence. A model switch there cannot certify its appearance.
* [Vine 4132 with its mesh hidden](../visual-review/bot1222/wall-vine-crops/0-0.png), [detailed](../visual-review/bot1222/wall-vine-crops/0-1.png) and [distant](../visual-review/bot1222/wall-vine-crops/0-2.png). The walker settled 32.51 m from it. The reader found 1,073 common pixels in the visible crown, 84.1% overlap against 64.2% on the [original](../visual-review/bot1222/wall-sightline/14-2.png). The wall hides the foot. In the [other view with the grape hidden](../visual-review/bot1222/wall-vine-crops/1-0.png), compare [hiding the nearer bindweed instead](../visual-review/bot1222/wall-vine-crops/2-0.png). In columns 108–254 and rows 94–148 below the sliver at the top, the reader found no grape pixels and 7,031 detailed bindweed pixels. [All diagnostic poses](../visual-review/bot1222/wall-vine-crops/summary.json)
* The reader fitted the ground plane at rose 14 using the intersections of axes 0, 3 and 7 with terrain face 15557. The nearest low vertex is 22.97 mm above that surface in both versions. Check this bank and the Limnai step with the layout owner. Shadows still appear on [approach, 30.37 m](../visual-review/bot1222/clear-wall-final-0-0-motion-3.jpg) to [29.69 m](../visual-review/bot1222/clear-wall-final-0-0-motion-4.jpg) and vanish on [retreat, 36.36 m](../visual-review/bot1222/clear-wall-final-0-0-away-3.jpg) to [37.07 m](../visual-review/bot1222/clear-wall-final-0-0-away-4.jpg). Public places controls that change.

The desk check examined 672 tasks and flagged a stale visual index. I left the two shared problems with the respective owners. The reader did not request another library change.


## 13 · Lane arbours

[Original study](../visual-review/bot1222/arbours-before.jpg) · [Larger original forms](../visual-review/bot1222/arbours-before-detail.jpg) · [Original meshes](../visual-review/bot1222/arbours-geometry-before.json)

The shared plan has 124 pea, 55 rose and 60 vine roofs over lanes. I checked the three street spans of 2.6, 3.4 and 3.6 m and the older 3 m study. The distances in the geometry records measure the local model. Building times in these records include host contention and first compilation. The timed walks below measure frame delivery separately.

### What supports a green roof

A [late fifth-century Attic image of Dionysos](https://www.metmuseum.org/art/collection/search/244813) shows a spreading vine with bunches above him. The trellis dimensions, stock count, tying, watering and number of street roofs remain conjectural. The image gives no construction measurements. The [Stamata harvest photographs](https://www.epocalibera.com/2012/08/wine-grapes-harvest-attica.html) and a [28 August Attica observation of wild vine](https://www.inaturalist.org/observations/95192244) informed the breaks of light between green blades. The hanging fruit and different stages of ripeness draw on the harvest references above.

The [13 August rose photograph](https://www.inaturalist.org/observations/130625726) shows flowers in a tended setting. [Modern practice for training climbing roses](https://www.rhs.org.uk/plants/roses/climbing/pruning-guide) informed the turn around a post and the lateral flowering shoots. This says nothing about the cultivar in an Athenian lane.

The [Michigan description and photographs](https://climbers.lsa.umich.edu/lathyrus-latifolius/) give paired 4–9 cm leaflets, branched tendrils, winged stems, racemes and flat pods. [NC State](https://plants.ces.ncsu.edu/plants/lathyrus-latifolius/) describes trellised growth to about 3 m. This is an unusually ambitious span for a pea. The [Attica search](PLANTS-ATTICA.md) found no matching August pea record. The full roof, flowering date and species analogy remain a D20 artistic choice. The closest alternative for a strict historical pass is to reduce pea roofs in the plan in favour of grapes. The botany pass has kept the assigned plants.


### Comparing the two details

The original flowers, leaves and timber were generated separately. Look from the [street](../visual-review/bot1222/arbours-control-0-1.jpg) at the light through a rose roof, then directly [under the pea](../visual-review/bot1222/arbours-control-1-0.jpg). Many blossoms have no stalk at all. I kept the stock axes, pole dimensions, materials, location, random seeds and measured top of each span and distance. The 26-card [first revision](../visual-review/bot1222/arbours-after.jpg) trains a leader along the frame and a pair of arms over each of the seven beams. The canopy carries different grape lobes, rose leaflets and paired pea leaves. Tips catch light, the blades turn, bunches hang beneath the arms and the colour comes from the existing plant palettes. Near and distant foliage use the same sequence of growth points.

My first geometry check found a continuous path to the earth for every plant face. A stricter comparison of the exact sets of soil points found six in the reduced form and nine in the close one. Both forms now keep both faces of the base of each stock. The first [slope screen](../visual-review/bot1222/arbours-ground.json) also found a **lower** central clearance than the original at some of the steepest sites. I trained the central shoots along the trellis and retained the longest cascades at the sides. This is a library rule for every span.

[Before](../visual-review/bot1222/arbours-before.jpg) · [Revised](../visual-review/bot1222/arbours-final.jpg) · [Detailed comparison sheet](../visual-review/bot1222/arbours-final-detail.jpg) · [Revised meshes](../visual-review/bot1222/arbours-geometry-final.json)

The table compares vegetation only for shape and area. Triangle counts include the original 328 timber triangles. Each of the 24 meshes agrees byte for byte with the corresponding original timber positions, colours and normals, and reproduces the top at Float32 precision. Every revised face is attached at shared vertices and has a nonzero area with matching winding and normals. The projection uses 25 mm samples, then sums them into 100 mm cells. Overlap divides the sum of the smaller cover in each cell by the sum of the larger cover, near versus distant. The upward projection clips to 2 m either side of the cross axis. The last column is the lowest local plant vertex across the middle 1.24 m, taking both details. It excludes terrain, paving and structures.

| Roof | Near faces | Distant faces | Front overlap % | Overhead overlap % | Near cover from below m² | New centre height m |
|---|---:|---:|---:|---:|---:|---:|
| vine 2.6 m | 34240 → 20504 | 1114 → 3958 | 48.2 → 84.2 | 61.7 → 89.8 | 9.73 → 8.31 | 2.76 |
| vine 3 m | 34240 → 23124 | 1114 → 4532 | 46.1 → 87.1 | 56.4 → 89.0 | 10.63 → 9.80 | 2.77 |
| vine 3.4 m | 34240 → 22412 | 1114 → 4614 | 45.1 → 87.0 | 52.6 → 89.2 | 11.25 → 10.41 | 2.77 |
| vine 3.6 m | 34240 → 27528 | 1114 → 5024 | 42.9 → 85.4 | 53.4 → 88.6 | 11.80 → 11.31 | 2.77 |
| rose 2.6 m | 52549 → 32429 | 3904 → 4491 | 50.0 → 78.9 | 38.9 → 86.7 | 8.56 → 6.75 | 2.98 |
| rose 3 m | 52924 → 36122 | 4204 → 4966 | 49.6 → 76.9 | 37.2 → 86.2 | 9.30 → 7.91 | 3.03 |
| rose 3.4 m | 54199 → 40432 | 4234 → 5524 | 48.4 → 77.9 | 36.7 → 86.4 | 9.91 → 8.69 | 3.01 |
| rose 3.6 m | 55624 → 40050 | 4144 → 5476 | 44.6 → 77.4 | 34.0 → 86.1 | 10.07 → 8.78 | 2.96 |
| pea 2.6 m | 67099 → 36058 | 4804 → 6672 | 51.4 → 76.1 | 43.4 → 83.5 | 9.40 → 6.62 | 2.96 |
| pea 3 m | 66724 → 39850 | 5284 → 7344 | 49.4 → 75.9 | 43.2 → 83.4 | 10.17 → 7.34 | 2.92 |
| pea 3.4 m | 68299 → 43878 | 5074 → 8122 | 50.2 → 76.9 | 38.7 → 83.2 | 10.93 → 8.01 | 3.00 |
| pea 3.6 m | 65674 → 45604 | 4924 → 8200 | 47.8 → 77.5 | 38.4 → 82.7 | 11.07 → 8.67 | 2.96 |

### The slope and the actual doors

The [ground screen](../visual-review/bot1222/arbours-floor.json) used the public-place transform and core triangle height. It sampled the inside 1.24 m in strips 125 mm along the lane and 500 mm across. Clearance from terrain to the detailed plant fell below 1.8 m at 19 old roofs and zero in this revision. Two retained less than 2.1 m, with estimates of 1.874 m near a [wall cap on a steep street](../visual-review/bot1222/lane-doors-control-0-0.jpg) and 1.932 m below a [landing above the canopy](../visual-review/bot1222/lane-doors-control-0-1.jpg). The pole at the first site passes into the cap. The timber extends 900 mm below its origin. Eight of 956 post centres have a greater fall to the mesh. The screen excludes raised roads and steps. This is a list of places to inspect.

Forty-four post centres were within 450 mm of a planned frontage axis. An actual entrance may be off-centre, as at [Kollytos 2-4959](../visual-review/bot1222/lane-doors-control-0-2.jpg). I checked all 7,954 modelled front doors and transformed every triangle for each of the 287 roof and door pairs within five metres. The [entrance results](../visual-review/bot1222/arbour-entrances.json) count intersections in a 600 mm wide strip from the threshold out 920 mm, up to 2.05 m high. A plant touching this test volume need not block a person. It is a useful warning to avoid the approach. **Thirty-eight pairs intersect the existing timber.** A [Kydathenaion door](../visual-review/bot1222/lane-doors-control-0-3.jpg) shows why that matters.

The original detailed and distant plants reached the strip on 94 and 79 pairs respectively. The first field revision had 87 and 81, but it introduced 13 cases clear in both original forms. These need a second pass. I sent the screen, the visible counterexample and the confirmed post to the board.

### First walk and timing

The first camera launch [timed out at startup](../visual-review/bot1222/arbours-before-0.json) during heavy load, with no motion sample. I restarted with fresh filenames. The repeated 15 near poses match exactly, including settled eye position. All 30 near legs on each version are retained. Twelve original and five revised legs fell below 30 fps. The highest revised moving frame at 149.9 ms occurred on retreat at the narrow rose lane. Counts include periods with other Chrome activity. Some prototype checks overlapped preparation and an early control stop. The shared host is a limitation. The comparison below includes the three longer approaches and retreats.


| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [arbours-control architecture](../visual-review/bot1222/arbours-control-0.json) | [12.85 h](../visual-review/bot1222/arbours-control-0-0.jpg) · [10.62 h](../visual-review/bot1222/arbours-control-0-1.jpg) · [15.1 h](../visual-review/bot1222/arbours-control-0-2.jpg) · [16.76 h](../visual-review/bot1222/arbours-control-0-3.jpg) · [14.1 h](../visual-review/bot1222/arbours-control-0-4.jpg) · [8.55 h](../visual-review/bot1222/arbours-control-0-5.jpg) · [12.75 h](../visual-review/bot1222/arbours-control-0-6.jpg) · [16.8 h](../visual-review/bot1222/arbours-control-0-7.jpg) · [8.25 h](../visual-review/bot1222/arbours-control-0-8.jpg) | 13.6–60 | 133.4 | 449.9 | 11.2 | 0 |
| [arbours-control inhabited](../visual-review/bot1222/arbours-control-1.json) | [9.25 h](../visual-review/bot1222/arbours-control-1-0.jpg) · [16.05 h](../visual-review/bot1222/arbours-control-1-1.jpg) · [11.1 h](../visual-review/bot1222/arbours-control-1-2.jpg) · [12.55 h](../visual-review/bot1222/arbours-control-1-3.jpg) · [16.72 h](../visual-review/bot1222/arbours-control-1-4.jpg) · [11.6 h](../visual-review/bot1222/arbours-control-1-5.jpg) | 23.4–60 | 83.3 | 83.3 | 11.2 | 0 |
| [arbours-after architecture](../visual-review/bot1222/arbours-after-0.json) | [12.85 h](../visual-review/bot1222/arbours-after-0-0.jpg) · [10.62 h](../visual-review/bot1222/arbours-after-0-1.jpg) · [15.1 h](../visual-review/bot1222/arbours-after-0-2.jpg) · [16.76 h](../visual-review/bot1222/arbours-after-0-3.jpg) · [14.1 h](../visual-review/bot1222/arbours-after-0-4.jpg) · [8.55 h](../visual-review/bot1222/arbours-after-0-5.jpg) · [12.75 h](../visual-review/bot1222/arbours-after-0-6.jpg) · [16.8 h](../visual-review/bot1222/arbours-after-0-7.jpg) · [8.25 h](../visual-review/bot1222/arbours-after-0-8.jpg) | 18.5–60 | 149.9 | 100 | 11.2 | 0 |
| [arbours-after inhabited](../visual-review/bot1222/arbours-after-1.json) | [9.25 h](../visual-review/bot1222/arbours-after-1-0.jpg) · [16.05 h](../visual-review/bot1222/arbours-after-1-1.jpg) · [11.1 h](../visual-review/bot1222/arbours-after-1-2.jpg) · [12.55 h](../visual-review/bot1222/arbours-after-1-3.jpg) · [16.72 h](../visual-review/bot1222/arbours-after-1-4.jpg) · [11.6 h](../visual-review/bot1222/arbours-after-1-5.jpg) | 19.5–60 | 83.2 | 66.6 | 11.2 | 0 |
| [arbour-range-control architecture](../visual-review/bot1222/arbour-range-control-0.json) | [12.64 h](../visual-review/bot1222/arbour-range-control-0-0.jpg) · [10.3 h](../visual-review/bot1222/arbour-range-control-0-1.jpg) · [15.1 h](../visual-review/bot1222/arbour-range-control-0-2.jpg) | 19.6–48.4 | 66.7 | 66.7 | 12.2 | 0 |
| [arbour-range-after architecture](../visual-review/bot1222/arbour-range-after-0.json) | [12.64 h](../visual-review/bot1222/arbour-range-after-0-0.jpg) · [10.3 h](../visual-review/bot1222/arbour-range-after-0-1.jpg) · [15.1 h](../visual-review/bot1222/arbour-range-after-0-2.jpg) | 18.4–44 | 83.4 | 50.1 | 12.4 | 0 |


### What the first critic found

**Returned at 14:34 UTC.** The angled sprays kept a continuous outline on approach. A walker underneath saw mostly leaves and sticks. Across ten matching pea and rose views, the critic measured a drop from 23.0% to 0.61% in pixels with a strong pink component. The sample in each 1440 × 810 image spanned x = 500–939 and y = 265–484 inclusive. It included every pixel with R − G > 20, B − G > 8 and B > R/2. This is a rough visibility check including background colour. A full June flush is implausible in this setting.

[Clipping the living triangles to the entrance volume](../visual-review/bot1222/arbour-clip-first.json) showed why looking at the 13 new doors alone understated the risk. The detailed model reached 16 previously clear approaches and the distant 14. A lower shoot could also change an approach that previously held a few high leaves. The critic found three cases where foliage now crossed the centre and reached below 1.8 m. These are minimum heights anywhere in each 600 mm wide strip. The nearest point to the centre can be on another triangle.

| Approach | Original near / far | First revision near / far | Corrected near / far |
|---|---|---|---|
| Limnai 1-54, entry 0 | 1.837 / 2.003 m | 1.331 / 1.393 m | 1.919 m / clear |
| Limnai 1-273, entry 1 | clear / 1.958 m | 1.529 / 1.588 m | both clear |
| Melite 1-2800, entry 0 | both clear | 1.554 / 1.594 m | both clear |
| Melite 1-2822, entry 1 | 1.948 m / clear | 1.365 / 1.362 m | both clear |

### Training the side shoots

The low stems now follow the inside of each upright. Short pairs of leaves turn towards the lane and the eaves carry shorter spurs. The flowers on the central arms have two connected stalk segments that dip into light below the crosspieces. The drop shortens at narrow spans and at the ends where the street can rise. Sunlit outer leaves are warmer, the long axes turn in shallow waves and a few darker hips or pods remain. These are conjectural training choices.

The [second clipping run](../visual-review/bot1222/arbour-clip-revised.json) found **35 detailed and 31 distant** living contacts out of the same 287 nearby pairs, down from 94 and 79. Neither level touches a new entrance. At Limnai 1-54 the nearest affected part is 263 mm off the centreline. A [fixed model-space regression](../../test/plant-overnight.test.mjs) reproduces the 20 unique approaches that gained a contact at one or both levels, plus this high threshold. Over the [centre strip](../visual-review/bot1222/canopy-floor.json), the lowest estimated headroom is now 1.858 m and 1.860 m at the two detail levels. Four roofs remain under 2.1 m at each level. These estimates use bare terrain.

Existing conflicts still matter. At Limnai 1-549 the masonry and timber owner should inspect the 27 timber faces and distant growth 1.756 m above the approach. At North Gate 1-2319 the distant living growth starts lower but stays 265 mm from the centre. At Kydathenaion 2-3860 the rose stock sits close to the edge of a strip already crossed by ten timber triangles. No plot, upright or street moved.

[Study before](../visual-review/bot1222/arbours-before-detail.jpg) · [First review](../visual-review/bot1222/arbours-final-detail.jpg) · [Revised study](../visual-review/bot1222/canopy-revised-detail.jpg) · [Official sheet](../visual-review/bot1222/canopy-revised.jpg) · [Measured geometry](../visual-review/bot1222/canopy-geometry.json)

The corrected models keep the original positions, seed strings, y extents and all 328 timber triangles. The two focused tests passed. Across the brief and related tests, 121 of 123 passed. The remaining two are the known Panathenaic Way planting and parent test. That exclusion is still in force. The controls below are the original lane arbours.

| Canopy and span | Detailed faces | Distant faces | Front overlap % | Underneath overlap % | Shade area m² | Headroom in model m |
|---|---:|---:|---:|---:|---:|---:|
| vine 2.6 m | 34240 → 20504 | 1114 → 3958 | 48.2 → 82.5 | 61.7 → 89.9 | 9.73 → 7.39 | 2.76 |
| vine 3 m | 34240 → 23124 | 1114 → 4532 | 46.1 → 87.4 | 56.4 → 89.7 | 10.63 → 8.57 | 2.77 |
| vine 3.4 m | 34240 → 22412 | 1114 → 4614 | 45.1 → 89.9 | 52.6 → 89.5 | 11.25 → 9.22 | 2.80 |
| vine 3.6 m | 34240 → 26716 | 1114 → 4990 | 42.9 → 85.7 | 53.4 → 90.0 | 11.80 → 10.07 | 2.76 |
| rose 2.6 m | 52549 → 32797 | 3904 → 4675 | 50.0 → 78.1 | 38.9 → 86.9 | 8.56 → 6.03 | 2.83 |
| rose 3 m | 52924 → 36602 | 4204 → 5206 | 49.6 → 80.9 | 37.2 → 86.7 | 9.30 → 6.74 | 2.75 |
| rose 3.4 m | 54199 → 40968 | 4234 → 5792 | 48.4 → 79.5 | 36.7 → 86.9 | 9.91 → 7.53 | 2.73 |
| rose 3.6 m | 55624 → 40626 | 4144 → 5764 | 44.6 → 79.6 | 34.0 → 86.2 | 10.07 → 7.79 | 2.72 |
| pea 2.6 m | 67099 → 36174 | 4804 → 6770 | 51.4 → 76.7 | 43.4 → 83.1 | 9.40 → 5.97 | 2.77 |
| pea 3 m | 66724 → 39994 | 5284 → 7464 | 49.4 → 80.0 | 43.2 → 83.0 | 10.17 → 6.51 | 2.73 |
| pea 3.4 m | 68299 → 43790 | 5074 → 8174 | 50.2 → 78.0 | 38.7 → 82.1 | 10.93 → 7.14 | 2.65 |
| pea 3.6 m | 65674 → 45984 | 4924 → 8414 | 47.8 → 79.5 | 38.4 → 82.6 | 11.07 → 7.68 | 2.61 |

### Revisiting the street

The [same ten camera windows](../visual-review/bot1222/canopy-flower-colour.json) reproduced the critic's original 222,578 pixels and first revision's 5,944. The correction raised the count in all ten views to 18,478 combined, 1.91% of the sample. Look at [the gap between the crosspieces](PLANTS-OVERNIGHT.html#roof-flower) and the [rose seen from underneath](PLANTS-OVERNIGHT.html#roof-rose-below). The new late bloom is intentionally restrained. Angular leaves remain visible from directly below.

All 15 near views matched the original eye coordinates and sun settings. Architecture averaged 43.90 fps in motion with a 25.16 fps minimum and 83.4 ms peak. Five of 18 legs and two of nine holds missed 30 fps. Four of those five moving legs had three Chrome processes counted at the end of the route. These counts include the desktop browser. The inhabited routes averaged 55.16 fps with a 30.97 fps minimum and 50.1 ms moving peak. All 12 inhabited legs passed.

| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [arbours-revised architecture](../visual-review/bot1222/arbours-revised-0.json) | [12.85 h](../visual-review/bot1222/arbours-revised-0-0.jpg) · [10.62 h](../visual-review/bot1222/arbours-revised-0-1.jpg) · [15.1 h](../visual-review/bot1222/arbours-revised-0-2.jpg) · [16.76 h](../visual-review/bot1222/arbours-revised-0-3.jpg) · [14.1 h](../visual-review/bot1222/arbours-revised-0-4.jpg) · [8.55 h](../visual-review/bot1222/arbours-revised-0-5.jpg) · [12.75 h](../visual-review/bot1222/arbours-revised-0-6.jpg) · [16.8 h](../visual-review/bot1222/arbours-revised-0-7.jpg) · [8.25 h](../visual-review/bot1222/arbours-revised-0-8.jpg) | 25.2–60 | 83.4 | 83.4 | 11.2 | 0 |
| [arbours-revised inhabited](../visual-review/bot1222/arbours-revised-1.json) | [9.25 h](../visual-review/bot1222/arbours-revised-1-0.jpg) · [16.05 h](../visual-review/bot1222/arbours-revised-1-1.jpg) · [11.1 h](../visual-review/bot1222/arbours-revised-1-2.jpg) · [12.55 h](../visual-review/bot1222/arbours-revised-1-3.jpg) · [16.72 h](../visual-review/bot1222/arbours-revised-1-4.jpg) · [11.6 h](../visual-review/bot1222/arbours-revised-1-5.jpg) | 31–60 | 50.1 | 66.5 | 11.1 | 0 |


### Through the change in detail

[Step through 96 photographs](../visual-review/bot1222/arbour-walks.html) · [Actual transitions and timing windows](../visual-review/bot1222/canopy-switch.json)

All three 32 m positions matched exactly. The camera crossed to the close mesh at 29.18–29.93 m and back at 36.05–36.32 m. In the eleven frames centred on each change the largest recorded interval was 50.1 ms, down from 66.7 ms on the original. The two 3.6 m vine legs averaged 24.22 and 25.55 fps. The other four legs cleared 30 fps. Separate untimed sequences show the transition. The corresponding vine photographs can be as much as 1.052 m apart. Use the distance shown on each image when comparing movement.

| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [arbour-range-revised architecture](../visual-review/bot1222/arbour-range-revised-0.json) | [12.64 h](../visual-review/bot1222/arbour-range-revised-0-0.jpg) · [10.3 h](../visual-review/bot1222/arbour-range-revised-0-1.jpg) · [15.1 h](../visual-review/bot1222/arbour-range-revised-0-2.jpg) | 24.2–44.2 | 66.7 | 66.7 | 12.3 | 0 |


### A post at the threshold

See [Kydathenaion 1-1693](PLANTS-OVERNIGHT.html#roof-post). The stock follows the upright closely, and the upright itself passes in front of the door. At [Kollytos](PLANTS-OVERNIGHT.html#roof-wall) the actual door misses the post even though the planned frontage line meets it.

Two moving legs exceeded 100 ms on the four [revised entrance walks](../visual-review/bot1222/lane-doors-revised-0.json). On the retreat at site 15, a 133.4 ms interval coincided with a 132.8 ms city draw of 3.29 million triangles. The approach at 76 had a 333.3 ms interval and a 339.4 ms city draw of 7.90 million triangles. In both samples, update measured about 0.3 ms. These stages include geometry submissions, graphics driver waits and work on other parts of the city. They do not isolate the arbours. The original eight entrance legs in this group had a maximum interval of 50 ms. The first revision peaked at 66.7 ms.


| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [lane-doors-control architecture](../visual-review/bot1222/lane-doors-control-0.json) | [15.05 h](../visual-review/bot1222/lane-doors-control-0-0.jpg) · [9.8 h](../visual-review/bot1222/lane-doors-control-0-1.jpg) · [12.2 h](../visual-review/bot1222/lane-doors-control-0-2.jpg) · [10.4 h](../visual-review/bot1222/lane-doors-control-0-3.jpg) | 50.6–60 | 50 | 33.4 | 8.7 | 0 |
| [lane-doors-after architecture](../visual-review/bot1222/lane-doors-after-0.json) | [15.05 h](../visual-review/bot1222/lane-doors-after-0-0.jpg) · [9.8 h](../visual-review/bot1222/lane-doors-after-0-1.jpg) · [12.2 h](../visual-review/bot1222/lane-doors-after-0-2.jpg) · [10.4 h](../visual-review/bot1222/lane-doors-after-0-3.jpg) | 30.3–48.4 | 66.7 | 66.7 | 9 | 0 |
| [lane-doors-revised architecture](../visual-review/bot1222/lane-doors-revised-0.json) | [15.05 h](../visual-review/bot1222/lane-doors-revised-0-0.jpg) · [9.8 h](../visual-review/bot1222/lane-doors-revised-0-1.jpg) · [12.2 h](../visual-review/bot1222/lane-doors-revised-0-2.jpg) · [10.4 h](../visual-review/bot1222/lane-doors-revised-0-3.jpg) | 44.2–60 | 333.3 | 66.7 | 8.7 | 0 |


### Revisiting four new contacts

The four focused close-ups at [Limnai 1-273](PLANTS-OVERNIGHT.html#roof-limnai), [Melite 1-2800](PLANTS-OVERNIGHT.html#roof-melite-rose), [Melite 1-2822](PLANTS-OVERNIGHT.html#roof-melite) and [Limnai 1-740](PLANTS-OVERNIGHT.html#roof-limit-24) had identical settled eyes for the original, first and corrected versions. The lowered side stems visible at the first review are now above or beside each doorway. Both levels cleared the measured strip at all four stops. The eight revised moving legs ran at 59.73–60 fps, with 33.3 ms the longest moving interval.

| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [lane-strip-control architecture](../visual-review/bot1222/lane-strip-control-0.json) | [12.52 h](../visual-review/bot1222/lane-strip-control-0-0.jpg) · [15.21 h](../visual-review/bot1222/lane-strip-control-0-1.jpg) · [10.48 h](../visual-review/bot1222/lane-strip-control-0-2.jpg) · [11.86 h](../visual-review/bot1222/lane-strip-control-0-3.jpg) | 58.9–60 | 33.4 | 33.4 | 1.5 | 0 |
| [lane-strip-first architecture](../visual-review/bot1222/lane-strip-first-0.json) | [12.52 h](../visual-review/bot1222/lane-strip-first-0-0.jpg) · [15.21 h](../visual-review/bot1222/lane-strip-first-0-1.jpg) · [10.48 h](../visual-review/bot1222/lane-strip-first-0-2.jpg) · [11.86 h](../visual-review/bot1222/lane-strip-first-0-3.jpg) | 60–60 | 16.8 | 33.4 | 1.5 | 0 |
| [lane-strip-revised architecture](../visual-review/bot1222/lane-strip-revised-0.json) | [12.52 h](../visual-review/bot1222/lane-strip-revised-0-0.jpg) · [15.21 h](../visual-review/bot1222/lane-strip-revised-0-1.jpg) · [10.48 h](../visual-review/bot1222/lane-strip-revised-0-2.jpg) · [11.86 h](../visual-review/bot1222/lane-strip-revised-0-3.jpg) | 59.7–60 | 33.3 | 33.4 | 1.5 | 0 |


### Posts, steps and stone

[Inspect the 287 nearby entrances](../visual-review/bot1222/arbours.html) · [The centre rays](../visual-review/bot1222/canopy-surfaces.json) · [All route timings](../visual-review/bot1222/canopy-stats.json)

The offline drawings show the exact intersections in plan and elevation. Select the close or distant form, then hide the timber to see which triangles belong to a plant. The six illustrated stops include both confirmed and cleared contacts. The drawing uses the original, first and revised geometry. Each millimetre coordinate was rounded after clipping and each face count and height range was compared with the saved measurements. A blank drawing says only that the approach missed the measured meshes.

At each of ten stops I read the model matrix in the running city and cast vertical rays at all four upright centres. The static mesh test includes the road, steps, houses and boundary walls before any shader displacement. The first rays start 350 mm above the stock origin and finish 2.2 m below. This covers eight poles where the bare slope drops farther than their 900 mm buried length.

| Site and pole | Bare terrain below pole end | Highest visible geometry at centre | Relation to stock origin |
|---|---:|---|---:|
| 8 · 0 | 54 mm | Yard wall | +82 mm |
| 12 · 0 | 691 mm | Yard wall | −169 mm |
| 47 · 3 | 255 mm | Yard wall | +78 mm |
| 183 · 2 | 125 mm | Limestone street | −919 mm |
| 188 · 3 | 239 mm | Stepped terrace | +179 mm |
| 217 · 3 | 26 mm | Yard wall | +79 mm |
| 220 · 3 | 598 mm | Plinth | −114 mm |
| 221 · 3 | 247 mm | Ashlar wall | −32 mm |

Seven axes meet existing architecture. At 12 the timber actually cuts through the wall cap. At 76 the step top is 305 mm above the plant origin at the post in front of the door. At 183, the centre of the post ends **19 mm above the paving**. The rising edge needs a separate check. On the uphill corner of site 12 a downward ray from 350 mm above the origin finds nothing. Both exceptions need a higher starting point and the actual outline of the post.

The centre readings matched in the original and revised models. On these ten routes the original 20 moving legs averaged 57.50 fps. One exceeded 100 ms. The 20 revised legs averaged 59.42 fps with a minimum of 52.26 and peak interval of 33.4 ms. The maximum hold interval was 83.3 ms.

Across [all 36 paired locations](../visual-review/bot1222/canopy-all.json) the original 72 moving legs averaged 46.81 fps. The 72 revised legs averaged 51.38 fps. Their p95 went from 50.0 to 33.4 ms. **Nine revised legs failed** against 16 original. Two of 36 revised holds failed against seven original. All 36 pairs matched the settled eye coordinates and configuration. These runs took place under variable load on a shared machine.


| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [arbour-piers-control architecture](../visual-review/bot1222/arbour-piers-control-0.json) | [14.42 h](../visual-review/bot1222/arbour-piers-control-0-0.jpg) · [10.2 h](../visual-review/bot1222/arbour-piers-control-0-1.jpg) · [12.55 h](../visual-review/bot1222/arbour-piers-control-0-2.jpg) · [15.27 h](../visual-review/bot1222/arbour-piers-control-0-3.jpg) · [10.4 h](../visual-review/bot1222/arbour-piers-control-0-4.jpg) · [13.1 h](../visual-review/bot1222/arbour-piers-control-0-5.jpg) · [16.9 h](../visual-review/bot1222/arbour-piers-control-0-6.jpg) · [8.57 h](../visual-review/bot1222/arbour-piers-control-0-7.jpg) · [14.8 h](../visual-review/bot1222/arbour-piers-control-0-8.jpg) · [11.1 h](../visual-review/bot1222/arbour-piers-control-0-9.jpg) | 34.3–60 | 116.7 | 50 | 1.4 | 0 |
| [arbour-piers-revised architecture](../visual-review/bot1222/arbour-piers-revised-0.json) | [14.42 h](../visual-review/bot1222/arbour-piers-revised-0-0.jpg) · [10.2 h](../visual-review/bot1222/arbour-piers-revised-0-1.jpg) · [12.55 h](../visual-review/bot1222/arbour-piers-revised-0-2.jpg) · [15.27 h](../visual-review/bot1222/arbour-piers-revised-0-3.jpg) · [10.4 h](../visual-review/bot1222/arbour-piers-revised-0-4.jpg) · [13.1 h](../visual-review/bot1222/arbour-piers-revised-0-5.jpg) · [16.9 h](../visual-review/bot1222/arbour-piers-revised-0-6.jpg) · [8.57 h](../visual-review/bot1222/arbour-piers-revised-0-7.jpg) · [14.8 h](../visual-review/bot1222/arbour-piers-revised-0-8.jpg) · [11.1 h](../visual-review/bot1222/arbour-piers-revised-0-9.jpg) | 52.3–60 | 33.4 | 83.3 | 1.5 | 0 |


### What appears after a camera change

I alternated the original and corrected arbours on one city page. Each pair used the same plant, time of day and eye position. In this diagnostic the selection changed the geometry of the active arbours. It left the camera, timber, layout, shaders and the city's own detail selection intact.

The [first replay](../visual-review/bot1222/arbour-matched-0.json) **failed the residency check**. The [original rose at site 152](../visual-review/bot1222/arbour-matched-0-4.jpg) entered the stationary sample on frame 11 after ten intervals totalling 333.3 ms. The [revised vine at site 161](../visual-review/bot1222/arbour-matched-0-6.jpg) entered on frame 33 after 32 intervals totalling 950 ms. These were waits for the correct model to appear after a camera jump. Individual frames on both walks stayed under 100 ms. The timber site 76 had a 150 ms frame in its original approach.

At site 224 the [original](../visual-review/bot1222/arbour-matched-0-8.jpg) changed to detailed growth at 28.97 m on approach and back at 36.22 m on retreat. The [revision](../visual-review/bot1222/arbour-matched-0-9.jpg) changed at 29.74 and 36.80 m. The two legs ran at 25.75 and 27.71 fps originally, 30.00 and 28.95 fps after revision. This pair cannot settle the timing question for the whole run.


### The uphill edges of two posts

For the [Kollytos rose](../visual-review/bot1222/arbour-rim-0-0.jpg) and [Limnai vine](../visual-review/bot1222/arbour-rim-0-1.jpg) I checked all four end caps at all seven corners and the centre. [The 64 rays](../visual-review/bot1222/arbour-rim-0.json) start 1.95 m above the model origin. All reached static surfaces. The comparison photographs at [183](../visual-review/bot1222/arbour-piers-control-0-5.jpg) and [12](../visual-review/bot1222/arbour-piers-control-0-2.jpg) have the same eye coordinates.

* **Site 183, post 2.** The centre is 19 mm above the paving. Three corners meet the uphill edge by 13, 35 and 16 mm. The downhill gap reaches 68.50 mm to two decimal places. The post makes partial contact.
* **Site 12, post 1.** The street and stair tops range from 1.177 to 1.255 m above the model origin. The previous rays started under these surfaces. Post 0 crosses the tile coping. Both sites went on the board for the layout owner.

The [doorway diagrams](../visual-review/bot1222/arbours.html) passed the filter, view and link checks across seven screen sizes, with all 287 pairs and 17 site photographs accounted for. The [walking viewer](../visual-review/bot1222/arbour-walks.html) passed the seven size checks and decoded all 96 photos at 1,440 × 810. Its controls cover both directions of travel.


| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [arbour-rim architecture](../visual-review/bot1222/arbour-rim-0.json) | [13.1 h](../visual-review/bot1222/arbour-rim-0-0.jpg) · [12.55 h](../visual-review/bot1222/arbour-rim-0-1.jpg) | 60–60 | 16.8 | 33.3 | 9.6 | 0 |


### Seven pairs after loading

[Full log including the loading window](../visual-review/bot1222/arbour-admitted-0.json) · [Compare the 28 walking legs](../visual-review/bot1222/walks.html#arbour-admitted) · [Pose and mesh checks](../visual-review/bot1222/canopy-matched.json) · [Long frames](../visual-review/bot1222/canopy-limits.json) · [Tests and file hashes](../visual-review/bot1222/canopy-revised-checks.txt)

The second comparison adds 2.4 seconds of instrumented loading before each full 3.6 second hold. The rose and vine at 152 and 161 appeared during that window. Site 89 also needed a few frames. Loading included a **333.4 ms** interval at 161 with the revision. All 14 holds and all 28 walks retained the requested version. The seven pairs matched eye positions exactly. The number of Chrome processes at the end of each pair member was three or four, including the desktop browser. These results show performance under contention.

| Model | Moving mean | Slowest leg | Moving p95 | Worst moving | Failed legs | Failed holds | Worst hold |
|---|---:|---:|---:|---:|---:|---:|---:|
| Original | 22.61 fps | 13.55 fps | 66.7 ms | 433.3 ms | 12 / 14 | 4 / 7 | 116.7 ms |
| Revised | 25.45 fps | 16.17 fps | 66.7 ms | 100.1 ms | 10 / 14 | 4 / 7 | 133.2 ms |

The slowest original walk at site 76 included a 427 ms city draw of 8,053,367 triangles. At the near vine the revised 3.6 m roof has 26,716 triangles against 34,240 before. Its far version has **4,990** against **1,114**. The supporting stalks and bunches cost more at distance. The two distant measurements at 224 missed the floor in both versions. A city draw covers other objects and driver waits. The readings cannot isolate a saving or penalty for this roof.

The comparison book passed 114 pairs including controls, keyboard, desktop and mobile layouts, file links and the timing tables. The [timing browser](../visual-review/bot1222/walks.html) passed at six widths with 2,940 entries. Original and revised versions are labelled on alternating walks. A capture with a recorded error keeps its warning. The desk checked 672 tasks and asked for 51 rechecks. The visual index remains stale.


### Second independent review

The reader confirmed that none of the 287 nearby approaches gained a contact and no previously clear entrance fell below 1.8 m. The four returned openings at sites 8, 24, 121 and 122 clear both versions of the foliage. At 3 only the outer 37 mm meets close growth, 1.919 m above the threshold. Check the already low approaches at 27, 99 and 164 and the existing timber at 76. The narrow lane section had four roofs below 2.1 m in both models at 12, 15, 188 and 221. These were terrain measurements. The 38 existing timber contacts remain open. Soil and water access inside the upright cannot be inferred from a cap touching stone.

The reader counted the same gain from 5,944 to 18,478 strongly pink pixels over ten windows. Some of that colour is background. From below, individual rose and pea sprays now show through. Several close stalks still look like angular wires against the sky. Detailed overhead projected area fell by 15–37% depending on span. This gives a more broken patch of shade. Watering and pea flowering are conjectural.

[Approaches](../visual-review/bot1222/posts/canopy-critic-doors.json) · [Slope](../visual-review/bot1222/posts/canopy-critic-slope.json) · [Bloom](../visual-review/bot1222/posts/canopy-critic-bloom.json)


**Independent timing check.** Of the [14,141 revised moving frames](../visual-review/bot1222/posts/canopy-critic-meter.json), 95% were at most 33.4 ms. Seven of the 72 moving legs fell short of 30 fps and two doorway legs exceeded 100 ms. The worst was 333.3 ms on the [approach at site 76](../visual-review/bot1222/lane-doors-revised-0-3.jpg). The [vine approach](../visual-review/bot1222/arbour-range-revised-0-2.jpg) and retreat reached 24.22 and 25.55 fps. The slowest occupied leg reached 30.97 fps. Two of the 36 holds fell below 30 fps. No hold exceeded 83.4 ms. Readiness from cold ranged from 28.854 to 61.085 seconds.


**[Second verdict at 15:17 UTC](../visual-review/bot1222/posts/canopy-critic-close.json). The corrected lane models passed. The critic returned field approval a second time.** All 24 forms retained their extents and timber. The three sampled assemblies changed detail at 29.18–29.93 m approaching and 36.05–36.32 m leaving. All six changes stayed within 50.1 ms on that separate route. The critic excluded the first seven-pair comparison because two holds began without the target. In the repeat the revision was faster on ten of 14 paired legs. It still failed ten legs and four holds. An isolated replay of the affected routes, existing timber conflicts and access to soil and water remain with performance and layout owners. I stopped revisions to this family after two returns.


## 14 · Vineyard and theatre leaves

[Original plant study](../visual-review/bot1222/mask-before.jpg) · [Revised study](../visual-review/bot1222/mask-after.jpg) · [Original detail](../visual-review/bot1222/mask-before-detail.jpg) · [Revised detail](../visual-review/bot1222/mask-after-detail.jpg)

The [28 August field record](https://www.inaturalist.org/observations/95192244) shows sunlit yellow-green edges against a deeper central mass. The location is coarse and the record is for wild grape. I compared the broad blades and irregular overlaps with the [cultivated fruit at Stamata](https://www.epocalibera.com/2012/08/) and followed the [anatomy of the toothed margin and petiolar sinus](https://www.plantgrape.fr/en/varieties/fruit-varieties/342). These are modern references. The four leaves, small warm patches on older growth and relative size of the lobes are conjectural. No modern cultivar is implied.

Two present-day Attic growers give the seasonal context. The [Papagiannakos vineyard at Markopoulo](https://papagiannakos.gr/en/winery/vineyard/) trains low, open cups to shelter the bunches in August heat and wind. [Nikolou Winery’s Attiki harvest notes](https://nikolouwinery.gr/wp-content/uploads/2024/10/SAVATIANO-TECHNICAL-DATA.pdf#page=1) give late August for hand picking. I used the mixture of dense shelter, darker fruit and small sunlit margins. The existing row supports, festival trellis and porch geometry are unchanged. The sources cannot date those supports to 406 BCE.

### What changed

In the original [close vineyard](../visual-review/bot1222/mask-before-0-1.jpg), the four overlapping blades read as one oversized, scalloped shape with repeated stripes. In the [same row at 16:45](../visual-review/bot1222/mask-after-0-1.jpg), each has a notch at the stalk, five major lobes, slightly different tooth spacing, pale tapered ribs and a fold running out from the socket. Through the [timber at 09:15](../visual-review/bot1222/mask-after-0-5.jpg) the stalks cross gaps of sky. The change applies to the vineyard, trellises and porch cuttings. Hanging curtains and lane roofs have separate models.

[Approved edit boundary](../visual-review/bot1222/grape-scope.json) · [Original vineyard](../visual-review/bot1222/mask-before-facts.json) · [Rebuilt vineyard](../visual-review/bot1222/mask-after-facts.json)

**Only the body of `grapeLeafMap()` changed in `src/city/vineyard.js`.** I compared the 521 bytes through the opening brace and 11,195 from the newline before the closing brace against the backup. They match. The new file starts with hash `642b6583`. I rebuilt both vineyards on the terrain. Every mesh attribute, index, transformation, instance colour and soil map matched. There are 3,408 cane instances, 12,217 leaf cards, 721 berries and 281 soil contacts, together 108,154 triangles. No shader slot, draw batch, material name, support, location, seed or mesh changed.

The new regression checks the mask at 0.35, its clear edges and the attachment point on the existing cane. It follows every visible texel from the root using edge neighbours. It also samples all stalks after each stage of a box filter. The independent GPU measurement below uses the browser’s mip generation and trilinear filtering.

### Coverage and cost


[Original cutout](../visual-review/bot1222/mask-before-cut.png) · [Revised cutout](../visual-review/bot1222/mask-after-cut.png) · [Browser texture samples](../visual-review/bot1222/vine-mips.json) · [Browser creation timings](../visual-review/bot1222/mask-creation.json)

These cutouts use the middle vine pigment on a neutral background, with the renderer’s 0.35 alpha threshold and linear interpolation. They show the flat texture. The vineyard folds the leaf surface down the centre.

| Measurement | Original | Revised |
|---|---:|---:|
| Texture side | 192 px | 512 px |
| Base RGBA data | 144 KiB | 1024 KiB |
| Visible texels at full resolution | 23.87% | 32.54% |
| Visible edge texels with partial coverage | 0 | 2622 |
| Separate visible pieces, edge neighbours only | 1 | 1 |
| Lowest alpha along sampled stalks | 0.063 | 0.369 |
| Sampled levels with a gap | 15 / 29 | 0 / 37 |
| First call per module, median and peak | 6.30 and 8.40 ms | 10.30 and 11.00 ms |
| WebGL texture upload and mip generation, median and peak | 0.00 and 0.20 ms | 0.10 and 0.20 ms |

I used 16 separate module instances per version in Chrome. All 10,000 further requests per instance returned the same object. Each texture matched the Node byte hash. The upload test measures client time with a WebGL finish call. These are isolated costs outside the city walks.

The original test follows the old straight axis. The new one checks eight segments, with 1,025 samples per segment at each quarter step through the smallest mip. These measurements apply to a sampler cutout. At a distance a thin stalk can occupy less than one screen pixel.

| Width of filtered texture, px | Original visible area | Revised visible area |
|---:|---:|---:|
| 512 | — | 32.54% |
| 256 | — | 34.33% |
| 192 | 24.14% | — |
| 128 | — | 36.29% |
| 96 | 24.54% | — |
| 64 | — | 39.60% |
| 48 | 24.97% | — |
| 32 | — | 45.70% |
| 24 | 25.84% | — |
| 16 | — | 53.46% |
| 12 | 27.53% | — |
| 8 | — | 57.50% |
| 6 | 27.91% | — |
| 4 | — | 63.22% |
| 3 | 30.41% | — |
| 2 | — | 100.00% |
| 1 | 100.00% | 100.00% |

The starting sizes differ. Each row counts fixed UV samples that meet the threshold after filtering at that size. A blank means the texture has no mip of that width. A one-pixel texture has uniform opacity. These fractions describe coverage within the card. They do not measure shade in the city.

### From the western vineyard to the theatre

[Compare the seven stops in both population modes](PLANTS-OVERNIGHT.html#mask-vine) · [Both directions and all holds](../visual-review/bot1222/mask-all.json) · [Performance totals](../visual-review/bot1222/mask-stats.json) · [Colour windows in ten pairs](../visual-review/bot1222/mask-edge.json)

The photographs match at the eye in all 14 pairs. The green fraction of the eastern close view rises from 49.4 to 58.5 percent within the measured window. The window under the theatre changes from 30.6 to 36.3 percent. There, 63,855 pale or blue pixels remain visible through the crossing shoots against 121,105 before. These are counts in fixed parts of the photograph, sensitive to the background and the light. I can still see the folded planes edge on, particularly in front of the east rail.

Across 28 moving legs per version the frame rate averaged 55.43 then 55.12 fps, with a 95th percentile of 33.3 ms in both. Previously three legs missed the budget, including a 383.4 ms interval under the theatre canopy. Four legs missed it after the change. All four look towards the wall at 07:30. Although the revised moving peak is 50.1 ms, one of the 14 revised stationary samples also failed, reaching 116.7 ms. The slowest moving legs on this first pass fell from 28.48 to 23.29 fps. Cold navigation to scene readiness took 29.4 to 35.1 seconds separately.

The [20 affected files](../visual-review/bot1222/mask-after-checks.txt) reported 129 of 131 passes. The caper on the Panathenaic Way still fails the tree-clearance assertion and its parent. The blade, stem, trellis, canopy, vine, soil, registration and model checks passed. The shared desk reports a stale visual index and 51 tasks to recheck.

| Capture | Field views | Moving fps | Worst moving ms | Settling ms | Shortest leg m | Errors |
|---|---|---:|---:|---:|---:|---:|
| [mask-before architecture](../visual-review/bot1222/mask-before-0.json) | [9.25 h](../visual-review/bot1222/mask-before-0-0.jpg) · [16.75 h](../visual-review/bot1222/mask-before-0-1.jpg) · [7.5 h](../visual-review/bot1222/mask-before-0-2.jpg) · [14.6 h](../visual-review/bot1222/mask-before-0-3.jpg) · [17.35 h](../visual-review/bot1222/mask-before-0-4.jpg) · [9.25 h](../visual-review/bot1222/mask-before-0-5.jpg) · [16.75 h](../visual-review/bot1222/mask-before-0-6.jpg) | 30.4–60 | 50 | 33.4 | 11.2 | 0 |
| [mask-before inhabited](../visual-review/bot1222/mask-before-1.json) | [9.25 h](../visual-review/bot1222/mask-before-1-0.jpg) · [16.75 h](../visual-review/bot1222/mask-before-1-1.jpg) · [7.5 h](../visual-review/bot1222/mask-before-1-2.jpg) · [14.6 h](../visual-review/bot1222/mask-before-1-3.jpg) · [17.35 h](../visual-review/bot1222/mask-before-1-4.jpg) · [9.25 h](../visual-review/bot1222/mask-before-1-5.jpg) · [16.75 h](../visual-review/bot1222/mask-before-1-6.jpg) | 28.5–60 | 383.4 | 33.5 | 11.2 | 0 |
| [mask-after architecture](../visual-review/bot1222/mask-after-0.json) | [9.25 h](../visual-review/bot1222/mask-after-0-0.jpg) · [16.75 h](../visual-review/bot1222/mask-after-0-1.jpg) · [7.5 h](../visual-review/bot1222/mask-after-0-2.jpg) · [14.6 h](../visual-review/bot1222/mask-after-0-3.jpg) · [17.35 h](../visual-review/bot1222/mask-after-0-4.jpg) · [9.25 h](../visual-review/bot1222/mask-after-0-5.jpg) · [16.75 h](../visual-review/bot1222/mask-after-0-6.jpg) | 23.3–60 | 50.1 | 116.7 | 11.2 | 0 |
| [mask-after inhabited](../visual-review/bot1222/mask-after-1.json) | [9.25 h](../visual-review/bot1222/mask-after-1-0.jpg) · [16.75 h](../visual-review/bot1222/mask-after-1-1.jpg) · [7.5 h](../visual-review/bot1222/mask-after-1-2.jpg) · [14.6 h](../visual-review/bot1222/mask-after-1-3.jpg) · [17.35 h](../visual-review/bot1222/mask-after-1-4.jpg) · [9.25 h](../visual-review/bot1222/mask-after-1-5.jpg) · [16.75 h](../visual-review/bot1222/mask-after-1-6.jpg) | 28.1–60 | 50.1 | 33.5 | 11.2 | 0 |

### Switching maps at the same eye

I loaded both versions of the texture in the same city, switched only the material maps and inspected their widths and alpha cutoffs before and after each sample. Each photo pair uses the same coordinates. An extra draw audit on the second page checks the texture actually submitted for the vineyard. Both texture switches, photographs and instrumentation for that audit occur outside the measured hold and walks.

The [inhabited comparison](../visual-review/bot1222/vine-pairs-one.json) averaged 52.69 fps originally and 52.68 fps revised across ten moving legs per version. Each version missed twice. The wall-facing view measured 23.56 and 23.67 fps originally against 22.12 and 24.77 revised. The [trellis](PLANTS-OVERNIGHT.html#mask-together) and all three western approaches held 60 fps each way. The [nearer western row](PLANTS-OVERNIGHT.html#mask-track) is the useful distant comparison at 26.8 m. There were two Chrome processes including the desktop for the first four pairs and three then four on the fifth. The most distant view is partly occluded by tombs.

[Inhabited log](../visual-review/bot1222/vine-cross-1.json) · [Movement and holds](../visual-review/bot1222/vine-loaded.json)
### The east wall on repeat

[Eight repeated views and the submitted textures](../visual-review/bot1222/vine-repeat-admit-0.json) · [Paired measurements](../visual-review/bot1222/mask-pairs.json) · [Timing by leg](../visual-review/bot1222/vine-repeat-legs.json)

The second page alternated the two masks in the order original, revised, revised, original, repeated twice. All four pairs matched at the eye. The browser submitted 192 or 512 px textures as requested, each at a 0.35 cutoff. There were two Chrome processes including the desktop throughout. Every moving leg missed 30 fps.

| Version | Moving fps | Minimum fps | Moving p95 ms | Peak moving ms | Stationary fps | Peak stationary ms |
|---|---:|---:|---:|---:|---:|---:|
| Original | 27.64 | 24.61 | 50.0 | 133.3 | 31.41 | 116.6 |
| Revised | 26.25 | 23.29 | 50.1 | 66.8 | 32.35 | 50.1 |

The revised pair averaged 4.46, 0.57 and 1.71 fps less on the first three comparisons, then 1.18 more on the fourth. A small change in cost is possible. The original also struggled and the city submitted different work across repeats. The audit frames covered 17.67 to 19.49 million city triangles and 3,266 to 3,437 draw calls. The original 29.257-second page load preceded all eight samples. The 30 fps budget is still open.
### Edge-on shoots and the House of Nikias

[Compare the branches from the side](PLANTS-OVERNIGHT.html#mask-angle) · [Step back from the porch](PLANTS-OVERNIGHT.html#mask-porch) · [See the porch in shade](PLANTS-OVERNIGHT.html#mask-monument) · [Four further pairs](../visual-review/bot1222/vine-angle-pairs.json) · [Moving views and projected triangles](../visual-review/bot1222/vine-angle-0.json)

The close porch, western crossbar and view from 26.8 m held 60 fps in both directions on both textures. The original eight moving legs averaged 57.27 fps with a 49.9 ms peak. The revision averaged 56.47 fps with a 633.3 ms peak. The latter was the [approach from behind the tripod](../visual-review/bot1222/vine-angle-limits.json). I measured 637.3 ms in the city render during this pause. The render includes graphics driver waits.

A narrow projected triangle can use a very small texture level even when it is long enough to be visible. I measured triangles submitted in the main camera with a centre in frame, an estimated filtered texture width at most 2 px and a long side of at least 12 px. The count before occlusion was 433 at the distant western row, 344 along the rail, 7 close to the porch and 131 from the other side of the street. Both versions have the same triangles. Those measurements show where to look. They cannot identify which leaves were visible in front.

The tree and western rail overlap in projection near the end of the second walk. I sent the position to the layout owner. The [city render timings](../visual-review/bot1222/mask-limits.json) include the failed first approaches and wall repeats.

### First independent verdict

**Model passed, timing returned** by botany-reader22 at 15:40 UTC. The reader checked the original file boundary, all 85,310 connected texels, the six-texel base, the 32 sampled vineyard draws and the paired camera locations. They found no clear rectangular patch or sudden transition in the moving views. The bands of light on the lower right blade in the side view appear in both versions. The critic requested warmed repeats at the east wall and the shaded porch in both population modes.

### Keeping gaps between distant leaves

The [new plant study](../visual-review/bot1222/mask-final.jpg), [large study](../visual-review/bot1222/mask-final-detail.jpg) and [cutout](../visual-review/bot1222/mask-final-cut.png) show the last revision. Only the below-cutoff margin inside the authorised function differs from the first. Its top edge follows the blade on the left and leaves the right corner clear. The full-size photograph changes very little. The difference appears as the texture shrinks.

I strengthened the regression to require an opening at every size above 1 × 1. It reproduced the solid 2 × 2 level on the first version. I tried narrower margins on local copies and rejected every version that broke a stem. In [WebGL on the M4 Max](../visual-review/bot1222/mask-final-mips.json), coverage at 8 px drops from 57.50% to 55.03%, at 4 px from 63.22% to 60.99% and at 2 px from 100% to **80.03%**. The smallest sampled stalk alpha was 0.361 against the 0.35 threshold. All 37 levels passed. A single remaining texel must be uniform.

[Final scope check](../visual-review/bot1222/grape-scope-final.json) · [Rebuilt geometry](../visual-review/bot1222/mask-final-facts.json) · [Creation and upload](../visual-review/bot1222/mask-final-creation.json)

The file hash now starts with `d3d08ebd`. All 108,154 triangles and their transforms and colours still match. One shared texture took 9.95 ms to build on the median sample and 10.8 ms at peak, against 6.8 and 8.0 ms originally. Neither upload exceeded 0.1 ms to the nearest tenth. The 21 test files reported 135 passes of 137. The existing tree-clearance failure and its parent remain. The shared coordination check still reports the stale index.

### Moving through the warmed vineyard

[East wall](PLANTS-OVERNIGHT.html#wine-gate-a) · [Porch in shade](PLANTS-OVERNIGHT.html#wine-porch-a) · [Crossbar](PLANTS-OVERNIGHT.html#wine-angle) · [From 26.8 m](PLANTS-OVERNIGHT.html#wine-west) · [Low sun on leaves](PLANTS-OVERNIGHT.html#wine-leaf) · [Under the theatre arbour](PLANTS-OVERNIGHT.html#wine-trellis)

I walked forward and back through the two difficult approaches on both maps before the measured repeats. I alternated the original and revised textures in the same loaded city, switching their order between repeats. The [16 pairs](../visual-review/bot1222/vine-final-pairs.json) match at the starting eye in both population modes. The [raw architecture](../visual-review/bot1222/mask-final-0.json) and [inhabited records](../visual-review/bot1222/mask-final-1.json) retain the admissions, preliminary walks, holds and control measurements.

| Moving legs | Map | Mean fps | Minimum fps | P95 ms | Worst ms | Frames over 100 ms | Missed legs |
|---|---|---:|---:|---:|---:|---:|---:|
| Architecture | Original | 47.87 | 17.26 | 50.0 | 116.7 | 1 | 4 / 16 |
| Architecture | Revised | 50.39 | 23.23 | 49.9 | 66.7 | 0 | 4 / 16 |
| Inhabited | Original | 46.20 | 15.14 | 50.0 | 116.6 | 1 | 4 / 16 |
| Inhabited | Revised | 45.87 | **11.78** | 50.1 | **266.7** | **11** | 4 / 16 |

The porch passed these repeats. **All 16 failed moving legs faced the east wall.** In that direction, even at rest, both maps fell below 30 fps. One revised hold reached 100.1 ms. The [slow call samples](../visual-review/bot1222/mask-final-limits.json) include 250 ms in the renderer and 243 ms in the city pass during the worst approach. That frame involved 19.93 million city triangles. The city timing includes driver waits. Between two and four Chrome processes were present at the ends of these walks. I cannot assign the extra delay to one texture or clear it of cost from those runs.

[Leg measurements](../visual-review/bot1222/mask-final-legs.json) · [Source, photograph hashes and checks](../visual-review/bot1222/mask-final-checks.txt) · [Model exports and source boundaries](../visual-review/bot1222/botany-inputs-final.json)


### Second and final independent verdict on the leaf mask

**Pass the plant and return field timing.** At 16:02 UTC botany-reader22 passed the conjectural late-summer shoot on `d3d08ebd`. Rebuilding it gave the same image hash. All 85,310 visible texels connect to the base. The critic saw no break at the stems, ground or sightlines in the field photographs and moving sequences. The nearest western leaves still show edge-on slivers and bands of light. Changing the direction of these surfaces would require access to the geometry beyond `grapeLeafMap()`.

The reader counted 121,707 sky-coloured pixels on the original theatre canopy and 66,772 with the revised leaves. I reproduced the [same count](../visual-review/bot1222/vine-final-view.json) in the upper 665 rows. It shows how much sky remains between shoots in this frame. It cannot measure actual ground shade. The 16 starting views matched exactly. The largest difference between the far ends of the walks was 0.606 m. The steady photographs make the closest comparisons.

The critic verified **24 of 32 revised moving legs within budget**. The eight wall failures persisted. Hiding just the visible grape draw left the inhabited wall running at 20.71 fps with the revised texture loaded. The same diagnostic changed direction with the original texture. The machine was shared. I have no reliable per-leaf cost from these measurements.

**The first approach to Nikias also remains open.** One original approach without inhabitants paused for 233.4 ms and one revised approach with inhabitants for 233.3 ms, close to (220.65, 45.45). The reader located both within 2 cm of the earlier 633.3 ms pause. The four later pairs passed. I sent the coordinates and log rows for both problem sites to the city owners. These two returns end the leaf-mask rounds.

[Porch pair](PLANTS-OVERNIGHT.html#wine-porch-b-people) · [East wall pair](PLANTS-OVERNIGHT.html#wine-gate-b-people) · [Final critic record](../visual-review/bot1222/posts/reader-grape-complete.json)


## Source comparison

The [checkpoint history](../visual-review/bot1222/source-history.json) compares the saved originals, the concurrent city commit and the files used for the combined walk. The [handoff comparison](../visual-review/bot1222/source-at-end.json) repeats the byte check after the leek correction. The first ten characters of each SHA-256 appear below. The arbour in `world/blossom.js`, grape mask in `city/vineyard.js` and leek method in `world/civic-plants.js` in this checkout supersede the copies in `86f8232`. No release or commit was made by the botany agent.

The [API and random seed review](../visual-review/bot1222/botany-inputs-final.json) covers the 56 existing exported function declarations in these modules. The list of 44 plant files and the 32 placement files stayed unchanged. All 17 edits are inside the original list. For the vineyard I compared the bytes on both sides of the authorised `grapeLeafMap()` change.

A name search outside the library found 508 candidates, up from 494 at the previous check. The 14 additional names were figures on monuments and code for the Klepsydra spring. I did not add those to the catalogue. See the [29 genuine embedded forms](PLANTS-EMBEDDED.md). Anonymous geometry may still escape the search. The overnight studies used local assets only. I have no download request.


| Plant source | Saved before | In 86f8232 | At handoff |
|---|---|---|---|
| [city/market-wares.js](../../src/city/market-wares.js) | `e6ae50bc26` | `4c1615515c` | `4c1615515c` |
| [city/yard-herbs.js](../../src/city/yard-herbs.js) | `e3bef8046f` | `ab3882dda1` | `ab3882dda1` |
| [plants/curtains.js](../../src/plants/curtains.js) | `c33c9e0dc0` | `3ec5d6053b` | `3ec5d6053b` |
| [plants/scans.js](../../src/plants/scans.js) | `f1ebf328b4` | `7295889c6d` | `7295889c6d` |
| [plants/species.js](../../src/plants/species.js) | `d7f5ba890b` | `2b54eafb1e` | `2b54eafb1e` |
| [world/athens_micro_scatter.js](../../src/world/athens_micro_scatter.js) | `a981d489b8` | `168177d203` | `168177d203` |
| [world/bank-herbs.js](../../src/world/bank-herbs.js) | `890e0db2ff` | `ec4decd2de` | `ec4decd2de` |
| [world/basin-scrub.js](../../src/world/basin-scrub.js) | `db3bd65067` | `e62157fda0` | `e62157fda0` |
| [world/blossom.js](../../src/world/blossom.js) | `28cfdce21a` | `b6d7471e7e` | `59d5e5df8c` |
| [world/civic-plants.js](../../src/world/civic-plants.js) | `11d33846b0` | `ff7e1c1d3c` | `d791436627` |
| [world/field-stubble.js](../../src/world/field-stubble.js) | `6d145a2588` | `48193da587` | `48193da587` |
| [world/ilissos-margins.js](../../src/world/ilissos-margins.js) | `e7fa073464` | `47ce439a72` | `47ce439a72` |
| [world/pasture-scrub.js](../../src/world/pasture-scrub.js) | `473f53fc94` | `0f20a638f5` | `0f20a638f5` |
| [world/street-flora.js](../../src/world/street-flora.js) | `89614fdfb3` | `ffb8ffc3bc` | `ffb8ffc3bc` |
| [world/vitex.js](../../src/world/vitex.js) | `152f06911d` | `03cb1dda27` | `03cb1dda27` |
| [city/vineyard.js](../../src/city/vineyard.js) | `3371bcc4de` | `3371bcc4de` | `d3d08ebdc7` |
| [plants/library.js](../../src/plants/library.js) | `6dc44cb5e4` | `3c018d209d` | `3c018d209d` |

## Combined walk

**What was measured.** This circuit used the 16 city modules frozen for the morning comparison. After the circuit I corrected the [leek fan](#15--leek-fans). It was the only further model edit. The garden trial records its own field results below.

[Protocol and source hashes](../visual-review/bot1222/morning-design.json) · [Photographs and positions](../visual-review/bot1222/morning-review.json) · [Raw phase totals](../visual-review/bot1222/morning-legs.json) · [Per-leg comparison](../visual-review/bot1222/morning-context.json) · [Slow calls](../visual-review/bot1222/morning-limits.json) · [Interactive frame records](../visual-review/bot1222/walks.html#morning)

I served the 16 original plant modules from their saved copies in one set of runs and the 16 revised modules in another. Each visit used a fresh city session for the full circuit of 20 starting points. I recorded the original first in architecture and the revision first with people and animals. At every stop I held the camera still, walked forward and returned using the keyboard. Each phase lasted at least 3.6 seconds. Native 1,440 × 810 throughout. The setting, controls and target interval were fixed. Arrival, collisions and frame timing can change the distance actually walked.

All 40 starting eyes, bearings, pitches and fields of view match. The most distant paired endpoints are 0.633 m apart. I corrected a preliminary comparison that took the length of a world coordinate instead of subtracting the paired coordinates. The comparison here uses the differences and checks each starting eye against the last stationary sample. The raw walks are unchanged. All 21 monitored source hashes stayed fixed. Four other files had new timestamps during the run, covering the Klepsydra plan and rock, Acropolis detail and sculpture. Chrome process counts also varied. These samples show what happened on this host. They cannot establish the cause of an individual pause.

### Movement

| Mode | Plant modules | Passed | Mean fps | Lowest fps | P95 ms | Worst ms | Frames over 100 ms |
|---|---|---:|---:|---:|---:|---:|---:|
| Architecture | [Original](../visual-review/bot1222/morning-untouched-0.json) | 30 / 40 | 46.75 | 16.71 | 50.0 | 333.4 | 1 |
| Architecture | [Revised](../visual-review/bot1222/morning-revised-0.json) | 32 / 40 | 48.20 | 13.64 | 33.4 | 250.0 | 8 |
| Inhabited | [Original](../visual-review/bot1222/morning-untouched-1.json) | 31 / 40 | 45.21 | 14.59 | 50.0 | 333.3 | 14 |
| Inhabited | [Revised](../visual-review/bot1222/morning-revised-1.json) | 29 / 40 | 43.58 | 14.25 | 50.0 | 266.7 | 13 |
| Together | [Original](../visual-review/bot1222/morning-stats.json) | 61 / 80 | 45.98 | 14.59 | 50.0 | 333.4 | 15 |
| Together | [Revised](../visual-review/bot1222/morning-stats.json) | 61 / 80 | 45.89 | 13.64 | 33.4 | 266.7 | 21 |

Of 80 paired legs, **58 passed with both sets of plants**, 16 missed with both, 3 missed only with the originals and 3 missed only with the revisions. This count treats the forward and return directions independently. Each mean is the total frames divided by the total sample time. The minimum is the slowest whole leg. The worst interval is one frame.

Architecture gained two passing legs. The inhabited circuit lost two. The wall, the grass below it and the lane arbour repeatedly fell below 30 fps with either set of plants. Only the originals fell short in both directions approaching the hanging vines without people and on the approach to the loose slabs. The revisions had 21 moving frames above 100 ms against 15 originally. The requested frame budget remains unmet.

### Where the revision missed after the original passed

The two right columns open the frame records for the same direction. They give the longest intervals in milliseconds.

| Site | Mode | Leg | Original fps | Revised fps | Original ms | Revised ms |
|---|---|---|---:|---:|---:|---:|
| [Oleander at the Limnai gate](PLANTS-OVERNIGHT.html#trial-gate) | Architecture | Return | 59.73 | 29.03 | [33.3](../visual-review/bot1222/walks.html#trace/morning-untouched-0/10/reverse) | [116.6](../visual-review/bot1222/walks.html#trace/morning-revised-0/10/reverse) |
| [Oleander at the Limnai gate](PLANTS-OVERNIGHT.html#trial-gate-busy) | Inhabited | Forward | 52.22 | 36.06 | [50.0](../visual-review/bot1222/walks.html#trace/morning-untouched-1/10/forward) | [166.6](../visual-review/bot1222/walks.html#trace/morning-revised-1/10/forward) |
| [Theatre canopy](PLANTS-OVERNIGHT.html#trial-pergola-busy) | Inhabited | Forward | 60.00 | 40.46 | [16.8](../visual-review/bot1222/walks.html#trace/morning-untouched-1/17/forward) | [266.7](../visual-review/bot1222/walks.html#trace/morning-revised-1/17/forward) |

### Stationary measurements

| Mode | Plant modules | Passed | Mean fps | Lowest fps | P95 ms | Worst ms | Frames over 100 ms |
|---|---|---:|---:|---:|---:|---:|---:|
| Architecture | [Original](../visual-review/bot1222/morning-untouched-0.json) | 18 / 20 | 49.92 | 21.84 | 33.4 | 99.9 | 0 |
| Architecture | [Revised](../visual-review/bot1222/morning-revised-0.json) | 19 / 20 | 51.35 | 14.38 | 33.4 | 200.0 | 7 |
| Inhabited | [Original](../visual-review/bot1222/morning-untouched-1.json) | 16 / 20 | 48.03 | 16.44 | 33.4 | 233.2 | 10 |
| Inhabited | [Revised](../visual-review/bot1222/morning-revised-1.json) | 18 / 20 | 46.35 | 14.65 | 49.9 | 383.3 | 4 |
| Together | [Original](../visual-review/bot1222/morning-stats.json) | 34 / 40 | 48.98 | 16.44 | 33.4 | 233.2 | 10 |
| Together | [Revised](../visual-review/bot1222/morning-stats.json) | 37 / 40 | 48.85 | 14.38 | 33.4 | 383.3 | 11 |

The longest hold interval was 383.3 ms facing the wall with people. The three revised holds outside budget were the two wall visits and the inhabited distant vine approach. Readiness took 29.95 and 32.31 seconds with the originals and 34.83 and 38.33 seconds with the revisions, architecture first in each pair. These were individual cold launches on a shared host.

### All 40 starting views

Each fps value below opens its own photograph. The value is the slower of the two directions. The last two columns distinguish movement from the stationary sample. The north gate row looks across the grass towards the wall. The embedded-plant row shows loose stone and slender tufts. The catalogue did not replace the builder behind those clumps.

| View | Population | Original fps | Revised fps | Revised p95 ms | Revised worst moving ms | Revised worst hold ms |
|---|---|---:|---:|---:|---:|---:|
| Plane canopy | Architecture | [42.86](../visual-review/bot1222/morning-untouched-0-0.jpg) | [60.00](../visual-review/bot1222/morning-revised-0-0.jpg) | 16.7 | 16.8 | 33.4 |
| Kitchen beds | Architecture | [60.00](../visual-review/bot1222/morning-untouched-0-1.jpg) | [60.00](../visual-review/bot1222/morning-revised-0-1.jpg) | 16.7 | 16.8 | 33.4 |
| Yard herbs | Architecture | [60.00](../visual-review/bot1222/morning-untouched-0-2.jpg) | [60.00](../visual-review/bot1222/morning-revised-0-2.jpg) | 16.7 | 16.8 | 33.4 |
| Well shrubs | Architecture | [60.00](../visual-review/bot1222/morning-untouched-0-3.jpg) | [60.00](../visual-review/bot1222/morning-revised-0-3.jpg) | 16.7 | 16.8 | 50.0 |
| Thyme and grass | Architecture | [60.00](../visual-review/bot1222/morning-untouched-0-4.jpg) | [60.00](../visual-review/bot1222/morning-revised-0-4.jpg) | 16.7 | 16.8 | 16.8 |
| Riverbank | Architecture | [32.90](../visual-review/bot1222/morning-untouched-0-5.jpg) | [41.75](../visual-review/bot1222/morning-revised-0-5.jpg) | 33.4 | 50.0 | 16.8 |
| Hanging grapes | Architecture | [54.50](../visual-review/bot1222/morning-untouched-0-6.jpg) | [57.79](../visual-review/bot1222/morning-revised-0-6.jpg) | 16.8 | 33.4 | 50.0 |
| Market baskets | Architecture | [43.41](../visual-review/bot1222/morning-untouched-0-7.jpg) | [40.65](../visual-review/bot1222/morning-revised-0-7.jpg) | 33.4 | 50.0 | 33.4 |
| Doorway jars | Architecture | [60.00](../visual-review/bot1222/morning-untouched-0-8.jpg) | [60.00](../visual-review/bot1222/morning-revised-0-8.jpg) | 16.7 | 16.8 | 33.4 |
| Wall climbers | Architecture | [60.00](../visual-review/bot1222/morning-untouched-0-9.jpg) | [57.79](../visual-review/bot1222/morning-revised-0-9.jpg) | 16.8 | 33.4 | 50.1 |
| Gate approach | Architecture | [59.73](../visual-review/bot1222/morning-untouched-0-10.jpg) | [29.03](../visual-review/bot1222/morning-revised-0-10.jpg) | 50.1 | **116.6** | 66.7 |
| Vine approach | Architecture | [26.97](../visual-review/bot1222/morning-untouched-0-11.jpg) | [41.01](../visual-review/bot1222/morning-revised-0-11.jpg) | 33.4 | 50.0 | 50.0 |
| Street grasses | Architecture | [38.71](../visual-review/bot1222/morning-untouched-0-12.jpg) | [40.37](../visual-review/bot1222/morning-revised-0-12.jpg) | 33.4 | 33.5 | 50.0 |
| Embedded plants | Architecture | [28.76](../visual-review/bot1222/morning-untouched-0-13.jpg) | [40.37](../visual-review/bot1222/morning-revised-0-13.jpg) | 33.4 | 33.5 | 33.4 |
| Grass by the wall | Architecture | [23.29](../visual-review/bot1222/morning-untouched-0-14.jpg) | [25.32](../visual-review/bot1222/morning-revised-0-14.jpg) | 50.1 | 66.7 | 50.0 |
| Lane arbours | Architecture | [21.65](../visual-review/bot1222/morning-untouched-0-15.jpg) | [23.12](../visual-review/bot1222/morning-revised-0-15.jpg) | 50.1 | 66.7 | 66.6 |
| Vineyard leaf | Architecture | [60.00](../visual-review/bot1222/morning-untouched-0-16.jpg) | [60.00](../visual-review/bot1222/morning-revised-0-16.jpg) | 16.7 | 16.8 | 16.8 |
| Theatre canopy | Architecture | [59.72](../visual-review/bot1222/morning-untouched-0-17.jpg) | [60.00](../visual-review/bot1222/morning-revised-0-17.jpg) | 16.8 | 16.8 | 16.8 |
| Facing the city wall | Architecture | [16.71](../visual-review/bot1222/morning-untouched-0-18.jpg) | [13.64](../visual-review/bot1222/morning-revised-0-18.jpg) | 100.0 | **133.4** | **200.0** |
| Shaded porch | Architecture | [39.27](../visual-review/bot1222/morning-untouched-0-19.jpg) | [47.56](../visual-review/bot1222/morning-revised-0-19.jpg) | 33.4 | **250.0** | 33.4 |
| Plane canopy | Inhabited | [31.51](../visual-review/bot1222/morning-untouched-1-0.jpg) | [37.61](../visual-review/bot1222/morning-revised-1-0.jpg) | 33.4 | 50.0 | 33.4 |
| Kitchen beds | Inhabited | [60.00](../visual-review/bot1222/morning-untouched-1-1.jpg) | [60.00](../visual-review/bot1222/morning-revised-1-1.jpg) | 16.7 | 16.8 | 50.0 |
| Yard herbs | Inhabited | [60.00](../visual-review/bot1222/morning-untouched-1-2.jpg) | [60.00](../visual-review/bot1222/morning-revised-1-2.jpg) | 16.8 | 16.8 | 33.5 |
| Well shrubs | Inhabited | [60.00](../visual-review/bot1222/morning-untouched-1-3.jpg) | [56.41](../visual-review/bot1222/morning-revised-1-3.jpg) | 16.8 | 50.0 | 33.4 |
| Thyme and grass | Inhabited | [60.00](../visual-review/bot1222/morning-untouched-1-4.jpg) | [46.73](../visual-review/bot1222/morning-revised-1-4.jpg) | 33.4 | 33.4 | 33.4 |
| Riverbank | Inhabited | [50.60](../visual-review/bot1222/morning-untouched-1-5.jpg) | [44.79](../visual-review/bot1222/morning-revised-1-5.jpg) | 33.4 | 50.1 | 66.7 |
| Hanging grapes | Inhabited | [55.30](../visual-review/bot1222/morning-untouched-1-6.jpg) | [57.51](../visual-review/bot1222/morning-revised-1-6.jpg) | 16.8 | 33.4 | 33.4 |
| Market baskets | Inhabited | [32.75](../visual-review/bot1222/morning-untouched-1-7.jpg) | [33.46](../visual-review/bot1222/morning-revised-1-7.jpg) | 49.9 | 50.1 | 50.1 |
| Doorway jars | Inhabited | [60.00](../visual-review/bot1222/morning-untouched-1-8.jpg) | [60.00](../visual-review/bot1222/morning-revised-1-8.jpg) | 16.8 | 16.8 | 33.3 |
| Wall climbers | Inhabited | [52.81](../visual-review/bot1222/morning-untouched-1-9.jpg) | [51.71](../visual-review/bot1222/morning-revised-1-9.jpg) | 33.3 | 50.1 | 66.6 |
| Gate approach | Inhabited | [43.21](../visual-review/bot1222/morning-untouched-1-10.jpg) | [32.48](../visual-review/bot1222/morning-revised-1-10.jpg) | 33.4 | **166.6** | 50.1 |
| Vine approach | Inhabited | [14.59](../visual-review/bot1222/morning-untouched-1-11.jpg) | [14.25](../visual-review/bot1222/morning-revised-1-11.jpg) | 116.7 | **200.1** | **133.3** |
| Street grasses | Inhabited | [40.18](../visual-review/bot1222/morning-untouched-1-12.jpg) | [34.68](../visual-review/bot1222/morning-revised-1-12.jpg) | 33.4 | 49.9 | 50.0 |
| Embedded plants | Inhabited | [37.33](../visual-review/bot1222/morning-untouched-1-13.jpg) | [35.95](../visual-review/bot1222/morning-revised-1-13.jpg) | 33.4 | 33.5 | 33.4 |
| Grass by the wall | Inhabited | [21.74](../visual-review/bot1222/morning-untouched-1-14.jpg) | [23.67](../visual-review/bot1222/morning-revised-1-14.jpg) | 50.1 | 50.1 | 66.6 |
| Lane arbours | Inhabited | [21.57](../visual-review/bot1222/morning-untouched-1-15.jpg) | [23.84](../visual-review/bot1222/morning-revised-1-15.jpg) | 50.1 | 66.7 | 50.1 |
| Vineyard leaf | Inhabited | [60.00](../visual-review/bot1222/morning-untouched-1-16.jpg) | [55.60](../visual-review/bot1222/morning-revised-1-16.jpg) | 16.8 | 33.4 | 16.8 |
| Theatre canopy | Inhabited | [60.00](../visual-review/bot1222/morning-untouched-1-17.jpg) | [40.46](../visual-review/bot1222/morning-revised-1-17.jpg) | 33.4 | **266.7** | 33.4 |
| Facing the city wall | Inhabited | [16.59](../visual-review/bot1222/morning-untouched-1-18.jpg) | [23.23](../visual-review/bot1222/morning-revised-1-18.jpg) | 50.1 | 66.7 | **383.3** |
| Shaded porch | Inhabited | [36.78](../visual-review/bot1222/morning-untouched-1-19.jpg) | [45.07](../visual-review/bot1222/morning-revised-1-19.jpg) | 33.4 | **249.9** | 33.5 |

## Measuring grape draws separately

[Verified camera and timing pairs](../visual-review/bot1222/vine-verified.json) · [Architecture queries](../visual-review/bot1222/grape-projection-architecture.json) · [Inhabited queries](../visual-review/bot1222/grape-projection-inhabited.json)

An earlier check retained a reflection camera twice, once at the western vineyard without people and once at the oblique view with people. That projection check failed. I collected the draws again, selecting the actual walking camera before taking any sample. All 32 starting eyes in the earlier paired walks matched their corresponding observations in this new set of 24 views, including camera angle, hour and texture. The original frame records stand unchanged. The mask still cuts out at 0.35. Of 7,200 grape-leaf triangles with projected centres in the western view, 2,488 have a narrow texture footprint of two pixels or less. These counts include faces behind other plants. This is why the tiny leaf levels matter.

I timed the grape material in WebGL separately from the scored motion. Each row uses 42 frames per version. There were 1,703 primary-camera queries in 1,008 frames, excluding 34 secondary-camera submissions. No disjoint or missing readings. The median links open the exact camera. The readings sum the elapsed queries per frame and include driver and instrumentation effects. The counters cannot establish how much faster a frame would be without that leaf.

| Mode | Eye | Median before, ms | Median after, ms | P95 before, ms | P95 after, ms |
|---|---|---:|---:|---:|---:|
| Architecture | East wall | [15.07](../visual-review/bot1222/grape-projection-architecture-0.jpg) | [7.68](../visual-review/bot1222/grape-projection-architecture-1.jpg) | 26.07 | 11.52 |
| Architecture | Nikias porch | [2.91](../visual-review/bot1222/grape-projection-architecture-3.jpg) | [3.02](../visual-review/bot1222/grape-projection-architecture-2.jpg) | 4.43 | 4.40 |
| Architecture | Oblique vine | [2.41](../visual-review/bot1222/grape-projection-architecture-4.jpg) | [2.49](../visual-review/bot1222/grape-projection-architecture-5.jpg) | 4.90 | 4.44 |
| Architecture | West vineyard | [2.70](../visual-review/bot1222/grape-projection-architecture-7.jpg) | [2.75](../visual-review/bot1222/grape-projection-architecture-6.jpg) | 4.55 | 4.01 |
| Architecture | East vineyard | [2.98](../visual-review/bot1222/grape-projection-architecture-8.jpg) | [3.04](../visual-review/bot1222/grape-projection-architecture-9.jpg) | 3.10 | 3.17 |
| Architecture | Theatre canopy | [2.16](../visual-review/bot1222/grape-projection-architecture-11.jpg) | [2.03](../visual-review/bot1222/grape-projection-architecture-10.jpg) | 2.57 | 2.38 |
| Inhabited | East wall | [6.72](../visual-review/bot1222/grape-projection-inhabited-1.jpg) | [7.65](../visual-review/bot1222/grape-projection-inhabited-0.jpg) | 10.10 | 12.81 |
| Inhabited | Nikias porch | [2.11](../visual-review/bot1222/grape-projection-inhabited-2.jpg) | [3.37](../visual-review/bot1222/grape-projection-inhabited-3.jpg) | 3.39 | 3.82 |
| Inhabited | Oblique vine | [2.49](../visual-review/bot1222/grape-projection-inhabited-4.jpg) | [2.46](../visual-review/bot1222/grape-projection-inhabited-5.jpg) | 4.86 | 2.72 |
| Inhabited | West vineyard | [2.90](../visual-review/bot1222/grape-projection-inhabited-7.jpg) | [2.73](../visual-review/bot1222/grape-projection-inhabited-6.jpg) | 5.91 | 5.86 |
| Inhabited | East vineyard | [2.99](../visual-review/bot1222/grape-projection-inhabited-8.jpg) | [3.07](../visual-review/bot1222/grape-projection-inhabited-9.jpg) | 5.59 | 7.73 |
| Inhabited | Theatre canopy | [2.20](../visual-review/bot1222/grape-projection-inhabited-11.jpg) | [2.25](../visual-review/bot1222/grape-projection-inhabited-10.jpg) | 3.65 | 5.87 |

At the east wall the apparent effect reverses between modes. Dropping the colour draw in the separate stationary controls also gave mixed results. Neither probe resolves the walking failures. The worst sum for the measured material was 28.53 ms. The first approach to the porch is a separate spike worth tracing at the scene level.

### Stationary controls

Only the colour draw carrying the grape texture was omitted, temporarily. The difference is the rate with leaves minus the rate without this draw. Submission time on the CPU does not measure GPU work.

| Mode and view | Active map | With leaves, fps | Without colour draw, fps | Difference, fps | Submitted draws | p95 CPU ms per call |
|---|---|---:|---:|---:|---:|---:|
| Architecture · East wall | Original | 35.21 | 32.64 | 2.57 | 230 | 0.00 |
| Architecture · East wall | Revised | 33.4 | 33.89 | -0.49 | 216 | 0.10 |
| Architecture · Porch | Original | 59.69 | 60.01 | -0.32 | 191 | 0.10 |
| Architecture · Porch | Revised | 60 | 60 | 0 | 194 | 0.10 |
| Inhabited · East wall | Original | 29.07 | 26.33 | 2.74 | 188 | 0.10 |
| Inhabited · East wall | Revised | 17.23 | 20.71 | -3.48 | 112 | 0.10 |
| Inhabited · Porch | Original | 47.5 | 51.61 | -4.11 | 152 | 0.10 |
| Inhabited · Porch | Revised | 39.59 | 31.71 | 7.88 | 127 | 0.10 |

### First approaches before the repeated walks

| Mode and view | Map | First pair, fps | Worst walking ms | Entry and settling, worst ms |
|---|---|---:|---:|---:|
| Architecture · East wall | Revised | 28.34 | 50.1 | 33.4 |
| Architecture · East wall | Original | 29.45 | 50.1 | 50.0 |
| Architecture · Porch | Original | 54.75 | 233.4 | 66.7 |
| Architecture · Porch | Revised | 60 | 16.8 | 16.8 |
| Inhabited · East wall | Original | 28.83 | 50.1 | 133.4 |
| Inhabited · East wall | Revised | 21.93 | 66.8 | 66.7 |
| Inhabited · Porch | Revised | 53.09 | 233.3 | 50.1 |
| Inhabited · Porch | Original | 54.33 | 33.4 | 33.4 |

### Repeats by view after both maps were warm

| Mode and site | Map | Moving legs | Mean fps | Minimum fps | P95 ms | Worst ms | Missed | Worst hold ms |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| Architecture · East wall | Original | 4 | 21.29 | 17.26 | 66.7 | 116.7 | 4 | 83.3 |
| Architecture · East wall | Revised | 4 | 24.24 | 23.23 | 50.1 | 66.7 | 4 | 50.1 |
| Architecture · Porch | Original | 4 | 50.28 | 38.53 | 33.4 | 50.1 | 0 | 16.8 |
| Architecture · Porch | Revised | 4 | 57.38 | 49.5 | 16.8 | 33.4 | 0 | 33.3 |
| Architecture · Western vineyard | Original | 4 | 60 | 60 | 16.7 | 16.8 | 0 | 16.8 |
| Architecture · Western vineyard | Revised | 4 | 60 | 60 | 16.7 | 16.8 | 0 | 50.0 |
| Architecture · Eastern vine and theatre | Original | 4 | 60 | 60 | 16.8 | 16.8 | 0 | 16.8 |
| Architecture · Eastern vine and theatre | Revised | 4 | 60 | 60 | 16.7 | 16.8 | 0 | 16.8 |
| Architecture · All | Original | 16 | 47.87 | 17.26 | 50.0 | 116.7 | 4 | 83.3 |
| Architecture · All | Revised | 16 | 50.39 | 23.23 | 49.9 | 66.7 | 4 | 50.1 |
| Inhabited · East wall | Original | 4 | 17.38 | 15.14 | 66.8 | 116.6 | 4 | 66.8 |
| Inhabited · East wall | Revised | 4 | 15.46 | 11.78 | 100.0 | 266.7 | 4 | 100.1 |
| Inhabited · Porch | Original | 4 | 51.64 | 46.45 | 33.4 | 33.5 | 0 | 33.4 |
| Inhabited · Porch | Revised | 4 | 48.68 | 47.28 | 33.4 | 33.5 | 0 | 33.5 |
| Inhabited · Western vineyard | Original | 4 | 55.8 | 50.6 | 33.3 | 66.7 | 0 | 33.4 |
| Inhabited · Western vineyard | Revised | 4 | 59.66 | 58.62 | 16.7 | 33.4 | 0 | 16.8 |
| Inhabited · Eastern vine and theatre | Original | 4 | 60 | 60 | 16.7 | 16.8 | 0 | 16.8 |
| Inhabited · Eastern vine and theatre | Revised | 4 | 60 | 60 | 16.8 | 16.8 | 0 | 16.8 |
| Inhabited · All | Original | 16 | 46.2 | 15.14 | 50.0 | 116.6 | 4 | 66.8 |
| Inhabited · All | Revised | 16 | 45.87 | 11.78 | 50.1 | 266.7 | 4 | 100.1 |

## Specimen photographs

[Browse by name or Latin name](../visual-review/bot1222/studies.html) · [Earlier sheet](../visual-review/bot1222/specimens-original.json) · [Combined walk](../visual-review/bot1222/specimens-revised.json) · [Current studies](../visual-review/bot1222/specimens-handoff.json) · [All in one image at the checkpoint](../visual-review/bot1222/full-07.jpg)

| Pomegranate before | Pomegranate after |
|---|---|
| [![Pomegranate stems and angular fruit before](../visual-review/bot1222/specimens/original-020.jpg)](../visual-review/bot1222/specimens/original-020.jpg) | [![Fruiting side branches after](../visual-review/bot1222/specimens/revised-035.jpg)](../visual-review/bot1222/studies.html#plate/36) |

The study renderer fits each specimen independently. The red bar measures half a metre. The pomegranate is 2.23 m high in both photographs. Look at the branches carrying the fruit and the light falling through the crown. [The same shrub in the city](PLANTS-OVERNIGHT.html#trial-well) also shows the paving issue. The [fig](../visual-review/bot1222/studies.html#plate/14) is a study awaiting a site.

Of 145 listed forms, 107 can be photographed separately. The guide lists 38 more in context. Links from 71 studies lead to related field views. The 61 matched photographs include 39 changed and 22 unchanged files. The 46 new illustrations include existing work from the city. The two names for the [trailing gourd](../visual-review/bot1222/studies.html#plate/104) and [its proposed identity](../visual-review/bot1222/studies.html#plate/105) refer to the same geometry, so the 107 images contain 106 distinct files by hash. [Yard sage](../visual-review/bot1222/studies.html#plate/92) was previously filed under thyme.

The independent reader checked all 168 studio photographs against the [catalogue](../visual-review/bot1222/posts/reader-matched-specimens.json). The studio manifests fingerprint the directly named files. Use the [combined walk](#combined-walk) for the set of modules actually served to the city.

### Measuring the top from the soil

These readings were taken at the combined walk. The [next pass](#15--leek-fans) corrects the leek. The study label includes everything below the origin. I checked the [vertical bounds and random sequences](../visual-review/bot1222/studio-heights.json) separately. The yard grass changed from 69 to 64 cm in the studio label, yet its top moved by less than 0.1 mm. The leaves of the earlier cabbage and salad began in the air. The revised stems cross ground level. Each crop leaves the same next random value on each of 128 seeds. Actual leaf tips vary. The largest increase in maximum tip height is in the leek fan. The cane tips themselves are still at 1.55 m.

| Form | Earlier base, cm | Revised base, cm | Earlier top, cm | Revised top, cm | Earlier tops across 128 seeds, cm | Revised tops across 128 seeds, cm |
|---|---:|---:|---:|---:|---:|---:|
| Yard grass | −13.30 | −9.16 | [55.21](../visual-review/bot1222/specimens/original-044.jpg) | [55.20](../visual-review/bot1222/specimens/revised-082.jpg) | fixed | fixed |
| Civic mallow | −3.00 | −4.50 | [34.93](../visual-review/bot1222/specimens/original-046.jpg) | [35.00](../visual-review/bot1222/specimens/revised-084.jpg) | fixed | fixed |
| Yard mallow | −4.80 | −4.50 | [72.30](../visual-review/bot1222/specimens/original-047.jpg) | [72.30](../visual-review/bot1222/specimens/revised-085.jpg) | fixed | fixed |
| Cabbage | 5.00 | −3.40 | [27.05](../visual-review/bot1222/specimens/original-055.jpg) | [26.68](../visual-review/bot1222/specimens/revised-099.jpg) | 23.63–29.32 | 22.32–29.58 |
| Salad | 2.22 | −3.30 | [9.51](../visual-review/bot1222/specimens/original-057.jpg) | [9.69](../visual-review/bot1222/specimens/revised-101.jpg) | 7.95–10.45 | 7.75–10.89 |
| Leek | −2.00 | −2.70 | [32.55](../visual-review/bot1222/specimens/original-056.jpg) | [33.17](../visual-review/bot1222/specimens/revised-100.jpg) | 29.24–34.18 | 29.95–40.93 |
| Climber | 2.00 | −4.60 | [157.93](../visual-review/bot1222/specimens/original-058.jpg) | [155.00](../visual-review/bot1222/specimens/revised-102.jpg) | 155.00–160.13 | 155.00–159.36 |
| Gourd | −3.00 | −3.40 | [19.35](../visual-review/bot1222/specimens/original-059.jpg) | [18.67](../visual-review/bot1222/specimens/revised-103.jpg) | 17.19–20.72 | 16.79–21.24 |

## Why the porch paused

[Instrumented passes](../visual-review/bot1222/draw-review.json) · [Program calls, object names and parent groups](../visual-review/bot1222/nikias-programs.json)

At the first entrance to the House of Nikias, around (220.7, 45.4), **between 74.8% and 78.6% of the longest render** was inside WebGL `getProgramInfoLog` calls on materials belonging to that interior. All four visits saw twelve programs for the first time in the same render. They include a fresco, a floor mosaic, well water, stone and hearth materials. The total includes waiting on the driver. The calls are part of the render time. Do not add them to it.

On the second approach in each session there were no such long queries in the worst render. One inhabited repeat still recorded a 183.3 ms animation interval. The longest CPU render there was 86.2 ms. Some pauses have another cause.

The renderer and interior owners have the location and evidence on the board. The next experiment is to prepare these materials before walking into the house, with shader checks enabled, and measure the first entry again. No renderer or streaming changes were made.

### Programs first seen during the longest render

The table counts a program when it first appears in this session after page readiness. It includes only calls above one millisecond on material draws belonging to the Nikias interior.

| Mode | Plants | Porch visit | Longest render, ms | New programs in house | House info log calls above 1 ms | Total in those calls, ms | Share |
|---|---|---|---:|---:|---:|---:|---:|
| Architecture | Original | First | 340.1 | 12 | 12 | 264.5 | 77.8% |
| Architecture | Original | Second | 33.1 | 0 | 0 | 0.0 | 0.0% |
| Architecture | Revised | First | 389.2 | 12 | 11 | 305.9 | 78.6% |
| Architecture | Revised | Second | 32.9 | 0 | 0 | 0.0 | 0.0% |
| Inhabited | Original | First | 270.1 | 12 | 11 | 203.1 | 75.2% |
| Inhabited | Original | Second | 86.2 | 0 | 0 | 0.0 | 0.0% |
| Inhabited | Revised | First | 302.0 | 12 | 11 | 225.9 | 74.8% |
| Inhabited | Revised | Second | 35.2 | 0 | 0 | 0.0 | 0.0% |

### Geometry on the same routes

These are separate diagnostic walks, with extra CPU probes. The animation interval and the renderer call are timed independently. The two last columns count primary camera triangles in the longest CPU render. The leaf count includes only materials using the shared grape mask. The gate count covers directly named pomegranates and oleanders. Other batches may also contain vegetation.

* Looking at the wall pushed the main view past 17 million triangles in all four peak renders. Grape foliage contributed 37,876 of these. A small triangle count on a cutout surface can still be expensive in pixels.
* The gate went from 46,754 to 102,559 identified shrub triangles. In these repeats all four gate visits stayed within budget. The longer circuit still has two misses at that gate. Further work needs a matched test of the loaded batches and shader cost before any reduction in visible cover.
* All eight paired starts agree within a millimetre. These measurements explain a specific porch pause. They do not clear the city's frame budget.

| Mode | Model | Site | Lowest fps | Peak ms | Longest render ms | Biggest draw call ms | Main triangles at render peak | Of these, grape leaves or shrubs |
|---|---|---|---:|---:|---:|---:|---:|---:|
| Architecture | Original | [East wall](../visual-review/bot1222/draw-untouched-architecture-0.jpg) | 15.69 | 66.8 | 70.4 | 1.1 | 18,831,484 | 37,876 |
| Architecture | Original | [First porch](../visual-review/bot1222/draw-untouched-architecture-1.jpg) | 34.29 | 333.3 | 340.1 | 34.5 | 4,886,392 | 2,856 |
| Architecture | Original | [Repeat porch](../visual-review/bot1222/draw-untouched-architecture-2.jpg) | 42.58 | 33.5 | 33.1 | ≤1.0 | 6,447,825 | 2,856 |
| Architecture | Original | [Oleander gate](../visual-review/bot1222/draw-untouched-architecture-3.jpg) | 43.41 | 33.5 | 37.5 | 1.5 | 5,519,730 | 46,754 |
| Architecture | Revised | [East wall](../visual-review/bot1222/draw-revised-architecture-0.jpg) | 17.34 | 66.8 | 75.0 | ≤1.0 | 17,154,990 | 37,876 |
| Architecture | Revised | [First porch](../visual-review/bot1222/draw-revised-architecture-1.jpg) | 36.22 | 383.4 | 389.2 | 39.4 | 5,580,038 | 2,856 |
| Architecture | Revised | [Repeat porch](../visual-review/bot1222/draw-revised-architecture-2.jpg) | 39.08 | 33.4 | 32.9 | 1.1 | 6,635,263 | 2,856 |
| Architecture | Revised | [Oleander gate](../visual-review/bot1222/draw-revised-architecture-3.jpg) | 33.30 | 66.7 | 65.7 | 2.2 | 5,034,223 | 102,559 |
| Inhabited | Original | [East wall](../visual-review/bot1222/draw-untouched-inhabited-0.jpg) | 16.51 | 83.4 | 68.1 | ≤1.0 | 19,661,914 | 37,876 |
| Inhabited | Original | [First porch](../visual-review/bot1222/draw-untouched-inhabited-1.jpg) | 37.05 | 266.7 | 270.1 | 27.1 | 5,094,862 | 2,856 |
| Inhabited | Original | [Repeat porch](../visual-review/bot1222/draw-untouched-inhabited-2.jpg) | 35.00 | 183.3 | 86.2 | 1.2 | 7,017,477 | 2,856 |
| Inhabited | Original | [Oleander gate](../visual-review/bot1222/draw-untouched-inhabited-3.jpg) | 31.65 | 83.3 | 49.1 | 15.4 | 5,564,551 | 46,754 |
| Inhabited | Revised | [East wall](../visual-review/bot1222/draw-revised-inhabited-0.jpg) | 16.16 | 83.4 | 70.0 | ≤1.0 | 19,436,908 | 37,876 |
| Inhabited | Revised | [First porch](../visual-review/bot1222/draw-revised-inhabited-1.jpg) | 35.23 | 316.7 | 302.0 | 28.3 | 5,960,944 | 2,856 |
| Inhabited | Revised | [Repeat porch](../visual-review/bot1222/draw-revised-inhabited-2.jpg) | 35.67 | 50.0 | 35.2 | 1.1 | 6,212,359 | 2,856 |
| Inhabited | Revised | [Oleander gate](../visual-review/bot1222/draw-revised-inhabited-3.jpg) | 43.89 | 50.0 | 40.1 | 1.2 | 5,076,539 | 102,559 |

[Architecture · original](../visual-review/bot1222/draw-untouched-architecture.json) · [Architecture · revised](../visual-review/bot1222/draw-revised-architecture.json) · [Inhabited · original](../visual-review/bot1222/draw-untouched-inhabited.json) · [Inhabited · revised](../visual-review/bot1222/draw-revised-inhabited.json)

## 15 · Leek fans

[Study before the height correction](../visual-review/bot1222/leek-start.jpg) · [After](../visual-review/bot1222/leek-fan.jpg) · [All photographs at the city checkpoint](../visual-review/bot1222/specimens-revised.json) · [Current studio measurements](../visual-review/bot1222/specimens-handoff.json)

| Before the night | First crop pass | Folded fan |
|---|---|---|
| [![Old flat leek](../visual-review/bot1222/specimens/original-056.jpg)](../visual-review/bot1222/specimens/original-056.jpg) | [![First fan, before height check](../visual-review/bot1222/specimens/revised-100.jpg)](../visual-review/bot1222/specimens/revised-100.jpg) | [![New tapered shaft with blue-green blade folds](../visual-review/bot1222/specimens/leek-100.jpg)](../visual-review/bot1222/specimens/leek-100.jpg) |

### Season and shape

[Theophrastus, Enquiry into Plants VII.1.7–8](https://www.ganino.com/anteanus/theophrastus_enquiry_plants?do=) describes a single stem and seed in a later year. This account is later than 406 BCE. [Naturalis](https://useful-plants.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/nsr_taxon.php?cat=TAB_DESCRIPTION&id=127435) describes a lengthwise fold and the sheaths that make up the pale shaft. Compare the [photographs of leeks growing in northern Greece](https://www.thestar.com.my/lifestyle/people/2022/12/23/how-greek-growers-use-nature-to-clean-leek), a different region and season.

A [Greek cultivation account](https://www.ftiaxno.gr/2013/02/blog-post_3878.html) describes summer planting. A [modern Greek production guide](https://www.generationag.org/assets/site/public/nodes/1019/1055-Vegetables_Open-Field_and_Greenhouse_Production.pdf#page=105) gives a transplant height around 25–30 cm and describes irrigation. The [28 August record from Attica](https://www.inaturalist.org/observations/398481299) shows a wild relative. I have no securely identified photograph of the cultivated crop in Attica in the last week of August. Watered first-year plants without seed heads, an occasional pale tip and the local height distribution are conjectural. I used the existing species palette and no new assets.

### What changed

At the first pass some blades disappeared edge-on. In the [height check](#measuring-the-top-from-the-soil) the taller leaves also exceeded the earlier maximum. I changed only `crops.leek` in [civic-plants.js](../../src/world/civic-plants.js). Seven alternating blades now fold along the midline as well as across the outer tips. A young central blade reaches the same height as the longest original blade. The pale shaft has five sides and a closed shoulder. Variation in the fold uses the existing length and direction.

This changes a leek from 53 to 90 triangles. The original before the night had 39. The row still joins the same garden mesh and uses its existing material and visibility distance. There is no additional draw call, texture or placement.

[Original](../visual-review/bot1222/leek-beds-original.json) · [First crop pass](../visual-review/bot1222/leek-beds-first.json) · [Corrected](../visual-review/bot1222/leek-beds-updated.json) · [First soil contact](../visual-review/bot1222/leek-seats-first.json) · [Corrected contact](../visual-review/bot1222/leek-seats-updated.json)

* The plot recipe on the triangulated ground produced 1,354 beds. Of these, 653 contained 37,771 leek positions across 29 row templates. There were 1,473 distinct plant seeds. These positions are spread across the city. Only nearby beds load at any one time.
* The first crop pass raised some tips by up to 68 mm. The new [seeded height and fold test](../../test/plant-overnight.test.mjs) reproduced the error before the change. The revised 1,473 crowns agree with the original to within one micrometre, spanning 27.45–34.20 cm. The next random value matches every time.
* I cast a ray downwards onto the 14-sided earth mound at each stem centre and each lower corner. The buried ends were between 1.28 and 23.04 mm below the surface. The soil mesh, 13 cm planting offset and plant origins did not change.
* Of all 107 new studio renders, the other 106 remained byte-identical to the [sheet at the combined walk](../visual-review/bot1222/full-07.jpg). The 40 paired city views and the diagnostic draws above used the first crop pass at `ff7e1c1d`. The following Limnai trial compares that version with `d7914366`.

### Following the rows at Limnai

[All twelve pairs and measurements](../visual-review/bot1222/leek-fan-routes.json) · [Low wall at midday](PLANTS-OVERNIGHT.html#leek-low) · [Lower stems in early shade](PLANTS-OVERNIGHT.html#leek-shade-busy) · [The slope at a distance](PLANTS-OVERNIGHT.html#leek-afar)

The walker settled at the same eye position before each pair, with the same lens, angle, sun and 1,440 × 810 drawing buffer. No scale changes were recorded. I held still, walked forward, then backed away for at least 3.6 seconds per phase. The two views looking down the rows met a retaining wall. They illustrate the spacing and leaf shapes from a fixed position. The timing totals exclude the eight blocked attempts per version. Each counted leg travelled at least 1.25 m horizontally.

On both sides of the comparison 14 of the 16 moving legs met both targets. Every revised moving leg by the beds held 60 fps. Across the garden, architecture slowed from 39.26 to 21.01 fps at its worst. The inhabited minimum on the same stretch rose from 24.89 to 34.56 fps. The host counted three Chrome processes at the end of each failing run and two at the end of each passing one. These counts cannot establish contention by themselves. None of the measured intervals exceeded 100 ms. The long frames on arrival are considered separately below.


| Mode | Model | Walked | Mean fps | Lowest fps | P95 ms | Worst ms | Missed | Worst still ms | Shortest m |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Architecture | [Earlier](../visual-review/bot1222/leek-start-0.json) | 8 | 54.89 | 39.26 | 33.3 | 33.5 | 0 | 33.4 | 1.25 |
| Architecture | [Revised](../visual-review/bot1222/leek-fan-0.json) | 8 | 50.54 | 21.01 | 50.0 | 99.9 | 2 | 100.0 | 1.25 |
| Inhabited | [Earlier](../visual-review/bot1222/leek-start-1.json) | 8 | 51.68 | 24.89 | 33.4 | 50.1 | 2 | 50.1 | 1.25 |
| Inhabited | [Revised](../visual-review/bot1222/leek-fan-1.json) | 8 | 53.65 | 34.56 | 33.3 | 50.0 | 0 | 83.3 | 1.25 |

| View | Mode | Before | After | Forward m | Return m |
|---|---|---|---|---:|---:|
| [At the low wall](PLANTS-OVERNIGHT.html#leek-low) | Architecture | [Earlier](../visual-review/bot1222/leek-start-0-0.jpg) | [Revised](../visual-review/bot1222/leek-fan-0-0.jpg) | 5.11 | 4.69 |
| [Leeks in early shade](PLANTS-OVERNIGHT.html#leek-shade) | Architecture | [Earlier](../visual-review/bot1222/leek-start-0-1.jpg) | [Revised](../visual-review/bot1222/leek-fan-0-1.jpg) | 1.32 | 1.25 |
| [Along the rows](PLANTS-OVERNIGHT.html#leek-row) | Architecture | [Earlier](../visual-review/bot1222/leek-start-0-2.jpg) | [Revised](../visual-review/bot1222/leek-fan-0-2.jpg) | 0.00 | 0.00 |
| [Between the canes](PLANTS-OVERNIGHT.html#leek-among) | Architecture | [Earlier](../visual-review/bot1222/leek-start-0-3.jpg) | [Revised](../visual-review/bot1222/leek-fan-0-3.jpg) | 0.00 | 0.00 |
| [Raised kitchen beds](PLANTS-OVERNIGHT.html#leek-wall) | Architecture | [Earlier](../visual-review/bot1222/leek-start-0-4.jpg) | [Revised](../visual-review/bot1222/leek-fan-0-4.jpg) | 5.96 | 7.39 |
| [Distant market gardens](PLANTS-OVERNIGHT.html#leek-afar) | Architecture | [Earlier](../visual-review/bot1222/leek-start-0-5.jpg) | [Revised](../visual-review/bot1222/leek-fan-0-5.jpg) | 8.14 | 8.20 |
| [At the low wall](PLANTS-OVERNIGHT.html#leek-low-busy) | Inhabited | [Earlier](../visual-review/bot1222/leek-start-1-0.jpg) | [Revised](../visual-review/bot1222/leek-fan-1-0.jpg) | 5.09 | 4.70 |
| [Leeks in early shade](PLANTS-OVERNIGHT.html#leek-shade-busy) | Inhabited | [Earlier](../visual-review/bot1222/leek-start-1-1.jpg) | [Revised](../visual-review/bot1222/leek-fan-1-1.jpg) | 1.32 | 1.25 |
| [Along the rows](PLANTS-OVERNIGHT.html#leek-row-busy) | Inhabited | [Earlier](../visual-review/bot1222/leek-start-1-2.jpg) | [Revised](../visual-review/bot1222/leek-fan-1-2.jpg) | 0.00 | 0.00 |
| [Between the canes](PLANTS-OVERNIGHT.html#leek-among-busy) | Inhabited | [Earlier](../visual-review/bot1222/leek-start-1-3.jpg) | [Revised](../visual-review/bot1222/leek-fan-1-3.jpg) | 0.00 | 0.00 |
| [Raised kitchen beds](PLANTS-OVERNIGHT.html#leek-wall-busy) | Inhabited | [Earlier](../visual-review/bot1222/leek-start-1-4.jpg) | [Revised](../visual-review/bot1222/leek-fan-1-4.jpg) | 5.96 | 7.39 |
| [Distant market gardens](PLANTS-OVERNIGHT.html#leek-afar-busy) | Inhabited | [Earlier](../visual-review/bot1222/leek-start-1-5.jpg) | [Revised](../visual-review/bot1222/leek-fan-1-5.jpg) | 8.10 | 8.04 |
