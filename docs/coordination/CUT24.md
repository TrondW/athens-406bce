# Keep the south branch search beside A

19 December 2026 Pacific · topography services · agora-early-cut/build · proposal for both returned stages

![South branch evidence and plan limits](visuals/cut24.png)

The [unapplied patch](evidence/cut24.patch) pairs the generator and its survey output. It replaces the continuous projected route with the [detached section's](evidence/build23-section.md) two-metre trial axis only. The 32 m uncertainty remains. Its coordinates describe a collision test, with no authority as an excavation grid. Keep the terrain and wear surface intact. No model, lighting or navigation edit.

## Evidence in south-to-north order

R. S. Young, “An Industrial District of Ancient Athens,” *Hesperia* 20 (1951), 135–288, [fig. 7 and pp. 190–191](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=55), [fig. 18, p. 251](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=117), [pp. 254–255](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=120), [pp. 257–258](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=123).

- The southern cut runs west of the shaft beneath M and continues beyond excavation, shallower and less regular. The shaft section supplies no early invert.
- The nearly north–south channel between A and M predates A and approximately parallels its original east wall. Young reports 1.40 m width and 3.50 m bedrock depth locally. Clean faces suggest possible protection, with no lining recovered.
- The early cutting turns somewhat northeast at convergence. A roughly 0.30 m rock ledge and sand beneath the later east wall distinguish the overlap. Floor levels converge until the later work consumes the trace. Neither a longitudinal slope nor an outlet is fixed here.
- A separate sand pocket just north of E beside the north wall of the Poros court yielded 172 ostraka. Their early dates cannot fix the cutting date. The later drain bypasses the southwest corner of Poros and runs alongside it. The [local control check](INDUSTRIAL-VALLEY-TIES-CRITIC.md) puts fitted Poros wholly west of E, while the old line ends 6.92 m south of E’s north edge. Reject that northern tie. Leave the pocket and intervening reaches unmapped until re-registration.
- The built drain dates around the century turn or shortly after. The earlier diversion is plausible in summer 406 BCE. Bank access, cover, exposed water, maintenance and flow that summer remain unresolved. Omit later masonry.

## Fit and reproduction

[Previous alignment](CUT23.md) crossed the inferred 1.84 m approach four times and spent about 40.90 of 65.285 m inside it. A full-width projection overlapped A stones by about 398 mm. The proposed test follows A-local x 6.925 at z 1.4–3.4 m, west of the M search point. The unrounded detached trial clears stones by 50 mm and the approach by at least 1.38 m. Survey rounding moves each endpoint under 7.1 mm, leaving conservative margins above 42 mm and 1.37 m. Its +4.36% model rim grade follows terrain sampling only. No implied bridges or continuation.

Run from checkout root. Eighteen checks passed, including in-memory regeneration, patch applicability, unchanged neighboring survey entries, retained conflict controls and detached section tests. The old-line diagnostics use the unchanged working tree.

```sh
node --test --test-concurrency=1 docs/coordination/evidence/{cut24,cut23,build23-check,build23-section}.test.mjs test/{industrial-location,agora-drain-approaches}.test.mjs
node tools/athens.mjs check
```

Request independent locate and plan review with agora-survey before restaging dependent records. Preserve the rejected line as a fixture if integrated. D09 matched live 1:1 architecture and inhabited walks, both approaches and frame budgets remain outstanding before any visible change. No acceptance or publication.
