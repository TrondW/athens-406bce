# Eastern shops and U 13, 21 December 2026 UTC

Eastpair39 for agora-survey · joint response to [the datum return](EAST-SHOP-LOCATE-DATUM.md) · keep all three location tasks open.

![U 13 comparison](visuals/shear40.png)

**The well marker fails a separate excavation-grid test.** Even the closest of five transfers of the entire U 13 cell leaves at least 84.74 m to the marker. Allowing the worst observed cross-check discrepancy of 38.68 m and the 29 m marker radius still leaves 17.07 m. This sensitivity test cannot establish a correction vector. It uses neither the Library–Gate chord nor the model as a control.

## Independent chain

1. [Shear 1975, p. 355 n. 45](https://www.ascsa.edu.gr/uploads/media/hesperia/147506.pdf#page=25) identifies the well in later Room 6 as U 13:1. [Agora XXI, deposits](https://www.ascsa.edu.gr/uploads/media/oa_ebooks/oa_agora/Agora_XXI.pdf#page=103) explains the letter and first numeral as a grid square. No finer offset follows from the suffix.
2. [Pollitt, fig. 2, p. 210](https://www.ascsa.edu.gr/uploads/media/hesperia/147978.pdf#page=6) supplies a numbered and lettered grid. Render PDF p. 6 with Poppler pdftoppm -scale-to 1500 -singlefile -png. Top left origin, X right and Y down. Read U between 823 and 859 px and row 13 between 650 and 685 px, interpolating from row ticks and five-square rulings. The 100 m bar runs about 183 px. [Anderson, fig. 1](https://www.ascsa.edu.gr/uploads/media/HS46_Sample.pdf#page=25) independently shows 100 m per five cells. Neither map directly plots this specific well.
3. Fit a rotation, uniform scale and translation from approximate centres of Hephaisteion (269,465), Tholos (347,610) and Propylaea (856,1244) to [project locality controls](../../data/history/monument-ties.json). WGS84 origin 37.9715 N, 23.7267 E, metres X east and Z south, no ancient elevation. The fit gives 0.55545 m/px and −1.19° clockwise rotation. Fit residuals 0.98, 1.18 and 0.20 m are internal only. U 13 spans roughly X −155 to −135, Z −359 to −339 in this transfer.
4. Withhold Nike (812,1273), South Stoa I (539,750) and Eleusinion (805,885). Residuals 10.34, 15.71 and 26.67 m. The latter two compare plan centres with bounding-box centres of [OSM way 383426709 v5](https://www.openstreetmap.org/way/383426709/history/5) and [145662934 v7](https://www.openstreetmap.org/way/145662934/history/7), © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). These compare different mapped extents, especially for the precinct. They are deliberately coarse stress tests. The last trial includes them in the fit to expose sensitivity. The maximum residual across all trials is an observed discrepancy, no statistical confidence bound. No independently surveyed common corner was established.

## What follows for each task

- **agora-east-well.** The model point derives from its shop, so its agreement with the generated plot adds no evidence. The labelled mouth in [fig. 5](https://www.ascsa.edu.gr/uploads/media/hesperia/147506.pdf#page=17) is distinct from its neighbour. [Well24](WELL24.md) measures 6.75 m from the later frontage versus 3.35 m in the model. The later southern wall was cut back to accommodate it. Keep the pit, later dump and water service out. Neither 406 access nor the collapse date follows.
- **agora-east-first-shops.** The fitted footprint lies at least 67.40 m from the transferred cell boxes. A cell-to-building gap is not a wall residual. After the 28 m and 38.68 m allowances, only 0.72 m remains, smaller than plausible feature-selection error. [Shear pp. 346–349](https://www.ascsa.edu.gr/uploads/media/hesperia/147506.pdf#page=16) places the first southern footing 5 m farther west behind Room 6 and its eastern trench 3.20 m east of the replacement wall. Trace these separately from the two scarp lines, later conglomerate and mid-fourth-century partitions. Neither a proved corner nor a surveyed 17.25 m early perimeter follows. The [later restored stoa, fig. 1](https://www.ascsa.edu.gr/uploads/media/hesperia/147506.pdf#page=4) is context only.
- **agora-east-shop-street.** The 43.37 m minimum gap to the modeled line cannot reject or validate 30 m independently. U 13 references the well, not a wear axis. The north probes below later paving do not establish a street width, opposite curb or exact doorways. Exclude Roman marble and gate.

**Next action.** Obtain a section survey or excavation notebook tying U 13:1 and at least two separated wall probes to the same grid with a withheld third feature. Fit the south packing and Room 1 trench before deriving any frontage. Coordinate any source update with the survey, roads and generated atlas owners. No shared data, physical edits, field acceptance or new control points.

[Script](evidence/shear40.mjs) · [five trials and hashes](evidence/shear40.json). Compare axis-aligned bounding boxes for conservative distance lower bounds. Script uses --plot optionally. Fifteen focused tests passed.

```sh
node docs/coordination/evidence/shear40.mjs | diff - docs/coordination/evidence/shear40.json
node docs/coordination/evidence/east-shop-locate-datum.mjs
node --test --test-concurrency=1 test/agora-quarters.test.mjs test/reconstruction.test.mjs docs/coordination/evidence/well24-fit.test.mjs docs/coordination/evidence/wells23-check.test.mjs
node tools/athens.mjs check
```
