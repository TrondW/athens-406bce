# Round Bath registration and scale

19 December 2026 Pacific · bathfit29 · east-bath-cisterns/build · conditional control for the [measured study](BATH29.md)

**The local fit is plausible. No world transform is approved.** The maximum discrepancy between the trial centres and the early plan at the independently transferred scale is about 0.14 m. Two pixels in the small plan span 0.35 m. This tolerance describes reading the image only.

J. Stroszeck, [Athen, Griechenland. Kerameikos, e-Forschungsberichte des DAI 2014/2, pp. 48–50, figs. 3, 5 and 9](https://publications.dainst.org/journals/efb/article/download/1749/4657#page=4). Extract the native rasters with pdfimages on PDF pages 4, 5 and 6. All pixel pairs below run right and down from the upper left. Fig. 5 has a 121 px bar labelled 0–5. Reading the roughly 42 px central opening literally would imply about 1.74 m against the reported 0.75–0.87 m. Preserve the conflict.

The author states on p. 50 that the later layout retained the round room in place. Use its outside diameter as a transfer control only. In fig. 9 the 20 m bar spans approximately 107 px. The round room is about 52 px across versus 56 px in fig. 3, giving 5.76 px/m on the first plan. In fig. 3 the room centre is (214,198). Z18, Z21 and Z19 lie near (206.5,149.5), (228,157.5), (220,165.5). Relative to Z18 this gives east/south offsets of (3.73,1.39) and (2.34,2.78) m. Preserve the published floor sequence separately. Neither a common mouth height nor precise shaft spacing is attested.

## Gate check

[AGO 2976, fig. 1](https://chronique.efa.gr/?id=2976&r=report), 1000 × 668 display, north up. The 0–50 m bar covers about 160 px. The provisional round room centre (572,290) and apparent outer Dipylon pier (755,358) imply 57 m west and 21 m north. The nearby second circle in fig. 9 at (248,228), relative to the room at (203,181), predicts the corresponding circle at (600,319) in the overview within 0.44 m. This checks the pattern locally only.

Only if the outer pier equalled the model gate (−678,−781) would this predict Z18 near (−736.5,−810.7), Z21 near (−732.8,−809.3), Z19 near (−734.1,−807.9). All fall within the 70 m search radius about (−677,−788), but Z18 has only 6.34 m to spare. The [existing gate discrepancy](EAST-KERAMEIKOS-LOCATE-REVIEW.md) is already 7.214 m. The actual gate reference and absolute floor transform remain unknown. Require surveyed primary ties before any placement.

The first system belongs to the second half of the fifth century. Destruction near its end leaves use in summer 406 uncertain. Later rebuilding, Z20, Z22 and later feed remain excluded. No Chrome, production, visual or walk approval. Recheck with `node --test docs/coordination/evidence/bathfit29.test.mjs`.
