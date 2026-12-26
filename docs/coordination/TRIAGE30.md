# One survey can constrain three Makrygianni builds

19 December 2026 Pacific · triage30 · services · read-only diagnosis for topography

![Blocked archaeology stages and limits of the museum datum](visuals/triage30.png)

The CLI returned 201 blocked items, including 161 excavation stages. Of these, 138 require dating evidence (63 roads, 31 east, 28 hills, 16 agora), 12 builds and three reviews have pending prerequisites, and eight builds have no pending prerequisite. None of the four builds left after reserving the Y pair, Phaleron and the bronze site for separate consideration has a fitted mesh. The four are NMA-I, NMA-II, the NMA blocks and walls beneath House A. No independent verdict here supports immediate closure.

## First joint fit for east-survey

The three NMA records all use the **same** modern museum marker [160,337] in model metres. Their radii are 125, 120 and 125 m respectively. That is one point, so a planar similarity transform still has unknown scale and rotation even if the ancient crossing were identified there. Its identification is itself unproven. The [location verdict](EAST-MAKRYGIANNI-ROAD-LOCATE-REVIEW.md) covers the locality. The [plan verdict](PLAN-READER-MAKRYGIANNI-NETWORK-20261218.md) covers relative arrangement.

[Eleftheratou and Saraga, AD 54, pp. 45–56, AGO 8637, fig. 20](https://chronique.efa.gr/?id=8637&r=report) puts I south of Sector 2 at 3.50–4.50 m across and II west at about 4 m. Its I chronology starts in the fourth century BCE. [Eleftheratou, AD 56–59, pp. 147–152, AGO 2116, fig. 1 and paragraphs on Hatzichristou and basement removal](https://chronique.efa.gr/?id=2116&r=report) distinguishes the southwest junction at House Θ from an excavated section of I in the south/southeast dated to the end of the fifth century. The latter date cannot be assigned wholesale to the former. Neither width is a measured 406 BCE section. Exclude the Hellenistic workshop outflow to II and the later Road III. No 406 street grade, building edge or access established here.

Next obtain surveyed Weiler building corners identifiable on the excavation plan, following the [locator](EAST-LOCATOR-20261219.md). Fit two separated controls, withhold a third and report its residual and plan-reading uncertainty. Distinguish the southwest junction from the dated section before comparing street edges. Seek separately dated levels and plot boundaries before D09 field checks. Keep the builds blocked pending distinct model evidence and independent review.

## Reproduction

Run `node tools/athens.mjs json`, filter blocked archaeology records and group by final ID segment and pending array length. Compare `node tools/athens.mjs show east-nma-i/build` and its II counterpart with `data/survey/east.json`. Direct checks of all three area coordinates, uncertainties, accepted plans and locations, blocked builds and empty pending lists passed. `node --test test/eastern-studies.test.mjs test/reconstruction.test.mjs` passed 9/9. `node tools/athens.mjs check` passed. No status, model, browser or service changes.
