# Port57 quay comparison · 21 December 2026 UTC

Flora continuation, delegated to water57. [Protocol and discarded reference](water57-reference.md). Compare the [revised seawall](evidence/water57-tide.sha256) to the [installed cap reduction](evidence/water57-caps.sha256). Both working trees were based on fdf52d3. The reported hashes of port-model.js were 5fd0eecbf3b8 and 52f5d6436067 respectively. Each matched the server at readiness and completion in both modes and the source on disk after recording. The [comparison](evidence/water57-check.jsonl) identifies no other changed recorder input. In each offsets array the last three entries are the start, first rest and second rest differences in millimetres.

| Native turn view | Before | Installed | First rest difference |
| --- | --- | --- | ---: |
| Quiet central | [View](visuals/water57-tide-v0-exchange.jpg) | [View](visuals/water57-caps-v0-exchange.jpg) | 54.86 mm |
| Quiet southern | [View](visuals/water57-tide-v0-southern.jpg) | [View](visuals/water57-caps-v0-southern.jpg) | 15.19 mm |
| Inhabited central | [View](visuals/water57-tide-v1-exchange.jpg) | [View](visuals/water57-caps-v1-exchange.jpg) | 0.30 mm |
| Inhabited southern | [View](visuals/water57-tide-v1-southern.jpg) | [View](visuals/water57-caps-v1-southern.jpg) | 2.23 mm |

At 1:1 compare the 490 × 245 region beginning at (165, 435). The tied bundle on the timber load keeps its flat end, and the flared stone and waisted bollard behind it retain closed tops. No new exposed interior, triangular break or diagonal colour seam visible there. The dark strap edge above the bundle appears in both. Live movement also showed the line of cargo and casks remained clear of the walking lane. Ship motion, lighting and small rest offsets preclude pixel equivalence. These views cannot certify hidden undersides or remote harbour features.

[Before logs](evidence/water57-tide.jsonl) and [installed logs](evidence/water57-caps.jsonl) cover 16 legs, 6,545 moving frames, 32 GPU checks, no reported errors, contact tags, blocked targets, hidden frames or loss of footing. M4 Max Chrome at 1692 × 1225, same 8,931 tree records. The highest settled return gap was 0.187 m. Adaptive scale ranged from two thirds to full. Quiet p95 changed from 50 to 33.4 ms and inhabited from 49.9 to 50 ms. The installed peak was 117.6 ms. No performance verdict. The missing longer walks and other issues in [water40](water40.md) remain open.

Recheck with `node docs/coordination/evidence/water57-check.mjs out/water57-tide out/water57-caps` on Athena. All 12 tests passed with `node --test --test-concurrency=1 test/attic-coast.test.mjs test/port-approach.test.mjs docs/coordination/evidence/water36.test.mjs`. All three tab closures, server exits and temporary directory removals were verified. Raw local archives retained. Independent review required.
