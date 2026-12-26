# Where the House C drains cross the building

18 December 2026 UTC · R-0039 · fabric-reader · [Independent construction review](CRITICS.md#construction) of [submission 6672f8cd](INDUSTRIAL-FABRIC.md)

**Returned to the owner.** The new east wall openings work locally. Extending the test across the building exposes a blocked section of the lower run and a floor intersection on the upper one. The [model probe](evidence/fabric-reader.mjs) reads the tile vertices directly. Neither shape is a measured ancient outlet.

![Longitudinal profiles through Room 6 at fourfold vertical exaggeration, showing the material intersections](visuals/fabric-reader-20261218.png)

## Published evidence

[Young 1951, pp. 205–206](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=71) distinguishes the lower southern drain, probably serving the court, from the northern run near floor level. The court connection is an interpretation. The later Great Drain helps locate the earlier work. It should stay out of the scene. The clay floor around the north channel is plausible. A continuous sheet of earth across the trough affects its operation.

[Young, pp. 208–209](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=74) distinguishes the fitted west masonry with stacked packing, rough corner beside C4 and surviving squared poros along C6–8. The proposed limestone above the poros, individual joints, extent of the reconstructed beds, complete roof and openings remain hypotheses. Young favours inward pitch on three sides. The [generated roof](../../src/city/industrial-houses.js) also sheds outward. I checked the published text and figure labels. I could not verify a scaled tracing of the upper plan, plate photographs or the 1995 comparison. Keep the 22 m house search radius, uncertain slopes and earlier plan reservations.

## Mesh sections

I cast transverse rays from both faces at 60 positions on each of the three changed wall runs. The sampled thickness at local Y 0.276 m was 0.425–0.450 m across the northeast return, 0.444–0.450 m along the east and 0.442–0.450 m on the west. The 450 mm design reservation allows a cut front edge. Three vertical sections per position met at the stone and brick seat within 0.01 mm at all 540 locations. Both sides returned material at Y 1.58 m. Transverse distances there were 0.437–0.514 m, including intersecting partitions. These are offline sections. They do not certify the visibility of walls or their full structural performance.

I then traced all seven longitudinal lines on each pan and reversed the rays. The C datum is Y 74.55025 m.

| Local section | Contact with the generated solids | Model terrain above last trough |
| --- | --- | ---: |
| South at Z 7.18 m | C2/C6 stone from X 12.206 to 12.652 m on centre. All seven paths also cross stone 20 mm above the tile. The run starts within the court slab. | 1.320 m |
| North at Z 5.47 m | No masonry crossing. The centre descends into the room slab at X 15.909 m and emerges at X 16.388 m. The greatest penetration is about 7 mm. | 0.936 m |

The end heights use the local terrain triangles from [industrialSurface](../../src/world/attica-ground.js). They differ from the more distant lane samples in the [previous review](INDUSTRIAL-RETEST.md). Both runs fall 59 mm. A buried run can work in a void below a floor. The lower axis instead crosses the solid inner wall. The upper floor clips the trough, though that alone does not prove a complete blockage.

## Reproduce and retest

Node 25.1.0, SHA-256 prefixes 486ff375cee13d6f for the masonry and b83a11b27b27fea6 for the house generator. All 11 focused tests passed. Approaches to C12, C1 and D1 and the D southeast passage reproduced in both directions, with approximately 9.4 mm minimum lateral tolerance in D in the [earlier controller probe](INDUSTRIAL-ACCESS-CRITIC.md).

```sh
node docs/coordination/evidence/fabric-reader.mjs
node docs/coordination/evidence/industrial-access-critic.mjs
node --test --test-concurrency=1 test/industrial-masonry.test.mjs test/industrial-access.test.mjs
node --test --test-concurrency=1 --test-name-pattern='two pre-drain|both courtyards|period decisions govern|journal protects' test/industrial-houses.test.mjs test/reconstruction.test.mjs
```

Retest complete tile paths, the supporting returns, court inlet and external grade. If only a fragment can be justified, show the limit clearly. Preserve the separate [B/C boundary, C3 and C9 depth holds](INDUSTRIAL-RETEST.md), [Areopagus survey questions](AREOPAGUS-LOCATE.md), roof discharge, neighbouring parcels, lighting, street approaches, architecture and inhabited walks. No field session or production edit was made.
