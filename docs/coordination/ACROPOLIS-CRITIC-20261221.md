# Independent critic: `acropolis-plan`

21 December 2026 · critic `stevens-critic` · charter: construction · Did not build the work.

## Verdict: RETURN

The big moves are good. The terrace wall, sanctuary, gateway and temple steps are a clear gain on the old slab court. The task's own criteria are not met: a later stair is still shown, the dedications are still scattered, and the light is not baked.

## Findings, most important first

1. **A later stair is shown as the way up.** `after-west.jpg` and `after-nike.jpg` show a broad, full-width marble stair. The usual date for that stair is Claudian (about AD 52), and Mnesikles' approach was a ramp. The record only says the ramp was "moved", and labels nothing. The project's own [quality audit](../QUALITY_AUDIT_20261221.md) flags it, and D10 asks for a primary source. The criteria say "Nothing later than 406". I did not check a primary source for the date; Stevens does not cover the western approach.
   *Smallest fix:* same profile, but a continuous ramp of rough slabs or gravel with no marble risers, labelled conjectural, unless a cited source supports steps.

2. **The dedications are still scattered, and repeated.** `src/world/summit-votives.js` yields 93 footprints (benches and braziers included). West of x = −76, 20 of 34 stand north of the way. Stevens (pp. 479–480) reports cuttings "in great numbers" along the **south** side up to the gateway, and in the west court only near its north side. We have objects mid-court and south, including an exedra at (−80, 9) and a bench at (−72, 13). The Lemnian Athena scan appears **four** times (`lemnia`, honorific (−89, −47) on a column, votives (−97.6, −18.9) and (24.5, −38.5)). Two semicircular exedrae are unlabelled; Stevens has none and I know of no 5th-century example there. D24 rule 4 and the criteria ("rows replace the scattered ones") are not met.
   *Smallest fix:* remove the three extra Lemnias and both summit exedrae; move court objects from the west half to the south side of the way and the north edge of the west court. East of the terrace wall, free placing has some support (p.507).

3. **The trophy posts are at about half Stevens' spacing and distance.** Fig. 42 (p.492), scaled by its 10 m bar and checked against the 5 m base, puts sockets 3, 4 and 5 about **5 m** apart, with the middle one about **11 m** from the base centre. `summit-paving.js` uses 2.3 m and 6.2 m. Braziers at (−96.2, −35.8) and (−86.8, −28) crowd them, and in `after-court.jpg` the arms read as three small purple dolls behind tripods.
   *Smallest fix:* offsets `[-5.2,0,5.2]`, distance about 11 m, clear the braziers from the sightline, re-run the walk tests.

4. **The new steps and walls do not look like rock or Periclean-age stone.** `after-brau.jpg`: the "rock-cut" steps are a free stack of dark grey slabs standing out from the wall, a different material from the ground, with a twisted bottom tread; a pointed block sits loose-looking at the left jamb. `after-court.jpg`: the early wall behind the Promachos reads as flat, modern squared blockwork, not big rough limestone. `after-plan.jpg`: its packed-rubble top is one flat grey band that reads as an L-shaped paved road across the court.
   *Smallest fix:* cut the steps back into the terrace, use the rock material and worn irregular edges; make the wall blocks larger and more uneven with deeper joints; give the fill strip the same surface as the ground around it.

5. **The way looks like a ribbed mat.** It is a raised, even 5.8 m belt with hard edges, and the grooves are ruled straight across at near-equal pitch (`after-court.jpg`). Stevens gives 6–14 cm on centres (p.471). The code steps `.06 to .14` **plus** the groove width, so 7–16 cm.
   *Smallest fix:* drop the added width from the step, break grooves into uneven short runs, lower the edges into the bare rock and match its colour.

6. **The cliff and caves are crude.** `after-nw.jpg`: the three caves read as pinkish clay tubes stuck onto the face. `after-sw.jpg`: two thin tan spikes rise across the south wall face. `after-southrim.jpg` and `after-sw.jpg`: the new rock is a jagged fringe of nearly even height above a smooth straight slope.
   *Smallest fix:* remove the spikes; recess the cave mouths into the face and use one rock material; vary the height and foot of the cliff with a few large buttresses and fallen blocks.

7. **Other implausible items.** `after-erech.jpg`: a painter's easel and stool stand in the foreground, and swags still hang on the low walls by the Erechtheion, although the record says garlands were removed from the summit. The statue on Athena Hygieia's base is a marble kore (`votives`, (−121.2, −18.4)); the surviving base is for a bronze Athena (that last point is from general knowledge).
   *Smallest fix:* remove the easel and swags; use a bronze armed Athena for Hygieia and label it.

8. **The record says "done" but is not, and misstates one point.** The light bake is listed as open, yet the criteria require it. `entrance-court.js` says Stevens has cuttings "for the gate alone". He also reports cuttings for the walls beside it, about 0.80 m wide (pp.475–477), and puts the north wall's top near the temple terrace level, averaging 1.88 m high (p.480).
   *Smallest fix:* change "awaiting critic" to list what is open, correct the comment, and check the flanking walls against those cuttings.

## Checked against Stevens (printed pages)

