# Parthenon and market evidence audit • 19 December 2026

The local archive now holds 37 recovered JPEGs. All match the embedded bytes at 1440 × 810. These are older captures with no build ID, people off and animals on. No new field test, scene edit, review substitution, score or approval.

## Recovery ledger

Source names are relative to [evidence](evidence/). Destinations are under the ignored local directory `out/city-review/`. Digests identify **source wrappers** by their first 16 SHA-256 digits. Each archived capture.json carries full hashes per frame.

| Source | Digest | Scene / round | Athens hour | Timed / all |
|---|---|---|---|---:|
| helium-market-dprog0-01.json | 2bf9679594424bfc | market/helium-dprog0-01 | 16:30 | 3 / 4 |
| helium-parthenon-dprog0-01.json | e1dc664fe98ae6cf | parthenon/helium-dprog0-01 | 16:30 | 11 / 11 |
| helium-parthenon-helium-dprog0-02.json | 8bbdcf8b5ccb0e41 | parthenon/helium-dprog0-02 | 16:30 | 11 / 11 |
| helium-parthenon-helium-dprog0-am.json | 4e856678a80957e6 | parthenon/helium-dprog0-am | 09:00 | 11 / 11 |

For each wrapper, read `reportSummary || report`. Only for absent destinations, pipe the unwrapped report into [the stock importer](../../tools/import-city-review.mjs) using /dev/stdin. Verify without reimporting by loading capture.json, matching camera IDs in order, comparing [verifiedFrame](../../tools/city-archive.mjs) bytes against each corresponding base64 payload and running [technicalIssues](../../tools/city-gate.mjs) with selectLocation(scene). All four returned zero inner technical issues before and after extraction. The 36 timed cameras recorded a minimum of 60 fps and maximum frame interval of 16.8 ms rounded. One market reference is untimed. Parthenon 01 has an outer favicon 404. Retain that exception per the [prior critique](HELIUM-FIXLOOP-CRITIC-20261218.md). The [UB2 summary](evidence/helium-ub2-summary.json) cannot supply missing camera originals for the second market pass, contrast or inhabited checks.

## What still blocks review

Reproduced with decision(scene, review, archive) against the linked reviews and their own named rounds. The gate stops early on technical failures, so the summit count says nothing about later scoring checks.

- [Parthenon](../scene-reviews/parthenon.json) at 42baa025382f has seven intervals over 100 ms. Marble-02 has flock 117.3, v014 166.7 and west climb 299.4 ms. Stone-walk has parthenon 299.7 and flock 333.3 ms. Lion-east has v012 100.1 and chamber inward 101.2 ms. Recovered afternoon pair and morning contrast cover the camera hours but cannot establish current motion or build identity.
- [Market](../scene-reviews/market.json) at 80be80301564 has twelve outstanding checks. Cedar-2 and cedar-3 each need console and motion confirmation plus separate notes and scores of 9–10 for lighting, materials, composition, movement and rendering. Cedar-1 is contrast. Recheck the bread peel and podium pedestrian in motion after the later changes. Preserve architecture and inhabited proof separately.
- [H07 dossier §4](HELIUM-ATHENA-H07-DOSSIER-20261219.md) still applies at the above review hash and [history export](../../data/history/athens.json) f1c1e891226e. Locality and topography should reconcile observation 0 (KAS2916 ends the same 7 March 2018 note for KAS2918), finding 6 including the six listed source URLs, and finding 7 including support uncertainty. Keep both open through independent period review. The export owner should regenerate via `node tools/history.mjs --write` and inspect study-parthenon and any atlas diff. IG I³ 458 and 460 support expenditure before summer 406 BCE. Pliny 36.18 and Pausanias 1.24.5–7 are later testimony. The omitted spear, plain reverse and modern 107 mm disc bridging cast gaps cannot prove ancient conditions.

When the reserved Chrome lane is released, the owners should capture matched live 1:1 walks at a recorded revision, score two consecutive same-hour rounds and archive a changed-hour contrast. Verify ≥30 fps and ≤100 ms worst intervals, input, console and contacts. Include the 09:30 dry east sill return, fifth bay and both outer aisles, separately inhabited. Water remains hypothetical. The recovered 09:00 archive cannot stand in for this route. Follow [D09](../../AGENTS.md) and [field workflow](../visual-review/WORKFLOW.md). Independent review remains outstanding.

Validation used `node --test test/city-{history,archive,gate,capture-metadata}.test.mjs` (27 passed). The desk check initially flagged stale path-clearance and olive-model tasks. No owner state changed in this audit.
