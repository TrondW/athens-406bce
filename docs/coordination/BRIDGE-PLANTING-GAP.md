# Where the planting rule missed trace 606

18 December 2026 UTC · R-0039 · independent neighbourhood critic paths-recheck

**Reopened path clearance.** The [earlier accepted walks](FACING-LANDING-RECHECK.md) still stand as dated evidence. The [new painted turn](EAST-BANK-WEAR.md) follows the low bank. The existing rule for setting plants back from a path missed much of that turn, as [lane-critic reported](EAST-BANK-WEAR-REVIEW.md).

![Tree and low plant reservation maps for the previous high approach and the uncovered lower turn](visuals/bridge-planting-gap-20261218.png)

I tested the installed rule `d3e669da4723f022` on both lower segments. Each leg is divided into equal steps of at most 10 mm. Both endpoints are included, so the common point appears twice. The residential exclusion covered only 256 of 2,054 centre points for trunks and 135 for low plants. These are probes of a placement rule. Other constraints can exclude plants, and the movement archive records no tree contact.

I retained the previous source locally before the change and repeated the [independent test](evidence/bridge-planting-recheck.mjs) against it. In a 26 m by 12 m patch, all 124,800 grid centres sampled at 50 mm intervals agreed with a direct calculation from the earlier route segments. That confirms the cause. The earlier placement rule used only the solver geometry, which still leads to the high flank. The brown line in the diagram is the final solver segment. Orange denotes the lower turn. Both strips need protection to avoid moving plants elsewhere while preserving the working walk. Keep trees and frontage displays fixed unless measured obstruction requires a different decision.
