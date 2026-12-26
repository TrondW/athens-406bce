# West Road local drainage correction · 21 December 2026

Roads for roads-survey. This replaces the general northward runoff statement in [section40](section40.md). The [independent return](evidence/bank-road40.json) identified a local reversal obscured by the first leg's mean slope. Preserve all other section limits and the location holds. [Profiles](visuals/low41.png) · [data](evidence/low41.json) · [probe](evidence/low41.mjs).

The first 31.58 m of the trial have a crest near Z −506.25. On the north side, terrain falls toward the fork. South of the crest it falls **south** into three shallow longitudinal lows. The remaining two legs have no further internal reversal on the sampled lines. Separate segments still require checks at both joins.

| Profile | Crest height | Low X, Z | Low height | Southward drop |
|---|---|---|---|---|
| West | 55.300 m | −373.61, −496.84 | 55.250 m | 50 mm |
| Centre | 55.282 m | −371.67, −496.87 | 55.225 m | 57 mm |
| East | 55.279 m | −370.32, −493.86 | 55.200 m | 79 mm |

For each low follow the steepest downhill slope among eight neighbouring cells on atticaGround, with 0.05, 0.10 and 0.25 m steps. At 0.05 m the centre trace exits across the eastern margin near (−369.82,−496.42). All nine paths run east then generally southeast and stall at a model minimum near (−356.2,−478.1), height 55.116 m. Endpoints span X −356.27 to −356.07 and Z −478.17 to −478.09. Each stays more than 46 m from the outer coping envelope of the modeled open Great Drain. No collector or onward discharge is established. Keep the low verge unpaved and the depression open for further study. Do not add a ditch, drain connection or new crossing. Civic doorway, kerb and bridge approaches still require separate field checks.

Reproduce with `node docs/coordination/evidence/low41.mjs | cmp - docs/coordination/evidence/low41.json`. Profiles sampled every 0.05 m or closer from [junction38](junction38.md), edges ±1.90 m. The output retains extrema and every fifth sample. Coordinates in metres east, south, height. A terrain proxy omits actual hydraulic flow, walls, absorption and period grading. The 10 tests across agora-drain, agora-drain-approaches and survey-fortifications passed.
