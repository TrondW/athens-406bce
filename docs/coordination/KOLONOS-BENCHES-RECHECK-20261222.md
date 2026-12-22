# Kolonos benches (D29): recheck of the returned points, 22 December 2026

Independent critic. Only the points returned in `KOLONOS-BENCHES-CRITIC-20261222.md`.

| Point | Verdict |
|---|---|
| Position (with the stairs over the south ends) | **PASS** |
| Row ends | **RETURN** |
| Planting | **PASS** |
| Labels | **PASS** |

## Position: PASS
My own similarity fit of XIV pl. 5 (700 dpi) on the Hephaisteion, Tholos and both council houses (residuals 0.46-0.86 m):

| End | Plan x, z | Model x, z |
|---|---|---|
| Lowest row, south | -418.8, -423.0 | -418.2, -423.7 |
| Top row, south | -423.5, -423.7 | -422.8, -424.5 |
| Top row, north | -415.6, -462.8 | -415.7, -462.4 |

- South ends are about 1 m off. Three-control fits put them 1.1-1.7 m off. Before, they were about 4 m off.
- Top row ends 3.2-3.5 m short of the Old Bouleuterion's corner (Thompson p. 218: about 4 m).
- Gap to the Stoa of Zeus footprint 1.6 m.
- The New Bouleuterion's steps now stand clear of the south ends in the live views. A vertex probe of the scene found no stair geometry or plant instance over a seat.

## Row ends: RETURN
The same fault shows at both ends. Each tread stops flat at seat level with a sharp outer point, over an earth bank that slopes lower. The closing face (`wallQuad`, `strip` ends at s=0 and s=38.5) shows as a dark brown triangle under and beside the last block of every row. The top row's tread reaches 1.7 m uphill of its seat (`e1` in the code), the longest point. From the north they still read as cut solid wedges.
- See views from (-408,-459) and (-411.5,-465) at the north end, and (-413,-418) and (-417,-425) at the south.
- Retest: no dark triangle or pointed earth edge at either end from those four spots. The bank has to meet each tread at its own level, or the treads have to taper into it.

## Planting: PASS
Capers and grass stand in front of the lowest row and clear of the stone. None lies on or over a seat in the views. `civic-growth.js` skips anything within 0.95 m of the rows.

## Labels: PASS
The header and D29.3 give 38.5 m as measured on pl. 5, against "approximately 40" in the text. Pl. 5's own scale bar (1529 px for 100 m) gives 38.9 m for the drawn rows. The fits give 38.5-40.4 m. The 9 m lost, single blocks and fall are marked as ours.

## Checks
- `test/kolonos-benches.test.mjs`: 5/5.
- Live page, walking height: 11 spots, plus 3 raised views. One raised view fell inside a building and was discarded.

## Not verified
- No keyboard walk, no other hours, no frame rate, no full suite.
- Thompson fig. 126, Hesperia pl. VI and XIV pl. 68a were not opened.
- The climb's crossing was judged only by eye: it passes north of the rows.
- No timeline post or board verdict, since the brief allows only this file.
