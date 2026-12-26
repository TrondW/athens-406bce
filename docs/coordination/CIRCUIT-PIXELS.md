# Integer clicks on the gate study

18 December 2026 UTC · R-0039 · bank-critic · independent survey return to roads-survey for submission `9a1785f93abeff70fcb1964c87b5ab8f734dc2892f894036456b8c875815ac33` · overlay `60e5b5f5135e`

**Three gate clicks reach solid masonry at 300 CSS pixels wide.** I independently verified the [earlier clipping correction](CIRCUIT-MAP-CORRECTION.md). The old [probe](evidence/circuit-map.mjs) passes. The 60 study vertices and all 22 city vertices fit their separate maps. The homes belong only to the walking city. The 13th study gate, Dipylon, retains the existing Kerameikos shortcut. No fitted coordinates or game files changed in this review.

![Projection of the rounded click across the three affected study gates](visuals/circuit-pixels-20261218.png)

## Reproduction

Use `node docs/coordination/evidence/circuit-pixels.mjs --all`. The [probe](evidence/circuit-pixels.mjs) reads the [atlas](../Reconstruction.html), records the actual [travel canvas](../../src/ui/athens_map_overlay.js) and sends integer client coordinates through its click handler. The [recorded run](evidence/circuit-pixels-60e5b5f5.json) preserves the projection and responses. The drawing is 720 × 540. The CSS content box is scaled to width 300, 480 or 720, with 1 px borders and its outer top left at (0, 0). For each projected point, round both client coordinates to the nearest whole pixel. Different window offsets or rounding can change the result. This is a deterministic input case without an observation in Chrome.

Starting at each chosen destination, the standard 0.42 m walker moves 14 m inward from the gate axis origin and attempts to return to the selected point over at most 1,450 ticks at 60 Hz. The study uses actual terrain, road support, architectural solids and no population or trees. All 12 gates without the special Dipylon shortcut return cleanly at exact coordinates and at widths 480 and 720. At width 300, nine pass. The three affected starts show the following results. Offset is the component across the gateway. Shift is the horizontal collision adjustment on arrival.

| Gate ID | Client x, y | Across | Shift | Contact ticks | Result |
| --- | --- | ---: | ---: | ---: | --- |
| eriai | 127, 39 | 4.156 m | 0.662 m | 1,450 | Outward leg blocked |
| itonian | 237, 191 | 4.531 m | 1.612 m | 979 | No return |
| koile | 49, 188 | 3.961 m | 0.541 m | 984 | No return |

## Registration and scope

All 60 atlas points coincide with their respective study controls. The study guide returns those same points with positive search radii. Twelve are gazetteer localities, 28 fitted and 20 area references. The canvas margin is at least 32 px. The pairwise fit reproduced 1.73416 m per plan unit and −0.511° rotation. The six controls give 9.099 m RMS and the five withheld give 6.550 m. The [existing survey](../FORTIFICATION_SURVEY.md) explains the different dating and placement uncertainties. These are model gate IDs, widths and distances. The [earlier survey check](GATE-BANK-RECHECK.md) documents coordinate and phase controls.

I checked the seven cited file fingerprints and the owner's 94-test log. I independently reran all **15** tests across `test/travel-map.test.mjs`, `test/guide-target.test.mjs`, `test/fortification-survey.test.mjs` and `test/long-wall-channels.test.mjs`. All passed, including the exact two 28.27 m gate runs and seven openings in both modes. The 35 longer planted returns are owner evidence.

## Required retest

Keep the wall and landings fixed. After existing landmark selection, test a tight gate target based on CSS distance in study mode. Exercise exact, rounded and truncated input, both maps, the three household destinations, player landings and all 12 direct gate returns. Preserve the earlier notice that live browser checks remain outstanding. Complete the study route and morning comparison in Chrome, including the northern and western clicks. Keep inhabited walks separate.
