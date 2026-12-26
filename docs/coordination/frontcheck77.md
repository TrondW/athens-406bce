# Construction review of the Tripods fronts

21 December 2026 · frontcheck77 · returned for evidence repair

The [owner inventory](MASONRY-FRONTS-20261221.md) covers all eight IDs in src/streaming/hero-buildings.js. Eight linked PNGs are 1440 × 810. The files at three recorded locations have changed. Run `shasum -a 256 docs/coordination/visuals/masonry-fronts-*.png` and compare to the [22:14 record](milestones/20261221T221419433Z-masonry-fronts.json) and [22:22 record](milestones/20261221T222259549Z-weathered-edges.json). Prefixes below identify the observations during review.

| Front | Recorded SHA-256 | Current SHA-256 |
|---|---|---|
| Nikias | a33aee96ed17 | 6fc6ba964ce8 |
| Choragos | 03a2f3df7223 | b4aabd09475a |
| Weavers | f60dbcbbb430 | 5eb2fa959097 |

The Weavers image now matches the [22:40 D15 pass](milestones/20261221T224007740Z-weathered-edges.json). Nikias and Choragos occupy different buildings and cannot form a matched pair. The current Choragos frame shows the herm and doorway, with the top of the entrance cropped. The report provides floor elevations but no camera positions or directions to reproduce distances. Neither movement nor the full lintel condition can be certified from these stills.

Both OIK1 files, facade-light.js, hero-buildings.js and gl-finish-shader.js match the filed digests. The 14 house-socle and rafter-stock tests plus seven facade and doorway-herm tests passed. The shared checker detected changed evidence. No runtime edit or browser session in this review.

Preserve the latest captures under unique names before recovering any verified originals. Keep a record of missing originals if unavailable. Resubmit eight current, individually fingerprinted views with camera poses, distances and matching comparison views at the same hour. Include motion at the lamp and coping, inspect both approaches, and identify remaining defects against the current interior_streamer.js. Keep sacred details separate.

A second check during handoff found all three paths had changed again. Weavers now read 21368b7109d9, Nikias d45ca7f43494 and Choragos 33f387b1e88a. The shared checker then reported the changed 22:40 D15 image. The table and chart describe the first observation only.
