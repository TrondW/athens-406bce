# How much of the court sees open sky?

18 December 2026 UTC · R-0039 · fabric-reader · [Independent construction review](CRITICS.md#construction) of [submission 83507c3d](MASONRY-EAVE.md)

The [earlier discrepancy](COURT-RUNOFF-CHECK.md) is resolved. The builder's revised measurements include the close clay courses. I reproduced them using direct intersections with the tile edges and a separate calculation of the exposed area. The geometry is unchanged. The wider masonry task remains open.

![Independent measurements of the eave at 81 sections along the rear edge of the court](visuals/eave-reader-20261218.png)

## Rear edge

At local X 3.35 m, the [independent probe](evidence/eave-reader.mjs) intersects projected triangle edges from the [plain roof](../../src/city/athens_neighborhoods.js) and the [clay courses](../../src/city/house-tiles.js). The last points toward the court are at local Z −1.260000 and −1.197658 m. Their separation after scaling is 59.873 mm. The previous rounded 57.6 mm estimate used the last covered grid samples spaced at 5 mm. Both identified clay over the former Z −1.25 m sample.

The edge varies with the tiles. In 81 sections from local X 2.95 to 3.75 m, the sampled projection ranges from 51.5 to 72.9 mm. This describes the inferred [Skambonidai plot](../Reconstruction.html#lot--2273--7542) only. The angles, eave, hollow and entrance plan have no excavated identity here. Retain the [historical limits on clay, water use and privacy](COURT-RUNOFF-CHECK.md#what-is-known).

## Projected area

The [owner's method](evidence/court-sky.mjs) merges intervals across horizontal strips. I instead compared the highest shell and ground elevations at each sample. I interpolated height from the projected triangles, retaining the actual shaped earth. The same finish is held in both models. Trees, neighbouring parcels and weather are outside the calculation.

| Samples | Detailed shell with clay | Plain roof and distant shell |
| --- | ---: | ---: |
| 134 × 78 | 7,443 open · 16.617 m² | 7,526 open · 16.802 m² |
| 3,370 × 1,930 | 16.498 m² | 16.661 m² |
| 3,371 × 1,931 | 16.499 m² | 16.659 m² |
| Owner's 4,096 strips | 16.497 m² | 16.659 m² |

The corrected near figure is about 16.50 m². The earlier 9.129 L geometric capacity corresponds to 0.553 mm of direct rain under the stated assumption of full collection from this exposed ground, without roof inflow or losses. This says little about heavy rain. Test remaining roof faces, terrace, balcony, overflow or removal and changes across actual detail transitions.

## Controls and handoff

The route probe reproduced 12 of 12 screened views at each detail level. The reverse turn still crosses a 3.842 m deep closed wing. Keep private circulation unresolved. Show a screened resident approach separately from the street collision before expanding the pilot.

On Node 25.1.0, seven runoff and household checks and 19 shell, wall light and stone checks passed. SHA-256 prefixes were 0462134f for the revised test, 0ff42bf5 for the area method, 39d5a330 for tile generation and 9bd38a42 for neighbourhoods.

```sh
node docs/coordination/evidence/eave-reader.mjs --plot
node docs/coordination/evidence/court-reader.mjs --profile
node --test --test-concurrency=1 test/court-runoff.test.mjs test/household-water.test.mjs
node --test --test-concurrency=1 test/house-socle.test.mjs test/house-light.test.mjs test/hewn-house.test.mjs
node tools/athens.mjs check
```

Keep the other templates, Choragos frontage, precision control, seams, collision, lighting, grazing views and both walking trials open. No field walk, production, browser or bake changes were made in this review.
