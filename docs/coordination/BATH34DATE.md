# Poros annex • summer 406 BCE period advisory

20 December 2026 Pacific · bath33 · agora-poros-annex/date · blocked under agora-survey · revision 14bdad276bec. The owner retains the catalogue and claim. Draw33 independently confirmed the bond and wear passages. Request separate period review after the owner separates the phases.

## Proposed catalogue correction

Attribute the annex discussion to Margaret Crosby, “The Poros Building”, in R. S. Young, [Hesperia 20 (1951)](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=34), source agora-young. Extend the locator to include the [chronological synthesis, p. 179](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=45) and [replacement, p. 182](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=48). Retain uncertain fit for the composite workshop.

- **Probable surviving fabric in 406.** The east-west north wall has mid-fifth-century footing pottery with limestone working chips. Foundations and a first-course block bond the partition between northern rooms to this wall (pp. 175–177). This supports the junction. The continuation nine metres south includes later work. Near the west end only centimetres of the preserved 1.20 m stood above contemporary grade. Interior hard clay and exterior rough slabs give relative level evidence. The older wall it abuts is separate (p. 170).
- **No secure workshop start by 406.** The first marble debris dates only broadly to the end of the fifth century. Crosby explicitly distinguishes the absence of comparable destruction fill here from damage in the main rooms (p. 179). Even the worn stone belongs to this later use and argues against reconstructing an original entrance there (p. 176). It cannot rule out doors elsewhere. In plate 62b the marble-chip pavement marked a belongs to an Augustan house, b marks the annex wall and c an earlier wall. A new frontage about a metre north replaced the wall in the late fourth-century cistern phase (p. 182). This supports survival of the original line through 406 without proving continued use.
- **Open geometry.** Figure 5 (p. 169) shows pre-Roman phases together. The roughly 12 × 8 m extent and four rooms cannot define a secure perimeter (pp. 170, 175–178). The east boundary may be internal. The southeast polygonal wall has only tentative early attribution. A projected meeting with the covered drain suggests association. Preserve the difference in axes when fitting the site.

## Existing conflict and retest

The main monument entry in src/data/monuments_406bce.js labels a possible State Prison, with an inferred 5.3° bearing and completion around 450. It supplies no separate annex date. The default call in src/world/athens_monuments.js at 8626 reaches src/arch/poros-building.js at 14–26 and 104–113. The annex takes two computed bays on that same axis, 8 × 10.384 m, with top 3.36 m above its base datum, pitched roof and a north door. src/core/collision_world.js at 391–395 includes the same solid in camera and walking collisions. These are reconstruction choices. No workshop activity follows from this shell.

Ask the owner to isolate the dated junction from the disputed occupation, retain later floors outside the 406 default and document the architectural hypothesis in scene findings. Obtain independent period and survey decisions before changing the mass and collision together. Verify nearby doors and streets in matching Chrome passes both ways with and without inhabitants. This source check makes no live visual or access claim.

Ran 28 tests with no failures, including extraction anchors against the publication and a plan probe. PDF pages 35 and 162 were also inspected visually. The local source stays outside the repository.

```sh
BATH34_YOUNG=/tmp/industrial22-young.pdf node --test --test-concurrency=1 docs/coordination/evidence/bath34date.test.mjs test/{poros-building,agora-quarters,reconstruction,historical-register}.test.mjs
```
