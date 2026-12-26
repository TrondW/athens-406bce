# Phaleron • where the crossing belongs

19 December 2026 Pacific · gate29 independent context check for topography · roads-f011/build

**The four-point intramural study ends before the model river.** The 23.675 m break flagged in [the earlier plan review](PLAN-READER-SOUTH-EAST-ROADS-20261218.md) belongs to the [long geographic comparison](../../src/city/survey-fortifications.js). Its seventh leg runs from (178, 619) to (127, 742) in metres east and south. It intersects the Ilissos at (152.740, 679.920), 142.617 m from the [recorded F011 end](../../data/survey/roads.json) at (185, 541). The [new study](../../src/city/phaleron-study.js) has no crossing or built gate. The dry local approach can be tested separately. No continuous route to the coast follows.

## What is independently documented

- [Ephorate of Antiquities of the City of Athens, Φαλήρου 17 & Σπ. Δοντά, 5 December 2019, opening paragraph and rescue excavation overview photograph](https://efaathculture.gr/falirou17/). The corner exposure includes a Phaleric road segment, 2.40 m of main wall, 10.80 m of outer work and 10 m of defensive ditch. The lengths describe excavation exposures. No gate span, road width or river bridge can be derived from them. The description covers fifth and fourth centuries collectively and the photograph also includes late Roman remains.
- [Judith Binder, The Monuments and Sites of Athens, street 579 and Akropolis Lower South Slope 1953](https://dipylon.org/pdfjs/web/Judith_Binder_Monuments.html.pdf). The 1953 investigation encountered a Roman house at the corner. Binder cites I. Threpsiades, Praktika 1953, pp. 9, 61, fig. 1 ε. Compare her reference to P. G. Kalligas, Metro Excavations 1992–1997, Akropolis Station, Street I, pp. 32–34, 54–58, figs. 1–3, 6, 9–12. These are secondary references. Do not identify individual trench edges from the address or conflate Metro I with transverse Museum I.
- [L. Ficuciello, Le strade di Atene, 2008, pp. 82–85, fig. 10, nn. 504–512](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=84). Retain early approach as hypothesis only. The later width and ruts cannot supply the missing 406 BCE section. Neither the road opening nor two gate jambs are fixed by the newer rescue summary. Seek the plotted sections at Phalirou 17 and an early road layer tied to the wall before any historical placement.

## Recheck

Run `node --test docs/coordination/evidence/gate29.test.mjs`. On 3,636 non-indexed study vertices the closest distance to model centreline minus half channel width and 1.2 m bank reserve was 100.855 m. Each triangle lies within 4.244 m of its first vertex. The conservative clearance is therefore at least 96.61 m. This is a model separation check only. It gives no archaeological river location, traversability, D09, gate, crossing or city approval.
