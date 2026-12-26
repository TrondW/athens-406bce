# Round Bath water system · review held for a site tie

20 December 2026 Pacific · bath33 · east-bath-cisterns/review · for a separate period critic

**The three cisterns form an isolated archaeological study. There is no registered entrance to walk.** The [study builder](../../src/city/round-bath-study.js) at 7389d1981cbb is absent from the default city's direct references. Its only viewer import in the checked tools is the [separate study](../../tools/water-road-study.js), which explicitly calls its spacing provisional. The [atlas](../../tools/eastern-studies.mjs) reports the disputed drawing point. No scene or historical setting changed.

![Local trial sections and computed capacity at three levels](visuals/bath33.png)

## Publication and mesh

I checked [AGO 2976, figs. 2–7](https://chronique.efa.gr/?id=2976&r=report), [AGO 4288, Round bath](https://chronique.efa.gr/?id=4288&r=report) and [Stroszeck 2014, pp. 48–49, figs. 3–7](https://publications.dainst.org/journals/efb/article/download/1749/4657#page=5). The first system fits the second half of the fifth century BCE. End-of-century destruction leaves its condition in summer 406 unresolved. The earlier bath also had a courtyard well. This does not date the fourth-century mouth of Z20 to the earlier phase. The later installation, that mouth and the probable Hellenistic workshop basin Z22 all stay out.

The three clay-cut chambers have mortar linings, pointed connecting passages and a return bend east of Z21. The measured 0.15 and 0.22 m steps in the study match the differences between the prose levels 41.52, 41.67 and 41.89 m. Preserve the [printed scale and elevation discrepancies](BATH29.md). AGO 2976 places drawing at Z21, whereas the DAI text identifies Z19. Neither a working draw installation nor settling performance follows from the surviving floors.

## Independent capacity check

The [test](evidence/bath33.test.mjs) welds matching edges, propagates consistent triangle winding and closes only the small inlet at the wall, excluding the supply stub. It clips the lining at each trial height and integrates signed projected triangle area times mean depth. The three mouths stay open. A known frustum checks the calculation. The change above the inlet agrees with analytic shaft frusta within 0.002 m³.

| Level above Z18 floor centre | Computed volume | Meaning |
|---|---:|---|
| 1.49446 m | 11.30 m³ | Height calculated to reproduce the volume reported on p. 49 |
| 1.770 m | 12.06 m³ | Bottom of the illustrative feed opening |
| 2.535 m | 13.70 m³ | Lowest trial rim with inlet sealed |

The published capacity fits about 0.276 m below the model inlet. The high trial assumes the supply is closed. The original operating depth and the publication's exact capacity convention remain unknown. Fitting that single number cannot establish the original chamber spacing, hydraulic performance or date of operation.

## Remaining work

Replaying the [gate comparison](BATHFIT29.md) puts the conditional Z18 centre 63.66 m from the 70 m search marker. The remaining 6.34 m is smaller than the 7.21 m discrepancy between the gate references. The publication lacks a verified tie to the city's vertical datum here. The 0.75 × 1.05 m trial passages carry water and cannot accommodate a standing walker. Do not turn them into pedestrian routes or invent street openings.

Obtain common surveyed plan controls and a level bench mark for the first bath, then identify which surface entrances and adjacent road edges are defensible. Only after a reviewed world placement should the field team walk those approaches in both directions in live Chrome, with separate architecture and inhabited checks, and log the discrepancy review in the Kerameikos scene. Prior [study viewer inspection](STUDY29.md) cannot supply that evidence. No city capture or access verdict here.

Run from the checkout. All 20 affected tests passed. The plot uses macOS Arial and Pillow.

```sh
node --test test/{round-bath-study,eastern-studies,reconstruction}.test.mjs docs/coordination/evidence/{bath33,bathfit29,bathjudge29}.test.mjs
python3 docs/coordination/evidence/bath33-plot.py
node tools/athens.mjs check
```
