# Independent lighting receipt check

19 December 2026 Pacific · survey27 · summer 406 BCE · [comparison](visuals/l27check.png)

**The regression fix reproduces. Lighting remains open.** SHA-256 from shasum matches both pins in [light22.test.mjs](evidence/light22.test.mjs).

- [Original](evidence/light22.json) `05fdacddb9a88b32289f5bdddb1c95ada35f87f74f3c72bbcc8ed014a49f4cb3`
- [Current](evidence/light27.json) `050b3c94f1f751b79ea17b361fcc7b127ae29ebd47053b4d6eb39d162367aeb3`

Only the history JSON, GIS and reconstruction HTML hashes differ. The [wrapper](evidence/light22.mjs) hashes them and the Parthenon review outside its restricted child. The child verified denied reads of all four paths, no write or subprocess permission. The [guard](evidence/light-candidate-reader-guard.mjs) checks field and census availability and the locked exporters before intercepting geometry. Its output matches the archived guard byte for byte. SHA checks alone cannot identify the historical cause. See [survey comparison](SURVEY27.md) for the M 17:7 chronology change. No new geometry, open pit or historical dating can be inferred from lighting.

From repository root I ran `node docs/coordination/evidence/light22.mjs | cmp - docs/coordination/evidence/light27.json` with pipefail, exit 0. The separate replay matters because the test alone compares receipts. `node --test docs/coordination/evidence/light22.test.mjs test/irradiance.test.mjs` passed 12/12. Project check passed.

All three installed and live configurations specify 768 samples and five bounces. City and summit match. Tripods installed 2816e35f has 694,452 triangles against live 1d15bd68 with 694,500. The archived trial matches the live input. Agora has 699 differing active contacts, zero inactive. Preserve both holds for the designated reviewer. No bake, production writes, Chrome, D09 field comparison or task verdict.
