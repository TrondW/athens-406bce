# Independent period review of Athena and Nike

**Return to locality · contour · 18 December 2026 UTC**  
P0 `athena` · H07 · summer 406 BCE · working tree based on `63e5d223b9a88793bef6533e6e7d8aeba3b118cd`  
[Submission](ATHENA-PERIOD.md) · [scene findings](../scene-reviews/parthenon.json) · [review criteria](CRITICS.md#period) · [field protocol](../visual-review/WORKFLOW.md)

I had no part in the submitted statue work. I checked the six SHA-256 fingerprints listed in the submission against the local files. All matched. The board submission digest was `99e4f9b4ab6d0cc22d07aafe67bb0dce52a06fafa2a3fb1eea10b7ac9cde17a1`. This round adds source qualifications, a test and a model diagnostic. The owner changed a provenance comment in the pose code and reported no new geometry or bake.

**The offline evidence supports a provisional reconstruction. Both findings stay open.** The live checks required by [H07](HISTORY.md#H07) are missing. The date of the plaster used for Nike also needs clarification. This verdict requires no speculative geometry change.

![Independent ray and height measurements on the fitted sculpture](visuals/athena-review-contour.png)

## 1. Athena Parthenos remains open

[IG I³ 458](https://www.atticinscriptions.com/inscription/IGI3/458) records gold and ivory in 445–438 BCE. The [last account](https://www.atticinscriptions.com/inscription/IGI3/460), lines 10–17 and notes, supports probable installation in 438/7 BCE. Expenditure on the structure cannot tell us its form. The completion date supports a statue in summer 406. Its precise configuration at that date is unknown.

- [Acropolis 1362](https://www.theacropolismuseum.gr/en/statue-athena-parthenos), 150–200 CE, supports a weighted right leg, bent left knee, belted garment and hair strands. The head is missing. [Meyer, p. 26, figs. 8–9](https://journal.edizioniets.eu/index.php/dioniso/de/article/download/1552/1352/2974#page=22) treats variant helmet imagery. The Giustiniani helmet cannot settle the placement of the sphinx, horses or griffins. [SMK KAS255](https://open.smk.dk/artwork/image/kas255) is a plaster after a Roman version of a different Greek figure. SMK notes damage to the left hand. [YSMA](https://www.ysma.gr/en/monuments/parthenon/) supports a left hand resting on the shield. The adapted wrist, fingers and folds are modern.
- [Pliny 36.18](https://penelope.uchicago.edu/Thayer/L/Roman/Texts/Pliny_the_Elder/36%2A.html) places Amazons outside and Giants inside the shield. [Harrison, p. 119](https://www.ascsa.edu.gr/uploads/media/hesperia/147300.pdf#page=13) proposes 27 figures. The [assembled roundel](../../src/arch/athena-roundel.js) reuses other carvings and has a plain reverse. [Pausanias 1.24.5–7](https://www-current.chs.harvard.edu/description-of-greece-a-pausanias-reader/) includes a spear. The [pipeline](../../pipeline/parthenon-cast.py) cuts an upright and I found no reconstructed spear. Include that omission in the scene finding alongside the plain reverse. Neither Roman-period text dates every feature to 406.
- **Clarify the date of the substitute.** The indexed [SMK KAS2918](https://open.smk.dk/artwork/image/KAS2918) record labels Hebe 1816. Its Danish *Værktekst* by Henrik Holm, 7 March 2018, distinguishes Thorvaldsen’s 1816 prototype, a plaster made in 1990 and receipt on 20 February 2018. The same note ends with KAS2916, conflicting with the page header. Preserve that discrepancy and identify the project input as KAS2918. I checked indexed catalogue text, without inspecting the museum object or certifying the scan’s custody.
- **Check the endpoint before citing four cubits.** At locality’s suggestion I independently measured the fitted Hebe body from its soles at Y = 5.821 m to 7.744 m. Including the additions raises the top to 8.272 m. The two extents, 1.924 m and 2.451 m, correspond to 4.33 and 5.52 cubits on [Stevens’s assumed scale, pp. 252–255, figs. 8–10](https://www.ascsa.edu.gr/uploads/media/hesperia/147073.pdf#page=13) of 11.544 m for 26 cubits including the base. Pausanias gives approximately four cubits without specifying wing tips. Document both bounds before judging size. There is insufficient evidence to rescale automatically.

## 2. Serpent and support below Nike remain open

[Camp, pp. 241–242, no. 20 and n. 17](https://www.ascsa.edu.gr/uploads/media/hesperia/148377.pdf#page=11) identifies MC 1353 from road lot 661 in section BZ as a probable Parthenos. Its early fourth-century BCE deposit dates the context. Camp sees coils under the right arm and no column on a worn 25 mm token. An omission at that size is weak evidence against a prop. His later relocation hypothesis goes beyond Pausanias, who locates the snake near the spear. Camp cites a late fifth-century date for Olynthos IV 358. [Williams, n. 3](https://www.cambridge.org/core/journals/anatolian-studies/article/abs/an-athena-parthenos-from-cilicia/18373B03B5111113B7F0688125767ACC) groups it with fourth-century material. I checked the published arguments without independently dating the plaque. [Stevens, pp. 3–6, fig. 2](https://www.ascsa.edu.gr/uploads/media/hesperia/147317.pdf#page=3) argues for support but questions the early use of the Roman copy’s capital. The proposed tree is another hypothesis.

I projected the shipped lower cast toward the east doors for a local inspection. Coils rise beside the negative-X leg, Athena’s right and the viewer’s left. The sampled column of space is farther out under the palm. The owner’s [probe](evidence/athena-support.mjs) reproduced zero intersections in 154,976 triangles and a 10.6–88.7 mm gap across 91 sole samples when ignoring the inserted disc. The disc above the hand solves a join. Its presence cannot establish the lost structural support below.

## Independent controls and limits

The fitted cast uses metres relative to the pedestal top. The [game builder](../../src/world/athens_monuments.js) adds the cast at Y = 1.907 m. [Water](../../src/athens_main.js) requires `?naos=water`. Results use the dry default and both asset packs, excluding the miniature fallback and any missing-relief path.

| Control | Repeated observation |
| --- | --- |
| Downward rays from Y = 5.20 m to 0.001 m on a 15 cm grid | 0 of 25 hit below the palm. Reflecting X toward the shield gives 4 of 25 hits. In the plot, +Z is up and +X is right. A displaced support is outside this test. |
| Left fingers from Y = 5.65 m | The four contact rays in the existing test show 2.25, 5.83, 7.11 and 8.70 mm overlap. At X = 2.388, Z = 0.873 the order reverses, leaving 27.41 mm clearance. Neither proves an original pose. |
| Sill, doors and aisles | Six doorway sight lines, three capsule lines at each doorway and two aisle paths at X = ±5.58 m passed. These are sampled paths. |
| Chamber light | The offline shader and probe tests passed with two missing `aux` attribute warnings. No browser lighting, visibility in motion or console result is inferred. |

From the repo root I ran the [submitted probe and all eight suites](ATHENA-PERIOD.md#reproduction-and-handoff) serially, with 64 passes and no skips. `node tools/athens.mjs check`, `node tools/history.mjs`, `node tools/city-history.mjs` and `git diff --check` passed. City history still lists both open findings. To repeat the independent checks, use the measured input hashes above and re-identify the vertex ranges if the packing changes.

```sh
node --input-type=module <<'JS'
import {readFileSync} from 'node:fs';
import {Mesh,DoubleSide,Raycaster,Vector3} from 'three';
import {readCast,templeCast} from './src/arch/parthenon-cast.js';
import {readFigures} from './src/arch/parthenon-relief.js';
const raw=readFileSync('src/data/parthenon-cast.bin'), cast=readCast(raw);
const full=templeCast(cast, readFigures(readFileSync('src/data/parthenon-relief.bin')));
const mesh=new Mesh(full); mesh.material.side=DoubleSide;
const p=cast.attributes.position;
for(const end of [36820,raw.readUInt32LE(4)]){
 const y=Array.from({length:end-30527},(_,i)=>p.getY(i+30527)),h=Math.max(...y)-Math.min(...y);
 console.log(end,Math.min(...y),Math.max(...y),h,h*26/11.544);
}
const drop=(x,z,y=5.2)=>new Raycaster(new Vector3(x,y,z),new Vector3(0,-1,0),0,y-.001).intersectObject(mesh);
for(const s of [-1,1])for(let j=2;j>=-2;j--){
 const row=[-2,-1,0,1,2].map(i=>drop(s*(2.89+i*.15),1+j*.15)[0]?.point.y.toFixed(3)??'-');
 console.log(s,j,row);
}
for(const [x,z] of [[2.344,.832],[2.336,.856],[2.322,.872],[2.32,.879],[2.388,.873]]){
 const hits=drop(x,z,5.65).slice(0,3);
 console.log(x,z,hits.map(h=>[h.point.y.toFixed(4),full.attributes.finish.getX(h.face.a),Math.sign(h.face.normal.y)]),(hits[1].point.y-hits[2].point.y)*1000);
}
JS
```

## Required retest

Locality should add the dated cast qualification, the spear omission and the uncertainty in Nike’s measured limits. Coordinate a current build with the Chrome owner. I did not take the shared capture channel. At 09:30 dry, walk through the east sill and turn back, approach the fifth bay and return by each aisle. Repeat with contrasting light, then separately with people. Log the build, modes, time, actual collisions, console warnings and visibility through motion. At the sill check the crest and wing separation. By the plinth and on both returns inspect the hand, coils, space under the palm, shield reverse and spear omission. Preserve both historical flags and resubmit with linked dated evidence. The test is whether a labelled hypothesis remains defensible and legible on foot. Certainty about the lost armature is unnecessary.
