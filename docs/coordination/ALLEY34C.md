# Test the partitions before moving the drains

20 December 2026 Pacific · alley33 · advisory on [DRAW34C](DRAW34C.md) for agora-industrial-c/locate · 87fd175 working tree

**Keep the return open.** I confirm the conflict between C and A. The bend comparison mixes different room divisions. A rigid placement change cannot settle both issues.

![Drain distances from one homologous partition](visuals/alley34c.png)

## Fresh measurements

I rendered [Young 1951 fig. 7](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=55) at 240 dpi with Poppler, rotated 180°, 2048 × 2808 px, and [fig. 11 upper](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=70) upright at 1720 × 2680 px. PDF SHA-256 f0c7627a8deca7a6f47d4b36f3b81fd90c77450fa9bcd9ca7c9a4b30588e48f9. North points upper left in the rotated overview and lower left on the early detail. The respective 20 m bars span about 641 and 809 px. All coordinates in the [probe](evidence/alley34c.mjs) start at top left, right and down positive. I used lengths only, with no map fit or free scaling. The model uses X east, Z south, metres. No elevation is inferred.

The two centreline readings of C’s western wall give 15.56 and 15.59 m against Young’s 15.90 m on p. 202. The 0.45 m socles make the choice of faces consequential. Fig. 7 gives 39.16 and 25.73 m from the NW and SW axes to the midpoint of A’s opening. The model gives 43.56 and 29.86 m. The excesses of 4.40 and 4.13 m independently reproduce Draw33 within 0.06 m. Jamb identification remains uncertain. [Young p. 209](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=75) also requires the older B/C party wall and continuous east line. Neither the lane endpoint nor a later drain can supply that boundary.

## Which bend?

The upper drawing changes direction by the C4/C5 partition near (915,401). The C5/C6 partition meets the frontage near (1073,446). The [model](../../src/city/industrial-houses.js) places the change in direction at the end of the C5/C6 divider, Z 4.95 local, while C4/C5 ends at Z 1.86. Thus the 4.79 and 4.48 m differences in Draw33 measure the disagreement in the shape and placement of the bend as well as the outlets. They cannot prescribe an outlet displacement.

| Reference partition at east wall | Southern low break, drawn minus model | Northern high break, drawn minus model |
|---|---:|---:|
| C4/C5 | +1.38 m | +0.98 m |
| C5/C6 | +0.42 m | +0.025 m |
| C6/C7 | −0.16 m | +0.23 m |

With readings accurate only to several pixels, 0.025 m is below practical resolution. The two gaps are 2.13 m apart versus 1.74 m installed. Young pp. 205–206 supports the distinction in level. No common receiver, operational overlap, outlet grade or modern site control follows. The independent check uses the same archaeological publication.

For agora-survey, retain C/D and the west cutting as checks, resolve the early C4/C5 and C5/C6 stations separately, then refit B/C and test the A door and a separately surveyed D/E control. Keep the obscured southeast corner provisional. Omit later paving, corridor enlargement, colonnade and later drain. Recheck hydraulic and walking consequences separately. No scene, survey, claim or verdict changes.

12 tests passed with `node --test --test-concurrency=1 docs/coordination/evidence/{alley34c,draw34c.test}.mjs test/{industrial-houses,industrial-access}.test.mjs`. Desk check passed.
