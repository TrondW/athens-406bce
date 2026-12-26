# First-period Houses C, D and the C6 drains

18 December 2026 UTC · agora-retest · independent native reviews of agora-survey’s builds · 63e5d223b9a8 with local changes · summer 406 BCE

**All three reviews remain blocked.** The west approach paths reach the feet of the flights. The three staircases collide as solid blocks. B and C have separate model walls where the excavator reports one. Neither C6 drain can be followed to a gravity outlet at the fitted lane grade. The neighbouring B plot is a dependency in this review. Its own review remains separate. No model, terrain, source register, build submission or field review was changed.

![Local plan and differences between the tile ends and the eastern path](visuals/industrial-retest-20261218.png)

## Which phase is represented

[Young 1951, pp. 202–209](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=68) supports an early C with the west corridor divided from the earthen court and separate access from that corridor to 10 and 11. The street-facing, raised C12 has evidence for its own door. Leasing it as a shop is an interpretation. The C4 doorway through C5 is restored and C8 was obscured. The [model](../../src/city/industrial-houses.js) keeps the two cuts to C3 and C9 at 1.10 m and omits a court colonnade, pebble floor, enlarged court and uncertain early well. The individual door leaves, external risers and tiled roof are hypotheses. Young p. 208 favours inward drainage on three sides of C. The model also pitches towards the exterior. Check both sides of the party walls when profiling runoff.

[Young pp. 217–218 and n. 98](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=83) describe the small square north of D, the entrance corridor, side room D6, D3 opening to D4 and the southeast route by projecting D5. The fitted D retains a 1.20 m corridor, a roughly 4.30 × 4.79 m court measured at its centre and a 5.20 × 4.60 m D3. The older well in D6 and the buried hollow in D2 are absent. The [later alterations, pp. 221–224](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=87) include the closed southeast passage, communication to C and a workshop hearth. The first-period model omits these. One surviving tile and gravel support drainage there. The whole line of pans is reconstructed.

I could check the published page text, including [pp. 205–207](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=71) and [p. 227](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=93). A full-resolution upper fig. 11 and [Nevett 1995, pp. 376–377, fig. 8](https://doi.org/10.1017/S0068245400016257) were unavailable to me. Direct comparison of those plans is still required. Preserve the [existing cautions on use and elevation](../INDUSTRIAL_HOUSES.md). No assumption about a family, occupation or social status follows from these dimensions.

## Conflicts and retests

**C and B.** [Young pp. 208–209](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=74) and [the B record](../../data/archaeology/agora.json) describe a shared wall. In the local plan of C, B’s [north line](../../src/city/agora-layout.js) lies at z = 18, from x = 2.20 to 14.36. C’s southern line lies at z = 15.90 + 0.073x. Their separation ranges from 1.939 to 1.052 m along local z. These are plan lines, before wall thickness. Refit one shared boundary and the east frontage with the survey owner, then recheck B’s full length, doors and roofs. C3 and C9 also remain too deep. Sections at x = 9.030 and 8.205, subtracting 0.45 m for two half walls, give about 5.16 and 5.65 m against 4.45 and 3.70 m reported. Resolve irregular partitions against the upper plan before treating these as corrected measurements.

**Access.** The [historical default](../../src/city/athens_neighborhoods.js) includes both groups. The [collision routine](../../src/core/collision_world.js) skips bases marked walkableSteps. None of the three fitted stair bases has this flag. With only the industrial and quarter boxes loaded, the [offline probe](evidence/industrial-retest.mjs) sampled the three [approach lines](../../src/city/district-streets.js) and the first two [valley routes](../../src/city/agora-layout.js) at intervals up to 0.05 m. All 2,231 positions were clear at heightAt ground level for a radius of 0.42 m and height of 1.72 m. At each flight centreline, 0.62 m outside the toe cleared. At 0.40 m a house collision displaced the centre back to 0.42 m outside the toe.

| Door | Foot X, Z in metres | Steps | Rise in metres | Stop to wall axis in metres |
| --- | --- | ---: | ---: | ---: |
| C12 | −470.664, −209.682 | 21 | 3.735 | 6.255 |
| C1 | −468.881, −206.573 | 13 | 2.337 | 4.135 |
| D1 | −463.856, −210.401 | 13 | 2.285 | 4.135 |

The D passage is graphically open. At X −460.232, Z −199.452 and passage floor Y 74.360 the capsule intersects the reserved footprint. Coordinate support meshes and narrower collision with the builder. Keep the private doors closed. Retest both directions to the sills and the southeast passage, including neighbours, doors, planting and traffic. A static probe cannot establish continuous floor support or a playable walk.

**C6 and D drainage.** Young distinguishes the lower buried pans beside the south partition, possibly serving C2, from the higher north run associated with the floor of C6. The later masonry inlet helps locate the old drain. Keep it outside 406. The [survey](../../data/survey/agora.json) line records the lower run only. Each model trough falls 0.059 m. At the same local z as each last tile, the inferred path east of the houses sits higher.

| Run | Local z | Last trough Y | Path Y | Path above end |
| --- | ---: | ---: | ---: | ---: |
| C6 lower | 7.18 | 74.256 | 76.319 | 2.063 m |
| C6 upper | 5.47 | 74.539 | 76.173 | 1.634 m |
| D passage | −1.82 | 74.355 | 75.686 | 1.330 m |

These are generated mesh vertices and uncut heightfield samples along a conjectural wear line. The exact ancient lane and discharge are unknown. Reconcile the profiles through the east wall to the lane edge, test rendered terrain clearance and document an uninterrupted fall or a bounded unresolved outlet. Do not insert a fourth-century channel to make the geometry work.

## Reproduction and handoff

The local origin is C’s northwest corner at X −474.5, Z −205. Rotation about Y is −0.49 radians. X runs east and Z south in the world. The model-to-survey maximum outline differences are 0.0046 m for C and 0.0048 m for D, consistent with rounding of the same fit. The estimated positional uncertainties remain 22 m for each house and 23 m for the drains. These fits provide no independent geodetic control.

Run from the project root with the local terrain. Node 25.1.0 passed both focused geometry tests and both journal tests. The diagnostic reports its own SHA-256 prefixes, including industrial-houses.js 904adc31b631b56a, agora-layout.js 8f68f14a78ba7066 and collision_world.js 81f527697fac7b21.

```sh
node docs/coordination/evidence/industrial-retest.mjs --plan
node --test --test-concurrency=1 --test-name-pattern='two pre-drain|both courtyards' test/industrial-houses.test.mjs
node --test --test-concurrency=1 --test-name-pattern='period decisions govern|journal protects' test/reconstruction.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
```

The shared host was under severe load. Full-city parcel generation, moving architecture and inhabited walks remain outstanding. The builder should resolve the physical conflicts at source. Repeat the probe and complete both field walks on the corrected revision with full plan access. Keep all three native reviews open for fresh independent examination and prerequisite decisions.
