# Hold the broad West Melite opening

21 December 2026 · agora38 · services trial G · [diagnostic](evidence/trace-g41.mjs) · [contact samples](evidence/trace-g41.jsonl)

The north curb crosses the Areopagus west lane. At (−345.90, −221.96), curb triangle 47745 supports the walker at 76.356 m over gravel at 76.048 m. At (−345.84, −222.16) the side has an upward normal component of 0.587. The sampler returns the underlying lane. This is a geometric obstruction. Neither the stair correction nor a relaxed support threshold addresses its cause.

![Measured opening trial](visuals/curb-g41.png)

**Do not install the [broad exclusion](evidence/curb-g41.mjs).** It applies the existing junction splitter to both curb lines. The omitted run spans X −352.432 to −339.865 m at Z −220, a 12.568 m interruption per edge for a northern branch 3 m wide. The opposite edge has no matching branch. Resetting the local distance also changes downstream curb dressing. Keep the existing road and the return open. A future north-only repair must preserve the opposite side, distal dressing, joints and threshold connections.

[Replay](evidence/replay-g41.mjs) with --control exactly reproduces [rows 74 and 108](evidence/replay-g41-control.jsonl) of the service42 trial. The [broad trial](evidence/replay-g41-trial.jsonl) preserves distances and clocks, exposing the second support change at (−219.289, −146.747) on both trips. Their maxima drop from 381.615 to 200.854 mm. Both still fail the 200 mm criterion in this isolated replay. The coordinator is separately testing that ascent. No production or live field acceptance.

Run node --test docs/coordination/evidence/curb-g41.test.mjs test/household-census.test.mjs. All five checks passed. [Checks](evidence/curb-g41.test.mjs) · [diagram](evidence/curb-g41.py).
