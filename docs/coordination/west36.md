# Western gate and Z2 movement resubmission

20 December 2026 Pacific · east continuation by /root/east on Athena · working tree over 87fd175 · west-gates · independent survey requested

![Four complete western returns](visuals/west36.png)

The [bank return](GATE-BANK-RECHECK.md) asked for the complete court and wet aperture checks in separate populations. The director recorded [matched walks](STRIDE33GATES.md) at 15:15 in foreground Chrome with WebGL 2 at 960 × 540. I replayed every sampled position against the current route controls and measured the bank margin from the stream axis less 3.40 m. The same 240 mm reach test reproduces every waypoint and turn, including both sides of the court entrance. The geometry of the [entry](../KERAMEIKOS_Z.md) is interpreted. A bed inspection cannot prove a ford.

| Mode and record | Turn / ticks | Walked m | Closest bank margin m | Return mm | Peak ms |
|---|---:|---:|---:|---:|---:|
| [Quiet court](evidence/stride33-match0.json) | 176 / 293 | 55.438 | 15.370 | 2.77 | 116.7 |
| Quiet channel | 62 / 159 | 40.420 | −3.400 | 204.24 | 332.9 |
| [Populated court](evidence/stride33-match1.json) | 162 / 262 | 55.283 | 15.373 | 16.45 | 300.0 |
| Populated channel | 59 / 146 | 40.250 | −3.400 | 149.04 | 183.3 |

All 860 samples grounded, no contact tags or unfinished targets. Page and GPU error arrays empty. Earlier spot checks found no console errors. No complete network or console audit. All four exceed the peak limit and average below 30 fps. Withhold performance, lighting and scene approval. No fresh Chrome capture or production change here.

## Current layout

After the [Aqueduct](ridge20-live.md) and [foot pass](pass20-live.md) moves, the stall file changed from c5359a43 to be98e73a. The nearest original or replacement station centre is 698.467 m from the matched Chrome polylines and 397.879 m from the seven expanded route axes. These distances address direct placement only. The Chrome evidence predates those two edits. Fresh controller runs on the installed layout reproduce the seven route records in each variant exactly at logged precision, apart from launch time. They include the herm preload c0f7bbbb and separately the expanded stair and terrace floor. Each run covers 953.5151 m, no airborne ticks or contacts, with a 0.42 m radius and a maximum return gap of 129.9 mm. People are off in Node.

[Standard walker](evidence/west36-walk.jsonl) · [Six carts](evidence/west36-carts.jsonl) · [Full floors](evidence/west36-floor-walk.jsonl) · [Full floors with carts](evidence/west36-floor-carts.jsonl) · [45 pinned inputs and outputs](evidence/west36.sha256)

## Registration limits

The [bath33 fit](BATH33GATE.md) and [survey33 check](SURVEY34MAP.md) use WGS84 at 37.9715° N, 23.7267° E, zero height, east/up/south metres. Six controls give 1.73416 m per sheet unit and −0.511°. Five withheld checks give 6.550 m RMS. Walking positions differ from locality controls by 7.214 m at Dipylon, 10.505 m at Sacred Gate and about 23.02 m at Z2. The stream is north of the road. The 5.818 m reach verge and 0.978 m collector minimum use both half-widths and the masonry allowance. They differ from the walker margins. At the curtain the openings are 17.75 m apart. The model stage of 47.084 m over a bed at 46.285 m gives no historical flood line. Keep the 420 BCE repairs and 394 BCE plan distinct, and leave 406 canalization, the lateral channel, crossing and measured Z2 plan unresolved.

## Reproduction

Run from the checkout root. The [reader](evidence/west36.mjs) verifies the saved records. The [plot](evidence/west36.py) uses the original matched traces. The last command passed all 76 checks.

```sh
node tools/west-gates-walk.mjs
node tools/west-gates-walk.mjs --carts
node docs/coordination/evidence/gate33-floor.mjs
node docs/coordination/evidence/gate33-floor.mjs --carts
node docs/coordination/evidence/west36.mjs
node --test --test-concurrency=1 docs/coordination/evidence/{stride33-gates,bath33gate,gate33-fixed,survey34map}.test.mjs test/{west-gates-walk,fortification-survey,survey-fortifications,survey-corridors,long-wall-channels,sacred-way,riverbank,kerameikos-courts,kerameikos-z,southern-roads}.test.mjs
```
