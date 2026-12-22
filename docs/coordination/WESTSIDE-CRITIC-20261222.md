# West side of the Agora: independent critic, 22 December 2026

Scope: D26, D27. Tests: 21 of 21 pass. Pictures are `cr-*.jpg` in `/private/tmp/claude-501/s/907663669455/scratchpad/crA/cap/acro/`.

| Part | Verdict |
|---|---|
| 1. Tholos, kitchen, yard | **RETURN** |
| 2. Old and New Bouleuterion | **RETURN** |
| 3. Great Drain | **RETURN** |
| 4. Re-routed streets | **RETURN** |
| 5. Coursed stone and Painted Stoa boards | **PASS**, minor fixes |

**What holds up.** Tholos diameter, inner radius, six unfluted columns, 29 degree roof, eaves tile width and level ground agree with Thompson. No podium, porch, marble floor or later string course is shown. Rough-centred ashlar has the right course and margin. The hall positions agree with fig. 62.

## Streets
1. **west_road runs into the open drain** (`src/city/survey-fortifications.js`). Between (-383,-386) and (-390.5,-409) the centre line passes 0.25 m from the channel axis near z = -396. A 0.3 m walker is blocked across about 1.75 m. The covered slabs start just north. Fix: add a point near (-382.5,-397) so the crossing falls on slabs, then retest.
2. **west_road runs through the four stelai** beside the Old Bouleuterion (same line; stelai from `public-places.js` crafts4). The vertex (-390.5,-409) is inside a collider even at 0.05 m radius. Fix: move the vertex about 2 m east, checking the covered drain and stelai. The comment "between the old council house and the drain" is also wrong south of z = -396, where the road is east of the drain.

## Council houses
3. **New hall walls are 0.65 m thick** (`council.js`, `t=.65`). Agora XIV gives about 1.50 m low down, as our evidence table noted. Fix: thicken the chamber's lower wall, or label the thinner wall in code and D27.
4. **Footprints are undersized without a label.** Built 16.9 x 21.5 m against 17.5 x 22.5; old hall 22.74 wide against 23.3 in site data. The test checks the data values, not the built walls. Fix: use the site sizes or say why not.
5. **The attested broad flight from the east to the south forecourt is missing** (Agora XIV: blocks survive and belong to the original scheme; fig. 62). The model has door steps at both passage ends. Fix: add it, or record the omission in D27.

## Great Drain
6. **The open mouth is called "as excavated"** (`agora-drain.js` header, `agora-drain.test.mjs` title). Thompson p. 106 says "it would seem probable"; that area was not yet uncovered. Agora XIV p. 194 also reports a rock-cut continuation farther south, never completed. Fix: label the mouth, 30 m length and taper as the excavator's reconstruction.
7. **Depth is 0.72 m** where the channel goes under cover; Agora XIV gives about 1 m. Fix: let `depth` reach about 1.0, or explain.
8. **Polygonal joints look like drawn cracks** (`cr-drH`). Thin black lines overshoot junctions and stop in mid-stone, on a flat face. Fix in `polygonalWall`: close the cells cleanly and give stones slight relief.
9. **First cover slabs show a dark slot and ragged widths** (`cr-drB`, `cr-slabs`). Fix: share end widths between neighbours (`end` is assigned but never used).

## Tholos and yard
10. **Yard walls break at arm's length** (`cr-thE`, `cr-coping`). Each 3.6 m piece restarts its courses, leaving full-height straight seams and stepped coping with offset ends. Diagonal shadow stripes run under the coping (`cr-thE2`). Fix: run courses continuously along each wall line and check shadow bias or coping underside.
11. **The north service door is not labelled conjectural.** Thompson p. 57: the only positive evidence is after the fire. His text puts it just west of the axis; `hall.north.a=1.42` is east, to suit the kitchen (fig. 62 also appears to link east). Fix: label it and record both readings.
12. **The north yard wall's date is disputed within the source.** p. 87 links the 5 m move to the New Bouleuterion; p. 78 aligns that wall with the second-period kitchen, "later in date than the original". The model shows it with the first kitchen. Fix: record the uncertainty in D27 and the code.
13. **A measures table stands inside the walled yard** (`lost-sites.js`, `hyp-metronomoi-pavilion`, a hypothetical spot that predates these walls). Fix: move it outside, or justify and label it here.

## Stone and paintings
14. **Kallimachos is lettered ΚΑΛΙΜΑΧΟΣ** (`stoa-paintings-scenes.js`). Use ΚΑΛΛΙΜΑΧΟΣ unless a cited single-consonant form is intended.
15. **The seated kings in Troy read as floating** on faint arcs, with unclear legs. The wooden horse is our addition and should be named as such in the code. Fix: draw solid seats and feet.

## Tests
They cover the Tholos plan and the drain channel reasonably. They miss: walking west_road (the drain test only walks the slabs north of z = -398); built wall thickness and footprint; slab coverage (`if(top)` lets a missing slab pass); yard wall seams. Wall-course tests use synthetic boxes only. None for paintings.

## Not checked
Pausanias, Plutarch and Aeschines texts; Hesperia 6 directly (hall details rest on Agora XIV and our table); absolute heights and terrain levels; night and other hours; frame rate and console beyond the capture script; motion on a live page; old-plan and fantasy modes; unrelated street changes on the Acropolis. White smears on the old hall's red band appear in the earlier picture too, so not counted.

No timeline or board entry: my brief allowed only this file.
