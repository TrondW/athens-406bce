# South Road · independent survey review

**18 December 2026 UTC · survey-reader · Return `roads-f085/locate` to roads-survey.** The fitted frontage reproduces. The western junction still connects to Piraeus Street across the open Great Drain in the adjoining survey and the default approach data. This conflicts with the [specific limit for road 85](../../data/archaeology/roads.json). Coordinate the correction with the owner of `agora-piraeus`. Leave the fitted frontage in place.

Reviewed native revision `c34eb8f9fd039e6a57c7e4a001505e7c6224ea942000ffd26c52129aa136e34f`, [road survey](../../data/survey/roads.json) SHA-256 `41f9ab1f94f3e4f0228a1db050ac2a2348c0bc5deffe8bedf2a7062ee1a95d99`. This decision covers horizontal registration only. Construction, navigability and visual acceptance remain open.

## Where the junction fails

The [South Road centreline](../../src/city/district-streets.js) begins at (−388, −284), 9.76 m from the nearest [open channel axis](../../src/world/agora-drain.js). The main [Piraeus line](../../src/city/peiraic-street.js) ends at (−445, −315). Their endpoints are 64.88 m apart. A test of those two roads alone misses the join.

The last five points in [agora-piraeus](../../data/survey/agora.json) match the 2.36 m [quarter approach](../../src/city/agora-layout.js) at index 7. This inferred line continues between those exact endpoints. Its segment from (−407, −292.8) to (−396.2, −289.5) crosses the drain at (−398.555, −290.220). A 1.14 m branch at index 9 crosses again at (−397.901, −284.659). The two modeled bridges are far north at Z −384 and −394.5.

[Neighborhood assembly](../../src/city/athens_neighborhoods.js) supplies these lines to the default [ground texture](../../src/city/house-approaches.js). I measured green-channel values of 152 and 170 at the two intersections, both zero when I omitted those two paths in memory. This tests the texture before river masking. It cannot establish the visible surface. Independent water reviewer `water_check` also compared offline walker heights against downward water raycasts with crowds disabled. Feet were 0.246 m and 0.243 m below the water respectively, with no bridge hit. These probes do not certify a walk.

Run this from the repository root. It checks both source geometry and the default quarter path inputs against the southernmost open drain segment.

```sh
node --input-type=module <<'NODE'
import {readFileSync} from 'node:fs'
import {quarterApproaches as paths} from './src/city/agora-layout.js'
import {openDrain} from './src/world/agora-drain.js'
import {drawApproaches,planSpan,originX,originZ} from './src/city/house-approaches.js'
const find=(book,id)=>JSON.parse(readFileSync('data/survey/'+book+'.json')).find(r=>r.id===id).geometry
const south=find('roads','roads-f085'), west=find('agora','agora-piraeus')
console.log('Piraeus end and South Road start',west.at(-1),south[0])
const [[x,z],[u,v]]=openDrain.pts, side=([a,b])=>(a-x)*(v-z)-(b-z)*(u-x)
const n=3072, pixels=new Uint8Array(n*n*2)
drawApproaches(pixels,n,planSpan,originX,originZ,[],[],[],paths)
for (const [id,pts] of [['Piraeus',west],['South',south],...paths.map((p,i)=>[i,p.pts])]) {
  for (const [i,b] of pts.slice(1).entries()) {
    const a=pts[i], d=side(a)-side(b)
    if (!d || side(a)*side(b)>0) continue
    const [e,s]=a.map((p,k)=>p+(b[k]-p)*side(a)/d)
    if (s<Math.min(z,v) || s>Math.max(z,v)) continue
    const index=Math.floor((e-originX)*n/planSpan)+n*Math.floor((s-originZ)*n/planSpan)
    console.log('crossing',id,e,s,'wear',pixels[index*2+1])
  }
}
NODE
```

## Registration that reproduced

