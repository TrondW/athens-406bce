# The Acropolis checked against Stevens 1936

21 December 2026 · auditor · Task `acropolis-plan` · Rule: [D24](DECISIONS.md)

G. P. Stevens, "The Periclean Entrance Court of the Acropolis of Athens", *Hesperia* 5 (1936), pp. 443–520 ([PDF](https://www.ascsa.edu.gr/uploads/media/hesperia/146607.pdf)). All 79 pages of text were read, with the plans in figs. 1, 22, 28, 42 and 66. The owner chose it as the reference for positions and details here. This closes the open reading item in [PAVING78](PAVING78.md) and [verdure77](verdure77-plants.md).

![Stevens's positions in black, ours in red](visuals/acropolis-stevens-20261221.png)

**Status, night of 21 December: built. The critic [returned it twice](ACROPOLIS-CRITIC-20261221.md). Both sets of findings are answered here, except that the caves are still crude. After two returns the owner decides (D10.6).** Sections from "Positions" on are the survey **before** the work.

## What changed

Second source for the walls, gate and caves: OpenStreetMap (ways 910010382 and 910010328, relations 12352555 and 12352554; ODbL). It agrees with Stevens within about three metres.

| Part | Now | Basis |
| --- | --- | --- |
| Circuit wall | On the surveyed line, `src/data/summit-survey.js` | Both plans |
| Propylaea, forecourt, Nike | Moved as one piece, about 8 m east. The forecourt is conjectural | Both plans |
| Way up to the gate | **The marble stair is gone: it was built under Claudius, 41–54 CE.** One broad ramp replaces it, 21.2 m wide and 74 m long. The hill in front of the bastion of Nike is cut back, so the bastion stands over the climb. **Its road surface, cleats and parapets are conjecture**, and its 1-in-3 lower slope follows from our ground | Hollinshead 2015, p. 47; Shear, *JHS* 119 (1999), p. 105. Stevens himself later restored a turning ramp at 14 % (*Hesperia* 15 (1946), pp. 83–87); we chose the straight one. Research: [sources76-access.md](sources76-access.md), A1 |
| Promachos | On its base cuttings, turned to the way | Stevens p. 492 |
| Brauroneion | South stoa moved and turned, columns 3.99 m; east stoa, precinct wall and rock-cut steps with stelai added | Stevens pp. 459–470 |
| Terrace wall, temple steps | Built. The wall's height is inferred | Stevens pp. 472, 499–504 |
| Small gateway to the west court | Built. **Its elevation is conjecture**. The walls beside it follow cuttings about 0.80 m wide and stand 1.88 m high; how far they ran is conjecture | pp. 475–480 |
| Three trophies | 5.1 m apart and 11 m before her base, scaled from fig. 42. **Persian arms are Stevens's guess** | p. 508 |
| Ground | All slab paving removed. Bare rock, with the grooved way cut into it | p. 471 |
| Dedications | West of the terrace wall they stand along the south side of the way. The west court keeps three on its north side. Gone: three extra casts of the Lemnian Athena, two curved seats, two victory tripods, and the bench, stele and small tripods in the middle of the court. Hygieia is a bronze Athena | pp. 456, 479–480 |
| Caves | Apollo, Zeus and Pan moved. Cave of Aglauros added on the east slope | OpenStreetMap; Dontas, *Hesperia* 52 (1983) |
| Cliff | One continuous rock face below the wall, replacing loose outcrops. Its relief is invented | - |
| Festival garlands | The three strung across the summit are gone. The leaves on the wall of the Pandroseion stay: they are offerings, and invented | - |

Images: [before, after and final](../visual-review/acropolis-20261221/). `final-*` follows the critic's first round, `round3-*` the second.

A fault of ours made the new stonework look flat: its tones never reached the renderer, and two tints were rounded to olive. Both are fixed.

The "easel" the critic saw is the treasurers' whitened account board, seen from behind.

Still open: the caves, which need proper modelling, the relief of the cliff, the north-west building (−128, −59), and the Lemnian Athena and other tentative statue positions.

## Positions before the work

**Finding at the time: the Parthenon, Erechtheion and Arrephorion were in the right place. The western half of the summit was not.**

[The comparison script](evidence/stevens-plan-fit.py) fits fig. 66 to the model on those three buildings, with 0.5–1.1 m left over. Points were read by eye from a small printed plan. Allow **±3 m** in the west. Metres, x east, z south.

| Item | Ours | Stevens | Difference |
| --- | --- | --- | --- |
| Propylaea, middle of the central hall | −143.0, −24.2 | −134.5, −25.9 | **8.7 m**, move east |
| Propylaea, length between the outer fronts | 20.0 m | about 22 m | ours is about 2 m short |
| Nike temple | −167.0, 1.5 | −159.6, −6.1 | **10.6 m**. OpenStreetMap agrees with Stevens: −159, −3 |
| Promachos base | −92.0, −32.0 | −84.1, −39.0 | **10.5 m**. The base is certain, from its cuttings and blocks (p. 492) |
| Brauroneion, south stoa | −106.0, 8.0, facing 350° | −114.3, 8.2, facing about 17° | **8.3 m and 27° of turn** |
| Circuit wall, south side | through −45, 56 and 35, 56 | through −55, 36 and −16, 45 and 31, 38 | ours is roughly **10–20 m too far south** |
| Circuit wall, north side | through −100, −76 and −35, −82 | through −95, −85 and −29, −92 | ours is roughly **10 m too far in, and cuts the Arrephorion** |

The wall lines need a second source, such as the YSMA survey, before anyone moves the rock.

## What Stevens finds that we did not build then

| Item | Where (x, z) | What he reports | Basis |
| --- | --- | --- | --- |
| Terrace wall behind the Promachos | corner −78, −22, runs north to about −82, −48 and east | Early retaining wall, 1.5–2.4 m thick, about 4.5 m high. It hides the lower Erechtheion from the gate (pp. 499–504) | Trench cuttings. Height is inferred |
| Three trophy posts | row in front of the Promachos | Square sockets, about 0.46 m, set in line with her base. Perhaps Persian arms (p. 508) | Sockets are certain, use is conjecture |
| Small gateway to the Parthenon's west court | −76, −12 | About 8 × 6.75 m, probably Doric, three openings (pp. 475–479) | Cuttings. Elevation is conjecture |
| Rock-cut steps before the Parthenon | −59, −17 to −53, 14 | Curved like the temple's own steps, top seven courses of poros, about 410 BCE (p. 472) | Surviving |
| East stoa of the Brauroneion | −94, −9 | Hides the lower Parthenon from the gate (pp. 465–470) | Cuttings and blocks |
| Brauroneion entrance | −104, −16 | Rock-cut steps with a row of stelai on the west side (p. 459) | Surviving |
| North-west building | −128, −59 | Fifth century, two rooms. The name "Heroon of Pandion" is a guess (pp. 511–512) | Foundations |
| Altar of Athena Hygieia | −116, −20 | East of her statue at −122, −18 (p. 456) | Surviving |

## South and east of the Parthenon

Built on 24 December (B134). Places are in `src/data/summit-east.js`, forms in `src/arch/summit-southeast.js`, people in `src/living/summit-folk.js`. Sources: Stevens, [Hesperia 15 (1946)](https://www.ascsa.edu.gr/uploads/media/hesperia/146816.pdf) 1–26, and [Hesperia Supplement 3 (1940)](https://www.ascsa.edu.gr/uploads/media/oa_ebooks/oa_hesperia_supplements/HS3.pdf) 41–63.

| Item | Attested | Ours |
| --- | --- | --- |
| Two walled courts in the south-east corner | Beds for about 39 × 16.5 m, open to the sky. The front one has thin walls and a porch, the rear one a gate near its south-west corner (1946, 21–25) | Heights, four columns, gable, contents. "Pandion" is Stevens's belief; others say Erechtheus |
| Chariot of Pronapes at the north-east corner of the temple | Plinth 3.12 × 3.60 m, hoof marks of four quiet horses, fifth-century letters, IG II² 3123 (1946, 17–21) | The figures, borrowed from the other chariot |
| Apollo opposite the temple, Xanthippos with Anakreon near him | Pausanias 1.24.8 and 1.25.1 | Their exact places |
| Small altar south of Zeus Polieus | Cutting 40, about 2.7 × 2.6 m | "Altar" is Stevens's "perhaps" |
| Bronzes on the middle step of the long sides | Eleven beds on the south side, seven on the north (1940, 62–63) | Which figures, and how many by 406 |
| Stelai, tripod, basins, pillars, long base, sledge, benches | Nothing | All conjectural |

- **No flags.** Stevens found dressed rock and, over the fill to the south, gravel. So the way has no paving.
- **Keep free:** the ground straight before the east front, and the walk along the south side.
- **Left out as later:** Konon and Timotheos, Iphikrates, Io and Kallisto, the Zeus of Leochares, the Attalid groups, the temple of Roma, and the monuments by the east steps.

## Details to use

- **The way.** Cross grooves 6–14 cm apart run from the Propylaea to about 25 m past the Brauroneion steps, then turn south to the small gateway (p. 471). A second rock-cut path runs from the north end of the porch towards the Erechtheion (p. 453).
- **No slab paving is reported** in the open court. He describes dressed rock, cuttings and grooves. Our slab paving there has no support in this article.
- **Monuments crowd the south side of the way**, up to the small gateway, and again just inside it (p. 480). Ours are scattered evenly, which does not match.
- **Promachos.** Turned to face the way. Low pedestal with an egg-and-dart moulding, 0.305 m between eggs. He restores the statue at 25 feet, about 7.6 m. The medieval description says 30 feet, which fits our 9 m (pp. 495–496). Stevens and Raubitschek revised the base in 1946, and our base already follows that.
- **Brauroneion height.** Doric columns 3.99 m, ridge at 6.77 m above the bedding. Our columns are 4.5 m.
- **Levels above the sea.** Promachos bedding 148.41 m, Brauroneion stylobate bedding 148.93 m, Parthenon terrace 3.77 m above the west court (pp. 465, 481, 503).

## What not to show in summer 406

- **Chalkotheke.** Stevens puts it at about 400 BCE, because it covers the end of the steps. We already leave it out.
- **The victory chariot inside the court.** In Herodotus's day it stood outside, on the left as one enters. Stevens thinks it moved later (p. 505).
- **Later additions:** the Attalos groups, the Agrippa monument, the temple of Roma, the inscription of Ge, and the Artemis by Praxiteles.

## Limits

This is one study from 1936. Later work may disagree, above all on the terrace wall, the small gateway and the north-west building. Label those as reconstructions. Statue positions for the Lemnian Athena, Pericles, Theseus and Athena Ergane are tentative in the article itself.

## Order of work

1. Confirm the wall line and Propylaea with a second survey plan.
2. Move the Propylaea, ramp, Nike bastion and temple as one piece, about 8 m east. Regrade the forecourt.
3. Move and turn the Brauroneion. Add its east stoa and entrance steps.
4. Move the Promachos. Add the terrace wall and trophy posts.
5. Build the small gateway and the rock-cut steps. Replace court slabs with dressed, grooved rock.
6. Replace the scattered statues with rows along the south side of the way.
7. Correct the circuit walls and cliff edge.
8. Bake the light again. Repeat the walk, gate and collision tests.
