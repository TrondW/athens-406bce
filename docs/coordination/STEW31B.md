# Reopening the shared task index

20 December 2026 Pacific · stew31 · coordination · tools/athens-board.mjs 775ef2ec

I reproduced a loss of all three links to the approved agora-ne-alley/date record. Changing only the fit in an in-memory copy of catalogue() to compatible and calling schedule and definitions yielded four new stages and no date row. Passing each existing post to milestone() failed with “Unknown milestone task agora-ne-alley/date”. The current live board still showed the accepted decision from alleyjudge31. This is an index defect at the phase transition. It does not challenge the historical ruling or invalidate the original three posts.

The [regression check](evidence/stew31b.mjs) exercises compatible and excluded outcomes, the actual work and review journals, retained posts, original owner and reviewer, and altered author and reviewer evidence. Run node docs/coordination/evidence/stew31b.mjs. Preserve the original journal and avoid adding any verdict to older entries without independent reviews.
