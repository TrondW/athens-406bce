# Kolonos benches (D29) and three west-side fixes, 22 December 2026

Independent critic, one pass over the working tree.

## Verdicts

| Part | Verdict |
|---|---|
| Bench dimensions, spacing, alignment | **PASS** |
| Bench position | **RETURN** |
| Labelling | **RETURN** (minor) |
| Appearance | **RETURN** |
| Walking the benches and climb | **PASS** |
| Street bend near (-426.4,-344.6) | **PASS** |
| Street past the boundary stones | **PASS** |
| Polygonal terrace | **PASS** |

Row step 1.575, exposed face 0.275, block sizes, four rows and line match Thompson pp. 218-220. Laying them before the Stoa, which broke the lowest row, suits 406.

## Must fix

**1. Rows about 4 m too far south.** A similarity fit of XIV pl. 5 on the Hephaisteion, Tholos and both council houses (residuals under 0.6 m) puts the south ends near (-418.9,-423.2) lowest and (-423.5,-424.0) top, and the north ends near z = -462. The model has (-419,-419.33), (-423.64,-420.2) and z = -457. Thompson also has the top row end about 4 m short of the Old Bouleuterion's north-west corner; the model's runs about 1 m past it. The header's "South ends lie on the plan" is therefore wrong. Line and east-west position agree.

**2. Stairs bury the south ends.** `approach-stairs-agora-m28` stands over rows 1-4 from s = -0.5 to 1 m, up to 1.4 m above the lowest seat, around (-419 to -423,-420). The rows visibly run into the flight. The clearance test checks only hall footprints. Moving the rows should cure this.

**3. North ends.** Around (-412 to -417,-457) the earth runs out as sharp faceted wedges with dark triangular openings under the block ends. They read as solid ramps, not laid stone on a slope.

After the move, recheck the climb: its turn near (-416,-460.6) will cross the rows, and the gap to the Stoa of Zeus falls to under 2 m.

## Should fix

- Length is 38.5 m; XIV p. 71 and pl. 5 give about 40. D29 says "about 40" and labels no difference.
- Capers stand against and over the lowest seats, mainly near (-420,-424). `seatDistance` in `wallDistance` favours wall-foot planting at the seat edge.

## Street and terrace fixes

Capsule samples (radius 0.42, offsets to 1.2 m) are clear on `street_of_marble_workers`, `west_road` and the new approach, apart from two on `west_road`'s -1.2 m edge at (-399.5,-359.8) against Simon's house. The new street reads as a broad worn way, without the kerbs of the western one. The terrace now has fitted polygonal joints without open gaps.

## Tests

`kolonos-benches` 4/4; both drain files 8/8.

## Not checked

No keyboard walk. Not opened: XIV pl. 68a, Thompson fig. 126. Stair overlap was measured by ray in the live scene, stair ownership not traced in source. Route tests, other hours, frame rate and the full suite. No timeline post, since the brief allows only this file.
