# Agora west side recheck, 22 December 2026

Independent critic. One pass over the working tree, about 01:00 to 01:30.

## Verdicts

| Part | Verdict |
|---|---|
| Tholos (11, 12) | **PASS** |
| Council houses (3, 4, 5) | **PASS**, deviations disclosed |
| Great Drain (6, 7, 8, 9) | **PASS** |
| Streets (1, 2, 13) | **RETURN**, new defect |
| Coursed stone and paintings (10, 14, 15) | **PASS** |
| Simon's house, D28 | **PASS**; terrace face **RETURN** (minor) |
| Boundary stones | **PASS**, one label wrong |
| Three neighbours | **PASS** as conjecture |
| Fork streets | **RETURN** |
| Sanctuary planters | **PASS** |

## Must fix

**A. The road runs into the "Strategeion".** `west_road` and `street_of_marble_workers` pass about 0.6 m from its south-east corner, near (-428.7,-345.3). The capsule walk is blocked on the centreline from (-428.1,-345.2) to (-428.5,-344.7), and on the north-west half from z = -348. The south-east half is clear. The corner also shows at the kerb in a walking view. The route test passes and does not catch this.

**B. One of the two streets is missing.** Agora XIV pl. 5 and pp. 117-118 put a main north-south street along the east side of the wedge; both boundary stones line it. Only the north-western street is built. The nearest route to (-391,-345) is `west_road`, 18 m away, and no quarter approach is nearer. East of Simon's terrace is grass and worn ground. D28 says the house sits between two streets.

**C. Terrace face.** XIV p. 174 reports good polygonal limestone masonry. It is built as two rough tiers of near-upright blocks with dark open gaps. Build polygonal joints or label the departure.

**D. Stone widths.** D28 calls them conjectural. The pl. 64 caption in XIV gives 0.31 and 0.315 m. Cite them.

## Earlier findings

1, 2. Fixed. The road stays at least 5.9 m from the open drain and no longer hits the stelai.

3, 4. Accepted as disclosed. The 0.65 m walls remain; `council.js` and D27 say why. Foundation slabs are drawn at the site-data size.

5. Built. The flight and fill are visible; the capsule meets nothing along most of its width. The hits at the far south edge I took to be the yard wall, unverified.

6, 7. Fixed: labelled as the excavator's reconstruction; depth reaches 1.0 m.

8, 9. Fixed. The stones now read as fitted stones, the covers are even, and the slot through the slabs is gone.

10. Courses and coping steps are fixed. Diagonal sawtooth shading still shows under the coping at close range, probably a shadow artefact.

11, 12. Labelled.

13. Table moved in source to (-377.6,-372).

14, 15. Name corrected and visible on the board; seats are solid; the horse is marked as addition in source.

## D28 against the source

The stones fall within about 0.5 m of my fit of pl. 5, 21.5 m apart. The first faces north-east; the second reads right to left and stands 0.68 m high, as published. The yard, north shed and south room agree with pp. 173-174, and the unknown southern limit is noted. The neighbours lie inside the planned block and are labelled conjecture.

## Planters

`buildCarvedMonumentPlanterBoxes` returns an empty group outside fantasy mode, and the Agora urn planters are gated likewise. No planter appears in my views of the Hephaisteion, Parthenon or Propylaea.

## Tests

56 of 56 pass: council, both drain files, wall-courses, excavated-homes, survey-fortifications, agora-stoa and residential-paths.

## Not checked

- No keyboard walk in the live app, including the climb up the new flight.
- The measures table was not seen on screen.
- Thompson 1954 and the plates other than pl. 5 were not opened.
- Acropolis planter views were mostly distant.
- Other hours, motion, frame rate, old-plan and fantasy modes.
- The full test suite.

No project file other than this report was changed. No timeline milestone was posted, since the brief allows only this file.
