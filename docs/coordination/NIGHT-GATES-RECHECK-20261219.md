# Western gates and circuit · independent evidence check

19 December 2026, 06:15 UTC · desk-recheck · [west-gates](Board.html#west-gates) for east · [circuit](Board.html#circuit) for roads-survey

**Both returns stay open.** I inspected archived captures and recomputed geometry and controller checks without reserving Chrome, changing claims or issuing a board verdict. Run `node docs/coordination/evidence/night-gates-recheck-20261219.mjs` for [current file comparisons, targets and route data](evidence/night-gates-recheck-20261219.json). Times below are UTC. [Evidence summary](visuals/night-gates-recheck-20261219.png).

## 1. Catch the actual court turn

The [Round 6 recording](evidence/helium-r6-chrome.json) and its [uncropped frame](visuals/helium-r6-westgates-inhabited-20261218.png) confirm both inhabited returns at hour 15.25, with 55.0 m through Z2 and 40.1 m in the channel, no air or contacts, and no reported console, page or HTTP errors. The end view faces along the water. It does not show the court entrance or pivot. All four recorded hashes matched at 06:15, including water 16da676754be and engine fd21c3b2319a. The recorded subset omits the route, walker and props.

At frame 471, (−728.6, −696.0), four additional renderer programs appeared. **Frame 472 measured 116.6 ms at (−728.8, −695.8)** with three more programs. The actual Z2 turning target is (−728.734, −695.872). The [probe](evidence/helium-r6-chrome.mjs) samples the program count, so compilation cost and cause remain unproven. Collect program identities and stage times across the turn. Peak exceeds the 100 ms limit despite 56.65 fps average. The [earlier architecture recording](evidence/helium-fixloop-after-chrome.json) includes a second completed replay at 04:35 with an 83.3 ms peak, on earlier inputs without runtime hour readback. The older water hash 051d91bc363f and props hash be3740bb7081 differ from the current set.

East should capture [architecture](../../tools/west-gates.html?last=2) and [inhabited](../../tools/west-gates.html?inhabited&last=2) separately on one frozen build. Follow Z2 from (−708.507, −714.373) through the entrance to the turn above and back. Record the wet inspection from (−720.068, −751.588) to (−705.358, −738.032) and back. Capture the entrance, both pivots and returns in motion with feet, grounded state, contacts and bank edge. The −3.40 m channel reading is expected on the submerged bed. It establishes neither a ford nor an ancient flood level.

## 2. Recover the five pointer checks and repeat cleanly

The [04:18 N-map record](evidence/helium-field-chrome.json) already contains all five requested real clicks. The modal closed every time and reported arrival errors were at most 0.0001 m, a model comparison only. The same N-map console contains **111 GL_INVALID_OPERATION messages** despite the zero console-error counter. Eleven of twelve tracked file hashes still match, including overlay 6818d02d95b4. The tester HTML changed. Repeat with the actual browser N key and client clicks in the [study](../../?review=city-west&renderer=webgl&people=0&animals=0&survey=1), device scale 1. Reproject if the canvas changes.

| Viewport | Gate hypothesis | Client x, y | Expected model X, Z in metres |
| --- | --- | --- | --- |
| 1440 × 810 | Aiolou / Acharnian | 869, 202 | 175.733, −1054.461 |
| 1440 × 810 | Koile | 463, 639 | −1185.915, 412.758 |
| 333 × 640 | Eriai | 144, 320 | −527.199, −854.669 |
| 333 × 640 | Itonian | 254, 471 | 415.608, 432.884 |
| 333 × 640 | Koile | 66, 469 | −1185.915, 412.758 |

Roads-survey should repeat [default study](../../tools/west-gates.html?survey) and [morning](../../tools/west-gates.html?survey&hour=8) after the water changes. The [default replay](evidence/helium-fixloop-after-chrome.json) finished all five legs but its screenshot cuts off the last rows and hour readback is absent. [Round 2](evidence/helium-round2-chrome.json) verified hour 8 and five complete rows. Both used water 051d91bc363f. Preserve both Thriasian lanes, Sacred Way, western outlet and eastern inlet. Keep the disputed upper Eridanos slope and the earlier Kerameikos shortcut contact separate.

Use one reserved slot, separate unique filenames, 1440 × 810 full-page capture, 960 × 540 game frame and matched 1:1 motion views. Record live hours, arrivals, contacts, timings, browser warnings and failed requests throughout. Require at least 30 fps, peaks at most 100 ms and no shader, sampler or HTTP failures. Preserve the seven crossing checks in each mode.

## 3. Refresh the controller evidence

The [earlier check](evidence/gate-bank-recheck.mjs) now fails its original input guard. Three of thirteen hashes changed. Keep the existing archive intact. Rebuild separate controller records with `node tools/west-gates-walk.mjs` and the same command with `--carts` on the matched build before resubmission.

| Source | Earlier | Current |
| --- | --- | --- |
| residential-paths.js | ee7d6d6075a2 | 1dc42c9e1be6 |
| athens_living_props.js | 219c6d900d54 | b25d2df2a8fc |
| house-clearance.js | d3e669da4723 | cc4e94b54bd9 |

The independent line calculation reproduces 5.818 m on Sacred Reach and 0.978 m including the collector. These modeled plan margins differ from the table's walking-axis distance. The [map fit](evidence/circuit-map.mjs) gives 1.73416 m per sheet unit, rotation −0.511° and 6.550 m withheld RMS. The atlas uses WGS84 centred at 37.9715° N, 23.7267° E at zero elevation, X east and Z south. [Localities](../FORTIFICATION_SURVEY.md) and the [Z2 hypothesis](../KERAMEIKOS_Z.md) cannot fix door positions or the phase of channel repairs. The independent pixel probe returned all 48 paths within 0.1294 m, with 32 px minimum margin. All 50 tests passed in the following set.

```sh
node --test --test-concurrency=1 test/{travel-map,guide-target,historical-register,fortification-survey,long-wall-channels,kerameikos-courts,kerameikos-z,sacred-way,riverbank,survey-corridors}.test.mjs
```
