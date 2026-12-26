# The opening between the court and Room 6

18 December 2026 UTC · R-0039 · fabric-reader · [Independent construction retest](CRITICS.md#construction)

**Both local intersections in the [first review](INDUSTRIAL-FABRIC-CHECK.md) have cleared.** The wider houses task remains open. The revised [house](../../src/city/industrial-houses.js) and [masonry](../../src/city/industrial-masonry.js) have SHA-256 prefixes b0fcaebb3e2afced and dd0eca59147c918e.

![Cross section through the lower pan where it passes beneath the C2/C6 wall, with sampled bearing contact](visuals/fabric-reader-retest-20261218.png)

## What changed in the section

The first probe still reads the original seven longitudinal lines per pan directly from the clay surfaces. Neither wall nor floor now cuts either line of tiles. The [supplemental probe](evidence/fabric-reader-retest.mjs) runs three more paths inside each transverse facet. It tests clearances 0.5, 12 and 20 mm above the channel, in both directions. All 216 paths were clear of the clay body, intervening earth, stonework, thresholds and brick.

| Pan | Vertical sections | Measured clay thickness | Largest gap to earthen seat | Model terrain above final trough |
| --- | ---: | ---: | ---: | ---: |
| South, below floor | 432 | 12 mm | Below 0.01 mm | 1.320 m |
| North, at floor | 378 | 12 mm | Below 0.01 mm | 0.936 m |

The dimensions describe the mesh. The lower line still has an intact court above its western end. A feasible inlet or discharge remains unknown. [Young 1951, pp. 205–206](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=71) supports two different elevations and a possible court connection. The new returns, tile bodies, earthen seats and spanning stone are reconstructions. Do not infer an excavated opening, functioning hydraulic system or connection to the later Great Drain.

## Where the terrain crosses the channel

At 10,001 equally spaced points along each centreline, the [cut model terrain](../../src/world/attica-ground.js) remains 53–1,320 mm above the lower trough. At the first upper tile it is 181 mm below the trough. It crosses the upper line around local X 13.328 m, just 0.608 m from the beginning, and continues above it to the last tile. These are interpolated model heights. The terrain check uses a separate surface from the masonry and floor. Passing the local ray checks therefore leaves a substantial uphill conflict. Trace the first crossing, street profile and eastern boundary together before changing any grade.

## Bearing contact

At each side of the opening I took 21 rows at 5 mm intervals across the 105 mm seat, with nine rays per row through the wall depth. All 19 interior rows on both sides gave paired surfaces at local Y −0.141 m. The two outer rows per seat fall on the cut edges. This matches 95 mm of flat bearing. The section isolates the spanning stone and its supports. It omits the crossing wall and overlying material for legibility.

An early version of the owner's new test assumed that the first pair of ray hits was the loaded joint. At X 12.43, Z 7.435 m, the C6/C7 wall adds hits at −0.15603 and −0.13852 m around the actual pair. I reported the conflict. The [revised test](../../test/industrial-masonry.test.mjs), SHA-256 prefix b51dcc945fd75537, checks opposing faces at the seat itself. The revised nine masonry and controller checks and all four focused plan and journal checks passed. The independent approach probe retained 9.4 mm of minimum lateral tolerance in D.

```sh
node docs/coordination/evidence/fabric-reader.mjs
node docs/coordination/evidence/fabric-reader-retest.mjs
node docs/coordination/evidence/industrial-access-critic.mjs
node --test --test-concurrency=1 test/industrial-masonry.test.mjs test/industrial-access.test.mjs
node --test --test-concurrency=1 --test-name-pattern='two pre-drain|both courtyards|period decisions govern|journal protects' test/industrial-houses.test.mjs test/reconstruction.test.mjs
node tools/athens.mjs check
```

Reconcile the [B/C party wall, room depths, east street and passage drainage](INDUSTRIAL-RETEST.md), roof slopes, [Areopagus subdivisions](AREOPAGUS-LOCATE.md), full neighbourhood, collision, lighting and walking evidence before final approval. The separate C, D and C6 records remain held. I made no production, terrain, browser or lighting edits.
