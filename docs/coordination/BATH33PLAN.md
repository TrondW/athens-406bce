# G–J alley · independent construction verdict

20 December 2026 Pacific · bath33 · agora-ne-alley/plan · [submission](ALLEYPLAN33.md) e24084ec · [data](evidence/alleyplan33.json) 75d4f1677fad

**Pass the local plan only.** The early G side has a wall fragment and curved western stone gutter. A probable north–south passage about 2.20 m wide leads toward the J side in cross-section. That dimension does not locate a surviving east kerb. Keep the [34 m search area](SURVEY33.md), uncertain summer use and Q20/Q21 discrepancy. No world geometry, street link, crossing, threshold or access approval.

![Independent reading of four candidate gutter separations](visuals/bath33plan.png)

I read the three local Section Ω scans and checked [Shear 1973, pp. 148–152, figs. 4–5](https://www.ascsa.edu.gr/uploads/media/hesperia/147544.pdf#page=28) against them. [Ω p. 22](https://www.agathe.gr/id/agora/reportpage/1971-%CE%A9-25) describes J's early north and east masonry and floor lots. They cannot supply the fabric of G's western gutter edge. [Ω p. 23](https://www.agathe.gr/id/agora/reportpage/1971-%CE%A9-26) separates the original curve and missing road metal from the later 2.50 m passage and 0.55 m poros gutter. [Ω p. 24](https://www.agathe.gr/id/agora/reportpage/1971-%CE%A9-27) places the early passage with the fifth-century houses and the eastward move with fourth-century remodelling. The later bifurcation cannot establish the early outlet. No surface, original crossfall, wall base or gradient follows from the local trace. Figure 4 is a restoration for the later phase.

At 3,750 px page height I read the figure 5 scale from x 843 through 1900 at y 3175. The 1,057 px baseline differs by one pixel from the submission. My [check](evidence/bath33plan.py) uses alternate edges of the candidate strokes and verifies ink near each against the original PDF. The four midpoint differences are 7.47, 8.01, 8.31 and 8.30 m. At row 1348 the left wall and candidate gutter merge in the ink. The western left limit there is a selection, not an independently visible joint. Only the first pair of intervals brackets 7 m under both readings. This confirms the danger of setting out the street from a supposed exact displacement.

Two 0.84 m walkers with independent 0.10 m clearance on each side consume 2.08 m, leaving only 0.12 m in the nominal section. If the gutter lies within that section its effective width could exhaust this allowance. Both the earlier width convention and usable gutter surface remain unresolved. Retain the held neighbouring-house gap and the 71 mm infill displacement at the label. No build can be inferred from the location marker. Obtain first-phase edge, footing, street and invert levels before assigning a drain direction or placing the lane. Recheck both approaches and adjacent parcels on foot after any separately reviewed installation.

Run the commands below from the checkout. The PDF argument is optional and enables the independent Poppler check. The local PDF hash is cf020fa6b255 and the three scan prefixes are e0c60a6e, 921f372e and 63fa4602. No source imagery is redistributed. All 30 affected tests and both journal checks passed.

```sh
python3 docs/coordination/evidence/bath33plan.py /tmp/alleyjudge31/shear.pdf
node --test --test-concurrency=1 docs/coordination/evidence/{alleyplan33,alley33,survey33}.test.mjs test/{agora-quarters,reconstruction,historical-register}.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
```
