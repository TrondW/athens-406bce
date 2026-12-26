# A joint street and workshop trial still fails at Poros

18 December 2026 UTC · R-0039 · marble-trial · advisory for agora-survey and roads-survey · summer 406 BCE

**Keep agora-marble-workers/locate open.** A street can pass close to all four model plots while failing the separate Piraeus and Poros checks. Neither trial is suitable for the shared register. [Plan detail](visuals/marble-trial-20261218.png) · [reproducible coordinates and checks](evidence/marble-trial-20261218.mjs) · [plot script](evidence/marble-trial-plot.py).

## What was tested

The [valley critique](INDUSTRIAL-VALLEY-TIES-CRITIC.md), [F047 review](MARBLE-LOCATE.md) and [Piraeus review](PIRAEUS-LOCATE-REVIEW.md) document [Young 1951](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf), pp. 149–165, 217, 228–230, 253–258. I tested those recorded relations using the existing model, without reading new points off the original plans. All measures are horizontal metres from the project origin 37.9715° N, 23.7267° E, X east, Z south, Y up. No registered elevations, walk test or mesh changes.

Hold the Piraeus junction at (−445, −315). Keep the Poros outline, align the local C frame to the Poros north edge (0.09225 rad clockwise from east, previously 0.49), rotate all adjacent plots together without scaling, and try its southwest corner opposite the square midpoint at local (20.50, −15.11). Place a hypothetical street bend west of F/E, square, D and C. Branch across the square into the existing dead end. Extend the drainage search only in the experiment, north past E. These choices are fitted assumptions. The second trial also moves Poros and the entire assembly 22 m toward the F corner with largest initial residual, (+20.03, +9.10). That exhausts the nominal Poros search radius. Search radii are sensitivity scales only.

| Distance in metres | Present F047 and parcels | Poros held | Split shift |
|---|---:|---:|---:|
| E / F to street | 21.74 / 26.27 | 2.00 / 2.00 | 2.00 / 2.00 |
| C / D to street | 3.49 / 10.44 | 2.00 / 2.00 | 2.00 / 2.00 |
| Square to street | 14.79 | 1.70 | 1.70 |
| Square to Poros | 15.44 | 2.27 | 2.27 |
| Square to fixed junction | 97.83 | 92.62 | 93.75 |
| Poros to Piraeus | 53.11 | 53.11 | 48.63 |
| [Modern locality](https://topostext.org/place/380237BPri) to Poros edge | 1.95 | 1.95 | 22.74 |

Distances are nearest outline gaps, sampled every centimetre or finer, with at most 5 mm sampling error. Model fit alone explains the approximately 2 m half-widths. The new stub from junction to C reaches 29.97 m from F047 with Poros held, 11.98 m in the split trial (12.09 m from the Agora trace). This is one-way distance. The western continuation and gate are unresolved. Increasing the hypothetical local Poros x from 20.50 to 21.00 m raises maximum F displacement from 26.81 to 27.28 m, beyond its nominal 27 m. The proposed fork retains the 0.90 m stop before A but crosses the early-cut search axis. Its proximity to that axis cannot demonstrate a safe passage. The B/C join remains unresolved.

## Next control

Holding Piraeus fixed, any rigid translation of Poros within 22 m leaves **at least 31.11 m** to that polyline by the triangle inequality. A 26 m translation of the square likewise leaves at least 71.83 m to the junction. Young's approximately 50 m refers to a later bridge, so it cannot determine the crossing. Register the early junction, Poros north face, northern fill pocket, square and western bend together from a scale-bearing plan with a withheld tie. Test the B/C correction in that frame. Omit later bridge, channel, parapet and Roman line. Independent survey review and field validation remain outstanding.

Run `node docs/coordination/evidence/marble-trial-20261218.mjs` for coordinates, sensitivity, assertions and SHA-256 inputs (Agora fd55a42cf80f, roads 41f9ab1f94f3, ENU 38cc79985168). The existing industrial-houses, industrial-access, agora-quarters, reconstruction, athens-board and athens-timeline suites passed 35 tests. Run the plot with Python 3 and Pillow on macOS before publication only.
