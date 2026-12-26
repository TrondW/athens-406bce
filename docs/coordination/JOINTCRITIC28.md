# C6 poros and the combined terrain trial

19 December 2026 Pacific · jointcritic28 for services · 7e937dd plus shared working files · offline neighbourhood review

**Return the original combined trial for refinement.** Its X > 16.30 m corner relief leaves the poros top 58.60 mm above sampled terrain at House C local (16.27739, 4.80928). This measures soil contact. Masonry or clay might hide it from sight. [Widening the relief](evidence/jointcritic28-loader.mjs) to X > 16.26 m, keeping Z > 4.63 m, gives at least 10.06 mm of sampled cover. No invasion in the 2,601-point clay strip [15,16.25] × [4.50,4.72] m. Both trials use 48 subdivisions. Repeat before using another density.

[The probe](evidence/jointcritic28.mjs) samples selected poros triangles at intervals up to 10 mm, 129,676 observations including shared boundaries. It compares rendered and logical soil in three 51 × 51 grids. The C6 interior grid is clear. The adjacent C7 grid still has 2,578 buried samples, up to 874 mm. Maximum local cut is 1.20336 m. The combined patch adds 37,249 vertices and 73,696 net triangles. Only 4,714 vertices shift by over 0.01 mm. Reduce the footprint and check frame time in motion.

All 17 sill centres and six traces of 1,830 points each remain clear. The C6 runs retain 0 and 1,001 buried samples respectively. House D retains 548. Keep external discharge, traffic, household access, raised grade and D09 matched live architecture and occupied trials open. No field approval.

R. S. Young, [Hesperia 20 (1951), pp. 204–209, fig. 11 upper, pl. 68 b–d](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=70). Only the early arrangement informs the 406 BCE hypothesis. The terrain cuts, exact courses, tile supports and outlets are conjectural. Exclude the later inlet. See [pan return](INDUSTRIAL-PANS.md).

Reproduce with `node --test docs/coordination/evidence/jointcritic28.test.mjs`. The [five tests](evidence/jointcritic28.test.mjs) pin the candidate and replay both ACCESS20 and SILL28 against both variants.
