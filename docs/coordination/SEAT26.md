# Why shifting one House C drain cannot solve the fit

19 December 2026 Pacific • services • topography • isolated horizontal check

**Refit the room, the two drain seats and openings 2/6 and 2/7 together.** With the low line fixed at z 7.18 m, the installed east wall needs at least 701.29 mm between the tile axes to leave two separate 110 mm bearings around their oblique openings. The higher axis must therefore stay below z 6.479 m in the current ordering. Its current value is 5.47 m.

![Axis ranges on the two registration trials](visuals/seat26.png)

The [study](evidence/seat26.mjs) uses the [manual plan readings](INDUSTRIAL22.md) only over the common drawn wall spans, from local x 12.72 to 15.193 or 15.516 m. At each end the nominal wall half-width is 225 mm normal to the line and the pan half-width is 183 mm. Straight lines attain the limiting bound at an endpoint. The [tests](evidence/seat26.test.mjs) check both ends and 999 intermediate sections for each reading.

| Registration | Minimum high axis z | Conflict with existing lower line | Minimum relocated lower axis z |
|---|---:|---:|---:|
| Figure scale |6.776 m|297 mm|7.477 m|
| West side fit |6.917 m|438 mm|7.618 m|

These values are model constraints. The source drawing has no such precision. They assume the existing ordering and masonry construction. Neither reading extends as far as the modeled outlet. The [paired diagnostic](evidence/seat26.json) at z 7.00 and 8.20 m clears both drawn strips. Against the existing exterior envelope, using the 226 mm outer relief, the high and low ends project 260 and 152 mm beyond the wall. The low axis is south of the installed divider at 7.65 m. Its western bearing reaches 8.508 m, leaving only 4.5 mm before the 2/7 sill at 8.5125 m. The drawn south wall also overlaps the present sill interval in projection near the court edge. The second drawing starts 2.05 mm east of the fitted line there. No through-flow, bearing adequacy or true wall intersection follows.

R. S. Young, “An Industrial District of Ancient Athens,” *Hesperia* 20 (1951), 135–288, [p. 204 fig. 11 upper](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=70), [pp. 205–207](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=71), pl. 68 b–d. First-period use in summer 406 BCE remains provisional. Keep the lower drawing and later built drain out of the default. Neither the trial coordinates nor the modeled 59 mm fall is an excavated measurement.

Run `node --test docs/coordination/evidence/{seat26,industrial22-fit,drain23-check}.test.mjs`. Next reconcile C3 and C9 against the excavated survey, preserve the two 1.10 m openings and test both tile beds, post-cut terrain and outlets again with [DRAIN23](DRAIN23.md). No model edit, visual claim or approval. Keep the D09 walking, lighting and inhabited tests open.
