# Independent review: excavated homes and the Hephaisteion hill

21 December 2026. Critic `homes-critic`. No source edited, no browser started.

**A, `excavated-homes`: RETURN. B, Hephaisteion hill: RETURN.**

Tests: `excavated-homes`, `hephaisteion`, `routed-walk` and `agora-triangle` ran together, 22 of 22 passing. The passes do not cover findings A1 and A2.

Attribution and dates: the museum vases used in the homes all predate 406. I found no later Hellenistic or Roman household fitting. The Roman east flight is correctly removed.

Sources opened and compared:

- [Lalonde, Hesperia 37](https://www.ascsa.edu.gr/uploads/media/hesperia/147686.pdf), pp. 123-130, figs. 1-2. Lengths, angle, wall thickness, floor height, horos size and lettering agree with the model's header.
- [Thompson, Hesperia 23](https://www.ascsa.edu.gr/uploads/media/hesperia/146723.pdf), pp. 51-55. Yards, hobnails, bone rings, cup and later well agree. The cup is reported from "the area", not expressly from the yard.
- [D. B. Thompson, Hesperia 6](https://www.ascsa.edu.gr/uploads/media/hesperia/146648.pdf), pp. 396, 398, 400, 401. The date of the east flight agrees. See B1, B2 and B4.

## A. Excavated homes: RETURN

**A1. Furniture seals three doorways in the north houses.** Files: `src/city/home-plans.js`, `northGoods` in `src/city/areopagus-block.js`. I flood-filled each house from its street door on flat ground at the walker's radius. These openings cannot be passed:

| House | Door (wall coordinate) | Likely blocker | Result |
| --- | --- | --- | --- |
| NE | x 17.7 on z 8.05 | louterion at (18.2, 7.3) | one side unreached |
| SW | z 15.2 on x 7.8 | pithos at (7.1, 14.9) | neither side reached |
| SE | x 13.1 on z 19.85 | pithos at (13.2, 19.2) | neither side reached |

With `northGoods` items emptied, all pass. The test asserts only that each north court is reached. Smallest fix: move the three pieces clear, and assert every door in `northWalls()` (and in C and D) is passable.

**A2. Socle stones break through the new continuous wall coat.** Files: `wall()` in `src/city/agora-quarters.js`, `src/city/house-socle.js`. `industrial-a-in-after.jpg` and `industrial-e-in-after.jpg` show grey angular patches floating in the plaster at the foot of the walls. The coat now starts at the lowest panel seat of a solid run. Higher panels' stone faces stand up to about 1 cm proud of it. A check on real terrain found stone proud of the coat above its foot in 15 fitted plots, including `agora-ne-west` (18 walls). Flat-ground tests cannot see this. Smallest fix: lay the coat per panel from that panel's own seat, inside the loop, with bevel 0 so no groove returns.

**A3. Much of the visual evidence predates the final code.** Most `*-after.jpg` files are stamped 22:08; `home-fittings.js`, `home-plans.js` (23:03) and `agora-quarters.js` (23:10) changed later. `c-room-s-after.jpg` still shows a gravel patch of soil in the room; the later `house-c-room-c9-after.jpg` does not. `mikion-door-after.jpg`, `se-room-after.jpg` and `simon-after.jpg` show thin vertical lines that may or may not survive. Smallest fix: recapture every view on the final code, replace the stale C room image, and close the Houses C and D seam item that HOMES82 leaves open.

**A4. The triangle omits a dating problem its own source raises.** File: `src/city/agora-triangle.js`, HOMES82. Lalonde pp. 128-129 describes three road stages within the last thirty years of the century: the wall beside the old road; then the curb; then curb, horos and lower wall buried by about 0.40 m of fill, which covered the inscription. The model shows curb and legible horos together. Which stage applies in 406 is not established. Smallest fix: state in the header, `userData` and HOMES82 that the exposed stone and curb are a chosen stage.

**A5. Some craft reads as blocks, and several rooms stay generic.** Files: `src/city/home-fittings.js`, `home-plans.js`. In `industrial-a-in`, `industrial-e-in` and `se-room`, pillows and folded garments are stacked hard slabs that read as books. In `industrial-f-door-after.jpg` the paddles stand upright with nothing supporting them. The marble bench in `mikion-door` is a white box. `house-d-room-d4` is three jars in an empty room. Smallest fix: soften the cushion and cloth profiles, lean the paddles on the wall, and add one or two items to the barest rooms.

## B. Hephaisteion hill: RETURN

**B1. "Its builders levelled the crown" is not what the cited source says.** File: comment above `raiseKolonos` in `src/world/way-grading.js`; the test title repeats it. D. B. Thompson p. 398 puts the dressing down of the hilltop to a level area in the early third century BCE, and describes the earlier hill as probably steep and rugged. Page 396 supports only irregular earth banked against the foundations. Smallest fix: present the level crown as our conjectural fill, and note that the recorded levelling is later.

**B2. A formal paved platform survives around the temple.** Files: `terracePaving` in `src/arch/hephaisteion.js`, the podium and kerb in `buildHephaisteionTerrace`. `after-heph.jpg` shows a crisp white rectangle with a step all round. Page 396 says the earth was at first banked irregularly, without a retaining wall, up to the euthynteria. The first enclosure dates later. Neither D25 nor the sources note records the apron as conjecture. Smallest fix: bring earth to the euthynteria and drop the apron and kerb. If walking support requires them, dull them to earth and label them conjectural.

**B3. The hill reads as a smooth lawn mound.** `after-heph.jpg` and `after-hephW.jpg` show a uniform rounded dome with even dry grass. D25 says the flight "gives way to an informal earth climb", but no worn climb is visible. Smallest fix: paint an irregular packed-earth track to the square and break the profile and cover with rock and bare soil.

**B4. The altar is elaborate and unlabelled.** File: `buildHephaisteionTerrace` in `src/world/athens_monuments.js`. It carries a garland swag, a central rosette and scroll bolsters. Page 401 reports no trace of an altar bedding or other cult furniture. This code predates the present change. Smallest fix: mark the altar and basin conjectural in `userData` and simplify the ornament unless a fifth-century parallel is cited.

**B5. The test checks walking, not the historical claims.** File: `test/hephaisteion.test.mjs`. It checks the absence of the stair group, kerb clearance, continuity of one approach and the altar footings. It does not check that earth meets the foundations, that the gradient stays within a stated bound, or that the raise leaves neighbouring footings and floors alone. Smallest fix: add assertions for the gradient and for unchanged ground at the Bouleuterion, Metroon and nearby plots.

## Not checked

- Young 1951 (the file exceeded the fetch size limit) and Thompson 1959 (the fetch timed out). House C and D plans, door widths, the C9 loomweights and the north-slope plans are therefore unverified by me.
- Shear 1969, 1971, 1973, 1975, Camp 2007, Hollinshead, Miles and Lynch, and Dörpfeld.
- Lalonde pp. 131-133 and pls. 35-37; Thompson 1954 pl. 13b, which is not in the file I opened.
- No live walk, motion, frame rate or performance check. Images were judged as supplied.
- `industrial-houses.js` interior socles, and every `*-before.jpg` except one, were not examined for faults.
- Kerameikos Z and the Kollytos triangle and shrine.
