# Period controls for the west gate and the hill temple

S76 · 21 December 2026 · sources76 · slice-sources · Summer 406 BCE · Research handoff to auditor and independent period critic

The [approach dossier](sources76-access.md) gives the west and east evidence, grade and width limits, competing access reconstructions, page and figure references and consequences for the scene. This sheet completes the four requested controls. The default should retain the Hephaisteion’s plain outer capitals, omit ornamental planted urns on the summit and leave both Roman hillside flights out. The two replacement routes still require a documented interpretation and field test.

![Outer capital widths and summit vessel controls](visuals/sources76.png)

## S76-C · Hephaisteion exterior order

**Profile.** In elevation from bottom to top, the vertical channels end at a narrow horizontal ring band. A plain, rounded, outward-flaring echinus supports a square abacus. The shaft grooves do not continue across that swelling. For a direct visual check, see E. Flagg, “The Basis of Greek Design II,” *Architecture*, October 1930, [pp. 207–209, figs. 1–3](https://www.usmodernist.org/AM/AM-1930-10.pdf#page=67). Fig. 3, inspected directly on p. 209, is the exterior order redrawn from Stuart and Revett under the older identification “Temple of Theseus”. The figure includes the outer stepped base, frieze and cornice. Use its silhouette, without adopting Flagg’s proportional theory or inferring paint. It does not resolve every annulet.

**Scale.** M. M. Miles and K. M. Lynch, [*Hesperia* 93 (2024), 191–250](https://doi.org/10.2972/hes.2024.a929937), p. 223, fig. 16 and n. 131, report the west façade and the second north column. Standard to enlarged intermediate abaci span 1.14–1.1535 m, southwest 1.175 m and northwest 1.189 m. Width is measured across the abacus, not the shaft. The figures report published precision. They are not uniform dimensions for all thirty-four supports. The authors consider different explanations for the disparities. Reused unfinished capitals in the foundations (pp. 222–223) cannot establish the completed exterior profile.

**Model comparison.** [Hephaisteion options](../../src/arch/hephaisteion.js) already pass a plain echinus. The [Doric generator](../../src/arch/orders.js) gives four annulets, a mathematical flare and a scaled abacus. The cited Jenkins rear-porch section in the code offers a comparison. Applying the same detailed section and count to every outer support remains an assumption. The [capital test](../../test/hephaisteion.test.mjs) confirms near-constant radius within each sampled echinus ring. It does not establish the exact historical curve or an unpainted finish. Keep the open or alternative interior question separate from this external order.

## S76-V · Planted vessels on the Acropolis

**Result of the bounded search.** No positive, dated excavation context or architectural publication located in this review places decorative planted kraters or urns on the Acropolis summit in summer 406 BCE. This leaves their historical display unsupported. It does not rule out every movable offering or plant. A positive case would need a dated context on the summit and evidence for planting as its use.

| Candidate | What the source actually supports | Decision |
| --- | --- | --- |
| G. P. Stevens, [*The Setting of the Periclean Parthenon*, Hesperia Supplement III (1940), p. 57 n. 39, figs. 32 and 34, frontispiece](https://www.ascsa.edu.gr/uploads/media/oa_ebooks/oa_hesperia_supplements/HS3.pdf#page=60) | The author distinguishes exposed rock from built-up terrace. He entertains low planting on the latter for visual reasons, citing Thompson’s Hephaisteion study. The frontispiece is a reconstruction. | Retain the suggestion as a hypothesis. No vessel location, type, size or planting date follows. |
| D. B. Thompson, [*Hesperia* 6 (1937), pp. 405–406, figs. 7–8, pp. 410–411 and p. 416 fig. 12](https://www.ascsa.edu.gr/uploads/media/hesperia/146648.pdf#page=10) | Excavated flowerpots and the B3 cutting document planting at the **Hephaisteion**. The author proposes an early third-century BCE start to the formal garden and discusses later replanting. | Different site, later phase, pots set into the ground. No transfer to elevated ornamental vessels in 406. |
| S. Neumann, [“Spatializing ‘Divine Newcomers’ in Athens,” pp. 840–841, fig. 5 and nn. 85–88](https://doi.org/10.1515/9783110798432-043) | A fifth-century visual and literary comparison for temporary gardens of Adonis, associated with ceramic fragments and domestic roofs. | Evidence for a practice within Athens. Neither a permanent summit furnishing nor a precise location follows from the Attic image. |
| [Pandroseion olive record](../OLIVE_EVIDENCE.md), OLEA-01 | Site-specific sacred tree tradition within its precinct. | Preserve this separate evidence. The urn exclusion does not apply to the olive. |

**Model comparison.** The [audit](../QUALITY_AUDIT_20261221.md) describes an earlier state. The checked [summit list](../../src/world/summit-votives.js) and [sculpture call](../../src/world/athens_sculptures.js) now use the same [period switch](../../src/data/period.js). Separate Node imports yielded zero planted vessel positions by default and 17 with the fantasy query. These are code counts, not surveyed positions or proof of visibility. Preserve the default exclusion.

## Reproduction and limits

Working tree at afc50f0. Observed SHA-256 prefixes for the read-only comparison were athens_sculptures.js c2a165e4530d, athens_monuments.js ec5a086049ed, summit-votives.js 5d5400c3edd5, hephaisteion.js 6416d503642e and orders.js 683e1abf8a29. These controls refer to the files as read. Other owners may change them. No geometry, registration, historical exports or scene findings were changed here. Auditor should record implementation findings at the actual scene revision. All figures here are original schematic evidence comparisons. The cited publications retain their own rights. No source imagery is bundled.

```sh
node --input-type=module -e "import {summitUrns} from './src/world/summit-votives.js';console.log(summitUrns.length)"
node --input-type=module -e "globalThis.location={search:'?fantasy=1'};console.log((await import('./src/world/summit-votives.js')).summitUrns.length)"
node --test --test-concurrency=1 test/propylaea.test.mjs test/hephaisteion.test.mjs test/summit-votives.test.mjs
node tools/athens.mjs check
```

All 32 targeted tests passed. Existing walking tests check the model as built, including its stairs. They do not date the approach or validate an alternative ramp. The general desk flagged stale coordination, civic, timeline and fire-smoke records. This research does not confer scene acceptance.
