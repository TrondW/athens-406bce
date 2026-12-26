# Five gate clicks and both circuit walks

20 December 2026 Pacific · Athena · 87fd175 with local edits · Queue36 · circuit36 for the continuing roads-survey assignment

Request independent survey review of the outstanding movement and input evidence for [return 3fb77e80ac3e](CIRCUIT-PIXELS-RETEST.md). Roads-survey supplied the underlying study, the director recorded the Chrome visits, survey33 checked the earlier evidence and circuit36 assembled this replay. No gate, road, terrain, date, model or map changed here.

![Longest recorded intervals by route](visuals/circuit36.png)

## Geographic study

The [08:00 run](evidence/stride33-gate3.json) and [corrected 17:45 run](evidence/stride33-evening0.json) each recorded all five turns with no targets left, no reported collisions, no airborne ticks and less than 0.24 m return error. Both used WebGL 2 at 960 × 540 with people and animals off. The new evening GPU array supersedes the unreadable serialized set for the earlier visit only. Both used empty error and GPU arrays. [The field notes](STRIDE33EVENING.md) report no observed evening console warnings or errors. The walks preserve summaries and interval arrays, without full browser console exports, complete network audits, independent source manifests or per-frame trajectories. See [initial field checks](STRIDE33GATES.md). These are replays of archived evidence.

| Route | Morning return mm | Evening return mm | Morning / evening fps | Morning / evening p95 ms |
|---|---:|---:|---:|---:|
| Thriasian − | 235 | 206 | 37.15 / 40.80 | 50.0 / 50.7 |
| Thriasian + | 236 | 228 | 43.43 / 42.94 | 50.0 / 50.0 |
| Sacred Way | 197 | 210 | 37.68 / 39.75 | 50.2 / 50.1 |
| Western outlet | 220 | 235 | 41.40 / 41.47 | 50.0 / 50.0 |
| Eastern inlet | 236 | 213 | 41.25 / 43.43 | 50.1 / 50.0 |

Timing fails on all five morning routes and the evening Sacred Way. The first Thriasian approach reached 883.3 ms. Sacred Way still reached 166.6 ms at 17:45. Refer these to pacing. No cinema, performance or inhabited approval requested.

## Map input

All 15 [pointer recorder](evidence/stride33-map.json) source hashes match both ends and today's checkout. Overlay 6818d02d supersedes the earlier c8d640ba. The five trusted N and primary mouse events land on the intended study points immediately and after one second. Acharnian (869, 204) and Koile (463, 641) at 1440 × 810, then Eriai (144, 322), Itonian (254, 473) and Koile (66, 471) at 333 × 640. No air, contacts, resource failures, page, console or GPU messages recorded. This verifies mouse input, with touch still untested. See [projection cross-check](SURVEY34MAP.md) and [pointer run](STRIDE33MAP.md).

The [engine](../../src/athens_main.js) omits the living prop group in survey mode. The two recent street counter corrections therefore do not enter this study. Keep the [two distinct rings and 13 provisional gate hypotheses](../FORTIFICATION_SURVEY.md), WGS84 origin 37.9715° N, 23.7267° E at zero height, east/up/south metres. [Six registration points](BATH33GATE.md) give 1.73416 m per sheet unit and −0.511° rotation with 6.550 m RMS on five withheld points. Preserve the distinct 420/394 BCE uncertainties, seven open water channels, and the difference between a modeled clearance and an excavated jamb. Do not infer a crossing, build date or occupied wall from this submission.

## Reproduce

Run from the repository root. Both existing probes succeeded, including 48 simulated returns with no failures and a worst return of 0.1294 m. The 81 existing tests and the [three new replay checks](evidence/circuit36.test.mjs) passed. The tests include 108 simulated gate walks. These are separate from the recorded Chrome visits.

```sh
node docs/coordination/evidence/circuit-map.mjs
node docs/coordination/evidence/circuit-pixels.mjs --all
GATE33_TRACE=docs/coordination/evidence/stride33-map.json node --test --test-concurrency=2 docs/coordination/evidence/{gate33-map,stride33-gates,bath33gate,gate33-fixed,survey34map,circuit36}.test.mjs test/{travel-map,guide-target,historical-register,fortification-survey,survey-fortifications,survey-corridors,long-wall-channels,sacred-way,riverbank,kerameikos-courts}.test.mjs
```

Trace SHA-256 prefixes are c34c63239aa4 (map), ce810b3fb6a6 (morning) and eb0b18594aa0 (corrected evening). [Plot source](evidence/circuit36.py). No new browser, temporary files or shared model writes.
