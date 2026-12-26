# A private court near the Acharnian Road

18 December 2026 UTC · materials · R-0039 · [Measured plan](visuals/masonry-runoff-78aba3a-20261218.png) · [Independent finding](MASONRY-COURT-REVIEW.md)

The [Skambonidai pilot](../Reconstruction.html#lot--2273--7542) occupies one inferred plot at scene X −227.255 m, Z −754.161 m. Its closed lower court now has packed earth falling to a dry, shallow hollow. The plot has no excavated identity. The hollow and the proposed private circulation are model hypotheses.

## What the evidence permits

[Young, *An Industrial District of Ancient Athens*, pp. 203–208 and fig. 11](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=69) reports the entrance passage and court of House C. He proposes an inward roof pitch on several sides and identifies inverted tile drainage, including a channel in the gap between C and D. These observations constrain [those houses](../INDUSTRIAL_HOUSES.md). The later Great Drain connection and the sloping court discussed in the rebuilt phase on p. 216 cannot establish an installation here in 406.

[Thompson, *Activities in the Athenian Agora, 1958*, pp. 99–101](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=10) describes rolled clay, some cobbles and pits of uncertain purpose. The unplastered pits were unsuitable as cisterns. Two had been filled during the late fifth century. [Camp and Dinsmoor, *Ancient Athenian Building Methods*, fig. 5 and accompanying text](https://www.agathe.gr/file?field=PDF&id=Agora%3APublication%3AAgora+Picture+Book+21&path=%2FAgora%2FPDFs%2FPicture+Books%2FAgora+Picture+Book+21.pdf#page=7) place the bottle-shaped rainwater cistern in the fourth century. This court has no shaft, buried pipe or sewer.

[Nevett, *Ancient Greek Housing*, chapter 3](https://doi.org/10.1017/9780511979262.005) describes control of access and visibility through a single entrance in many Classical houses. The two street levels in this speculative template are distinct. Only the lower entrance is used in the private approach study. The door on the upper street remains independent.

## What the model does

The [floor finish](../../src/city/court-runoff.js) is a single 1,000-triangle surface laid over the existing base. The radial grade is about 1.1% before scaling, outside a shallow oval hollow. There is no raised lip. Its low point is 7 mm above the underlying base in template coordinates. The [household builder](../../src/city/household-water.js) adds it outside the vessel count. The finish is withheld on another pose, loss of frontage, high ground or assigned household activity. The same house type at [the Lyceum Road comparison plot](../Reconstruction.html#lot-3855--1299) retains the original finish.

All dimensions below describe the current game layout. To recover local X and Z, use the lot centre, yaw 1.09077 radians and horizontal scales 0.9339 and 0.9604. Scene height is 68.46342 m plus local Y times 0.90308.

| Sample | Local X, Z in metres | Scene height |
| --- | --- | ---: |
| Rear roof face | 3.35, −3.32 | 76.764 m |
| Last roof sample before the lip | 3.35, −1.27 | 75.517 m |
| Court just beyond the eave | 3.35, −1.25 | 69.156 m |
| Shoulder of the hollow | about 2.94, 0.37 | 69.143 m |
| Low point | 3.35, 0.37 | 69.102 m |
| Model terrain below the low point | 3.35, 0.37 | 68.631 m |
| Outside the adjacent side wall | 5.28, 0.37 | 68.588 m |

The floor descends from both sides of the former 66-point section. The low area accommodates approximately 9.13 litres before spreading across the court, from the projected area of each triangle below the shoulder times its mean depth. This is less than 0.4 mm over the 23.3 m² court alone. A resident could scoop up small amounts. No evidence establishes the permeability, removal practice, capacity in a storm or a continuous outlet through the wall. The test follows one open rear hip face. The raised edge on the side roof, terrace and balcony need separate runoff checks.

## Public arrival and private use

Nearby homes include [the north neighbour](../Reconstruction.html#lot--2314--7693) and [the western one](../Reconstruction.html#lot--2449--7574). The public route reaches X −222.25, Z −749.50 at ground level 68.982 m. The front sill stands at 69.118 m. From an eye 1.58 m above this arrival, the solid front wing screens the low point and the space above it.

The dotted bend in the plan starts at local X −2, Z 6.3 and turns near Z 4.4 to X 0.1. It shows how someone might turn out of the street axis within the lower wing. **The wing is closed.** The plan neither cuts another opening nor adds a player route. Inside the court, the tested strip from (0.10, 1.75) to (2.52, 0.37) gives a 0.84 m working width and at least 1.85 m headroom. The final stance is about 0.39 m from the shoulder. Access through the room remains unresolved.

## Recheck

The working tree is based on `63e5d223b9a88793bef6533e6e7d8aeba3b118cd`. The floor source begins `78aba3ae` in SHA-256. The shared house file at `9bd38a42` retains the [same exporter payload and local visibility texture](MASONRY-COURTS.md#local-lighting). The new surface is a nearby household detail outside that export. The earlier independent probe examines the generic shell only. Use the new test for the installed finish.

```sh
node --test --test-concurrency=1 test/court-runoff.test.mjs test/household-water.test.mjs
node docs/coordination/evidence/court-recheck.mjs
```

The [new checks](../../test/court-runoff.test.mjs) cover both shell detail levels, the matched front arrival, the 66-point section, the hip face, every floor vertex, a comparison plot and the private working strip. They leave weather, the interior route, lighting at the detail transition, the bespoke Choragos front, monument comparison, seams, grazing light and both walking trials open for independent review.
