# Marker review after the alley decision

20 December 2026 Pacific · alleyjudge31 · independent period critic

**Reopen.** The [accepted date finding](ALLEYJUDGE31.md) has new primary evidence. In atlas bf00e38e the [alley](../Reconstruction.html#agora-ne-alley) retained only two references and an assessment that used the fourth-century change as its sole chronological control. The report explicitly places an earlier passage with the first houses. The new citation and assessment must appear in the selectable record. Keep the 34 m area uncertainty, point (−257, −208), unassigned roadbed and no through route.

I saved the original to /tmp/alleyjudge31/before.html for comparison. There are 543 records with 37 unplaced. I will verify the point, line and polygon selections, neighbours, projection and whether all prior markers and walk receipts survive the revision. This is separate from the earlier chronological verdict and any scene review.

## Resubmission 8992d848

**Pass for marker interpretation and access.** I verified the owner's [atlas update](BINDING31.md) separately from the earlier dating decision, which is cited as a prior verdict. Resolving each reference ID to its source title, URL and locator before comparison leaves just the terrace alley changed. The atlas shell, 543 ordered marker pairs, scene, path turns and control points are unchanged. I tested atlas 1199e907 against the measured 594c54ad and rejected an added byte on either side, the measured file paired with itself and the immediately preceding export. Of 543 records, 37 remain unplaced. Reprojecting all 506 geographic points into model space gave a maximum discrepancy under 0.676 mm. This reflects coordinate rounding alone.

In Chrome the fresh [point link](../Reconstruction.html#agora-ne-alley) showed all three Section Ω links, 34 m radius, Q20/Q21 disagreement, four future stages and the local-only condition. Selecting Eastern lane below South Stoa I in the catalogue showed the 13 m interpretive line and explicit omission of the later corridor. The four-house polygon retained its 12 m interpretation and omitted the uncertain southern strip. No console warnings or errors. The review tab was closed and verified absent. No scene or movement verdict.

Run node docs/coordination/evidence/markjudge31.mjs /tmp/alleyjudge31/before.html /tmp/athens-h07sync19/Reconstruction.html with the local previous and original atlas archives. All 53 tests in atlas-records, historical-register, guide-target, service-paths, east-bank-wear, peripatos-herm, athens-board and athens-timeline passed. Another 20 passed in bridge-display, service-lanes, grain-live, household-barriers and household-walk-map. History returned 585 sources. Reconstruction and desk checks passed.
