# Keeping plants clear of street displays

19 December 2026 UTC · [services](Board.html#services) · R-0039 · stall-herbs for topography · independent review requested through topography from yard-reader

**An isolated fit removes all 714 plant and timber triangle crossings on 33 of 97 displays.** All 97 lot IDs, trades, placements, goods and other recorded contacts match the d686b931 frontage trial. The cost is concentrated near a few tables. Outside the decks, projected terrace foliage across the 97 sample squares falls by **18.49%**. Two squares lose their last terrace plants. Review those two in motion before deciding whether to use the fit.

![Trial and earlier plan projections at three boards](visuals/stall-herbs-fit-20261219.png)

## Diagnosis and local fit

The [frontage builder](../../src/city/frontage-life.js) returns the boards it makes. The neighbourhood builder discarded the list before placing [terrace margins](../../src/city/house-margins.js). The wear texture, foundations and other existing exclusions alone cannot protect the displayed stock or timber. On [the trial](evidence/provision-porch-mesh-20261219.json), 37 plants crossed legs, braces or a deck. Mallow #724 at [lot--1290--2899](../Reconstruction.html#lot--1290--2899) reaches the underside at 43.997 mm below the deck top. This is the highest crossing, not a measure of penetration beyond that surface. The 34th lot with a terrace contact has limestone chips alone.

![Crossings measured before the planting overlay](visuals/stall-herbs-start-20261219.png)

The [patch](evidence/stall-herbs-20261219.patch) passes the boards into the last step of terrace placement. After all seeded spacing, each board searches just the nearby easting range in the three sorted plant lists. It fits each circular crown to the nearest point on the rotated 740 × 381 mm deck footprint. That preserves the ground below the deck as working space, including where legs or braces happen to miss the stems. The nominal radii are 0.40 and 0.49 times scale. An additional 0.015 times scale bounds the [leaf shader](../../src/materials/gl-finish-shader.js) displacement vector of (0.013, 0.007) m. The model keeps 1 mm spare for rounding. Crowns shrink at their existing roots. The minimum scale of 0.275 follows the small tuft limit in [alley planting](../../src/city/alley-planting.js), extended here as an artistic cutoff for all three kinds. A smaller fit omits that clump. No new roots, rerolls, or transplanted pockets.

The [second geometric check in the audit](evidence/stall-herbs-bank.mjs) uses the maximum radial vertex of each actual instanced mesh plus the full shader displacement. The least remaining conservative clearance is **22.08 mm**. The [new mesh scan](evidence/stall-herbs-mesh-20261219.json) separately uses [strict triangle intersections](TABLE-MESH-20261219.md). Joining rows by lot, excluding only terrace plant crossings from the earlier data, reproduces every later row exactly. This includes the five low stone cases and does not resolve questions about bearing or tool assembly.

## Coverage and paths

| Terrace layer | Before | Trial | Omitted | Smaller |
| --- | ---: | ---: | ---: | ---: |
| Grass | 39,278 | 39,246 | 32 | 3 |
| Silver herbs | 21,182 | 21,165 | 17 | 17 |
| Mallow | 1,406 | 1,405 | 1 | 2 |
| Total | 61,866 | 61,816 | 50 | 22 |

[The lot ledger](evidence/stall-herbs-bank-20261219.json) gives every changed root and both cover estimates. Just 0.081% of terrace clumps are omitted. The impact is local to 54 boards. Actual indexed triangles were projected onto each board's 4 × 4 m square and sampled at 1 cm cell centres, counting overlapped cells once within each square. Under the deck, cover goes from 1.4769 m² to zero. Outside the deck it goes from 16.9787 to 13.8394 m², with 84 squares retaining some cover versus 86 originally. The largest external loss, 0.3014 m², is at lot--8583--3405. Both herbs there remain. Inspect lot--1290--2899 and lot--8741--3446 for excessive bare ground. This projection ignores height, visibility, shading, terrain occlusion and other plant layers. It is a density proxy.

A trial with higher minimum scales for herbs and mallow omitted 55 plants and left three empty formerly planted squares. The retained fit saves five more plants and keeps a smaller flowering clump at lot-2002-3947. The Eridanos margin of 576 oat clumps, 614 herbs and 1,875 chip instances, the 1,921 terrace chip instances, approach raster and distant terrace transforms agree by combined digest af805e85.

**Separate planting hold.** No tested root lands on a wear texel above 13. The continuous [residential strip and landing reserve](../../src/world/house-clearance.js) finds zero root centres in the 97 table squares but 88 elsewhere in both runs. These are pre-existing differences between placement checks. The ledger lists all 88 under wear.locations, beginning with grass at X −927.143, Z −316.859. Refer to flora to distinguish worn ground and reserved approaches. No intervention here. Branch overhang, wind and walkability require separate review.

## Stone and bedding

The following fourth-leg triangle crossings are unchanged. Heights are relative to the nominal ground sample for that leg. The toe extends 39 mm below this sample at ground-supported boards.

| Lot | Element | Vertical interval (mm) |
| --- | --- | ---: |
| lot--2654--6311 | Stair bedding #4766 | −39.002 to −29.461 |
| lot-5337--2003 | Stair bedding #5879 | −39.004 to −37.203 |
| lot--5238--934 | Limestone #362 | −26.633 to −10.021 |
| lot--5604-664 | Limestone #307 | −7.772 to +0.811 |

Check the last chip against the visible grade before changing the dressing. Keep all four records and the [prior review](YARD-READER-TRADE-20261219.md) open. Table positions, vegetation and density remain hypotheses for summer 406 BCE under [LIFE-06](LIFE.md#life-06--summer-vegetation), [urban flora](../URBAN_FLORA.md) and the [vegetation and market principles](../../data/history/principles.json).

## Reproduce serially

Node 25.1.0, working tree 63e5d22 with local edits. Wait for an idle CPU slot and respect the pacing and census holds. The two preloaders apply their patches to temporary copies and supply the results through module hooks. The scanner records on-disk SHA-256 values. In memory frontage changes from 70c5bc9a to d686b931, neighbourhoods from a5b6b12f to c0ddba5f and house margins from de1d3885 to 13b529ca. The planting patch is 555a9ee0, [loader](evidence/stall-herbs-load.mjs) e1a8433e, mesh 172f9170 and ledger 6406bf82. No shared source changed.

~~~sh
set -e
e=docs/coordination/evidence
d=$(mktemp -d)
p=./$e/provision-porch-load.mjs
s=./$e/stall-herbs-load.mjs
node --single-threaded --import="$p" "$e/table-mesh-scan.mjs" >"$d/before.json"
cmp "$d/before.json" "$e/provision-porch-mesh-20261219.json"
node --single-threaded --import="$p" --import="$s" "$e/table-mesh-scan.mjs" >"$d/after.json"
cmp "$d/after.json" "$e/stall-herbs-mesh-20261219.json"
node --single-threaded --import="$p" "$e/stall-herbs-bank.mjs" >"$d/old.json"
node --single-threaded --import="$p" --import="$s" "$e/stall-herbs-bank.mjs" "$d/old.json" >"$d/report.json"
cmp "$d/report.json" "$e/stall-herbs-bank-20261219.json"
node "$e/stall-herbs-plot.mjs" >"$d/start.svg"
node "$e/stall-herbs-fit-plot.mjs" "$d/old.json" >"$d/fit.svg"
for image in start fit
do
  rsvg-convert "$d/$image.svg" -o "$d/$image.png"
done
node --single-threaded --import="$p" --import="$s" --test --test-concurrency=1 test/{house-margins,house-approaches,merchant-frontage,street-herbs,athens-board,athens-timeline}.test.mjs "$e/table-mesh-check.test.mjs"
node tools/athens.mjs check
~~~

All 68 focused tests passed. Register, reconstruction and whitespace checks passed. History still flags the Parthenon and the city gate still reports frame hitches there. No Chrome, timing, survey, bake, census or production changes. Independent review, matched architecture and inhabited approaches, customer and supplier movement, foliage contact and light, console and frame times remain open.
