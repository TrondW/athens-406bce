# South Road location after the civic correction

18 December 2026 UTC · R-0039 · survey-check · [Location record](../Reconstruction.html#roads-f085) · [Prior signatures](SURVEY-LABEL-RECHECK.md) · [Independent calculation](evidence/south-road-label-fit.mjs)

**Pass horizontal location alone.** Roads-survey submitted `fc43c81056933377cbe22d58e01ee3a632b0172e8fdf8406e66d7043db0a223b` at 09:44 UTC. I am independent of the location and the Hephaisteion correction. A fresh calculation with the current monument file preserves the two registrations, the central frontage and the gap at the Great Drain. Keep the 14 m horizontal estimate and the uncertainty of the earlier crossing. The construction critic must check the plan dependency separately.

![The modeled western end of South Road with Piraeus and Mikion approaches on the opposite side of the Great Drain](visuals/south-road-survey-check-20261218.png)

## Evidence and precision

I checked the north arrows, 100 m bars, South Stoa and fountain positions on the restored plans in [Shear, fig. 2](https://www.ascsa.edu.gr/uploads/media/hesperia/147938.pdf#page=3) and [Gadbery, fig. 1](https://www.ascsa.edu.gr/uploads/media/hesperia/148235.pdf#page=2). In [Ficuciello §2.59, pp. 187–188](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=189), the Classical frontage runs between public buildings to the north and private premises to the south, with narrower connecting lanes. A later encroachment cannot set its width in 406. I could not reopen Young's full paper during this retest. I retained the [earlier source review's](SOUTH-ROAD.md) crossing uncertainty. No bridge has been added.

I used the [recorded plan readings](../ROAD_EVIDENCE.md), checked the monument coordinate source and solved for scale and rotation using all ten differences between the five control pairs. I used the mean translation and withheld five further points, including South Stoa I. Reference origin is WGS84 37.9715° N, 23.7267° E, with X east and Z south in metres. The reported errors measure agreement of restorations with the model.

| Plan | Fit m/px | Bar m/px | Clockwise angle | Withheld RMS | South Stoa I |
| --- | ---: | ---: | ---: | ---: | ---: |
| Shear | 0.473095 | 0.473934 | −0.0433° | 5.528 m | 2.620 m |
| Gadbery | 0.475873 | 0.483092 | +0.0423° | 5.146 m | 3.787 m |

All nine fitted street points agree with the runtime road within 0.0054 m of rounding. This is internal agreement. The four central points sit 12.998 to 13.004 m behind the model's South Stoa axis. The prior survey's 14 m position estimate still governs the map. The model does not certify the ancient grade or exact door positions.

## Western junction

I compared each approach segment against every open drain segment. Minimum distances between axes measure 4.253 m on the Piraeus approach, 12.636 m at the Mikion turn and 9.756 m on South Road. The 5,292 residential traces plus the local lanes and streets left zero wear at both previous crossings and 32,760 sampled points along the coping. The [review replay](evidence/survey-label-recheck.mjs) tests those points. These results leave the shoulder at the Mint, drainage depths, access in motion and visual review open.

I ran both reproductions and all 51 checks below passed.

```sh
node docs/coordination/evidence/survey-label-recheck.mjs
node docs/coordination/evidence/south-road-label-fit.mjs
node --test --test-concurrency=1 test/agora-drain-approaches.test.mjs test/agora-drain.test.mjs test/south-stoa.test.mjs test/peiraic-street.test.mjs test/athens-board.test.mjs
```
