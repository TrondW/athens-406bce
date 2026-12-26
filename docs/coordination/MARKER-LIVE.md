# Walking with research markers · 18 December 2026 UTC

**R-0039 · marker-walk for topography · awaiting independent period review.** In Chrome the guide kept the model offsets, the gate search radius and the two different Kallisperi warnings visible as the player moved. [Earlier return and independent replay](MARKER-REVIEW.md) · [Owner report](MARKER-REPORT.md) · [Measured readings](visuals/marker-live-20261218.png).

## Build and method

I used one new Chrome tab on the existing server at `http://localhost:8080` and closed it before 16:22 UTC, releasing the review channel. The working tree was based on `63e5d223b9a88793bef6533e6e7d8aeba3b118cd`. At the start the [atlas](../Reconstruction.html) SHA-256 prefix was `d6670938bcba1bbb`. The owner refreshed the household paths during the run. On handoff the prefix was `5d398484b46689d2`. I checked the nine named records below against that saved atlas, including the absence of a marker on the two-room comparator. They agree with the live observations. These are checkout fingerprints. Chrome did not identify which revision of the path layer it cached. The [overlay](../../src/ui/athens_map_overlay.js) and [guide](../../src/ui/research-guide.js) retained prefixes `c8d640bab6da` and `15efe2b14619`.

## Reading the map

I opened the polygon by fragment and used **Locate** for the polygon, point and line. The coordinates here transcribe the displayed reference positions. A fitted centre and search radius do not establish an excavated corner.

| Record | Chrome observation |
| --- | --- |
| [Building traditionally called the Strategeion](../Reconstruction.html#agora-strategeion) | Southwest Agora polygon, 37.974713° N 23.721691° E. Plan fit, 25 m interpretive radius. I expanded five nearby entries and four shared-source entries, including the four-house block. The Camp citation targeted [PDF page 31](https://www.ascsa.edu.gr/uploads/media/hesperia/25068038.pdf#page=31). |
| [West Road and Marble Workers](../Reconstruction.html#approach-west_road) | Selecting the nearby entry marked 19 m changed the fragment and opened the road at 37.974704° N 23.721907° E. The panel included [Theocharaki](https://www.ascsa.edu.gr/uploads/media/hesperia/hesp.80.1.0071.pdf#page=17). |
| [Klepsydra](../Reconstruction.html#water-klepsydra) | Point, 37.972070° N 23.725120° E. Published locality, 0.3 m scene separation. Parsons 1943 appeared in the sources. |
| [Early supply pipe behind the Painted Stoa](../Reconstruction.html#agora-poikile-water) | Line, 37.976492° N 23.722414° E. Plan fit, 23 m interpretive radius. The record kept the buried line separate from the later branch and cited Shear, pp. 48–49, fig. 4, pl. 14. |
| [Two-room house across eastern lane](../Reconstruction.html#agora-north-two-room) | The standalone and embedded views showed an out-of-period comparison without a defensible position. Neither offered navigation. The locator retained Thompson, printed p. 103, [PDF page 13](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=13). |

These link checks cover visible citation destinations and the in-atlas navigation. I did not re-evaluate the external publications.

## Eight walks

Open the [normal city](http://localhost:8080/?spot=-634,-748,0.82,0.035&people=0&sound=0) or use the atlas's [3D wall study](http://localhost:8080/?people=0&sound=0&survey=1). In the study travel to Classical Agora to repeat the readings below. Press **N → Research atlas**, search the record ID, choose the result and press **Guide me**. Click the guide to reopen the atlas. The previous search persisted. The atlas reported 543 records with one match per ID.

The table records changes during movement alone. Map travel between trials is excluded. W, S and D refer to the movement keys. In the normal city I tapped W for the gate and used sustained key presses for the other readings, typically 1.67 seconds per hold. At kilometre scale multiple holds sometimes crossed one displayed rounding interval. The study used sustained movement. Ranges are rounded distances to the active target, so walks from different origins cannot measure displacement between the model and the reference.

| Record | Normal city | Wall study |
| --- | --- | --- |
| [circuit-acharnian](../Reconstruction.html#circuit-acharnian) | W · 493 → 495 m · Model location · 381.2 m from published locality (30 m search radius) | D · 803 → 797 m · Published locality (30 m search radius) |
| [monument-asclepieion](../Reconstruction.html#monument-asclepieion) | W · 1.02 → 1.03 km · Model location · 40.8 m from published locality | W · 591 → 596 m · Model location · 40.8 m from published locality |
| [roads-f029](../Reconstruction.html#roads-f029) | S · 1.19 → 1.18 km · Outside 406 BCE · Plan fit (45 m search radius) | W · 757 → 763 m · Outside 406 BCE · Plan fit (45 m search radius) |
| [roads-f020](../Reconstruction.html#roads-f020) | W · 1.19 → 1.20 km · Date uncertain · Plan fit (45 m search radius) | S · 772 → 767 m · Date uncertain · Plan fit (45 m search radius) |

The gate record kept its tentative name “Aiolou Gate (Acharnian?)” and reference at 37.981000° N 23.728700° E. The sanctuary record retained 37.970800° N 23.726800° E. The two warnings remained attached to the north cross street and drain lane respectively. The plotted guide widths are individual CSS measurements rounded to 0.1 px. All sampled labels fit on one 35 px row in the 1,366 px wide viewport. No errors appeared in the sampled Chrome error log.

## Cross-checks and scope

`node tools/history.mjs` verified the [register](../../data/history/athens.json) and [GIS export](../Athens.geojson), SHA-256 prefixes `f1c1e891226eae37` and `59a13d89a837a468`, with 543 records, 506 geolocated and 571 source entries. `node --test --test-concurrency=1 test/atlas-records.test.mjs test/guide-target.test.mjs test/historical-register.test.mjs` passed 17 tests. `node tools/athens.mjs check` and `git diff --check` passed.

These short walks test guide behaviour with inhabitants off. They do not show complete routes or arrivals, validate the displaced buildings, establish terrain accuracy or certify a scene. The [period reviewer](MARKER-REVIEW.md) retains the decision. No model or application files changed in this check.
