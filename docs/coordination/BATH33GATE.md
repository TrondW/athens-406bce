# Western gates and wall circuit · independent survey evidence

20 December 2026 Pacific · bath33 · advisory for east and roads-survey · west-gates and circuit

## Position and scale

![Agreement of two projections on the withheld controls](visuals/bath33gate-fit.png)

The [independent reader](evidence/bath33gate.test.mjs) reproduces [Gate 33](GATE33.md) from [the six sheet controls and five checks](../FORTIFICATION_SURVEY.md). It also converts geographic points to three-dimensional WGS84 ellipsoid coordinates at height zero, takes their displacement from 37.9715° N, 23.7267° E and rotates that displacement into east and south. This checks the sensitivity of the project's first-order local projection. The same controls are reused across both calculations.

| Projection | m per sheet unit | Angle in east/south axes | Withheld RMS | Sacred Gate |
|---|---:|---:|---:|---:|
| Project | 1.73416 | −0.511° | 6.550 m | 6.849 m |
| Ellipsoid | 1.73412 | −0.510° | 6.542 m | 6.827 m |

The maximum geographic point movement is 0.0771 m. The walking Dipylon and Sacred Gate differ by 7.214 and 10.505 m from the project localities. The [Z2 hypothesis](../KERAMEIKOS_Z.md) lies about 23 m from the building locality. Plan perimeters remain 6,116.4 m for the survey and 5,149.8 m for the walkable wall. The approximate Theocharaki sheet readings and ToposText points cannot fix individual jambs or street elevations. No correction to the circuit follows.

Independent samples at intervals up to 50 mm along the stream reproduce minimum road verge widths of 5.818 m on the Sacred Reach and 0.978 m with the collector, after subtracting 3.75 m road half-width, 2.5 m channel half-width and 0.9 m allowance. The controller measures its walking centre to the bank. Preserve the [420/394 BCE bounds](GATE-BANK-RECHECK.md) on interpretation, and the [upper Eridanos uncertainty](../ATTIC_WATERS.md). Model immersion is no measure of ancient flood stage.

Run `node --test docs/coordination/evidence/bath33gate.test.mjs` from the root. These observations cover the geometric controls only.

## Controller and live circuit · hold

The [revised Node walker](../../tools/west-gates-walk.mjs) c0f7bbbb2cd5 changes only the carving import and preload. Removing those two additions reproduces SHA-256 prefix 2ce8e61ce700. My independent test sends an unexpected URL and a broken header through the hash-checked block before retrying with valid data. All paths restored fetch. One asset read sufficed for the 6,400-triangle mesh and a second cache lookup. The [new comparison](evidence/gate33-fixed.test.mjs) accounts for this one changed digest in the 30-input manifest. Its two sets of seven CLI records equal the archived routes and the expanded floor probe at logger precision apart from added pivots. The production Node command still omits the neighbourhood from its floor sampler. The separate probe covers that gap. None of these checks exercises rendered street furniture.

![Outward and return frame rates and peak intervals](visuals/bath33gate-circuit.png)

Both the [17:45](evidence/stride33-gate2.json) and [08:00](evidence/stride33-gate3.json) geographic walks reached all five turning targets and returned with zero airborne ticks or logged contacts. The browser threshold is 0.24 m, while the Node runner uses 0.13 m. The recorded live endpoints are 0.170–0.239 m from their starts. These are direct checks of the geographic comparison layer, not the main city circuit.

Each route has one fewer inter-frame gap than ticks. Count the first `turn − 1` gaps as outward and all subsequent gaps as the return. Every round trip averaged above 37 fps. Nine of the ten outgoing legs missed 30 fps. Eight loops exceeded 100 ms, including an 883.3 ms interval ending on morning Thriasian − tick 561, well after its turn at 260. These timings require investigation independent of the successful paths. The walk records alone provide no new pointer arrivals or full resource audit.

The [architecture](evidence/stride33-gate0.json) and [inhabited](evidence/stride33-gate1.json) runs used different hours, 17:45 and 15:15. Both completed the Z2 and submerged inspections without logged contact or airborne ticks. The first interval after the Z2 turn was 150.0 and 249.9 ms respectively. The GPU diagnostic set was serialized as an empty object in gate0–2, which loses its contents. The 08:00 run recorded an empty array. A fresh run with a correctly serialized array is required to establish the missing GPU records.

All 41 post-change checks passed using the command below. Keep the prior pre-change manifest and its hash-bound test with their original revision.

```sh
node --test --test-concurrency=1 test/{travel-map,fortification-survey,sacred-way,riverbank,long-wall-channels,survey-fortifications,survey-corridors,doorway-herm,kerameikos-courts,west-gates-walk}.test.mjs docs/coordination/evidence/gate33-fixed.test.mjs
```

## Matched 15:15 runs · keep the timing return open

![Z2 turn interval comparison](visuals/bath33gate-turn.png)

The [architecture trace](evidence/stride33-match0.json) and [inhabited trace](evidence/stride33-match1.json) include full foot positions, hours, new program identities and GPU error arrays. The [reader](evidence/bath33gate.test.mjs) found both CPU error lists and both GPU arrays empty. No new program was recorded within one tick either side of any of the four pivots. Program identities alone cannot rule out GPU compilation or identify the source of a pause.

| Walk | Overall fps | Peak ms | Intervals over 100 ms | First interval after turn, ms |
|---|---:|---:|---:|---:|
| Architecture Z2 | 17.72 | 116.7 | 8 | 67.2 |
| Inhabited Z2 | 15.31 | 300.0 | 25 | 250.0 |
| Architecture channel | 10.55 | 332.9 | 56 | 84.3 |
| Inhabited channel | 10.85 | 183.3 | 53 | 50.0 |

Every logged foot position was grounded. Each Z2 trace crosses the timber jamb mid-plane twice. After transforming the centre positions to [the house frame](../../src/city/kerameikos-z.js) and interpolating the crossing at local Z −0.99 m, available lateral clearance to the nearer jamb was 0.479–0.482 m after subtracting 0.42 m for the player. This is a section check, not a full swept collision test. Across both submerged traces [modeled stage](../../src/world/eridanos-bed.js) minus feet ranged from 0.780 to 0.814 m, using local terrain core 7a2c4490 and macro c53ed3ac. Keep the channel probe diagnostic only.

All ten reader checks passed. These captures support traversal in the tested model. Preserve both timing holds, separate external console and resource verification, the map-click retest and the unresolved phase and elevation constraints. No independent D09 camera inspection or board pass. Recreate the three figures with [the plot script](evidence/bath33gate-plot.py).
