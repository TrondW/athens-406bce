# Production terrain replay after the plinth update · 21 December 2026

The coordinator reran the datum audit for independent survey review after commit 2f1b67f. That change adjusts tint and lichen on three Acropolis pedestal materials. The [new receipt](evidence/relief61.json) differs from the [previously reviewed record](evidence/relief-audit-20261218T1614Z.json) in exactly one field, the source hash of `src/world/athens_sculptures.js` (6469ad20 → 39088c9b). All 13 current digests match the local files.

The [comparison](evidence/relief61.py) checks exact equality after removing only the hashes and verifies the changed path separately. All 31 production group measurements, 17 locality comparisons, 34 projected controls, two Agora fits and western fit reproduce. The [chart](visuals/relief61.png) uses horizontal distance from each built origin to the corresponding gazetteer point. The 55.87 m Asklepieion offset warrants retaining the [placement caveats](RELIEF-EDITS.md).

Reproduce with `node tools/relief-audit.mjs --built` and compare stdout to the new receipt. Then run `python3 docs/coordination/evidence/relief61.py`. All 26 tests passed under `node --test --test-concurrency=1 test/{relief-audit,terrain-provenance,historical-register,agora-drain-approaches,monument-geometry}.test.mjs`.

This is the [prior audit](RELIEF-RECHECK-20261218.md) repeated with offline model loading. External tree assets are stubbed. There is no new evidence for LiDAR, ancient elevation, the South Road gradient or the conjectural Asklepieion loader shift. Visual quality, on-foot access and lighting require separate checks.
