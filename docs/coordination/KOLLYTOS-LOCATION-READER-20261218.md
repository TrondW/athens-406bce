# Independent Kollytos precinct location review

18 December 2026 UTC · datum-audit-reader · survey charter · R-0039. No prior authorship, source edits or replacement of original proofs. The five native location rows are reviewed separately from phase, plan, geometry and movement.

**Return hills-kollytos-main/locate. Pass four narrowly limited location stages:** conduit as earlier buried search corridor, triangle and small precinct as relative fitted model envelopes, Amyneion as study-only pin. None of these verifies an ancient surveyed building corner or water invert.

![Independent modeled road and local shrine coordinate comparisons](visuals/kollytos-location-reader-20261218.png)

## Source and datum

I inspected [Kreuz 2023, pp. 38–42, fig. 3 and discussion of figs. 4–9](https://www.degruyterbrill.com/document/doi/10.1515/9783111248097-003/pdf?licenseType=open-access#page=5). His comparative map includes several phases; it supports the narrow valley road and three separate sacred sites, not one contemporary excavated streetscape. The road was earthen/gravel, up to about 4 m broad, with smaller hillside footways; a reported ~5% grade is not a modern DEM constraint. The later hall was 19 by 11 m and superseded the older sanctuary. The older enclosure's disputed attribution remains open. The smaller sacred plot stood opposite it, with an Archaic 2 by 2.5 m structure, round altar and early Classical boundary stones. The later lesche is excluded. The Amyneion has early activity, abundant later material and a Roman porch not suitable for 406. The direct Dörpfeld PDF produced an anti-bot page in this session; rely on Kreuz's reproduced comparative plan and synthesis, not a claimed new original-photogrammetric fit. [Körte's Amyneion report](https://philipharland.com/greco-roman-associations/wp-content/uploads/Koerte-1896-Amyneion-excavation-MDAIA.pdf) and [ToposText Amyneion](https://topostext.org/place/380237SAmy) give additional source leads, not surveyed corner benchmarks.

[ToposText Iobacchoi](https://topostext.org/place/380237SIob) places the multi-period locality at 37.971500 N, 23.721300 E; [Amyneion](https://topostext.org/place/380237SAmy) at 37.971340 N, 23.721580 E. Independent WGS84 projection to local metres, east X and south Z, gives (−474.479, 0) and (−449.876,17.759). Recomputed the local road-based similarity from the recorded raster readings (19/131 = 0.145038 m/pixel, clockwise road axis angle 43.9584° from X toward Z), with independent projected Amyneion offset 12.32265 m. It is one local scale estimate and one holdout, not two measured ancient benchmarks, and not a new full raster digitization. The earlier regional fit has 13.42 m fitted RMS and 37.28 m held-out RMS; these are not warranties on the precise shapes. All local sample points remain in the modeled wall circuit, ≥382.73 m from the wall and ≥524.98 m from the modeled named river axes.

## Main carriageway: return

Six scene vertices match the native row exactly; 3.8 m model width. The Iobacchoi pin lies 5.632 m toward Areopagus and Amyneion 10.899 m from the path, verifying local relations. But the identical first five vertices in roads-f041 diverge at the final vertex: walking (−353,98), research (−390,135). This is 52.326 m endpoint-to-endpoint and 47.748 m to the nearest walking segment, both outside the 22 m working search. The [earlier independent road review](KOILE-LOCATE.md) already explicitly preserves this discrepancy and does not certify the far junction even within the road's wider 42 m corridor. Unlike that road row, the hills row has no qualifier on its last point and describes one through connection with a narrower fitted uncertainty. Refine the 22 m claim to the local trench alone and log the unresolved fork/alternative, or split the two interpretations and their extents. Do not import a research path into the walking mesh or move the precincts to force a fit. Modern sampled walking grades are −3.54%, −1.03%, +7.09%, +19.31%, +9.43% southbound; Ancient grade and final movement remain open.

## Conduit: pass study corridor only

All three vertices coincide with the locally shared road stretch; none uses the disputed far junction. Kreuz p. 40 identifies the prior Archaic supply under a later network. Exact early trunk course, branching network and invert are not given. The native area row specifies 40 m and no invert, and has no build file or scene group. The location pass recognizes only a search along this trench, not a constructed waterway or visible 4th-century pipes; verify date/features separately from this stage.

## Triangular enclosure and small shrine: pass relative fit only

The actual modeled triangular corners reproduce the survey envelope to ≤0.049 m (rounding); perpendicular offsets from the road toward Areopagus 3.0, 18.6, 3.0 m. The small enclosure corners reproduce to ≤0.047 m, opposite on the Pnyx side at 3.1–10.0 m from the centreline. These are authored model relationships, not survey accuracy. Both remain distinct and separated by 3.8 m road. The modeled naiskoi dimensions 3.88×3.90 and 2×2.5 m, with local approach lines, are inspected here only as locations—not independent component or masonry acceptance. The 20 m declared searches and phase caveats are consistent with the limited level of local fitting; old hall pin and published hall length assist the frame only, not 406 hall geometry. No Roman association hall, named deity, or 4th-century lesche is granted acceptance; the earlier plan, access and ritual fixtures require independent plan/build review.

## Amyneion: pass broad study point only

The row point is 0.047 m from the gazetteer projection (rounding), 10.854 m east of the model street and south of the larger precinct. The fit's independent control misses by 12.32 m. This confirms a 20 m search in the precinct's relative vicinity, not an exact enclosure. No build file or live site ID. Retain the uncertainty of the 406 attribution, exact shape, interior and omitted Roman entrance.

## Reproduce

[Measurement script](evidence/kollytos-location-reader-20261218.mjs), [JSON receipt](evidence/kollytos-location-reader-20261218.json) with ten input hashes, [plot script](evidence/kollytos-location-reader-plot-20261218.py). The original plotted evidence is generated from current coordinates, not a game screenshot or copyrighted original plan.

```sh
node docs/coordination/evidence/kollytos-location-reader-20261218.mjs > /tmp/kollytos-reader-repro.json
cmp docs/coordination/evidence/kollytos-location-reader-20261218.json /tmp/kollytos-reader-repro.json
node --test --test-concurrency=1 test/hill-sites.test.mjs test/southern-roads.test.mjs test/reconstruction.test.mjs test/household-life.test.mjs
node tools/athens.mjs check
node tools/reconstruct.mjs check
```

Receipt reproduced byte-identically; all 24 focused tests passed, no skips/failures. Shared board and reconstruction checks passed. Scoped whitespace check passed. Plot inspected at full size. No ancient vertical or LiDAR determination and no browser/walking approval. All native ownership retained.
