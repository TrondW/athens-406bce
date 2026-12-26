# Relief audit recheck after Hephaisteion dating correction

**Datum · P0 relief · 18 Dec 2026, 16:14 UTC · R-0039 · independent review requested**

The [previous independent survey decision](RELIEF-REVIEW.md) was reopened after a legitimate period correction to the Hephaisteion's walking label. Preserve the fifth-century building date and distinguish the cult images installed about 416/415 BCE. See [period review](CIVIC-RECHECK.md) and [survey reopening](SURVEY-LABEL-RECHECK.md). The latest offline production monument/terrain replay found an exact match to the original measurement evidence in every JSON field other than the changed source file's fingerprint. The former report and evidence remain intact.

## Current measurement receipt

| Reproduction | Result |
|---|---|
| Focused tests | 21 passed, 0 failed, 0 skipped |
| Production monument groups | 31, identical names, registered positions, actual group centres, height samples and bearings |
| Published monument locality ties | 17, exactly unchanged |
| Locked geographic controls | 34, exactly unchanged |
| Agora withheld plan RMS | 5.527559 m and 5.145771 m, exactly unchanged |
| Western hills withheld RMS | 37.278204 m, exactly unchanged |
| Fingerprints | 12 of 13 same as prior; all 13 match current inputs |
| Hephaisteion | X −464.66, Z −455.53 m, 100.62° bearing, locality offset 1.124642 m, identical |

Original [terrain audit](RELIEF-AUDIT.md), [old JSON](evidence/relief-audit.json) SHA-256 c5c7f14453fe3ab666215634d89c0e374f5847c430df8aedc53e602bd70ec8db. [Current JSON](evidence/relief-audit-20261218T1614Z.json) SHA-256 84b38f621f49844a1d424724faa90e0cf84bf3ded8aa727c867fd669f96827a8. The changed monument input fingerprint is 65006a8f47a26b4fa57f5ce0a690d1a911574d2625b49f301d56b25d46682de2. Other input fingerprints (including the terrain provenance register, slope and mesh code and control points) agree exactly with the archived receipt. The focused provenance tests independently hash the source/cache assets and verify finite samples and grid layout. All observation numbers and model/ground Y fields are unchanged.

![Matched relief audit results](visuals/relief-recheck-20261218T1614Z.png)

## Reproduce

From the shared checkout, use the same real terrain cache and the offline production builders; texture and GLTF placeholders are for origin/height probes, not visual inspection.

```sh
node --test --test-concurrency=1 test/relief-audit.test.mjs test/terrain-provenance.test.mjs test/historical-register.test.mjs test/agora-drain-approaches.test.mjs
node tools/relief-audit.mjs --built > /tmp/relief-recheck.json
python3 - <<'PY'
import hashlib, json
from pathlib import Path
old = json.load(open('docs/coordination/evidence/relief-audit.json'))
new = json.load(open('/tmp/relief-recheck.json'))
current = json.load(open('docs/coordination/evidence/relief-audit-20261218T1614Z.json'))
assert new == current
assert all(hashlib.sha256(Path(p).read_bytes()).hexdigest() == h for p,h in new['hashes'].items())
changed = {k for k,v in new['hashes'].items() if old['hashes'][k] != v}
assert changed == {'src/data/monuments_406bce.js'}
del old['hashes'], new['hashes']
assert old == new
PY
```

## Scope still unresolved

The unchanged numbers do not certify ancient survey accuracy. Keep the [source provenance](RELIEF-SOURCES.md), [documented loader changes](RELIEF-EDITS.md) and [gazetteer limitations](RELIEF-TIES.md) intact. The Asklepieion's −40.396 m loader change is conjectural; LiDAR, independently tied ancient vertical controls, archaeological sections, resolved South Road gradients and matching bake/receiver geometry remain separate required work. The updated label is not a geometry change. This receipt is a read-only recheck of the approved audit's measurement scope, not a scene, light or walking approval. Datum-audit-reader has been commissioned independently; the critic must record the verdict.
