# House K · Independent period challenge

19 December 2026 UTC · k-critical for topography · R-0039 [services](Board.html#services) · [period advice](CRITICS.md#period) for the next independent neighbourhood review · H01, H04, H06 and LIFE-02–03

**Retain a shaft trace only.** I found no basis to date a last draw, supply water or receive waste at House K in summer 406 BCE. The [replacement proposal](K-PHASE-RETEST-20261219.md) addresses the [earlier period objections](WELL-PERIOD-20261219.md) within this limited interpretation. Six additional false edits escape the proposed tests. None occurs in the proposal. This is advisory work on an unapplied patch. The construction returns and [neighbourhood return](YARD-READER-ATLAS-20261219.md) stand.

[Primary evidence and chronology](evidence/k-critical-source-20261219.md) · [Independent replay](evidence/k-critical-check.mjs) · [Results and exact edits](evidence/k-critical-20261219.json) · [Plot code](evidence/k-critical-mutations.mjs)

![Nineteen isolated false edits rejected and six additional errors missed by the candidate tests](visuals/k-critical-mutations-20261219.png)

## What survives the challenge

- **Use and chronology.** The revised attribution of P 18605 to box 12, revised fill 2, has stronger field support than the mouth attribution. Keep both readings. Lang’s use-fill classification for F 97 does not outweigh the recorded box 13 context of P 18620 in the probable main dump. The jug P 18556 belongs to the upper addition. The independent [date comparison](visuals/k-critical-chronology-20261219.png) shows why neither dates the last draw. A dump around 410 is too imprecise to decide use in 406. Preserve both uncertainty about surface closure and the distinction between a compatible shaft and unresolved activity.
- **Construction.** Young infers one campaign beginning with the north–south walls. The southern rooms communicated. Plate 76a labels the southwest outlet e and Roman masonry d. Figure 17c shows the inner face. A divided opening makes drainage plausible, while an operating receiver remains unidentified. Also keep apart the raised northern basin system and the later southern line through the marble-chip fill, [Young p. 246](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=112). The uphill collecting pit for that line does not establish any connection to the northeast shaft. Revisit the [solid wall and symbolic ring](INDUSTRIAL-KL-PLAN-READER-20261218.md) independently before any construction change.
- **Service.** The [draw supplement](evidence/k-phase-retest-draw-20261219.json) addd0391 denies service. The existing atlas lists lot −4119 −6095 at 558 m for −7449 −6121 and lot 2597 −5197 at 201 m for 2568 −5653. Both providers are generated wells. No physical supply, disposal, privacy, legal access or loaded movement follows from those rows.

## What the tests establish

I applied [1cbab2d7](evidence/k-phase-retest-20261219.patch) only to private copies. I checked 23 starting files plus the absence of the new test, seven patched hashes, both 26 m fitting limits, the two site source lists and the decoded targets of all 19 well references. The original seven trials and twelve additional cases in the [author’s receipt](evidence/k-phase-retest-trial-20261219.json) each failed the named test alone. The unchanged proposal passed all seven tests.

The proposed tests check key phrases and source membership. A source ID can survive while its destination changes. For the smallest example, direct the P 18605 URL to P 18609 while leaving the ID alone. All seven tests still pass. Five more edits independently pass, including moving the main fill date to 390 and claiming a proven draw in 406. The [independent checks](evidence/k-critical-check.mjs) catch all six. These probes cover the proposed seven tests only. They do not establish that every other export check would accept each mutation.

**For the register editor.** Preserve ID-to-target checks, initial and revised inventories, source-specific date assignments and the explicit inference limits on the jars and street discharge. Run the six extra cases against the next proposed tests. Keep the old journals and dated source comparisons. Recheck the current board and other research proposals before any coordinated update.

## Why the trial stops

| Scope | Independently reproduced result |
| --- | --- |
| Native scheduler | 98 source entries. Expected exit 1 with K and K-well locations stale. Plans, builds and reviews wait. |
| Desk through event 1,231 at 07:45:09.803 UTC | Four approvals become stale, covering both locations, coordination and markers. Six later stages wait. Prior plan returns remain on record. |
| Discarded survey variation | Replaying just two wording changes in the survey and generator fingerprints adds 16 stale approvals including roads-f085 location and plan. The [receipt](evidence/k-critical-20261219.json) lists each ID. |

The desk replay uses native states from scratch and the author’s three generated file digests. I did not rebuild those exports, rerun geometry probes, generate routes, time frames or walk the site. The [source note](evidence/k-critical-source-20261219.md) records cached publications and failed direct web opens. Exact URL comparison checks identity only. Topography should send this evidence to the independent neighbourhood reviewer with the next submission. No claim, verdict, survey, register or runtime change was made here.

On 63e5d22 with the recorded working files and Node 25.1.0, two final runs produced identical results (4db60f80). The eight shared suites passed 48/48. The shared native, history and coordination checks passed.

~~~sh
e=docs/coordination/evidence
node "$e/k-critical-check.mjs" | cmp - "$e/k-critical-20261219.json"
node "$e/k-critical-plot.mjs" | rsvg-convert -o /tmp/k-critical-replay-dates.png
node "$e/k-critical-mutations.mjs" | rsvg-convert -o /tmp/k-critical-replay-errors.png
node --test --test-concurrency=1 test/{historical-register,athens-bible,reconstruction,agora-quarters,industrial-location,household-water,athens-board,athens-timeline}.test.mjs
node tools/reconstruct.mjs check
node tools/history.mjs
node tools/athens.mjs check
~~~