| Claim | Page | Result |
| --- | --- | --- |
| Promachos base on its cuttings and blocks, turned to the way | 492, 503–504 | Holds |
| Brauroneion columns 3.99 m, ridge 6.77 m | 465 | Holds |
| Grooves 6–14 cm, to 25 m past the steps, then south | 471 | Holds; code pitch slightly wide (finding 5) |
| Rock-cut steps about 410 BCE, upper seven courses poros | 472, 474 | Holds |
| Gateway 8 × 6.75 m, three openings, probably Doric | 475–477 | Holds; elevation is labelled conjecture |
| Terrace wall about 4.5 m | 503 | Holds in relative height (model ground gives 4.4–5.1 m) |
| Trophy sockets 0.46 m, in line with the base | 508, fig. 42 | Size and line hold; spacing does not (finding 3) |
| Chalkotheke about 400 BCE, so omitted | 474 | Holds |
| Chariot outside in Herodotus' day | 505 | Holds; not built |

Positions: by the builder's own plan fit, the new anchors are Propylaea central hall about 2.4 m, Nike 2.9 m, Promachos, both stoas and the gateway under 0.4 m from fig. 66. All inside 3 m, Nike barely. Sampled south and north wall points agree with the fit within a few metres. 52 summit, Propylaea, west-gate, court-course and city-walk tests pass.

## Not checked

No browser, so no walking, collision feel, motion, console or frame rate. OpenStreetMap ways and Dontas 1983 (caves, Aglauros) not opened. The fig. 66 pixel readings were not redone, so the position figures depend on the builder's points. Forecourt, Arrephorion, north-west building, spolia and statue scans not examined. The ramp date and the Hygieia bronze rest on general knowledge.

## Second round, 21 December 2026 · `stevens-critic`

### Verdict: RETURN

Most of round one is answered. Accepted: the marble stair is gone and the single ramp is a fair use of the readings in [sources76-access.md](sources76-access.md) A1 (over 21 m wide, roughly 80 m long, modelled 74 m), with surface, cleats, parapets and the 1-in-3 slope labelled conjecture; trophies now 5.1 m apart and 11 m out (fig. 42); Hygieia is bronze; one Lemnian Athena; the curved seats are gone; the flanking-wall comment is corrected; the early wall now reads as big rough blocks; the steps match the rock; the "easel" is accepted as the account board. The light bake is **open** and is not a reason for this return.

1. **A test on this work fails.** `test/summit-court.test.mjs`, "loaded cliff scans follow the southwest bank and remain below both western step cheeks", fails at `assert.ok(below>10)`, also when run alone. It passed in round one. Of 56 tests run, 54 passed. The other failure (`routed-walk`, a house contact at −373, −555) is in the Agora and probably belongs to the house edits; I did not confirm that.
   *Smallest fix:* find why fewer rock samples now lie under the small western stair (the ramp's terrain cut is the first suspect) and correct the geometry. Do not lower the limit without a measured reason.

2. **The west court still does not follow pp. 479–480.** The rows north of the way are cleared, which is right. But Stevens puts the court's cuttings along its **north** side, between the gateway and the steps, and reports no others in the platform (p. 479). The record says ours stand there. They do not: tripods at (−79, 8) and (−84, 1.5), choregic monuments at (−77.5, 13) and (−83.6, −7.4), a bench at (−72, 13), a stele at (−66, 8) and votives at (−71.5, 3) and (−80.5, −2.5) fill the middle and south. They stand 13–32 m from the way. Theatre-style victory monuments here have no support that I know of.
   *Smallest fix:* move the court objects to the strip inside the north wall (about z −11 to −5 as fitted), drop what does not fit, and return the choregic monuments to a supported site or remove them.

3. **The head of the ramp is torn.** `final-ramp.jpg`, just below the gate, shows ragged dark patches breaking through the paving, mostly on the middle strip. It is at the most visible point of the new work. The terrain is 0.7–1.1 m below the road there in my samples, so something else is showing through; I did not identify it.
   *Smallest fix:* find and clip the overlapping mesh, then photograph the same view and one from the gate looking down.

4. **Cliff and caves are still crude.** `final-nw.jpg`: the caves still read as tubes stuck to the face. `final-sw.jpg`: the two tan spikes still cross the south wall, and the rock is still an even jagged fringe. You report this as only partly improved; I see little change in these views.
   *Smallest fix:* remove the two spikes now. The cave and cliff modelling can be its own logged task, listed as open here.

5. **The way and the record need one more pass.** In `final-court.jpg` and `final-smg.jpg` the way is a pale tan sand path on blue-grey rock, and the grooves look like ruled pencil strokes. A pointed block still sits at the left jamb of the Brauroneion steps (`final-brau.jpg`). `ACROPOLIS-STEVENS.md` still ends its summary "The western half of the summit is not" and lists built things as not built; it also omits that Stevens restored a turning ramp in 1946 (A1).
   *Smallest fix:* use the surrounding rock's colour on the way and shade grooves as shallow cuts; seat or remove the block; date the old tables as "before", and name the 1946 alternative in one line.

Not checked in either round: live walking, collision feel, console, frame rate, OpenStreetMap, Dontas, and the Hollinshead and Shear pages (I relied on the A1 summary).
