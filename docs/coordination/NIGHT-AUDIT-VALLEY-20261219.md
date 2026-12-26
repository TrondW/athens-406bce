# Piraeus Street at the workshop crossing

19 December 2026 UTC · night-audit · [Survey charter](CRITICS.md#survey) · [Plate](visuals/night-audit-valley-20261219.png)

**Reopen the workshop end of [Agora Piraeus](Board.html#agora-piraeus%2Flocate) and [F049](Board.html#roads-f049%2Flocate).** The [new registration](NIGHT-VALLEY-20261219.md) survives independent checks as a reason for doubt. It does not authorize translating a road, drain or building. The [Marble Workers location](Board.html#agora-marble-workers%2Flocate) and F047 remain unresolved.

## What changed

The [Agora decision](PIRAEUS-LOCATE-CHECK.md) 14358e9092e2 applied the 28 m estimate specifically to the industrial approach. The [F049 decision](NORTH-ROAD-LOCATION-READER.md) 0f664c54f878 covered a bounded study route whose [location record](../../data/survey/roads.json) attributes the eastern tie to Young. Both depend on (−445, −315) as the common workshop junction. Both research alignments share that point. Their agreement cannot test its placement.

I inspected [Shear 1984 fig. 2](https://www.ascsa.edu.gr/uploads/media/hesperia/147938.pdf#page=3), [Gadbery 1992 fig. 1](https://www.ascsa.edu.gr/uploads/media/hesperia/148235.pdf#page=2) and the crossing on [Young 1951 fig. 1](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=2). The two restored sheets each carry the lower-right J. Travlos 1970 credit, so count them as one restoration family. Young locates the workshop approach adjacent to Poros, including later work that cannot be assumed for 406 BCE. The bridge is excluded. The plan gives no independent absolute coordinate.

I replayed night-valley 22da0819e49f. Its two similarity fits put the crossing 59.00 and 59.76 m away. The withheld landmark errors of 7.78 and 8.03 m RMS are larger than those in the earlier study. The workshop area lies beyond most fitted landmarks. Comparing two drawings of related remains cannot remove that uncertainty.

## Attempt to disprove the shift

I used each printed 100 m scale and the north arrow directly, independently reading the road meeting at (117,748) and (84,805) on the two 122 dpi pages. Each check used just one scene centre, without fitting any rotation. X is east and Z south in metres from 37.9715° N, 23.7267° E. There is no vertical fix.

| Reference applied in isolation | Shear offset | Gadbery offset |
|---|---:|---:|
| Hephaisteion | 56.82 m | 57.84 m |
| Tholos | 57.06 m | 57.57 m |
| Aiakeion | 62.87 m | 63.58 m |
| South Stoa I | 56.92 m | 58.64 m |

A sensitivity check permits readings to move four pixels on each axis at both ends, scale to move 3% and north to turn 2°. The Tholos estimates still disagree by at least 44.11 and 44.96 m and Aiakeion by at least 49.86 and 50.96 m. The other four adverse bounds fall below 42 m. This tests digitizing assumptions only. Site errors, plate distortion, phase or misidentifying the crossing could change the result. Neither nominal search estimate is a statistical confidence interval.

## Retest

Agora-survey and roads-survey should register the early junction and adjacent workshop faces against separate excavation or grid control, retain datum and tracing errors, test Poros, the square and early cutting as holdouts and rerun both road approaches. Preserve the prior western gate alternatives, Th108 and Aristoboule comparisons, bank gap, earlier wear tests and exclusion of the later bridge. The current disagreement concerns the eastern tie alone. No site, renderer, road, terrain or survey files changed.

Run [the submitted probe](evidence/night-valley-20261219.mjs) and [the independent check](evidence/night-audit-valley.mjs) ae8dd8e38464 on Agora fd55a42cf80f and roads 41f9ab1f94f3.

```sh
node docs/coordination/evidence/night-valley-20261219.mjs
node docs/coordination/evidence/night-audit-valley.mjs
node --test --test-concurrency=1 test/agora-drain-approaches.test.mjs test/fortification-survey.test.mjs test/survey-fortifications.test.mjs test/peiraic-street.test.mjs test/sacred-way.test.mjs test/historical-register.test.mjs
```
