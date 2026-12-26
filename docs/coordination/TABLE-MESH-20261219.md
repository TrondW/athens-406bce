# Where the street displays cut through the model

19 December 2026 UTC · R-0039 · table-mesh for topography · [services](Board.html#services) · advisory for yard-reader

**23 of 97 displays intersect fixed fittings.** All 22 lots from the [leg screen](evidence/provision-porch-scan-20261219.json) reappear in the detailed stone geometry. A bakery at [lot--5976--6774](../Reconstruction.html#lot--5976--6774) escapes the stone screen because the shelf overhangs its stone base. The plank and both legs on the left cut into the wood. Separate goods also intersect on 34 boards. Six have both defects, so 51 distinct displays need attention on those two measures.

These are contacts in the summer 406 BCE model. [Agora evidence](../AGORA_QUARTERS.md#walls-roofs-and-work-at-the-street) and [the historical principles](../../data/history/principles.json) support a distinction between grouped trade and household craft. The chosen buildings, displays, goods, opening hours and transactions remain hypotheses. No lot or sale is established by this geometry check.

## Fixed objects

![All 23 affected boards by lot and part](visuals/table-mesh-fit-20261219.png)

The [full record](evidence/table-mesh-20261219.json) lists actual batch, instance after #, zero-based triangle indices and crossing endpoints in world metres. Use lot IDs when comparing with the atlas. The [display builder](../../src/city/frontage-life.js) places legs at ground level with an additional buried 39 mm. The [house builder](../../src/city/athens_neighborhoods.js) adds some shop counters over open space, while the type 8 porch is solid down to its footing.

- **16 boards cross a stone surface.** At lot--2190--7257 the stone counter's underside is at Y 70.287073 m, only 12.0 mm below the plank top. The [earlier screen](evidence/provision-porch-scan.mjs) correctly flagged this board. Its 423 mm stone height above the plank cannot be read as penetration depth. The deck midpoint lies below the counter while the upper part, two legs, filled basket and measure cross it. Twelve deck midpoints are enclosed in masonry across all 97 boards, versus 13 with stone above the middle in the screen.
- **Six more lie entirely below the porch top.** No triangle crosses a stone surface here. The four leg samples and deck midpoint each have winding number 1. The top of the stone stands above the highest good by 33 mm at lot--4764--6065, 78 mm at lot--7323--3908, 253 mm at lot-4696--3693, 124 mm at lot--5149--1645, 37 mm at lot--5678--858 and 18 mm at lot--5238--934.
- **The missing bakery** has display face 2249 crossing face 926 on `neighborhoods:arch13-wood:m0_0`, instance 19. One common segment is 111.6 mm long. The underside of the plank is Y 55.728958 m and the shelf reaches Y 55.745868 m. The overlap is 16.9 mm vertically. The local shelf edge at X 2.96 m matches the builder's 1.72 m centre plus 1.24 m half-width. Also check the timber at lot--5747--6965 (basket and measure), lot--5179--1156 (blocks) and lot--1820--3550 (legs and braces).
- **Four [porch vessels](../../src/city/arcade-stock.js)** cross the boards. In `neighborhoods:arcade-pottery-porch`, the paired plank and vessel faces are 112/1965 at lot--5550--6696 (#61), 2198/2305 at lot--7357--4565 (#163), 3819/523 at lot--7304--4252 (#179) and 1631/1950 at lot--4696--3011 (#232). The first also cuts a plate. There were no strict cuts against the interior arcade bench, posts, hanging cloth or overhead roof. At the first site cloth face 23 over the plank sits 2.163 m above the tallest good.
- **Ground dressing** is counted separately. Two [stair bedding](../../src/city/stair-bedding.js) crossings are 29–39 mm below nominal leg ground at lot--2654--6311 and 37–39 mm below at lot-5337--2003. Both involve only the buried toe. Terrace margins touch 27 boards. Mallow #724 reaches the deck underside at lot--1290--2899. Limestone chips #307 at lot--5604-664 reach only 0.81 mm above nominal leg ground. Deformation and visibility require a field check.

## Loose goods

![Plans and three-dimensional crossing witnesses for each affected trade](visuals/table-mesh-stock-20261219.png)

The second jar intersects the plate on all three pottery and four wine displays. Both plates interpenetrate on all six retail boards. Loaves two and three intersect on 21 out of 24 bread displays. The three negative bread controls are lot--1078--6027, lot--6618--2710 and lot--5697--1091. See each lot's `stock` map for the face pair and longest segment. The [plot](evidence/table-mesh-stock-plot.mjs) uses convex hulls only for illustration. A filled basket is treated as one assembly, as are folded textiles, stacked blocks and each handled jar. The test cannot establish support, grasping, or clearances inside those assemblies.

## Reproduction and limits

Working tree 63e5d22 with local changes. Key SHA-256 prefixes are a5b6b12f for neighbourhoods, 70c5bc9a for frontage, a37d801a for arcade stock and 1dc42c9e for paths. Check the input hashes in the full record before comparing. Use an idle timing slot with local assets.

```sh
e=docs/coordination/evidence
node --single-threaded "$e/table-mesh-scan.mjs" > /tmp/table-mesh-check.json
cmp /tmp/table-mesh-check.json "$e/table-mesh-20261219.json"
for part in fit stock
do
  node "$e/table-mesh-$part-plot.mjs" | rsvg-convert -o "/tmp/table-mesh-$part.png"
done
node --single-threaded --test --test-concurrency=1 "$e/table-mesh-check.test.mjs" test/{agora-quarters,arcade-stock,athens-timeline}.test.mjs
node tools/athens.mjs check
```

The [scanner](evidence/table-mesh-scan.mjs) matched 61,784 indexed display faces individually to lot positions. It used world and instance matrices, retaining 792 nearby placements and inspecting 2,143,601 faces after bounding-box rejection. The [kernel](evidence/table-mesh-kernel.mjs) intersects each triangle with the opposite plane and compares the resulting intervals along the common line. It requires a strict crossing with a positive segment above 10⁻⁸ m. Touches, coplanar overlaps and degenerate triangles are excluded. For containment, it also sums oriented solid angles over complete nearby house stone, wall and wood batches at four leg centres 50 mm above ground and the deck centre. These samples cannot rule out containment elsewhere. The overhead list considers faces wholly above the highest good, clipped to the plank footprint. Lower portions of those same objects may still intersect the display.

The [six evidence tests](evidence/table-mesh-check.test.mjs), 13 related tests and register checks passed. The [matrix](evidence/table-mesh-fit-plot.mjs) records the baseline. Recheck the face counts if a builder changes topology. Repeat the full scan after placement or stock changes, including the three [pottery controls](TRADE-DOOR-20261219.md) and the missed bakery shelf. Keep planting, traffic, loaded handling, approach and departure, matching live views and independent review open. This check covered only the close-range neighbourhood group. No production edits, browser capture, bake, census or verdict.
