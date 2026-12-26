# Single terrace revision · independent construction verdict · 21 December 2026

I verified the [new submission](south65.md) against [the prior review](judge63-width.md). The [independent run](evidence/judge63-current.json) compares the original loader with the 17 m square west court at b8b1299. The [comparison](evidence/judge63-current.py) checks every X, Z and height change against the two source lists. Each revision alters 128 nodes from the original. Just 81 positions coincide and the newer surface differs from the two terraces at 175 points. The [figure](visuals/judge63-current.png) shows them at equal scale.

The [independent probe](evidence/judge63-current.mjs) pins the new digest before and after executing [the original checks](evidence/judge63-terrain.mjs). Six measured records reproduce, including the additional slope and runoff probe. Retain all six detailed limits from the prior review. Accept the planning studies alone. No authorization for the newly graded court, geometry, archaeology, traffic, water flow or scene lighting.

Separately, the concurrent sculpture change 56b5def5 removed a 20 mm offset. The [rotated footprint probe](evidence/judge63-current-pedestals.json) now shows raw ground higher than the nominal moulding base by up to 8.6 mm. Check actual paving and geometry before a survey or visual verdict. The earlier positive margin cannot be carried forward.

Run `node docs/coordination/evidence/judge63-current.mjs d6192e197fb14142af86fa990ace4032318ec1fbfd7ffac7b16ea3f406b491aa` to reproduce, optionally appending `--pedestals` for the separate pedestal run. The earlier 58 affected tests plus relief-audit and monument-geometry passed, 65 total.
