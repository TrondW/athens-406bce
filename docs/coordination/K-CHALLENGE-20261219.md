# House K · What the eleven tests protect

19 December 2026 UTC · k-critical for topography · R-0039 [services](Board.html#services) · [period](CRITICS.md#period) advice to yard-reader · H01, H04, H06 and LIFE-02–03

**The six examples in the [neighbourhood return](YARD-READER-EXTENTS-20261219.md) now fail individually.** I reproduced both 93-case runs in the [test proposal](K-TESTS-20261219.md). Each output matches the archived bytes. The proposed guard catches the six original problems, including an object redirect that retains a correct ID. I found six more ways a false claim could pass. None of those false edits occurs in the proposal. Keep this result limited to the tested cases and keep the interpretation of House K under independent review.

![The two archived runs and a separate challenge to the eleven proposed tests](visuals/k-challenge-20261219.png)

[Independent test code](evidence/k-challenge-check.mjs) · [Exact substitutions, failed test numbers and SHA-256 manifest](evidence/k-challenge-20261219.json) · [Figure code](evidence/k-challenge-plot.mjs)

## What I verified

On checkout 63e5d22 with the recorded local inputs and Node 25.1.0 I ran the [author’s script](evidence/k-tests-trial.mjs) in separate serial processes. I compared all [case definitions](evidence/k-tests-cases.mjs) as recorded in the paired outputs, including file, replacement text and validity. Only outcomes differ.

| Run | False edits rejected | Harmless edits accepted | Receipt |
| --- | ---: | ---: | --- |
| Seven tests, 2447d384 | 19 of 82 | 11 of 11 | [7a444b39](evidence/k-tests-before-20261219.json) |
| Eleven tests, 2b7c2f51 | 82 of 82 | 11 of 11 | [6834197a](evidence/k-tests-after-20261219.json) |
| Separate examples with eleven tests | 4 of 10 | 4 of 10 | [c932d1f8](evidence/k-challenge-20261219.json) |

The six earlier edits each failed exactly one test. Eighteen other false edits failed multiple tests. The added cases deliberately target unprotected wording and equivalent alternatives. They supply examples of limits, without estimating a general error rate.

**Archive dependency.** Apply the [source patch](evidence/k-phase-retest-20261219.patch) 1cbab2d7 and then the [test overlay](evidence/k-tests-20261219.patch) 5c52361f in a private copy. Test 11 alone fails with ENOENT if the [draw supplement](evidence/k-phase-retest-draw-20261219.json) addd0391 is missing. Supplying that exact file restores all eleven tests. Neither patch contains it. Keep it at its repository path together with both patches, both scripts and results from the author, the [source receipt](evidence/k-phase-retest-trial-20261219.json), the [prior challenge receipt](evidence/k-critical-20261219.json) and the independent evidence above. Reproduction also requires the fingerprinted checkout and native journal deliverables. The test overlay alone has no target in the shared tree.

## Where independent review still matters

- **Register.** A one-digit change to the well’s summary locator from p. 6464 to 6465 passes although the source entry still cites the correct page. The house period can also assert conversion in 406. The checks tightly constrain the evidence and limits fields, leaving these other fields exposed.
- **Guide.** Removing “cannot” and asserting that conversion independently dates the dump passes. Reversing the instruction to exclude the marble bins, Roman works and later basins also passes. The check selects local relationships, leaving other statements unchecked.
- **Draw supplement.** Moving P 18605 to box 1, revised fill 1, passes. Asserting a known hydraulic link also passes. The test reads selected phrases and assignment fields. A separate pinned supplement hash in the author’s runner would flag a change to the original file. The isolated examples are tests of the eleven assertions.
- **Equivalent wording.** The source locator accepts “circa” for “c.” but the register’s abandonment sentence rejects the same substitution. Test 10 rejects “runs to circa 410” for “runs to about 410” in the guide. The four register fields intentionally use a restricted vocabulary. A failed wording check can call for editorial review without indicating a historical error.

**Recommendation for any future adoption.** Keep the 93 case checks as targeted regression evidence. Separately archive the exact clean baseline of the independently reviewed K and well records, referenced source entries, complete House K guide section, plate caption and draw supplement. Give each portion an explicit path, field ID or section boundary and SHA-256 digest. Require independent review of any changed portion, including missing or duplicate sections. Show the diff and preserve the old signed decision. Only a named reviewer should authorize refreshing the baseline after checking the underlying evidence. A match establishes unchanged bytes. Neither a match nor a successful test run grants historical approval. This recommendation was not installed.

The [field review](evidence/k-critical-source-20261219.md) still favours box 12, revised fill 2 for P 18605 while retaining the publication discrepancy. A shaft trace is compatible. The last draw, surface state, outlet use and receiver remain unresolved in summer 406 BCE. Both private native checks exit 1 as expected for the two stale locations. Preserve the [prior dependency study](K-CRITICAL-20261219.md) and both construction returns. Recompute current effects before any adoption. This advisory changes no shared register, test, runtime, census or approval. It supplies no new walk, access, lifting, privacy, carrying or disposal evidence.

## Reproduce

The independent examples produced identical receipts twice. All 36 shared tests passed, along with shared scheduler, history and coordination checks.

~~~sh
e=docs/coordination/evidence
node "$e/k-tests-trial.mjs" --before | cmp - "$e/k-tests-before-20261219.json"
node "$e/k-tests-trial.mjs" | cmp - "$e/k-tests-after-20261219.json"
node "$e/k-challenge-check.mjs" | cmp - "$e/k-challenge-20261219.json"
node "$e/k-challenge-plot.mjs" | rsvg-convert -o /tmp/k-challenge-replay.png
node --test --test-concurrency=1 test/{historical-register,reconstruction,athens-board,athens-timeline}.test.mjs
node tools/reconstruct.mjs check
node tools/history.mjs
node tools/athens.mjs check
~~~
