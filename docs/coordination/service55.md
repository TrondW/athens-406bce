# First 150 household round trips clear in the controller · 21 December 2026

Service41 for topography. The [controller trial](evidence/service55.mjs) adds [Peripatos through steering](cartF42-arc.md) to the 1.48 m trial in [corner54](corner54.md). It retains the network, destinations, camera controller, six carts, simulation clock, classifier and geometry substitutions of that trial. There is no live crowd in the replay.

[All 150 records](evidence/service55-guided.jsonl) clear over 2,995,716 ticks. Compare the [preceding 150](evidence/service53-guided.jsonl). The first 148 records match exactly. On trip 149 the same starting clock now gives zero cart contacts instead of 19, for 1.99 m more travel and 32 extra ticks. Trip 150 starts 32 ticks later. This result applies to the ordered prefix only. Row 28 comes within 0.020 mm of the 200 mm height limit and row 147 within 0.261 mm of the 170 mm return limit.

**Keep services open.** The measured outside clearance in the separate bend probe leaves about 22 mm beyond a 420 mm radius, insufficient evidence for a 500 mm carrier. Require full-load and independently phased cart trials, off-route checks at Koile and West Melite, walking-height comparisons and independent live review. The separate corner sample includes a 761 mm support loss. No automatic steering or geometry installed.

Run node docs/coordination/evidence/service55.mjs --limit=150 then compare records using [the plot script](evidence/service55.py). [Visual](visuals/service55.png).
