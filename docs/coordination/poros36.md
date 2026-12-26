# Poros Building northeast annex trial

20 December 2026 Pacific · poros36 · agora-poros/build and agora-poros-annex/date · advisory for agora-survey · local tree over 87fd175

![Nine vertical rays and three camera probes before and after the trial](visuals/poros36.png)

## Why hold the enclosure

Crosby in Young, [Hesperia 20, 1951, pp. 175–179](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=41), distinguishes the footing deposits and bond of the north wall from the earliest marble chips. The junction is plausible by summer 406 BCE. The complete two-bay envelope, common axis, timber entrance, pitched roof and workshop activity cannot all be dated that closely. The [later replacement, p. 182](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=48), cannot fix the earlier entrance. Retain the 24 m working uncertainty, the [period record](BATH34DATE.md), the [original discrepancy](DRAW34POROS.md), the uncertainty of the building's function, and the pending location and plan returns. Absence of a reconstructed enclosure does not establish a vacant square or a public route.

## What changes in memory

The [single-file trial](evidence/poros36.patch) makes the plan's list of masses authoritative for geometry and the walking and camera solids. Only the unsupported rectangular annex is omitted. The explicit study option recovers the prior mass list. No shipped caller enables it. No terrain, catalogue, collision engine, traffic or bake changes. Input 033c1191, trial b4388929, patch fa4214c4. No production edit.

- [Original probe](evidence/poros36-baseline.json) and [trial](evidence/poros36-trial.json). Nine downward rays lose the tiles and nine standing capsules of radius 0.42 m lose the monument hit. The plank ray loses the door. All three camera arms rise from 19.8% to full reach. All eight main chambers still have both a roof hit and a monument hit.
- The monument falls from 52,210 to 44,400 triangles. Gravel court and corridor share the same earth mesh and the gutter uses the drain mesh. Their respective geometry digests remain unchanged. Switching the trial plan back to study reproduces every material group's earlier geometry digest. The exposed east edge of the north portal and the open return by the third east bay require visual inspection. The early wall bond still needs a separate registration, phase decision and treatment.
- [Original controller](evidence/poros36-baseline.jsonl) and [trial controller](evidence/poros36-trial.jsonl). The 34 m court route, 12 m north frontage and 6.55 m door approach remain clear in both directions. Each takes 1,545, 545 and 298 ticks respectively at 60 Hz. The diagnostic cut through the former rectangle previously stopped on the monument for 1,116 and 1,245 frames. It now clears both ways in 570 ticks each. No access right inferred.
- Both versions hit shop goods and a market stall on an arbitrary line 12 m east of the centre. On the outward leg the first stall hit is at (−463.508, −262.886). The return formerly timed out and now reaches its endpoint after drifting up to 1.053 m. This remains a conflict for any proposed route there. Establish the actual street and service margin before relocating anything. The test uses the normal walker, terrain, neighbourhood obstacles, trees and moving carts, with people and animals disabled. No live Chrome, field score, timing or occupied access claim here.

## Reproduce

Run from the root. [Loader](evidence/poros36-loader.mjs), [probe](evidence/poros36-probe.mjs), [controller](evidence/poros36-walk.mjs), [plot](evidence/poros36-plot.py). The loader requires the reviewed pre-change source. The PDF check used the existing local copy with the original SHA-256 verified by the test. The 22 domain tests and both source checks passed.

```sh
git apply --check docs/coordination/evidence/poros36.patch
for variant in baseline trial; do
  POROS36=$variant node docs/coordination/evidence/poros36-probe.mjs | diff - docs/coordination/evidence/poros36-$variant.json
  POROS36=$variant node docs/coordination/evidence/poros36-walk.mjs | diff - docs/coordination/evidence/poros36-$variant.jsonl
done
BATH34_YOUNG=/tmp/industrial22-young.pdf node --import ./docs/coordination/evidence/poros36-loader.mjs --test --test-concurrency=1 test/{poros-building,reconstruction,historical-register}.test.mjs docs/coordination/evidence/bath34date.test.mjs
node tools/athens.mjs check
```

Owner next steps include matching Chrome views in both populations, probing the exposed wall ends, establishing the dated junction, reconciling the eastern shelf with survey and neighbouring activity, and requesting independent period and neighbourhood decisions. If adopted, refresh geometry and shadow evidence and preserve the old snapshot as a prior-revision diagnostic.
