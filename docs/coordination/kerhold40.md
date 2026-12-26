# Kerameikos burial landscape, summer 406 BCE

21 December 2026 UTC · eastpair39 for east-survey · east-ker-burial/plan · protection plan only

![Housing, interpretive plots and route controls](visuals/kerhold40.png)

**Keep the earlier burial below the walking surface.** Use the [accepted district screen](kerplot40.md), X −1074 to −868 and Z −879 to −766 m, for reviewing any proposed housing, commercial foundations, drain trench or bank cut. Withhold new dense infill here while the excavation limits are unresolved. This screen includes modern roads and unexcavated areas. It cannot justify removing existing structures, relocating the water or blocking either road approach. The old regional marker alone misses the modern address witness.

## What survives in the report

[Baziotopoulou-Valavani 2002, pp. 187–190, figs. 1–3](https://www.scribd.com/document/122235409/A-mass-burial-from-the-cemetery-of-Kerameikos) identifies an irregular excavation cut 2C about 6.50 m long and 1.60 m deep. The lower sides and base involved natural rock. Later disturbances affected the edges and centre. The quoted 4.30 m discovery depth belongs to the later ground surface after disturbance. Do not subtract either measurement from model height or reconstruct an opening. [Binder 481B](https://dipylon-judithbindersourcebook.org/sourcebook/NNM/NNM64) places the event around 430–426 BCE. The report does not establish a visible marker, a specific route into the plot, masonry enclosure, terrace elevation, drain, spring or building associated with this burial in summer 406. No opening, cutaway, commemorative structure or new water use is proposed.

## Existing model

The [repeatable check](evidence/kerhold40.mjs) loads the current terrain and default neighbourhood assembly. A separating-axis test compares both axes of each rotated house or site-base rectangle and both axes of the review window. No bounding rectangle among 5,045 house colliders or 100 site bases touches the outer window. No explicit protection rule was added. This is evidence about the present model, not a guarantee against future changes. A one-metre grid over the larger rectangle gives 23,598 model samples, ranging from 43.96 to 51.09 m. These are terrain values only.

The generic [cemetery generator](../../src/city/kerameikos-plots.js) places 62 centres inside this window. None of the separate roadside memorial centres falls inside. These are centre counts, without claims about overhangs or archaeological identity. None can stand for the earlier communal burial. Dense housing remains absent in this check. The Sacred Way in both modes and the modeled Eridanos intersect the district. Their grades, drainage and clearance require separate evidence before any intervention. This static screen does not cover every prop, visual obstruction, collision surface or occupied approach.

## Recheck

[Measured counts and hashes](evidence/kerhold40.json) · [modern controls](evidence/kerplot40.json). The optional --plot writes the diagram. Seven Sacred Way and funerary tests passed in addition to the location suites. Reopen the protection check if a footprint enters this window, a terrain input changes, or a georeferenced excavation plan becomes available. Before physical work, require tied surviving edges, phase-specific elevations, road and drainage review, and matched moving views on both approaches.

```sh
node docs/coordination/evidence/kerplot40.mjs | diff - docs/coordination/evidence/kerplot40.json
node docs/coordination/evidence/kerhold40.mjs | diff - docs/coordination/evidence/kerhold40.json
node --test --test-concurrency=1 test/sacred-way.test.mjs test/funerary-precinct.test.mjs
node tools/athens.mjs check
```
