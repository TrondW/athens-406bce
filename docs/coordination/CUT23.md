# Early channel • the approach runs along the search line

19 December 2026 Pacific · north23 independent construction critic · agora-early-cut/plan ff11d9fe · offline review

**Return the plan to agora-survey.** The search line lacks separate observed and conjectural reaches, section control, bank access and a grade or outfall assessment. It cannot support the proposed construction stage. Preserve the existing surface. Do not add crossings or excavate a uniform ditch.

![Four model intersections](visuals/cut23.png)

## Measurements and reproduction

The [survey line](../../data/survey/agora.json) has 32 m uncertainty. The [approach](../../src/city/agora-layout.js) is an inferred 1.84 m wear line. At 6,530 midpoint samples spaced at most 10 mm along 65.285 m, about 40.90 m lies within 920 mm of the approach centre. Adding a hypothetical 700 mm half-channel increases the proximity length to 47.66 m. These are plan distances to finite segments with round ends, not a measurement of the rendered brush. The [independent calculation](evidence/cut23.mjs) agrees with all four [build23](BUILD23.md) projected crossings. Four short bridges would assume a solution to a longitudinal conflict.

| Distance from first survey point (m) | True angle | Mesh centre Y (m) | Difference across 1.40 m (mm) |
|---:|---:|---:|---:|
|5.59|7.40°|74.112|270|
|20.70|11.47°|75.854|279|
|30.47|4.44°|76.585|299|
|39.70|11.73°|77.252|277|

[Samples](evidence/cut23.json) refer to current core terrain only. These heights do not give a channel bottom or water level. The [checks](evidence/cut23.test.mjs) include the earlier stone overlap trial at House A, roughly 398 mm in projection. No fitted early channel or associated collision surface was demonstrated. Retest both banks, thresholds, grade and the outlet with movement and D09 after a supported revision.

## Phase and retest

R. S. Young, “An Industrial District of Ancient Athens,” *Hesperia* 20 (1951), 135–288, [fig. 7 and pp. 190–191](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=55), [fig. 18 p. 251](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=117), [pp. 253–255](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=119). The drawing distinguishes the early cut near A from the built drain. The shaft section at M belongs to the later works. The 1.40 m width and 3.50 m depth are local, with a shallower southern reach and convergence northward. Walling remains hypothetical. No continuous open surface, bridge or permanent flow follows for summer 406 BCE.

Cite Young directly in the survey alongside the broader Shear and Gadbery references. Register the surviving A–M reach against A’s original east wall. Mark the southern continuation and northern loss of trace separately. Explicitly record unknown grades and unresolved access where the evidence ends. Compare a revised search corridor with the stones and wear strip before proposing geometry.

Run `node --test --test-concurrency=1 docs/coordination/evidence/{cut23,build23-check}.test.mjs test/{industrial-location,agora-drain-approaches}.test.mjs`. Twelve checks passed, including reproduction of the conflict.
