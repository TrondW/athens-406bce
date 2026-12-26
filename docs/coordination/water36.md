# Water and port retest preparation · 20 December 2026 Pacific

Flora continuation for [WATER-RETEST](WATER-RETEST.md) at 87fd175 plus [working inputs](evidence/water36.sha256). Keep the return open for moving Chrome observations and independent survey review. No new scene, public crossing or historical finding. The [hydrology report](../HYDROLOGY.md) retains the uncertain Eleonas phase and the distinction between river locality and channel.

## City controller results

[24 directional legs](evidence/water36-preflight.jsonl) completed in 67,567 frames with 8,931 trunks, cart collisions enabled, zero hits, misses or airborne frames and maximum step 19.54 mm. These are independent legs with the earlier [walker](evidence/water-port-walk.mjs) and its city floor, without residents, visual checks or a study-mode replay. The two gate-to-quay lines alone took 57,150 frames. The covered channel requires a bank view. [Offset tests](evidence/water36-offsets.jsonl) at the exact axis stopped with terrace-ledge on both approaches to both ends, with first outward stops near (−315.27, −538.76) and (−416.66, −550.23). That tag cannot identify visible masonry. At the west end 8 m south a market stall also stopped both directions. At 5 m south both termini cleared with a turn to face the covered line. Inspect actual visibility and seepage live.

Run `node docs/coordination/evidence/water36-preflight.mjs --offsets` for all rows including the first 25 from the standard run. All 36 tests across the eight suites from HYDROLOGY passed with concurrency 2. Both local [runner tests](evidence/water36.test.mjs) passed, including server shutdown, temporary directory deletion and a simulated forced stop followed by successful travel. No Chrome launched here.

## Field protocol

From the repository root, with the single foreground capture slot reserved, run

```sh
node docs/coordination/evidence/water36.mjs --serve --out=out/water36-live
```

Open the first printed URL. The [runner](evidence/water36.mjs) advances from quiet city to inhabited city to empty study. It enables the optional path in both city modes. The study ends separately at (−2770, 4170) and visits the unsurfaced landing vicinity independently. Keep the surface endpoint and gravel crossing at Eleonas separate. Inspect the dry and wet slots, both covered mouths, both Agrai banks, both Piraeus avenues through the quays, Zea edge and beach turn. Watch bank gaps, traffic, trees, bollards, seepage and foot support in motion. Report rendered symptoms and coordinates against each mode.

The [routes](evidence/water36-routes.mjs) use separate spawns between stations. Each return uses the same walker, retracing reached controls after a blockage. Each leg saves independently. The start file records source hashes, revision, renderer, viewport, population and the ordered trunk count and digest. Frame fields are elapsed ms, X, Z, feet Y, grounded, contact tag and count, scale, hidden and yaw. Check blocked targets, actual return gap, hidden pages, warnings, GPU and resource errors before making any claim. Stop the server with Ctrl-C after closing the dedicated tab. Keep the requested evidence archive and remove any abandoned captures.

| Selection | Nominal movement across three modes |
|---|---:|
| All lines | 56 min 35 s |
| --missing | 56 min 13 s |
| --missing --short | 10 min 54 s |
| --only=asty,middle | 47 min 39 s |

These are rounded estimates at 3.45 m/s before loading, water drag, turns and capture pauses. Omit --serve to list distances. --modes=2 selects study alone. --only=eleonas,gravel selects specific routes. Use a fresh output path on each retry. --short samples gates and quays separately and cannot demonstrate the connecting walk. --missing omits just the two city wet probes using the [archived mixed-population comparison](west36.md), with the stated revision and performance limits. Repeat the full set if the prior evidence is inapplicable. This preparation makes no live, performance or acceptance claim.
