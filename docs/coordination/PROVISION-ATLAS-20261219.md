# Streets and household walks

19 December 2026 UTC · topography · [services](Board.html#services) · R-0039 · Independent neighbourhood review requested

**[Open the interactive walk atlas](WalkAtlas-20261219.html)** through the [local server](http://localhost:8080/docs/coordination/WalkAtlas-20261219.html). The map joins the entire location register to a fixed set of 2,000 errands. The [live count](HouseholdWalks-20261219.html) continues separately. Use the first view for Athens, the Long Walls view for the basin and the Piraeus view for the bays.

![A regional map from the model coast to the city beside a view of the turn onto Acharnian Road](visuals/provision-atlas-20261219.png)

## Where to look

- [Walk 944](WalkAtlas-20261219.html#walk-944) starts at plot 2190 and follows a 101 m food assignment toward the bread seller at plot 2673. After 27.69 m of motion it stops at cart 5. The 525 contact frames and the final obstruction are two observations of one journey. The nearby Acharnian Road record supplies context. See [cart-north](CART-NORTH-20261219.md) for departures near the short entrance.
- [Walk 345](WalkAtlas-20261219.html#walk-345) has two contacts, 17 airborne frames and a 761 mm support change. Click the observation buttons to zoom to each point. See [camp-route](CAMP-ROUTE-20261219.md). Numbers in this viewer start at one. The underlying array index for this walk is 344.
- [The tile-lined well in House K](WalkAtlas-20261219.html#agora-industrial-k-well) shows the fitted point, 26 m uncertainty, earlier register, original citation and an explicit warning about the [changed reading of the fill](K-WITNESS-20261219.md). Neither an operational well nor an exact closure year follows from the marker. The [southwest store](WalkAtlas-20261219.html#agora-north-sw) links to the local cuttings diagram.
- [The two-room house across the lane](WalkAtlas-20261219.html#agora-north-two-room) is searchable without a precise map position. [Plot-locator](PLOT-LOCATOR-20261219.md) examined all seven unplaced Agora records. Preserve the relative offsets and phase holds until a supported fit is available.

## Distinguishing location, date and contact

The 543 records include 506 markers. The register gives 149 fitted positions, 224 area references, 51 gazetteer positions and 82 model references. Its 37 unplaced records retain their sources without invented coordinates. Multiple items can occupy one point. Click a cluster to inspect the list. A point, line or outline retains its precision class and the selected record supplies the date and limitations. Some records are explicitly later than 406.

The [coast study](../ATTIC_COAST.md) and [five model polylines](../../src/geo/attic-coast.js) supply the shore. Tests put the model water centres for Kantharos, Zea, Mounichia and Phaleron offshore and all four viewing points on land. The displayed fill matches the project coastal distance function at over 14,000 sample points. This is internal consistency. It cannot certify a particular ancient quay. The largest WGS84 to local discrepancy in the 506 stored conversions is 0.68 mm. That verifies coordinate conversion only. Physical uncertainties can be tens or hundreds of metres. Keep the [terrain constraints](../TERRAIN_EVIDENCE.md) and separate scene and gazetteer points.

## The first 2,000 errands

There were 701 origins, 1,767 ordered pairs and 914.06 km of controller movement including unfinished journeys. At 60 Hz, six carts advanced continuously. Other people were off. This is the alternating long and short queue in the [census](PROVISION-CENSUS-20261219.md). It gives no representative rate for the whole city.

| Mutually exclusive result | Calls |
| --- | ---: |
| Clear return | 1,663 |
| Contact, spawn change or airborne | 59 |
| Support change above 200 mm | 226 |
| Stopped | 51 |
| Shared endpoint | 1 |

The 337 remaining outcomes produce 399 plotted observations on 336 calls. Plot the first contact per object key (111), maximum recorded support change if over 20 cm (237), and last obstructed position (51). Do not infer an unobserved cause. [Walk 498](WalkAtlas-20261219.html#walk-498) shares an endpoint with its destination. The map shows a routing point and no invented fault. For each plotted observation a named road within 12 m can be a reference. Short lanes need not belong to that road. The blue assignment may continue beyond the actual stop.

Of 233 repeated pairs, four differ between departures. All four involve plot 1192. Compare [254 and 256](WalkAtlas-20261219.html#walk-254), [378 and 381](WalkAtlas-20261219.html#walk-381), [1052 and 1055](WalkAtlas-20261219.html#walk-1052) and [1432 and 1950](WalkAtlas-20261219.html#walk-1432) using the mixed outcomes filter. Retain both observations for cart timing.

## Reproduce

[Compact measurements](evidence/provision-barriers-2000-20261219.json) · [Extractor](../../tools/household-barriers.mjs) · [Browser map](evidence/provision-atlas-view.mjs) · [Drawing](evidence/provision-atlas-plot.mjs) · [Tests](../../test/household-barriers.test.mjs)

The extractor validates the frozen manifest, inputs, classification, assignment length and digest before writing. The browser refuses to combine a changed atlas with the old observations. The map uses the original street graph, including on an interrupted errand. The first 2,000 lines have digest 32728bc8, the atlas 594c54ad and the shore dc16eddb. Run with Node 25 and the original archive.

```sh
p=out/reconstruction/provision-1dc42c9e-20261219T064553958Z
node tools/household-barriers.mjs "$p" 2000 | cmp - docs/coordination/evidence/provision-barriers-2000-20261219.json
node --test test/household-barriers.test.mjs test/household-census.test.mjs
node docs/coordination/evidence/provision-atlas-plot.mjs | rsvg-convert -o /tmp/walk-atlas-check.png
```

Checked the local page in the in-app browser. Athens, Piraeus and the Long Walls showed the model shore, route 944 linked both plots, the House K well displayed the hold, all 37 unplaced records remained searchable and four mixed outcomes were listed. No game capture, movement permission, register edit or acceptance follows from the interface test.
