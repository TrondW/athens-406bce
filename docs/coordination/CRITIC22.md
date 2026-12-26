# How far can a walker drift at the north-house thresholds?

19 December 2026 Pacific · critic22 · services · 30a1684 · independent offline review

The five interior frames in [the house trial](evidence/house22-results.json) each leave 11 mm on the nearer side of a centred 420 mm radius walker after a hypothetical 22 mm trim per jamb face. At 10 mm drift only 1 mm remains. At 12 mm drift the walker overlaps a jamb by 1 mm. This rules out general passage claims, including reliable carried loads. Keep the exterior closed and the interior routes under review.

![Signed margin under drift](visuals/critic22-doors.png)

Run `node --test docs/coordination/evidence/{critic22-doors,house22-path}.test.mjs` at the repository root. The [independent test](evidence/critic22-doors.test.mjs) rebuilt both variants and cast 300 world-space rays through the five frames, including SW's second opening. The test uses both directions across the opening at 0.22, 1.00 and 1.70 m above floor with lateral offsets of −12, −10, 0, +10 and +12 mm. Results agree within 0.003 mm with the theoretical jamb widths. The author’s separate path sweeps cover centred route reversal. Furnishings, live collision response, frame timing and an inhabited D09 1:1 walkthrough remain outstanding.

[Thompson, Hesperia 28 (1959), pp. 99–103, plates 16–17](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=10) combines phases and a fourth-century restoration. Neither jamb thickness nor the intended interior circulation can be assigned to summer 406 BCE from these plates. The [earlier room findings](HOUSE21.md) remain unresolved.
