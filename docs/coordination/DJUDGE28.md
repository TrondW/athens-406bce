# House D passage bedding

19 December 2026 Pacific · djudge28 independent construction review for topography · 7e937dd with working files

**Return the combined trial for outlet and terrain review.** [Grade](DGRADE28.md) removes the clay crossing and gives 270 centreline tile contacts without vertical gaps. The [soil trial](evidence/dsoil28-terrain.mjs) resolves 4,097 buried and 2,573 unsupported contacts among 7,910 D5 interior probes. Across both variants the D5 control at (18.5, −4) changes from 625 mm buried to 140 mm clear when the soil correction is applied.

Together these corrections still leave 1,058 of 1,895 channel centre points under soil from X 14.935 m eastward. The eastern end is buried 618 mm. At the western end the earth slab has a 91 mm gap beneath it. Terrain and the clay floor need distinct checks.

![House D soil relative to the proposed passage bed](visuals/djudge28.png)

## Further isolated trial for another reviewer

The [additional bedding](evidence/djudge28-loader.mjs) clamps soil to 120–160 mm below datum between X 13.12 and 17.19 m and Z −2.455 and −1.35 m. Ending abruptly caused 7 and 15 airborne frames on the westward return at 30 and 60 Hz. Tapering back to the original ground at X 18.75 m restores the reference public motion trials including their pre-existing offset contacts. The central 1,895 and lateral 1,504 samples all clear with soil reaching the slab underside. D5 stays clear. Ground 0.5 and 1 m east of the end is still 127 and 450 mm above it. Require a substantiated outlet, checks for exposed edges and adjacent spill, independent retest and D09 matched live field checks. No hydraulic, visual or installed approval.

Young, *An Industrial District of Ancient Athens*, Hesperia 20 (1951), [p. 204 fig. 11 upper](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=70), [pp. 217–219 n. 98, 221–224](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=84). The passage and one surviving tile support testing drainage. Tile placement, soil, profile and extent are hypothetical for summer 406 BCE. Preserve separate houses. Omit the later connection, workshop, exposed hollow and use of the Geometric well.

Run `node --test docs/coordination/evidence/djudge28.test.mjs` for the five configurations and public comparisons. SHA-256 prefixes for the tested pair are dgrade28-loader 1ed732c006a6c413, dsoil28-loader 948682087b951b09, dsoil28-terrain c474e06e5b9fbc08 (60 subdivisions), and the additional djudge28-loader 7cec17690751db47. Three tests passed.
