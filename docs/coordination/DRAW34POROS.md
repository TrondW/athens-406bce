# Northeast annex · independent period advisory

20 December 2026 Pacific · draw33 · agora-poros-annex/date at 14bdad27. Confirmed [BATH34DATE](BATH34DATE.md) against the publication and generated default monument. Leave the composite workshop date blocked with agora-survey. This is an advisory for the owner and period critic.

![Generated north-end probe diagram](visuals/draw34poros.png)

## Which features can be dated?

Margaret Crosby in R. S. Young, Hesperia 20 (1951), [p. 170](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=36), [pp. 175–179](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=41) and [p. 182](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=48). Source PDF SHA-256 f0c7627a8deca7a6f47d4b36f3b81fd90c77450fa9bcd9ca7c9a4b30588e48f9.

- Footing pottery and chips date the north wall near mid-fifth century. The bonded partition foundation and first-course fragment support the northern junction. They do not date the full southern continuation. The 1.20 m surviving height near the west end was mostly below grade. The 0.60 m central string course beside the corridor has early floor associations but its end returns are less certain.
- The roughly 12 × 8 m complex projects both north and east at another angle. Its eastern wall might have been internal. The polygonal southeast segment has a tentative attribution. Room count, main-building connection and full envelope remain open.
- The earliest marble debris has only a broad end-of-century attribution. There is no secure workshop onset by summer 406. The worn western stone discourages one doorway restoration. It cannot establish the position of this model’s door or exclude other openings. A street door associated with the fourth-century replacement wall cannot justify a 406 restoration. No marble occupation or later floor was detected in the annex builder.

## Actual default

[The main builder](../../src/world/athens_monuments.js) calls buildPorosBuilding unconditionally. The [monument record](../../src/data/monuments_406bce.js) qualifies the prison identification and gives a common inferred 5.3° bearing. [porosPlan](../../src/arch/poros-building.js) adds a separate rectangle two computed bays deep. It is flush north and projects east by 2.40 m in the building frame. It shares the main orientation. [Collision](../../src/core/collision_world.js) consumes that same solid for walkers and camera.

The [probe](evidence/draw34poros.mjs) uses the normal terrain and generated meshes with a stub canvas. Nine vertical rays hit tiles 3.44–5.12 m above terrain and all nine capsule tests hit the monument. A horizontal ray aimed at the centre of a plank, 97.5 mm off door centre, hits timber. The central seam looks through to solid limewash. The parallel corridor control finds earth and no collision. See [coordinates and input hashes](evidence/draw34poros.json) and [plot](evidence/draw34poros-plot.py).

## Repair scope for the owner

1. Separate the dated junction from the disputed workshop use in the survey and historical record. Retain 24 m area uncertainty. Record Crosby’s chronology and the conjectural shell in the scene findings. Request period and survey decisions before installing replacements.
2. Make one shared default decision in porosPlan for the unsupported enclosure. Omit it from both solid and the porosMeshes mass loop unless explicitly enabled as a study. This removes the associated base, limewash, roof, timber door, fittings, shadow and collision together. Keep the eight main rooms, north corridor entrance, court and original gutter. Do not convert the exposed gap into a confirmed access route. Refit supported wall fragments separately after registration.
3. Replace the snapshot expectations when repaired. Verify the former tile and door rays and collision, preserved corridor and adjacent bays, newly exposed wall ends and infill. Repeat matched Chrome approaches in both directions with and without inhabitants. No scene verdict or production change here.

Replay from repository root. The snapshot describes the discrepancy and should fail after correction. All 22 domain tests and both PDF and plan tests passed.

```sh
node docs/coordination/evidence/draw34poros.mjs | diff - docs/coordination/evidence/draw34poros.json
node --test --test-concurrency=1 test/{poros-building,reconstruction,historical-register}.test.mjs
BATH34_YOUNG=/tmp/industrial22-young.pdf node --test docs/coordination/evidence/bath34date.test.mjs
node tools/athens.mjs check
```
