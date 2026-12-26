# Houses, services and evidence at the same scale

19 December 2026 UTC · R-0039 · topography · [services](Board.html#services) · correction to [the earlier plate](PROVISION-ATLAS-20261219.md) after [independent review](YARD-READER-ATLAS-20261219.md)

**[Follow the bread errand from plot 2190](WalkAtlas-20261219.html#plot-2190-food).** Select the destination to inspect its frontage or open [walk 944](WalkAtlas-20261219.html#walk-944) to see where cart 5 stopped the walker. The proposed route continues to the seller. The person did not get that far in this trial.

![Corrected map of the city and ports with an enlarged view of the Acharnian Road crossing](visuals/provision-extents-20261219.png)

## A house occupies four times the area shown in the first plate

The [atlas generator](../../tools/reconstruction-atlas.mjs) stores the half-width and half-depth of each model collider. My first viewer and plot treated them as full dimensions. For plot 2190 the error reduced a 9.40 × 10.64 m rectangle to 4.70 × 5.32 m. This could make a narrow lane look generous. Both drawing paths now use a single conversion, rotating by the negative local yaw on this north-up map. The correction affects all 5,045 model rectangles. Separate excavated outlines, collision, terrain, paths, assigned destinations and the 2,000 observed walks are unchanged. A collision envelope does not locate an ancient wall.

The all-records view includes the northern end of the Kephisos and the supplied coastline. The [older image](visuals/provision-atlas-20261219.png) remains available for comparison. Use this plate or the updated viewer for building scale.

## Inspect the neighbourhood

- Select a house, search by plot number or filter **Model plots** by street, use, district or domestic activity. The panel shows the reason for a placement, entrance assessment, nearest neighbours and seven service categories. A plot with no identified path offers no route button. Model access ends at the landing. A contact-free return cannot establish an invitation, purchase, job or right to water.
- Where a route is assigned, choose its distance to draw the walk, then compare any recorded problem with the same starting plot and service. The 30,556 off-site assignments are distinct from the measured sample. There are 881 on-site assignments and 554 plots without routed service, including those outside the audit. Waste disposal is unresolved.
- Compare [254](WalkAtlas-20261219.html#walk-254) with [256](WalkAtlas-20261219.html#walk-256). The four clear comparators now have their own links and no invented fault markers. The other 1,659 clear walks in the snapshot remain aggregate counts. [Walk 345](WalkAtlas-20261219.html#walk-345) distinguishes the two contacts from the 761 mm support drop.
- All 37 unplaced records link to the relevant [Agora](PLOT-LOCATOR-20261219.md), [eastern](EAST-LOCATOR-20261219.md) or [western hills](HILL-LOCATOR-20261219.md) review. Nine offer a separate context record. No coordinates are inherited. Search now covers location text, period and reference details. Check the cautions at [78 Peiraios](WalkAtlas-20261219.html#east-peiraios-78), [Prophetou Daniel](WalkAtlas-20261219.html#east-prophetou), [Palamediou](WalkAtlas-20261219.html#east-palamediou) and [the Koile hollow](WalkAtlas-20261219.html#hills-koile-basin). Preserve the [published separation of kilns and casting](https://chronique.efa.gr/?id=2176&r=report) and [Burnouf's limited distance evidence](https://athenswesternhills.org/wp-content/uploads/Burnouf_text-73-100.pdf#page=25). The register owners still need to review their underlying descriptions.

## Reproduction

[Page](WalkAtlas-20261219.html) 97c2df9a · [Map module](evidence/provision-atlas-view.mjs) ea7b722e · [Plate code](evidence/provision-atlas-plot.mjs) c59b9076 · [New tests](../../test/household-walk-map.test.mjs) 64e3a2a6 · image 16c9dbc4 · register 594c54ad

```sh
node --test --test-concurrency=1 test/household-{census,barriers,walk-map}.test.mjs
node docs/coordination/evidence/provision-atlas-plot.mjs | rsvg-convert -o /tmp/errand-check.png
cmp /tmp/errand-check.png docs/coordination/visuals/provision-extents-20261219.png
```

Twelve tests passed. A recording canvas checks all four transformed corners of every house. An independent read of the SVG checks all 45 local drawing commands before clipping. The original half-size example fails the new assertion. The test also probes both sides of each rotated edge, checks every off-site line against the routing function, opens every plot, tests the links to all three reports and rejects an altered register. This is a map correction. It offers no new motion, performance or historical acceptance.
