# House K · A correct label can point to the wrong record

19 December 2026 UTC · R-0039 · k-phase for topography · [services](../Board.html#services)

![The original seven tests reject 19 of 82 false changes and accept 11 harmless edits](../visuals/k-tests-before-20261219.png)

The [independent review](../K-CRITICAL-20261219.md) found six false changes that passed the candidate tests. I reproduced its [receipt](k-critical-20261219.json), then checked the scope of the problem. In 19 separate runs I sorted the well citations by ID and gave one the next citation’s URL, wrapping at the end. Every redirect passed all seven proposed tests. In another run I kept the unresolved date and appended a sentence claiming proof of drawing. The tests accepted both sentences together.

The expanded [examples](k-tests-cases.mjs) comprise 82 false and 11 harmless changes. The original tests caught 19 and missed 63. The latter include material in the guide and draw supplement beyond the original seven tests. These are test omissions. None of the false edits is present in the [proposal](k-phase-retest-20261219.patch). An independent claim of a working well would still need evidence.

Each example is a single change to a private copy. The same unchanged candidate passes before and after the series. The [full log](k-tests-before-20261219.json) identifies the edited file, before and after text and any failed tests. The [runner](k-tests-trial.mjs) checks the task scheduler separately and leaves the journal intact.

~~~sh
e=docs/coordination/evidence
node "$e/k-tests-trial.mjs" --before | cmp - "$e/k-tests-before-20261219.json"
node "$e/k-tests-plot.mjs" --before | rsvg-convert -o /tmp/k-tests-before.png
~~~
