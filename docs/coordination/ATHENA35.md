# Athens field and review handoff

20 December 2026 Pacific · director · Athena · working files over 87fd175

**All 113 reviews received individual returns.** There were no accepted prerequisites sufficient for a pass. Six parallel critics and the coordinator recorded reproduction steps and retests. No approval was granted by an author. All 96 existing acceptances remain. The board records 236 changes, 204 blocked, 7 active, 27 waiting and 73 ready. Every ready item has a pending build. Every open item with satisfied dependencies already has an owner.

| Review work | Returned | Evidence |
|---|---:|---|
| Agora plans | 32 | [House sections](house-dec20.md) and [commercial approaches](plan-dec20.md) |
| Agora builds | 31 | [Industrial quarter](industrial-dec20.md) and [shops](SHOPS-DEC20.md) |
| Eastern and hill districts | 15 | [Approach checks](slopes-dec20.md) |
| Road plans and builds | 35 | [Road widths](ridge-dec20.md) and [controller runs](roads-dec20.md) |

Three further [eastern period investigations](east-period20.md) found missing plans, a 24.019 m coverage gap and a taper question. Keep these tasks blocked.

## Installed and verified

- [Aqueduct Street](ridge20-live.md) and [the foot pass](pass20-live.md) now have clear counter approaches in both quiet and occupied trials. [Junction review](junction-reader20.md), [foot pass review](pass-reader20.md) and [delivery offsets](PASS-FIX20-TURNS.md) preserve the limits. The tighter north turn is an unloaded walk. Inspect feet on the adjoining Way and budget the occupied route again. No global scene approval.
- The two counter overrides and expanded street and [landing tests](landing20.md) passed 51 focused tests. Both restored collisions were caught individually. Counter source c5359a43 → 5d9620cc → be98e73a. Test 5f62beff → 63e5e962. Recheck traffic, path and service evidence before relying on old counts.
- The [South Street test](evidence/section20-probe.test.mjs) changed from 6f14d79a to aae31bd7. It checks the new survey at abd9f3f4, reverses only the Northeast alley decision in memory to recover 6bee0212, then reverses only the north pit lane decision to recover the original fd55a42c. All source and terrain fingerprints and measurements otherwise compare exactly. The [archived measurements](evidence/section20-results.json) are untouched. All 33 checks listed in house-dec20 now pass. Four buried tread centres and the 15.16–18.90 m western passage versus an approximately 8.5 m restoration still need correction.

## Next owner actions

East should refresh the bakery and occupied path proof including both stall moves. Roads-survey and east have [new circuit evidence](SURVEY34MAP.md) and [evening GPU observations](STRIDE33EVENING.md) to attach to their submissions. Preserve gate and performance holds. Agora-survey should resolve the four approach grades, the Workshop F vat and disputed street controls first. Hold the [Poikile guard](POIKILE-READER20.md) pending full route regeneration. The [east bay study](bay-reader20.md) retains the 716 mm opening and phase dispute. Coordinate the Poros shell and GATE34 checks before shared edits.

All trial tabs and servers from this pass closed. Temporary working copies removed. No publishing, staging or production deployment. The local continuation scheduler did not confirm a follow-up.
