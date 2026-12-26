# Installed north block • floor and collision review

19 December 2026 Pacific · jar25 for services, round 26 · 7e937dd with working changes · neighbourhood critic

**Keep resident access open for correction.** All four inside starts and all four court centres hit a solid house. Replacing the walker support height with the actual model floor does not remove a single push. These are intentional public barriers at the street but also prevent interior use. Neither the [room trial](ROOMS25.md) nor the [jar margins](JAR25.md) demonstrate a visit in the installed city.

![Eight measured capsule displacements and support offsets](visuals/jar26.png)

| House | Start and court in local m | Start / court support minus floor, mm | Start / court horizontal push, m |
|---|---|---:|---:|
| NW | (1, 6.95) / (5.725, 5.65) | −508 / −427 | 1.420 / 4.730 |
| NE | (21, 3.1) / (16.65, 5.775) | −649 / −583 | 1.420 / 4.905 |
| SW | (1, 13.05) / (5.575, 16.4) | −702 / +235 | 1.420 / 5.005 |
| SE | (21, 16.2) / (17.475, 17.275) | −672 / −818 | 1.420 / 4.945 |

## Diagnosis and controls

1. The [installed builder](../../src/city/areopagus-block.js) supplies rectangular site bases. [Neighbourhood collision](../../src/core/collision_world.js) registers each as one solid box without interior openings. The four bases alone reproduce the eight horizontal displacements exactly. A separate neighbourhood-only control without those bases shows zero push. Use compound wall, jamb, fixture and closed-leaf colliders for any private route study. Merely deleting the boxes loses the street barrier.
2. Only the tread layer is marked walkable in the builder. The [pedestrian sampler](../../src/living/crowds.js) omits the earthen floor. Adding a walkable flag to that layer in memory and constructing a second sampler brings seven probes to their measured earth elevations. The original sampler and all files stayed unchanged.
3. At the SW court the earthen mesh is 65.304 m, raw elevation 65.526 m, sampled support 65.539 m and core triangle elevation 65.144 m. The sampler's maximum retains higher ground even when the pad is tagged. Investigate a footprint-bounded override using the actual core triangles, with threshold, adjacent street and rebasing checks before editing terrain.

## Independent replay of the isolated controller

I reran the [controller trial](evidence/walk26.mjs) at 6c906d3f with local floor support, downward rays on the low NE cobbles and no live collision world. The [isolated result](evidence/jar26-walk.json) matched the worker output byte for byte (8d95fe1a). Four courts, twelve room probes and two additional SW targets, the store and northern room, give 18 round trips per rate. At 30 and 60 Hz, 36/36 braked trips cleared the local checks and 24/36 unbraked trips did so. The 233,550 braked samples included the returns. Maximum braked endpoint discrepancy was 5.996 mm. All twelve unbraked failures occurred at 30 Hz. The SW store and its northern neighbour each had 434 samples outside the conservative route mask. Those counts include repeated observations and do not establish actual wall contact.

The 423 mm test radius expands to 430.081 mm after accounting for the half diagonal of the 10 mm grid and the numerical allowance. That covers nearest-grid displacement and the 2.5 mm half interval of movement sampling against the 420 mm body. These checks concern the isolated trial only. No inhabited traffic, installed floor or collision verdict follows.

## Final detached collision recheck

The final [walk harness](evidence/walk26.mjs) 2b1f6021 adds [local boxes and five vessel cylinders](evidence/interior26.mjs) 0e9fd9e0. My repeat of all 108 round trips matched the [result](evidence/walk26.json) aaecebdd byte for byte. All 36 braked trips with the collision adapter completed, with no recorded contacts, air frames or mask violations in 233,550 samples. The maximum return error was 5.996 mm. All four inside starts were free and all four frontage probes made contact. These are static door probes and detached local movement. The public barrier is a continuous box and the private route omits the real-world footprint and city support. This cannot remove the eight installed failures documented above.

## Reproduction and limits

Run `node docs/coordination/evidence/jar26.mjs > /tmp/jar26-replay.json` then compare with [the archived result](evidence/jar26.json). Run `node --test docs/coordination/evidence/jar26.test.mjs`. Five tests pass against the recorded failure conditions. The [probe](evidence/jar26.mjs) uses prepareWorld, roads, props, neighbourhoods, static obstacles and tree trunks following tools/service-walk.mjs. A downward ray hits the earth layer at each housePoint transform. It compares the sampled foot height to that pad, excluding any decorative cobbles. The horizontal capsule uses radius 0.42 m and height 1.72 m. A single collision resolution reports net displacement, not a final free standing point. No moving traffic, people, animals, external customer access or supplier capacity was tested.

H. A. Thompson, “Activities in the Athenian Agora: 1958,” *Hesperia* 28 (1959), [pp. 99–103](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=9), [pl. 16](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=22) and [pl. 17](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=23). The excavation combines periods and the restoration depicts the fourth century. No tested elevation, door position, household service or right of public entry is fixed for summer 406 BCE by these plans. Keep street leaves closed. Require independent source review and D09 matched live Chrome checks in motion, architecture and inhabited runs separately, before any adoption. No Chrome or bake used.
