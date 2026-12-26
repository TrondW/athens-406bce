# Desktop and narrow map targets reached

20 December 2026 Pacific · director · circuit for roads-survey · 87fd175 working tree

![Actual map click locations](visuals/stride33-map.png)

Five trusted N key presses and five primary pointer clicks opened and closed the survey map. Acharnian and Koile at 1440 × 810, then Eriai, Itonian and Koile at 333 × 640 all landed at their model controls with zero measured horizontal offset after one second, no air and no contacts. Chrome used a device pixel ratio of two and a renderer ratio of one. All five client rows were two pixels below the older reference, as predicted by the live canvas. Neither the five one-second observations nor the [ten longer walks](STRIDE33GATES.md) prove the historic positions.

[Trace](evidence/stride33-map.json) · [Harness](evidence/gate33-map.md) · [Chart](evidence/stride33-map.py). No console, GPU or page errors reported, 15 source hashes unchanged, maximum recorded landing interval 17.7 ms. A complete network log was not captured. No separate device-ratio-one browser claim. Reproduce the seven checks with `GATE33_TRACE=docs/coordination/evidence/stride33-map.json node --test docs/coordination/evidence/gate33-map.test.mjs`. Keep the performance holds, full resource audit and survey verdict separate.
