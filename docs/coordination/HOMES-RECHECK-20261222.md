# Recheck: excavated homes and the Hephaisteion hill

22 December 2026. Independent critic, using current code and my own captures. No source edited.

**A, excavated homes: PASS. B, Hephaisteion hill: RETURN**, for one fault (N1).

Tests: 40 of 40 passed (`excavated-homes`, `hephaisteion`, `routed-walk`, `agora-triangle`, `agora-quarters`, `industrial-access`, `industrial-houses`, `reconstruction`). `athens.mjs check` reports one broken link in `PLANTS-OVERNIGHT.md`, outside this work. No console errors.

## A. Excavated homes

- **A1 doorways: FIXED.** The test now walks both sides of every door in the north houses, C and D, with furniture in place. Flat ground only.
- **A2 socle stones: FIXED.** Each panel's coat starts at its own seat. The real-terrain test passes, and I saw no floating stone patches.
- **A3 stale pictures: FIXED.** The home pictures are stamped 21 Dec 23:49, no earlier than the last house edit. HOMES82 records the remaining bright line openly.
- **A4 triangle stage: FIXED.** Header, `userData.stage` and HOMES82 all call it a choice.
- **A5 blocks and bare rooms: PARTLY.** Bedding has soft forms, the paddles lean and C8 and D5 are furnished. The Mikion marble block still reads as a white grooved appliance, and the statuette as a skittle. Log only.

New, log only:

- **Bright hairline in Houses C and D.** A dotted white line runs along the wall foot where coat meets socle (C8, D5), and a bright line shows at a C8 corner. Smallest fix to try: lap the coat 1 cm down over the socle. I have not established the cause.

## B. Hephaisteion hill

- **B1 levelling claim: FIXED.** The comment, D26 and the test title now call the level crown our conjecture.
- **B2 paved platform: FIXED.** Apron and kerb are gone. Earth meets the lowest step.
- **B3 smooth mound: PARTLY.** A worn track and hummocks now show from above and near the temple. From the square the slope is still a fairly even dome with little rock. Log only.
- **B4 altar: FIXED.** The garland, rosette and scrolls are gone, and the group is marked conjectural.
- **B5 tests: PARTLY.** Gradient and earth-at-the-steps are now asserted. Unchanged neighbouring ground is not. I compared terrain with and without the raise: Metroon, both council houses, Tholos, Stoa of Zeus footprint and the fitted plots move 0.00 m.

New:

- **N1, blocks. Two ornamental planters stand on the hill in the default view.** They are carved marble boxes with gilt reliefs, ivy and blue flowers, at (-444, -471) and (-465.5, -475.5), 20 to 25 m from the temple. Confirmed in the running scene. The visitor text (`data/history/athens.json`, "Formal planting around the temple") says such planters appear only in fantasy mode and the hill keeps ordinary vegetation. `sources76.md` says to omit them. The formal garden is third century BCE at the earliest. This is a wrong period under D10.5, and the screen contradicts the app's own note. It predates this change and the first review missed it. **Smallest fix:** add `comparison:true` to those two entries in `spots` in `buildCarvedMonumentPlanterBoxes` (`athens_monuments.js`, reserved to `auditor` under D11), with one test assertion.
- **N2, text.** The visitor note "Outer colonnade and the two porches" still describes a terrace with paving and an eastern stair. Fix: remove those words.
- **N3, evidence.** Both pictures in `docs/visual-review/hephaisteion-20261221/` predate the final code and show the old apron, garlanded altar and smooth dome. Fix: recapture.
- **N4, log.** A lit bronze brazier on a two-step marble plinth stands at (-442, -455), from `athens_living_props.js`. It predates this work. No cult furniture was found there, so it should be marked conjectural.

Because this is B's second return, D10.6 sends it to the owner. The recommendation is small: hide the two planters, then accept B. N2 to N4 need not hold it.

## Not checked

- No excavation report reopened; dates for N1 rest on the project's register and `sources76.md`.
- No live walk, motion or performance check.
- My captures did not include Simon's shop, the triangle, the Tholos annexe building, the Strategeion or the shop ranges.
- Door passage on real terrain, apart from what the listed tests cover.
- Seeded houses around the hill were judged from pictures only, not measured for buried thresholds.