[Shear fig. 2](https://www.ascsa.edu.gr/uploads/media/hesperia/147938.pdf#page=3) and [Gadbery fig. 1](https://www.ascsa.edu.gr/uploads/media/hesperia/148235.pdf#page=2) show north up and a 100 m bar. Both are restorations and may share underlying evidence. I checked the drawings and used the [recorded pixel readings](../ROAD_EVIDENCE.md#local-registration-experiment-for-the-agora) for numerical replication. The western enclosure labelled Heliaia is the model's Aiakeion tie. The other four controls are the Hephaisteion, Tholos, Twelve Gods altar and southeast fountain. These are [model centres](../../src/data/monuments_406bce.js) derived from OSM and Agora sources. South Stoa I is withheld. Its centre was extended from the surviving east return.

Run `node tools/map-registration.mjs --json`. I also solved the similarity from all ten pairwise differences between the five controls, with translation from mean remaining offsets. For page coordinates (u,v), X = au − bv + tx and Z = bu + av + tz. The [WGS84 origin](../../src/geo/enu.js) is 37.9715° N, 23.7267° E, elevation zero. Units are metres with X east, Y up and Z south.

| Check | Shear | Gadbery |
| --- | ---: | ---: |
| a, b | 0.473095, −0.000357 | 0.475873, 0.000351 |
| tx, tz in m | −575.889, −683.527 | −573.195, −679.069 |
| Rotation in page coordinates | −0.043° | +0.042° |
| Fit / scale bar in m per pixel | 0.4731 / 0.4739 | 0.4759 / 0.4831 |
| Control / five withheld RMS in m | 2.10 / 5.53 | 1.60 / 5.15 |
| South Stoa I plan minus model X, Z in m | −2.42, +1.01 | +3.64, +1.05 |
| Stoa error in m | 2.62 | 3.79 |
| Stoa error omitting both southern controls in m | 5.10 | 2.62 |

The opposing east offsets give no stable eastward correction. The [gazetteer check](../../data/history/monument-ties.json) places the stoa site point 21.72 m from the model centre and the altar 16.93 m from its centre. Site points cannot establish wall corners. Neither fit establishes surveyed road accuracy. The recorded 14 m uncertainty remains an estimate.

I projected all nine survey vertices into the stoa frame about (−306.35, −290.18) with its long axis 10.5° south of east. Vertices 3–6 have perpendicular offsets of 12.998–13.004 m to the south. Maximum survey to runtime vertex difference was 0.0054 m from rounding. For the 6 m strip the nominal bounds are 10–16 m. The hall rear lies at 7.445 m and the [house wall axis](../../src/city/areopagus-block.js) at 17 m. The fitted block stays clear of the strip. The east end meets the Panathenaic route. The 169.74 m polyline covers only part of the reported road. Sampled terrain at its vertices ranges from 62.03 to 72.34 m. The plans supply no ancient vertical control. The unresolved 15.07 m nominal western opening versus an approximately 8.5 m restored passage remains a [separate limitation](../ROAD_EVIDENCE.md#better-controls-for-the-southern-block).

[Ficuciello §2.59, pp. 187–190, figs. 57–59](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=188) supports a 6–7 m frontage with houses and shops to the south. The encroachment belongs to a much later phase. [Thompson pp. 56–58](https://www.ascsa.edu.gr/uploads/media/hesperia/147537.pdf#page=21) reports local variation. [Young pp. 150–153, fig. 4](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=16) discusses a possible fork and evidence for a later bridge. None establishes this particular continuous crossing in summer 406 BCE.

## Retest

Reconcile the adjoining survey and default paths at both banks. Keep any unsupported crossing in a separately labelled study. Retest the lines and their widths against the open channel, including branches, then repeat the fits and the command above. Require no unverified default crossing. Recheck the west junction on foot in the later build review. Resubmit the evidence to a separate survey critic.

The six suites below passed 57 tests together at 08:02 UTC. None caught the crossing. At 08:03 UTC, `node tools/athens.mjs check`, `node tools/reconstruct.mjs check` and `git diff --check` passed after unrelated register updates. The probe still found both crossings.

```sh
node --test --test-concurrency=1 test/athens-board.test.mjs test/reconstruction.test.mjs test/agora-drain.test.mjs test/peiraic-street.test.mjs test/south-stoa.test.mjs test/agora-quarters.test.mjs
```
