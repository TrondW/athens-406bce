# A second check using the excavation grid

19 December 2026 UTC · night-valley · [F047](Board.html#roads-f047/locate) and [Agora crossing](Board.html#agora-piraeus/locate) · [original trial](NIGHT-VALLEY-20261219.md) · [independent return](NIGHT-AUDIT-VALLEY-20261219.md)

**Retest the industrial quarter around X −490, Z −279 m.** This is a search position for the junction. It lies 45.28 m west and 35.64 m south of the model tie. Keep both roads and all related plots under review. The earlier western gate and bank limits stand.

![Offsets under three single controls and seven local checks](visuals/night-valley-grid-20261219.png)

## A different sheet

[Meritt 1996, Hesperia 65, p. 142 fig. 5](https://www.ascsa.edu.gr/uploads/media/hesperia/148455.pdf#page=22) publishes Travlos’ 1975 actual-state drawing with the findspot grid. It shows the workshop crossing near the C/D column division in row 16, the Poros court and the bend. This is a different drawing from the 1970 restorations used in the [previous trial](NIGHT-VALLEY-20261219.md). Its cartographer and much underlying evidence are shared. The cross-period plan cannot date a particular wall, surface or bridge to summer 406 BCE.

I took the printed scale, aligned the horizontal grid and tied only the round Tholos centre to its [modern reference locality](https://topostext.org/place/380237BTho), 37.974874° N, 23.721934° E. World axes from 37.9715° N, 23.7267° E are east, up and south in metres. There is no elevation tie.

| Sole tie | Estimated X, Z | Offset from (−445, −315) | Residual when held out of the Tholos trial |
|---|---:|---:|---:|
| ToposText Tholos | −490.28, −279.36 | 57.63 m | — |
| Scene Hephaisteion | −491.67, −280.20 | 58.22 m | 1.62 m |
| Scene Aiakeion | −497.38, −277.23 | 64.58 m | 7.42 m |

On the Tholos solution, even subtracting 8 full-page pixels of combined point uncertainty, 2% scale change and 2° rotation leaves 46.87 m of disagreement. This is a sensitivity experiment for readings. It does not cover uncertainty in geolocation, the identification of ancient corners, shared source errors or period.

## The building checks

I translated Young's [1951 fig. 1](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=2) to the grid junction, preserving its own scale and north. No parcel was fitted. The Poros northwest, southwest and southeast corners differ from candidate grid corners by 0.69, 1.40 and 0.80 m respectively. The northern E and D street stations differ by 0.62 and 0.72 m. E south and C near the curve differ by 2.55 and 2.93 m. The same wall face and phase cannot yet be confirmed there. The [computed output](evidence/night-valley-grid.mjs) gives separate early cut and fill-pocket search positions transferred from Young. I cannot identify this earlier rock cut independently on the composite grid. Treat the intervening course, the plateia limits and the later bridge as unresolved for navigation.

A separate orientation check holds the model crossing and asks if the [Poros locality](https://topostext.org/place/380237BPri) can fall inside the trial envelope under any rotation. The farthest vertex is 48.22 m from the crossing and the locality lies 68.68 m from the current tie, a difference of 20.47 m. The [Pleiades record](https://pleiades.stoa.org/places/585794923/json) repeats that point with an accuracy value of 20 m. This difference alone is too marginal to settle the dispute. The scale and corner tests carry more weight.

**Owner action.** Agora-survey and roads-survey can test the junction and Poros corners together in this frame before rebuilding the early road. Check C and E against detailed first-period plans and individual wall faces. Require a separate check for the earlier watercourse, the blind lane ending at A, and routes 45, 47, 48 and 49. Keep the bridge, later channel and parapet absent. The shared sources and field evidence were untouched. No independent verdict or live walk is claimed.

## Reproduction

Run `node docs/coordination/evidence/night-valley-grid.mjs` from the root. This replays the original registration, including SHA-256 checksums for the five shared dependencies. Run the [chart script](evidence/night-valley-grid-plot.py) with Python and Pillow to emit the PNG on stdout. No publication image was saved. Meritt PDF SHA-256 prefix 3543907e5e18. Use pdftoppm PDF p. 22 at 167 dpi, x right, y down. The Tholos centre is (383.5,700). Crop at 501 dpi from (2300,955) for the bar from 10 m left of zero to 90 m right, 580 pixels. The resulting scale at 167 dpi is 0.51724 m/px. Correct +0.358° for the 6 px rise over 960 px at the 15/16 line. The 835 dpi crop begins at (625,4050), where (607,374) is the estimated local centre of the intersection. Other readings and sensitivity terms are in the [probe](evidence/night-valley-grid.mjs). The prior 59 focused tests apply to unchanged shared data. The survey return remains open.
