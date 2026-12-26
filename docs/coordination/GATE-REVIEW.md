# Western gates · independent survey review

**18 December 2026 UTC · survey-reader · Return `west-gates` to east.** Submission `799ad07162e4d82a62f244fd8c3a43c70ba6628f9df490b108c53a0b67702f31`.

The revised bank order and site offsets reproduce. Two acceptance criteria remain open.

1. The [reconstruction register](../RECONSTRUCTION.md#sacred-gate) still describes a 28.8 m south offset and reversed banks. Run `rg -n '28\.8 m|wrong relative order' docs/RECONSTRUCTION.md`. Reconcile this present-tense account with the [revised study](../KERAMEIKOS_Z.md), retaining older decisions as history.
2. The submitted evidence stops at static probes. Supply a dated moving walk on the same build through both Dipylon lanes and both ways through the Sacred Gate. Follow the inward bend, check the wet opening and dry approach, enter Z2 and return. Record footing, passage, water margin and any obstruction in motion. Identify the build, route and population settings. Keep the architecture pass distinct from inhabited checks.

## Independent checks

[Ficuciello pp. 129–132, fig. 25a–b](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=131) supports the early left-bank approach. The plans bracket 406. The exact repairs, flood extent, secondary channel and Knigge Z2 wall plan remain unresolved.

I used [wgs84ToENU](../../src/geo/enu.js) at 37.9715° N, 23.7267° E, zero elevation. Plan offsets below are model minus locality in metres, east and south. Compare `THEMISTOCLEAN_WALL_RING[gate.idx]` and `zPoint(0,0)`. A locality does not identify a door jamb or an excavated corner.

| Site | East | South | Distance |
| --- | ---: | ---: | ---: |
| [Dipylon](https://topostext.org/place/380237FDip) | −1.43 | +7.07 | 7.21 |
| [Sacred Gate](https://topostext.org/place/380237FSac) | −9.77 | −3.87 | 10.50 |
| [Building Z](https://topostext.org/place/380237BBlZ) | +8.00 | +21.59 | 23.02 |

Z's locality falls 5.48 m outside the walking curtain. The [separate wall fit](../../src/geo/fortification-survey.js) yields 1.734 m per plan unit, rotation −0.511°, five withheld controls RMS 6.55 m, Sacred Gate held out at 6.85 m. These are plan checks only.

At `SACRED_REACH[6]`, I measured 17.75 m to the road centre at the curtain, simulated stage 47.084 m and ground 46.285 m. The last Z2 link ends 2.87 m off the road axis. Sampling at 0.02 m and subtracting 3.75 m road half-width, 2.5 m water half-width and 0.90 m bank reproduces the 5.82 m minimum **only for SACRED_REACH**. Starting the same check upstream at X −470 yields 0.98 m at (−476, −559.5). Label the range and check that pinch in motion. The road stayed south of the stream throughout.

Using `prepareWorld()`, I sampled the Sacred Way from vertex 2 through 4 and the last Z2 link in reverse through the entrance to `zPoint(5.72,4.8)` every 0.1 m. No horizontal capsule correction exceeded 0.01 m across 4,462 and 279 samples respectively. The eight suites below passed all 61 tests. Repeat after changes and attach the walk and revised register to the resubmission.

```sh
node --test --test-concurrency=2 test/eridanos-footbridge.test.mjs test/southern-roads.test.mjs test/riverbank.test.mjs test/kerameikos-courts.test.mjs test/kerameikos-z.test.mjs test/kerameikos-plots.test.mjs test/sacred-way.test.mjs test/residential-paths.test.mjs
```
