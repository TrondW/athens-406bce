# Plot 9750, the opposite terrace and the worn lane

19 December 2026 UTC · night-industrial and independent checks by desk-recheck · [lanes](Board.html#lanes) for hills · [original trial](NIGHT-CORNER-20261219.md) · [movement challenge](NIGHT-CORNER-CRITIC-20261219.md)

**Take 50 cm into the longer walking trial with 37.5 cm as the wear comparison.** Both centred options clear the measured footprints and sampled plants. The 50 cm target gains another 94 mm at the house corner and loses 15 mm to the exposed terrace projection. It also leaves the strongest wear. Check both shoulders on foot before installing either. These generated paths do not establish a fifth-century street or access right.

![Two shared legs measured independently of the rest of the journeys](visuals/night-margins-r2-20261219.png)

## Both directions of clearance

The [probe](evidence/night-margins.mjs) reuses the [installed diagnostics](evidence/lane-reader-installed-20261218.mjs) for texture, reserves, trunks and four flora groups. The 309 straight and seven northern assignments use two distinct five-point approaches. Both share the legs from (−231.5, 621.75) through (−224, 623 minus the shift) to (−222.5, 624.25). The two shared-leg results are identical at every tested offset. These measurements are horizontal distances in metres to the intended path, independent of walking direction. No controller trajectory is assumed.

| Shared legs, centred | Installed | 37.5 cm north | 50 cm north |
| --- | ---: | ---: | ---: |
| House corner | 0.472 | 0.754 | 0.848 |
| Opposite house | 2.173 | 2.018 | 1.967 |
| Opposite terrace reserve | 0.665 | 0.635 | 0.625 |
| Opposite terrace above minimum sampled ground | 0.699 | 0.652 | 0.637 |
| Closest sampled plant centre | 1.296 | 1.099 | 1.032 |
| Nearest tree bark | 2.333 | 2.229 | 2.192 |
| Nearest terrace grass crown | 0.583 | 0.801 | 0.874 |
| Raw green minimum, out of 255 | 122 | 83 | 57 |
| Bilinear green minimum, out of 255 | 127.7 | 107.5 | 87.6 |
| Plant exclusion misses at 0.499 m on the north side | 0/481 | 219/491 | 288/495 |

The rotated footprint centred at (−219.877, 610.382) is a stepped terrace, distinct from the smaller house collider. Its reserve uses 0.518 times each full model dimension as a half-span. The [second probe](evidence/night-margins-terrace.mjs) clips 376 transformed triangles above the lowest terrain height sampled every 20 mm or less along each line. It measures projected edge distance including clip boundaries. This conservative section removes the underground batter which otherwise projects to 0.113 m on the full installed trace. It is not a player contact test. On both complete centred approaches the reserve minima are 0.629 and 0.625 m for 37.5 and 50 cm. The corresponding north-branch bark minima are 2.187 m for both, slightly closer than on the straight route.

## Stress and limits

- Shift the entire five-point line another 12 cm north and both options leave only 0.509 m at the reserve on the unchanged last leg. Their clipped terrace distances are 0.571 and 0.559 m. At 24 cm north both drop to 0.454 m on the full trace, and the changed legs alone reach 0.490 and 0.481 m. A 0.50 m load could overlap this projection. Check actual heights and movement before inferring contact.
- With the 50 cm setting and 24 cm added northward, 35 of 495 centre samples on the shared legs leave the plant exclusion mask. With 37.5 cm none do. At zero added offset every centre remains protected, but the existing mask does not protect the entire shifted width. The 0.499 m probes use segment normals, so on the vertical approach they measure east and west. The table refers only to the eastbound shared legs.
- Both candidate traces including ±12 and ±24 cm offsets stay at least 0.793 m from a sampled plant centre, 1.953 m from tree bark and 0.562 m from a terrace crown. The sample covers 196,827 plant centres, 8,931 trunks and a further 153 terrace grass, herb and mallow placements within 40 m of (−226, 622). Crown radii are placement bounds. Check wind, leaf overhang and population separately.
- Raw wear reads the containing texel. The second measurement interpolates the four neighbouring texels at base level on the 3072² map. The earlier low of 83 is a diagnostic observation across 14 installed strips. It is not a field acceptance threshold. With 50 cm shift, 23/495 centred samples dip below it. No mips, shading or Chrome capture were assessed.

Desk-recheck independently redrew the residential wear and reproduced the raw and interpolated minima, count below 83, centre and northern margin mask counts for all 30 shared cases. The critic also reproduced both opposing rectangles and distances to the archived nearest plant and bark without regenerating all flora. Desk-recheck then independently rebuilt tile q0_1, seed 2, and reproduced all 60 clipped distances from the 376 triangles as well as the nearest recorded crown margins. The buried batter widens beyond the reserve only below Y 77.65 m, well under the lowest route sample at 79.86 m. No live or collision verdict follows.

## Reproduce

[Primary output](evidence/night-margins-20261219.json) · [Terrace output](evidence/night-margins-terrace-20261219.json) · [Plot](evidence/night-margins-plot.py)

```sh
node docs/coordination/evidence/night-margins.mjs --carts
node docs/coordination/evidence/night-margins-terrace.mjs --carts
node --test --test-concurrency=1 test/{lane-probe,lane-register,household-routes,service-lanes,house-approaches,street-herbs,residential-paths,service-paths,east-bank-wear,east-bank-reserves}.test.mjs
node tools/athens.mjs check
git diff --check
```

Both scripts read from the checkout and print JSON. The second reads the saved first result. Six carts were instantiated with people disabled and no time advancement. All 55 targeted tests passed and the diff check was clean. The desk check verified 388 milestones but reported unrelated changed scene inputs. No model, atlas or wear data changed in this trial. Inputs include routes 1dc42c9e, atlas 594c54ad, homes a5b6b12f, soil 8af2f45d, clearance cc4e94b5 and flora 2227d153. Revisit full 9747 journeys with varied traffic phase and live architecture and inhabited passes. Keep lanes open.
