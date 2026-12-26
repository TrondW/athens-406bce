# Southwest ascent to the foot of the Nike bastion

19 December 2026 Pacific · roads-f024/build · stairs25 for topography · 7e937dd plus local changes · offline route study

The original [survey](../../data/survey/roads.json) line stalled before the second control in a 180 s walking test. The controller logged 2,845 terrace contacts and ended at (−217.45, 85.03). The hidden [trial mesh](evidence/stairs25.mjs) skirts the terrace and trees while retaining both endpoints. Its centre and four offset tracks cleared ten round trips. No default geometry changed.

![Measured ascent, crossings and alternate line](visuals/stairs25.png)

## Historical limit

Laura Ficuciello, *Le strade di Atene*, SATAA 4 (2008), [p. 92, §2.14.5, nos. 24–26 and n. 539](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=92), describes an ascent beneath the bastion between cult areas of Ge and Demeter and of Aphrodite and Peitho. Her description allows a southwest approach in summer 406 BCE. It supplies no measured grade, pavement or step count for that summer. [Fig. 64, p. 216](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=216) locates the southern slope in a composite plan. I cannot identify a labelled 24 there. Do not fix the start to later theatre fabric or import Roman paving. The text links 25 to 24, but the fitted end of 25 lies 35.85 m from the proposed start of 24. No definite junction, enclosure boundary, stair, cart access or summit arrival follows. Preserve the [prior hold](evidence/holds25.json).

## Reproduction and limits

Run from the checkout with local terrain and model assets installed.

```sh
shasum -a 256 -c docs/coordination/evidence/stairs25.sha256
node --test docs/coordination/evidence/stairs25.test.mjs test/propylaea.test.mjs
```

Ten tests passed. The [record](evidence/stairs25.json) uses the actual controller and static support surfaces with 8,931 tree colliders, houses, terraces, props, roads and Propylaia. It samples the existing floor, without adding support to force success. The 1.20 m wireframe width is a diagnostic choice. At 1,372 stations the test checks the centre and shoulders, an enlarged 1.10 m radius centre probe and all 5,484 upward triangles. The route rises 27.44 m over 136.49 m of plan distance, with at most 7.95 m centre offset from the fitted line inside its 35 m uncertainty. Endpoints in model X,Z are (−219,136) and (−174,23).

The first bypass hit trunks. A later version cleared the centre but review25 found contacts on the western side. The revised controls at (−211.4,131) and (−210.75,128) cleared the centre and ±0.15 and ±0.30 m returns at 30 and 60 Hz with no contacts or airborne ticks. Review25 independently repeated the ten cases. The South Slope crossing near (−214.23,96.14) and Peripatos crossing near (−203.94,58.65) also passed short longitudinal street returns at 60 Hz. These crossings concern model roads only.

Keep the build open for historical registration, precise tie to 25, moving traffic, occupancy, planting and lighting, matched D09 Chrome walks and independent neighbourhood review. The method does not verify shoulder safety between samples or passenger use. No browser, bake or production export was used.
