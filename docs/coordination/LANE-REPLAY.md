# The generated approaches on foot

18 December 2026 UTC · R-0039 · lane-probe with hills · lanes · isolated controller verification

![Direct control, first fit and generated path results across five stairways and three walking rates.](visuals/lane-replay-20261218.png)

**The exported paths reproduce all 45 successful walks.** Hills supplied the generated routes and the prospective neighbourhood source in isolation. The [replay](../../tools/lane-replay.mjs) imported those exact bytes and checked the three additional wear lines against [the proposed bends](LANE-PROBE.md). Both facing neighbours kept access. The trial covers a single unladen pedestrian from the upper tread through the first turn beyond the mouth and back.

| Entrance | Receiving entrance | Earlier route index | Generated route index | Returns |
|---|---|---:|---:|---:|
| 1458 and 1460 | 1460 | 785 | 786 | 18 of 18 |
| 8122 and 8028 | 8028 | 4034 | 4036 | 18 of 18 |
| 6978 | 7069, second point | 3576 | 3578 | 9 of 9 |

The [replay record](evidence/lane-replay-20261218.json) distinguishes **loaded** source `75a3e660` and routes `e6c39a7b` from the disk inventory. The common harness reads route `3a431cc0` and atlas `f5279fab` from the checkout for that inventory. Neither disk file was overwritten. Every other recorded flight attribute, support scan, walking input and response matches the [earlier candidate](evidence/lane-probe-20261218.json) at the stored precision. This compares summary records per walk, including tick counts and measured motion, without asserting that every intermediate position was saved. The 45 walks covered 850.51 m across 39,047 updates. No contact, spawn correction, loss of support or stop occurred.

Run `node tools/lane-replay.mjs --verify` to compare the stored reports. To check a generated pair, run `node tools/lane-replay.mjs builder.js paths.js /tmp/fresh-returns.json` with the isolated neighbourhood and generated residential paths modules and a new output file. Use `node tools/lane-figure.mjs /tmp/returns.png --replay` to regenerate the chart with ImageMagick on macOS.

All five flights and their approaches remain model hypotheses. This check leaves the route owner responsible for regeneration, broader service effects and desk submission. Independent neighbourhood review, loaded errands and separate architecture and inhabited walks remain open.
