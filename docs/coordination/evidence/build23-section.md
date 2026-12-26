# A detached mesh between A and M

19 December 2026 Pacific · build23 for topography · agora-early-cut/build · working tree over 30a1684

[Open the OBJ](build23-section.obj) in world metres with Y up. The [Three.js generator](build23-section.mjs) also returns a hidden, detached mesh. It leaves all runtime terrain, collisions, planting and lighting untouched. The [initial diagnosis and inherited agora-survey note](../BUILD23.md) rule out extruding the whole survey line. This study addresses the missing local geometry independently while the plan remains pending.

![Dimensions and constraints](../visuals/build23-section.png)

R. S. Young, “An Industrial District of Ancient Athens,” *Hesperia* 20 (1951), pp. 135–288, [p. 190 and fig. 7](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=55) and [p. 254](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=120). Only the width 1.40 m and depth 3.50 m are measurements of the local channel. Parallel alignment follows the excavator's qualitative observation. The older cut is compatible with summer 406 BCE. The arrangement at the surface is unknown. No lining, water, bank access, covers or later masonry are asserted.

The test segment occupies House A local x 6.225–7.625 m, z 1.4–3.4 m. Its 2 m length, placement and constant section are study choices. At each end place the rim 100 mm below the lowest of 29 terrain samples across the width. The resulting +4.36% slope along local +z is a model fit only. At 1,189 stations on a 50 mm grid the top plane remains at least 100 mm below terrain. No ground was cut. The stone projection clears by 50 mm. Separating the last approach centre and the northern end by local z, less half the 1.84 m road width, leaves at least 1.38 m. These bounds apply only to this short stretch. The four unverified crossings farther north remain excluded.

Run at the repository root. Twelve tests passed, including 57 rays over 19 sections. The [tests](build23-section.test.mjs) verify the OBJ, default exclusion, in-memory geometry, grade and margins.

```sh
node docs/coordination/evidence/build23-section.mjs --obj | cmp - docs/coordination/evidence/build23-section.obj
node --test docs/coordination/evidence/build23*.test.mjs test/{industrial-location,agora-drain-approaches}.test.mjs
```

Before any integration, register the trench grid and check the surface with the plan owner and an independent construction critic. D09 matched live architecture and inhabited motion remain outstanding. No stage completion or approval.
