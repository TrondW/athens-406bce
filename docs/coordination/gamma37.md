# Gamma court · bounded investigation for 406 BCE

21 December 2026 UTC · agora-survey · Poros contribution for independent construction review of agora-gamma-court/plan

**Decision requested. Accept the investigation plan only. Leave Gamma unbuilt.** The site contains evidence of early activity. The sources do not yet define a specific 406 perimeter, court, threshold, working water source or land use. Preserve the 24 m search area without clearing or reserving it as an empty yard. Record no new floor, walls, actors, shafts, terrain edits, route, collision boxes or ownership labels. This responds to the [construction return](STRATEGEION-GAMMA-PLAN-CRITIC.md) and retains the [bounded locality verdict](GAMMA-DELTA-LOCALITY-CRITIC.md).

![Search area, competing footprints and the three records](visuals/gamma37.png)

## What the season reports distinguish

I retrieved the three ASCSA preliminary reports directly and inspected the following pages and figures. Digests below are SHA-256 for the original PDFs. The figure above is a model test.

| Record | Evidence to preserve | Exclusion or uncertainty |
|---|---|---|
| [2007, Section Gamma, PDF p. 2](https://www.agathe.gr/file?field=PDF&id=Agora%3AReport%3A2007+Excavations&path=%2FAgora%2FPDFs%2FReports%2F2007+Excavations.pdf#page=2) | Small irregular structures east of the so-called Strategeion and west of the original southwest entry. Early rubble walls belong to use spanning the fifth and fourth centuries. | No individually phased plan or stone sizes. Stronger replacement walls likely belong to late Classical or Hellenistic work. The westward road shift and packed gravel over the sector follow the Middle Stoa. Keep those separate from any 406 floor. The deep gully and successive floors described earlier on that page concern the Strategeion. |
| [2009, Gamma, p. 1 and fig. 1 on p. 5](https://www.agathe.gr/file?field=PDF&id=Agora%3AReport%3A2009+Excavations&path=%2FAgora%2FPDFs%2FReports%2F2009+Excavations.pdf#page=5) | Three small buildings around a common court south of the Tholos, between the Strategeion and cobbler complex. Retain that topology for testing. | Figure 1 shows multiple periods including the Middle Stoa. A break in a drawn wall cannot by itself fix an early door. Limited surviving floors and two bedrock pits filled in the fourth century beneath a floor prevent a single synchronous reading. Keep house, shop and official use unresolved. |
| [2009, figs. 2–5, pp. 5–6](https://www.agathe.gr/file?field=PDF&id=Agora%3AReport%3A2009+Excavations&path=%2FAgora%2FPDFs%2FReports%2F2009+Excavations.pdf#page=6) | A roughly 3 m tile-lined shaft, perhaps abandoned during construction. Figure 2 illustrates a reconstructed ceramic segment. Three such elements could form a ring. Figures 3–5 illustrate loomweights, a cup and amphora fragments. | No water reached or normal use deposit identified. A fragment naming Dieitrephes dates to 384/3 BCE. It constrains the deposit, without dating all walls or the moment of cutting. Do not furnish 406 with those objects, assume a weaving room or turn one judicial token into a court identification. Keep agora-gamma-shaft excluded and separate from Simon’s well. |
| [2010, Delta, PDF pp. 3–4, plan 4 on p. 8](https://www.agathe.gr/file?field=PDF&id=Agora%3AReport%3A2010+Excavations&path=%2FAgora%2FPDFs%2FReports%2F2010+Excavations.pdf#page=8) | A distinct southern investigation records gravel and sparse evidence of Classical use, with low retaining walls including squared masonry. | Plan 4 has wall, drain, basin and later features. Do not transfer its alignments into Gamma. The proposed local private use cannot settle an individual room. Exclude Hellenistic and Roman terracotta drains and hypothetical fountain overflow. |

2007 `1b695180eed5c36dbee8160667bb96ee87dec3b4c77ae26514ada7e53f8921cd`  
2009 `69672e7c8cd3cc324b5cff981e2e76b53e045bf9004b5264af201bc1aec7a49d`  
2010 `1b77868e01469f38ab76fbf865fa265eda27e894788df9b755dd4bd49ab7e186`

## Limits in the scene

The [replay](evidence/gamma37.mjs) invokes the prior location check and tests actual layout and static collision sources. [Results and source hashes](evidence/gamma37.json) include the sampled contacts for the [diagram](evidence/gamma37.py). Use x east, z south, metres. The approximate point (−430.39, −337.33) replays from Shear’s restoration within 2.4 mm of rounding. That agreement tests transcription. The point projects 34% along the two independent locality markers and 8.26 m off their segment. It lies 8.12 m from the fitted Strategeion outline but only 0.62 m from the disputed Simon polygon edge. The separate Delta point is 20.34 m east and 3.80 m **north**, contradicting the southern relation in the 2010 report. Keep the Delta tie open. Do not clip a courtyard to those lines.

* **Surviving edges and materials.** Retain rubble as a reported fabric only. No named Gamma quarter, mesh group, wing base, approach, house or site collider was found in the tested lists. The survey has one area point without a build file. No new face, bond, wall thickness, socle, upper material, roof bearing, room count for 406 or common wall is released.
* **Grade and neighboring claims.** The one-metre grid inside the search radius has 1,793 samples. Raw model heights range 58.84–60.83 m. Of these, 294 point centres intersect existing house or site base rectangles. No direct floor datum or rock section follows. Do not flatten the search circle. A static capsule test with 0.42 m radius and 1.72 m height including monuments and props returns 445 obstructed samples. These count different constraints from bare rectangle containment.
* **Access.** I challenged the point as a potential court by sampling east toward the current entry axis at the same z. The 5.264 m test line has no surveyed threshold. The point alone contacts the Simon collision proxy with 2.45 m horizontal correction. Of 101 initial placements, 8 return the Simon tag and 41 shop goods. The nearest house or site box without those additional providers stays 7.73 m away from the line. This explains why checking nearby house centres alone failed to reveal the overlap. These are static placements, with no live walk or claim that the real threshold was blocked.
* **Drainage.** The test line drops 0.152 m east. The raw section also falls north by 0.188 m over six metres from the point. Neither tendency supplies a floor fall or invert. No dated outlet is traced from Gamma, no connection to the Strategeion is assigned, and the short shaft is excluded from runoff and water draw. Leave ground and services unchanged.

## Conditions for a future building plan

Register a phased trench plan with surviving rubble faces, returns, wall cuts and floor contexts tied to the original road, rechecking the independent Simon and Delta discrepancies. Identify a connected route from an actual threshold across a compatible grade. Require an early section for support and any outlet before proposing walls, roof loading, water or drainage. Challenge new geometry against neighboring footprints and both walking directions in quiet and inhabited modes. Until then this is a bounded investigation, without excavation-grid accuracy, model approval or permission to infer a vacant plot.

Twenty-six focused tests passed. No changes to the shared register or scene. No Chrome or traffic simulation.

```sh
e=docs/coordination/evidence
node "$e/gamma37.mjs" | cmp - "$e/gamma37.json"
node --test test/{agora-quarters,agora-footfall,reconstruction,historical-register,industrial-location}.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
```
