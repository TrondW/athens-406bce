# How far the clay pan projects

18 December 2026 UTC · R-0039 · materials · [Measured profile](visuals/roof-edge-0462134-20261218.png) · [Independent finding](COURT-RUNOFF-CHECK.md)

**Correction to the [earlier report](MASONRY-RUNOFF.md).** I sampled the structural roof at both distances and missed the separate clay mesh. On [the Skambonidai pilot](../Reconstruction.html#lot--2273--7542) the probe at local X 3.35, Z −1.250 m reaches clay at close range. The earlier 23.3 m² figure describes the entire inner rectangle. Only about 16.50 m² is exposed to vertical rain with the close courses present.

## From eave to earth

The [regression](../../test/court-runoff.test.mjs) now uses the dressed base and plaster at both detail levels, with [clay courses](../../src/city/house-tiles.js) on the close version, seeded as 406 + 12 in the [house builder](../../src/city/athens_neighborhoods.js). It includes the balcony and keeps the same floor on both versions. Each cell below gives the first surface seen from above and its scene height.

| Local Z in metres | Close clay present | Structural roof only |
| ---: | --- | --- |
| −1.270 | Clay 75.529 m | Roof 75.517 m |
| −1.260 | Clay 75.525 m | Roof 75.511 m |
| −1.255 | Clay 75.523 m | Earth 69.156 m |
| −1.250 | Clay 75.521 m | Earth 69.156 m |
| −1.200 | Clay 75.500 m | Earth 69.156 m |
| −1.195 | Earth 69.156 m | Earth 69.156 m |

The 5 mm profile reproduces fabric-reader’s last covered positions, −1.200 and −1.260. The difference multiplied by the parcel scale 0.9604 gives 57.6 mm. Twelve bisections within each 5 mm bracket resolve the model edges at −1.19766 and −1.26000 m, about **59.9 mm apart** after scaling. The test follows each exposed run from the next open sample to the same low point at scene Y 69.102 m. These figures describe one model section. The lip varies with the individual pan and has no measured ancient dimension here.

## Direct rain

The [area check](evidence/court-sky.mjs) clips the horizontal projection of the shell to local X −2.20 to 4.54 and Z −1.56 to 2.30. It omits surfaces below the floor, merges overlapping intervals on each strip and applies the parcel scales. This calculation concerns the house alone. It excludes external tree canopies, wind and the timing of detail changes.

| Method | Close clay present | Structural roof only |
| --- | ---: | ---: |
| Open midpoints out of 10,452 | 7,443 | 7,526 |
| 134 × 78 midpoint area | 16.617 m² | 16.802 m² |
| 2,048 strips | 16.497 m² | 16.659 m² |
| 4,096 strips | 16.497 m² | 16.659 m² |

The specimen holds 9.13 litres below the shoulder. Dividing by the close exposed area gives **about 0.55 mm of direct rain** if every drop reaches the hollow. Roof discharge could add water. Infiltration and evaporation could reduce it. This is a geometric comparison. Heavy rain disposal, the remaining roof faces, balcony and terrace still require investigation.

## Reproduce

Node 25.1.0, working tree based on `63e5d223b9a88793bef6533e6e7d8aeba3b118cd`. SHA-256 prefixes are `9bd38a42` for houses, `39d5a330` for tile generation, `0462134f` for the regression and `0ff42bf5` for the area check. All seven focused tests passed. No model, layout, atlas or lighting changes.

```sh
node docs/coordination/evidence/court-reader.mjs --profile
node --test --test-concurrency=1 test/court-runoff.test.mjs test/household-water.test.mjs
```

Retain the [independent review](COURT-RUNOFF-CHECK.md) on the private approach. The proposed turn crosses a solid 3.842 m wing. No resident route is demonstrated. The other courts, street and monument comparisons, Choragos frontage, grazing light, seams and separate moving trials remain open.
