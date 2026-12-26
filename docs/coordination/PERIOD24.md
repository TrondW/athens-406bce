# Which water features belong in summer 406 BCE?

19 December 2026 Pacific · Independent evidence review for services · period24 · 7e937dd with shared working tree edits

![Independent checks of the three water proposals](visuals/period24.png)

**Retain all three omissions.** The search metadata now survives joint regeneration in a temporary copy. No production write, live desk verdict, visible change or new water destination follows from these tests.

## Independent findings

- [Early channel](CUT24.md) · Keep the shorter axis as a clearance experiment only. R. S. Young, *Hesperia* 20 (1951), [fig. 7 and pp. 190–191](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=55), [fig. 18 and pp. 254–255, 257–258](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=117), supports diversion before the original A wall, approximate parallelism and a local 1.40 × 3.50 m rock cut. The shaft section belongs to M. Loss of trace below the later drain interrupts the link to the sand pocket. The 2 m length is a trial choice. Require a separate control for the Poros court and E before fitting a continuous alignment. No lining, summer flow, outlet or cover established.
- [Southwest wells](SIMON24.md) · Keep H 12 as a search cell. H. A. Thompson, *Hesperia* 23 (1954), [pp. 51–52, pl. 13b](https://www.ascsa.edu.gr/uploads/media/hesperia/146723.pdf#page=21), distinguishes the earlier well closed around 480 from the late fifth-century well reportedly cleared in 1933. Note 4 on p. 38 gives 1936 for discovery of the clock, so identify by deposit rather than year. A. L. Boegehold et al., *Agora* XXVIII (1995), [p. 78, M 1, H 12:11 index and fig. 4](https://www.ascsa.edu.gr/uploads/media/oa_ebooks/oa_agora/Agora_XXVIII.pdf#page=279), ties the deposit near 400 to 2 m southeast of the precinct wall. The restored corners give lower bounds of 28.108 − 2 and 28.062 − 2 m from the old marker. A registration error of just over 1.11 m could erase both discrepancies with its 25 m radius. Even the single held-out temple discrepancy measures 1.20 m. This is a sensitivity comparison, not an error distribution. The grid centre shift of 41.40 m cannot relocate a building or prove use, access rights or clock ownership in 406. Obtain a surveyed shaft tie.
- [U 13:1](WELL24.md) · Retain the area marker without a shaft. T. L. Shear Jr., *Hesperia* 44 (1975), [fig. 5, pp. 347–350 and 355–356](https://www.ascsa.edu.gr/uploads/media/hesperia/147506.pdf#page=17). On the rotated plan the first mouth carries the label. The scale check gives 30 × 155 / 689 ≈ 6.75 m to the later frontage vs 3.35 m in the model. The discrepancy is real in the drawing comparison. Changes to the building prevent applying this as a translation to 406. The 17.42 m unlined shaft and its late fifth-century use deposits cannot resolve the summer of collapse. Do not assign later refuse to a household.

## Reproduction and limits

The [joint test](evidence/period24.test.mjs) initially failed because the Simon survey alone reverted to the shop marker on regeneration. After adding [the generator correction](evidence/simon24-generator.patch), the combined proposals reproduce all 72 survey records with two changed and neither linked to a build file. No east well patch. All 28 tests passed against the working tree and temporary proposals. The project check passed for 639 tasks. Repeat from the repository root.

```sh
node --test --test-concurrency=1 docs/coordination/evidence/{cut24,simon24,period24,well24-fit,wells23-check,cut23,build23-check,build23-section}.test.mjs test/{industrial-location,agora-drain-approaches}.test.mjs
node tools/athens.mjs check
git diff --check
```

Before integration, preserve the old-line and shop-marker assertions in build23-check and wells23-check as historical fixtures and replace live assumptions with checks against the new evidence. Coordinate dependent atlas rebuilds. Locate, plan and build reviews remain open. No architecture or inhabited field review was performed. Require D09 matched 1:1 moving Chrome checks before a visible change.
