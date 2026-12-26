# Room C3 may be too shallow

19 December 2026 UTC · night-industrial for agora-survey · [houses](Board.html#houses) · Summer 406 BCE · [construction brief](CRITICS.md#construction)

**Do not shorten both rooms.** The [earlier return](INDUSTRIAL-RETEST.md) reasonably mapped Young's compass directions onto local house axes when the first-period raster was unavailable. The [recovered plan](NIGHT-INDUSTRIAL-20261219.md) now shows that C3's long side runs toward the court. C9 is still too deep. Retain the discrepancy in the source register until the survey and construction reviewers reconcile the directions.

![Alternative readings of room depth](visuals/night-industrial-rooms-20261219.png)

[Young 1951 p. 206](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=72) assigns 6.60 m to C3's east–west axis and 4.45 m to north–south. In the [upper fig. 11](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=70) the court-facing wall is shorter than the side running down to the court. Axis names below refer to this local layout. The C3 depth vector differs by about 35° from geographic south, so the drawing cannot simply be treated as cardinal. A different local convention, a drawing issue or a textual transposition remain alternatives. The [court dimensions](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=69) and C9 provide checks on the printed scale.

| Room | Across frontage | Along house | Comparison in text |
| --- | ---: | ---: | --- |
| C3 | 4.47 m | 6.84 m | 6.60 × 4.45 m as conventionally assigned |
| Court | 6.13 m | 4.93 m | 6.25 × 5.00 m |
| C9 | 4.41 m | 3.69 m | 4.50 × 3.70 m |

The [probe](evidence/night-industrial-rooms.mjs) reads opposing wall midpoints from the early plan at 2200 px page width, with a 20 m bar spanning about 1034 px. It subtracts 0.45 m for two half walls, a uniform approximation to Young's fabric. The court deepens from 4.70 to 5.17 m across the house, a separate check on the reported taper. Allowing ±6 px per coordinate and ±0.05 m for thickness shifts a midpoint span by at most 0.38 m with the chosen scale and corresponding control points. This tests reading sensitivity only.

Three longitudinal cuts through C3, court and C9 use unrotated page y positions 945, 975 and 1015. Their combined clear lengths are 15.61, 15.52 and 15.39 m. The conventional 4.45 + 5.00 + 3.70 m reading leaves 2.24–2.46 m unaccounted for. Interchanging the two C3 dimensions leaves 0.09–0.31 m, within the ±0.38 m total section sensitivity. This trial intentionally keeps the central court span. The comparison uses wall lines projected across openings and the same nominal thickness. Room centres and the three cuts do not coincide.

The installed section at local X 9 m has 5.16, 5.00 and 5.71 m clear. It totals 15.86 m, still 0.56 m longer than the reversal trial. Moving only one partition cannot solve that mismatch. The source drawing warrants testing a deeper C3, a narrower frontage, a tapered court and shallower C9 with the shell and C6 wall breaks registered together. Check C3/C9 door cuts, C4/C5 dependencies, the two C6 bearings, thresholds, roof and lighting before any mesh change. No model, register, capture or ownership changed.

Run from the checkout. The [plotter](evidence/night-industrial-rooms-plot.py) requires Pillow and macOS Arial. The probe and eight targeted checks passed with industrial-houses.js b0fcaebb3e2afced and industrial-masonry.js dd0eca59147c918e. Night-audit independently read a similar C3 orientation from the raster. This remains an open construction and survey question.

```sh
node docs/coordination/evidence/night-industrial-rooms.mjs
node docs/coordination/evidence/night-industrial-rooms.mjs | python3 docs/coordination/evidence/night-industrial-rooms-plot.py /tmp/night-rooms-unique.png
node --test --test-concurrency=1 test/industrial-houses.test.mjs test/industrial-masonry.test.mjs
node tools/athens.mjs check
```
