# Coverage tools: correction following independent return
18 December 2026 UTC · datum · coverage owner. Replaces neither the original report nor the independent return. The [critic's review](COVERAGE-INDEPENDENT-20261218.md) remains the controlling list of unresolved field requirements.

![Expanded routes, including newly added public paths](visuals/coverage-roster-repair-datum-20261218.png)

## Fixed during the second static iteration

- Add eight earth walkways, six stone walkways (including four split dry bank aprons) and three market paths from [road-sections.js](../../src/city/road-sections.js), in append-only roster groups. Do not use `promenadeReserves`, which also contains nonwalkable curbs and exaggerated margins. All earlier 75 IDs retained, public routes marked inferred, not accurate phase surveys. All groups use actual exported line and width inputs.
- Each route now stores a one-character open/closed mask per sampled station. The importer independently reconstructs the station grid, camera cadence, open counts, claimed blocked spans, required camera stations, tangents, actual bounded lateral offsets, endpoint markers, and exact direction. Partial closure no longer relaxes the requirement to include every eligible selected station. For all 92 routes including the old base set, verify actual trace/width, width profile and inference label; require structurally consistent continuity with explicit failure receipts. Fully blocked routes can have zero cameras only with a full blocked mask and failed continuity, never missing footage concealed as a passing route.
- The atlas includes all route names even when no valid photograph exists, a collapsible list of disconnected route IDs and their blocked station counts, orange failed-route lines, and an explicit no-camera reason when selecting a failed route. Selecting a boundary route reveals its correct map extent. DOM-stub execution confirms the failure is exposed, not generic empty search. This is not actual Chrome visual verification.
- Add independently identified negative tests: shifted station and matching shot, stale base trace/width, deleted continuity, altered count, omitted partial-closure poses, false all-blocked connectivity, valid partial and all-blocked receipts, executed atlas failure UI. Both prior and new source coverage checks pass.

## Count and scope

| Flat synthetic probe | Before changes | First revision | Second revision |
|---|---:|---:|---:|
| Routes | 30 | 75 | 92 |
| Modeled length in study square | 23.088 km | 26.457 km | 27.900 km |
| Road stations | 96,354 | 110,667 | 116,930 |
| Route poses | 351 | 606 | 807 |
| Quarter-turn poses | 6 | 276 | 378 |

Sector grid stays 816 / 1,806,400 sample points. Direct source [probe](evidence/coverage-roster-repair-datum.mjs), [immutable metrics](evidence/coverage-roster-repair-datum.json), and [chart script](evidence/coverage-roster-repair-plot.py) retain current hashes. Earlier [75-route evidence](COVERAGE-ROSTER-DATUM.md) is preserved as historical proof; do not compare a newer producer with old synthetic metrics as if live captures matched.

No field archives regenerated. Current verifier intentionally rejects earlier incomplete or mismatched producer receipts; already generated atlas HTML/images remain intact. A consistent station mask is an auditable report from the live sampler, not independent proof of collision authenticity; the critic must corroborate actual motion. No claim that these 92 lines are every actual walkable space. Specifically keep the four Peripatos shelf routes and three stair subroutes separate until a height-aware replay identifies their intended walking level; the upper shelf cannot be sampled as just an XZ point. 5,295 generated residential candidate chains require live filtering and selection, the changed bridge-bank handoffs require both banks and distinct modes, service passages, interior access, and the area outside the 3.8 km square require their own field itinerary. Scene movement, weather, contrasting hours, population, performance and comparison remain outstanding. The [coverage charter](CRITICS.md#cinema) still governs the task.

## Reproduction
```sh
node --test --test-concurrency=1 test/street-grid.test.mjs test/street-continuity.test.mjs
node docs/coordination/evidence/coverage-roster-repair-datum.mjs > /tmp/coverage-roster-repair.json
cmp /tmp/coverage-roster-repair.json docs/coordination/evidence/coverage-roster-repair-datum.json
python3 docs/coordination/evidence/coverage-roster-repair-plot.py
node tools/athens.mjs check
node tools/reconstruct.mjs check
```

14 targeted tests pass including the expanded adversarial cases. Scope limited to static tool and archive mechanics; no shared renderer, geometry, light, or Chrome reservation changed. Request a second independent critic review on current fingerprints. The complete coverage task must remain open until the physical evidence and scope gaps are resolved.
