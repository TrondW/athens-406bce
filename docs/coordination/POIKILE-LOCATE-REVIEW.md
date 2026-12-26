# Painted Stoa — independent surveyed-location review

**18 December 2026 UTC · east-location-reader · R-0039 · native owner agora-survey.**

![Original current-model plan and measured comparisons](visuals/poikile-location-reader-20261218.png)

Three rear-fragment fitted location records accepted within their explicit uncertainty; west street returned to reconcile its crossing and the modeled brook. No whole-stoa reconstruction, built route, actual burial elevation, measured trench GIS, or ancient scenic surface approval. No runtime edits; existing F062/F064 and circuit returns remain.

| Locate task | Revision prefix | Precision / radius | Current model line length / max rounding delta |
| --- | --- | --- | --- |
| agora-poikile-street | 530d82d22025 | fitted / 24 m | 32.129 m / 0.00464 m |
| agora-poikile-alley | 6c418e951684 | fitted / 21 m | 22.50 m / 0.00519 m |
| agora-poikile-rubble | 8b2c4ffd9400 | fitted / 23 m | 10.27 m / 0.00599 m |
| agora-poikile-water | 213d105f7287 | fitted / 23 m | 12.05 m / 0.00506 m |

## Controls and references

The [historical place locality](https://topostext.org/place/380237BSPo) is 37.976350 N, 23.722650 E, (−355.859, −538.330) in the project's WGS84 tangent axes. The fitted model centre (−358.77, −545.47) is 7.710 m away. Gazetteer point is not a surveyed corner. [Shear 1984, pp. 5–7, 17, fig. 4](https://www.ascsa.edu.gr/uploads/media/hesperia/147938.pdf#page=6) reports excavated western and northern foundations; overall ancient length was not established in that excavation. The 40 × 12.5 m model rectangle is schematic relative to the early proposed 42.37 or 50.362 m stepped lengths; don't turn the east endpoint into an anchor.

Rerunning independent planar registrations in [the existing Agora control script](../../tools/agora-survey.mjs) on the two broad published plans reproduces fit RMS 2.891 and 3.861 m, scales 0.384148 and 0.458230 m/pixel, rotations +0.895 and +1.231 degrees; independently withheld Poros Building offsets 15.904 and 15.575 m establish the limits of those global checks. Separate [map-registration](../../tools/map-registration.mjs) statewide city-plan fits show 2.103/1.599 m control RMS and 5.528/5.146 m held-out RMS. Neither is a Poikile trench-specific scale fit. Local record uses the model west and back edges and independently published distances/directions; no archaeological ground elevation is asserted. The centreline registration test reproduces all four survey geometries, atlas and GIS metadata against actual model source; source-scale readings do not certify model-coordinate millimetres.

## Return west street, preserve rear fit

[Shear 1984, pp. 4–5, figs. 3–4](https://www.ascsa.edu.gr/uploads/media/hesperia/147938.pdf#page=5) establishes the old north–south road west of the stoa, graded in many layers with varying width and westward drift. [2010 BZ preliminary report](https://www.agathe.gr/file?field=PDF&id=Agora%3AReport%3A2010+Excavations&path=%2FAgora%2FPDFs%2FReports%2F2010+Excavations.pdf#page=2) confirms the shops east of the street north of the west end, but later room floors cannot establish a 406 façade. The 32.13 m model strip is within 0.475 m at its vertices of the current F065 research line; the [independent F065 review](NORTH-ROAD-LOCATION-READER.md) confirms bounded location only. The model wear line west of the stoa lies about 4.5 m beyond the nominal west edge; good directional fit.

However the submission itself calls for brook and stoa registration together. [Shear 1997, p. 517](https://www.ascsa.edu.gr/uploads/media/hesperia/148466.pdf#page=23) finds the channel **south of the stoa steps**, with a discrete area between the two; the later parallel channel episode is not necessarily in place in 406. The actual covered model river crosses the north–south strip at (−383.26, −546.66). Across the nominal stoa at X −378, −369, −359, −349, −340, the channel remains inside its footprint and 5.10, 4.77, 4.39, 4.02 and 3.68 m north of the nominal southern edge. The model explicitly covers this reach as a workaround; this is not evidence of an ancient culvert beneath the stoa. Current note says covered but fails to record the known archaeological incompatibility in relative position. **Return street/crossing location registration:** with roads/water owner, record the phase-specific south-front river and crossing bounds versus current model and F065, with measured discrepancy and consequence. If no firmer trench registration is available, clearly delimit inconsistent model stretch and keep physical repair open. Do not force a relocated waterline or backdate the Hellenistic gate or Byzantine street.

**Accept the three local rear-fragment fits** independent of the street's unresolved river crossing because their defining control is the archaeological rear-wall relation, not the river. [Shear pp. 43 and 48–49](https://www.ascsa.edu.gr/uploads/media/hesperia/147938.pdf#page=49) gives 1.35 m later alley and indicates the earlier rubble edge leaves an equally narrow passage; two rubble returns at right angles orient the fifth-century private structures. The current alley is a 22.50 m **inferred wear strip**, 1.16 m wide, 0.84 m north of the nominal rear boundary, not a measured complete ancient alley. Rubble axis in local v is −7.93 m, 1.68 m north of the nominal rear edge; its 4.07 and 6.20 m orthogonal branches are expressly illustrative, not original wall lengths or house plan. [Quarter account](../AGORA_QUARTERS.md) acknowledges the 3.35 m west clearance shift, which is not a geodetic correction. No complete structures inferred.

The earlier pipe is below the middle of the alley; [Shear pp. 48–49](https://www.ascsa.edu.gr/uploads/media/hesperia/147938.pdf#page=49), lot associations BE 783/785, reports twenty nominal 0.65 × 0.25 m sections over about 12 m, westward fall of about 0.50 m by the street and a slight bend to its crossing, protected by limestone slabs. The smaller southbound branch is dated to the fourth century, omitted. [2009 BH North report, fig. 11](https://www.agathe.gr/file?field=PDF&id=Agora%3AReport%3A2009+Excavations&path=%2FAgora%2FPDFs%2FReports%2F2009+Excavations.pdf#page=3) corroborates the early larger pipe, later smaller pipe and rear relation; the inferred western connection and Kimon attribution remain unproved. The current local pipe start matches the alley/street model tie, span 12.05 m on the same axis. The bent hidden actual mesh stays **below the model grade** by the regression tests; neither burial depth nor slope-to-absolute-datum is surveyed. Real westward continuation and brook crossing are not accepted.

## Reproduce

The [independent location diagnostic](evidence/poikile-location-reader.mjs) prints model/source crosswalk, coordinates, hashes and actual river/model street intersection. Affected tests **23/23 pass** on the shared checkout, including buried mesh clearance, stone bases, fitted approaches and historic reconstruction tests. These are not historical phase or field-walking approval. Survey SHA-256 fd55a42cf80f2adc98c6aeb1b51c8d1fa3b69d0532784f8c16873d44fe8856c2; archaeology c5636f8f0bf13b93320217989d2cdbcd65b905422d06920e5156b655d99f2c86. Original diagram generated directly from model coordinates. No external image copied.

```sh
node docs/coordination/evidence/poikile-location-reader.mjs
node tools/map-registration.mjs --json
node --test --test-concurrency=1 test/agora-quarters.test.mjs test/agora-stoa.test.mjs test/reconstruction.test.mjs
node tools/athens.mjs check
node tools/reconstruct.mjs check
git diff --check
```
