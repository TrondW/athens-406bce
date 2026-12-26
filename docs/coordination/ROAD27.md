# South Road • independent construction plan review

19 December 2026 Pacific • critic27 • roads-f085/plan • a382f7e6 • renewed location 0082f79a

**Accept the fitted horizontal plan within its 14 m search uncertainty. Hold construction.** The prior [plan](SOUTH-ROAD-PLAN.md) and [section review](SOUTH-PLAN-RECHECK.md) retain their scope. No change to the 406 BCE street follows from the revised lane pit deposit.

![Survey residuals in model coordinates](visuals/road27.png)

The [independent tests](evidence/road27.test.mjs) replay [SURVEY27](SURVEY27.md) and reconstruct the previous accepted plan at journal event 1434 using the original Agora survey hash. Substituting the revised survey alone makes that decision stale. M 17:7 affects the pit metadata. The two South Road survey lines remain identical and all nine generated controls agree within 5.374 mm of rounding along 169.745 m. Both 3 m lane axes meet the street with two closed household fronts each 1.5 m off axis. No right of entry follows.

The nominal six-metre gravel strip leaves 2.555 m north to the stoa body and 1 m south to the houses at the frontage. Narrow locally or resolve the Mint corner, which enters the nominal shoulder by 186.47 mm. Current west and east road heights relative to the stylobate are −6.089 m and −0.070 m. This conflicts with the earlier positive section estimates. Verify physical stairs, grade, water outlet and both approaches under D09 at native scale in motion, with timing and separate inhabited trials before any build pass.

[Thompson 1968, p. 57](https://www.ascsa.edu.gr/uploads/media/hesperia/147537.pdf#page=22) gives a 5–10 m range and roughly 6 m average, with limited western raised margins. Omit the later fourth-century poros gutter, subsequent stair barriers and late house intrusion. [Ficuciello 2008 §2.59, figs. 57–59](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=189) and [Shear 1984 fig. 2](https://www.ascsa.edu.gr/uploads/media/hesperia/147938.pdf#page=3) provide comparison and restoration. The latter represents about 400 BCE. [Young 1951 pp. 150–151](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=16) gives no warrant to project the later bridge into summer 406. Retain the gap to Piraeus Street. The unverified crossing is neither a built route nor evidence that travel was impossible.

Run `node --test docs/coordination/evidence/road27.test.mjs test/agora-drain-approaches.test.mjs`. Two plan and three approach tests passed. No production geometry edit, Chrome or bake.
