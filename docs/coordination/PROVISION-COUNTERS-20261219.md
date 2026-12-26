# Compare all 97 displays

19 December 2026 UTC · R-0039 · topography · [services](Board.html#services) · model inspection

[Open the paired models](WorkshopCounters-20261219.html#plot-1753-goods). Drag either side to turn both. Switch between goods, complete board and a section through the buyer position. Filter by trade, fault or movement. Each result links to the plot record and the walking atlas. A link preserves the selected parcel and view. The study keeps the proposed repairs and original measurements together. No change to the installed city.

![Three pairs of reconstructed goods, projected from the indexed geometry](visuals/provision-counters-20261219.png)

## What to look for

* [Plot 1753](WorkshopCounters-20261219.html#plot-1753-section) has the same rounded 807 mm height over the shifted buyer's terrain sample in both panels. The original sample lies 942 mm below the top of the porch, which also covers the plank. The trial sits in front of that stone.
* [Plot 2708](WorkshopCounters-20261219.html#plot-2708-goods) shows why the loaf positions change. Select **Top**, then **Household routes** to examine the bread shop on its block. The directions link describes the seller plot's own assignments. It does not recreate a sale.
* [Plot 222](WorkshopCounters-20261219.html#plot-222-board) illustrates the changed packing of fruit without a change of board position. See the [support tests](PROVISION-PORCH-20261219.md) for the height of the basket floor.
* [Plot 1812](WorkshopCounters-20261219.html#plot-1812-section) is beside the [Kollytos path proposal](PORCH-PATHS-20261219.md). The short spur and a customer waiting outside the plank need to be tested together. This section omits the moving pedestrian.

## Reading the comparison

The [exporter](evidence/provision-counters-export.mjs) joins the lot ID to the 594c54ad register and reads 61,784 indexed triangles in each of two builds. It transforms them back to a local frame at the centre of the deck and records a colour from the first vertex of each face. The [packer](evidence/provision-counters-pack.mjs) shares identical index lists and vertex sets across the two samples. Desktop and mobile readers can load the [geometry](evidence/provision-counters-data-20261219.js) without a graphics driver or a terrain download. Positions are rounded to 0.1 mm. The [viewer](evidence/provision-counters-view.js) uses orthographic depth testing, diagnostic shading and a screen-space contact cue. The [plan illustration](evidence/provision-counters-plot.mjs) uses mean face height for draw order. Use the original indexed scans to measure intersections.

The display modes omit the building. Section shows the nominal arcade envelope, a line between terrain samples, the projected legs and the deck, with a cutaway through the stone. The seated height relative to a game walker can differ from the height over sampled earth. Kerbs, stairs, projecting timber, bedding, other stone, people, carts, foliage and the ability to reach a purchase require separate checks. No claim of a specific historical vendor, trade, address, colour, load or service right. See the [underlying evidence](../AGORA_QUARTERS.md) and [original critic findings](YARD-READER-TRADE-20261219.md).

I exercised the three views, bakery search, top orientation, plot 2708's route link and the restored plot 1753 section in the in-app browser. No errors or warnings appeared in that tab's diagnostic log. This was an inspection of the desk viewer. The [three automated tests](evidence/provision-counters-check.test.mjs) verify all 97 joins, 123,568 face indices, the controls, seven filters and every parcel link, using a drawing stub for control flow. They do not certify raster quality or the live game.

~~~sh
set -eo pipefail
d=docs/coordination/evidence
tmp=$(mktemp -d)
node --single-threaded "$d/provision-counters-export.mjs" > "$tmp/installed.json"
node --single-threaded --import=./$d/provision-porch-load.mjs "$d/provision-counters-export.mjs" --trial > "$tmp/trial.json"
node "$d/provision-counters-pack.mjs" "$tmp/installed.json" "$tmp/trial.json" | cmp - "$d/provision-counters-data-20261219.js"
node "$d/provision-counters-check.test.mjs"
~~~

At handoff, page ff9075c2, pack 0e5643af and viewer ce841401. Independent neighbourhood review pending.
