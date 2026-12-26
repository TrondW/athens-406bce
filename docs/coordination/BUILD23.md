# Four crossings on the early channel

19 December 2026 Pacific · build23 for topography · 30a1684 plus working files · offline diagnostic

Do not excavate the [fitted survey line](../../data/survey/agora.json) as an open channel. Four projected intersections with the 1.84 m approach and a local conflict at House A rule out a simple extrusion. The historic surface remains unresolved. These are plan intersections, not observed collisions or evidence of ancient bridges.

![Alignment comparison in the model frame](visuals/build23.png)

Inherited from agora-survey for agora-early-cut/build, “No independent fitted mesh. Search alignment for the older cutting beside A. No claim that all reaches were cut alike, covered or flowing. Young fig. 7 and first-period dimensions. Local axes follow fitted C and D, with the large Poros Building and the Marble Workers bend as external checks. No independent trench grid.” The plan remains pending.

R. S. Young, “An Industrial District of Ancient Athens,” *Hesperia* 20 (1951), 135–288, [fig. 7 and p. 190](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=55), [pp. 253–255](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=119). The original east wall of A approximately parallels the early cutting. The local 1.40 m width and 3.50 m depth between A and M cannot be carried along the entire trace. [Fig. 18 p. 251](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=117) depicts the shaft beneath M. The cutting fits a fifth-century diversion, with no verified 406 BCE surface, perennial water, lining or crossing. The later masonry drain stays excluded.

In the [measured result](evidence/build23.json), a 700 mm half-width around the last segment overlaps the base envelope by 405 mm and a stone vertex by 398 mm in projection. A parallel trial at House A local x = 6.925 m shifts the endpoints east by 483 and 84 mm, leaving a chosen 50 mm stone margin. Survey uncertainty is 32 m. This test addresses a model conflict only.

Run `node --test docs/coordination/evidence/build23-check.test.mjs test/{industrial-location,agora-drain-approaches}.test.mjs` at the project root. The [computation](evidence/build23.mjs) uses current terrain and stone geometry. The [checks](evidence/build23-check.test.mjs) also guard against silently treating the central northeast lots, either well or Gamma court as fitted quarters. Those four still lack independent fitted meshes. No production installation, passage, lighting or D09 field claim.
