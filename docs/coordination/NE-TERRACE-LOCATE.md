# Houses on the northeast slope of the Areopagus

**18 December 2026 UTC · pinax · independent survey review of three locations submitted by agora-survey.** R-0039 acknowledged. No subagents. Scope is limited to the summer 406 BCE [survey](../../data/survey/agora.json). See the [board](Board.html) for current decisions.

## The two houses need a shared fit

Return `agora-ne-east/locate` and `agora-ne-west/locate` together. The pair lies in the right order. Its facing sides are 31.38 m apart on a line across the middle of the model, and at least 30.87 m apart anywhere along their shared extent. The publication suggests about 16 m. A common translation or rotation cannot resolve this. The two 32 m search radii allow substantial uncertainty in absolute position but do not explain the internal spacing.

![Model terrace, area marker, and comparison of facing walls against the printed bars](visuals/ne-terrace-pinax-20261218.png)

I read [Shear 1973, pp. 147–154 and pl. 31a](https://www.ascsa.edu.gr/uploads/media/hesperia/147544.pdf#page=27). At the level of the hearth, compare the outside east wall of the western house’s eastern rooms with the west wall of the eastern house. Avoid the edges of the alley and gutter and the later northeast extension. On [fig. 4, p. 148](https://www.ascsa.edu.gr/uploads/media/hesperia/147544.pdf#page=28) and [fig. 5, p. 149](https://www.ascsa.edu.gr/uploads/media/hesperia/147544.pdf#page=29) the gap looks about 1½–1¾ lengths of the printed 10 m bar or about 1¼ widths of the 12.60 m eastern house. Even allowing two full bars would leave more than 10 m unexplained. This visual estimate tests the scale of the discrepancy. It cannot determine which house must move. Figure 4 restores a later period and figure 5 records remains of several dates on the same sheet. Their agreement does not give two independent surveys.

**Retest for agora-survey.** Mark the defensible early edges and the scale bar on a common reading of figure 5. Supply orientation, scale, offsets and a check against a second pair of features, with phase limits and a range for the gap. Document an alternative identification if indicated. Revise the paired fit or reduce the claims if the edges cannot be reconciled. Keep the eastern 12.60 × 12.10 m core distinct from the conjectural wings. Leave the northern street free of the later extension. Exclude later orthostates and pyre. Only the three eastern rooms are secure in the western house. Keep the 4.30 × 2.70 m room and its offset door, and check the southeast court well against the new registration. Hearth use in 406, dining furniture, tank and alley chronology remain unresolved. Rerun the neighbouring plots, terrain, door approaches, road and drainage checks together before further acceptance.

## The central marker is supportable at area scale

Accept `agora-ne-centre/locate` only as a **33 m search area**. [Shear 1971, p. 266](https://www.ascsa.edu.gr/uploads/media/hesperia/147527.pdf#page=26) locates the overlying Late Roman house roughly 50 m west of the Way where its ascent steepens. The central marker is 55.45 m west of the modeled centreline at the same Z, and its shortest offset is 55.38 m. This locates the excavation vicinity. Neither the precise reference point nor the slope break is controlled. The earlier fragments can support separate occupation here without borrowing a single wall of the later mosaic house. Reopen if the marker or its stated limits change, or a corrected joint fit no longer brackets it.

Keep `agora-ne-centre/build` blocked. There is no dedicated central mesh. The point falls within a procedural house envelope at (−264.632, −210.441), half extents 6.056 × 7.284 m, yaw 7.85386 radians. Its location in that local frame is about (−1.44, −1.37) m. The small reservation probe below is false. Reconcile infill with any future early lots before building. No verdict here establishes a plan, a vacant terrace, a path through it or the date of an alley or tank.

## Measurements and reproduction

WGS84 local origin 37.9715° N, 23.7267° E. X east, Y up and Z south in metres. Plan north is up on the plot. Width directions are measured clockwise from east. Y is sampled from the modified radar terrain, with no ancient vertical tie. Offsets are to the modeled Panathenaic Way, measured due east and by closest segment.

| Record | X, Z centre | Y centre and corners | Width direction | Way offsets, m |
| --- | --- | --- | ---: | ---: |
| West | −285.705, −208.883 | 80.18, range 78.40–82.07 | −1.72° | 75.15 / 75.06 |
| Centre | −266, −209 | 78.97, point only | — | 55.45 / 55.38 |
| East | −242.893, −209.265 | 77.49, range 76.48–78.80 | +3.61° | 32.36 / 32.32 |

I reran [registrationReport](../../tools/map-registration.mjs) against the [five scene controls](../ROAD_EVIDENCE.md#local-registration-experiment-for-the-agora) at the Hephaisteion, Tholos, altar, western enclosure and southeast fountain. The north-up [Shear 1984 fig. 2](https://www.ascsa.edu.gr/uploads/media/hesperia/147938.pdf#page=3) and [Gadbery 1992 fig. 1](https://www.ascsa.edu.gr/uploads/media/hesperia/148235.pdf#page=2) fits give 0.4731 and 0.4759 m/px with rotations −0.043° and +0.042°. Control RMS was 2.10 and 1.60 m. Five held-out checks give 5.53 and 5.15 m RMS. A shared underlying plan is possible. On the wider 1984 and 1975 excavation plans [controls()](../../tools/agora-survey.mjs) returns 2.89 and 3.86 m RMS, with the withheld prison 15.90 and 15.58 m off. These are regional diagnostics. None supplies a surveyed corner here.

The in-memory `agoraSurvey()` matched all three stored rows. After loading terrain and updating [buildQuarters(heightAt)](../../src/city/agora-quarters.js) world matrices, transforming each [outline](../../src/city/agora-layout.js) corner into X,Z reproduced the survey to within 0.0062 m. The modeled well is at (−286.506, −203.580). Inferred approaches 10 and 11 start on Melite Terrace Street at Z = −220 and end 0.913 and 0.910 m short of the west and east door centres. These are static checks only. No moving or visual acceptance follows.

```sh
node --input-type=module <<'NODE'
import {readFileSync} from 'node:fs'
import {deepStrictEqual} from 'node:assert'
import {agoraSurvey, controls} from './tools/agora-survey.mjs'
import {ANCIENT_ROADS, roadTrace} from './src/city/athens_master_plan.js'
import {reservesQuarters} from './src/city/agora-quarters.js'
const rows = JSON.parse(readFileSync('data/survey/agora.json'))
const ids = ['agora-ne-east','agora-ne-west','agora-ne-centre']
const keep = r => ids.includes(r.id)
deepStrictEqual(rows.filter(keep), agoraSurvey().filter(keep))
const [E,W,[[x,z]]] = ids.map(id=>rows.find(r=>r.id===id).geometry)
const at = (a,b) => a[0]+(z-a[1])*(b[0]-a[0])/(b[1]-a[1])
const way = roadTrace(ANCIENT_ROADS.find(r=>r.id==='panathenaic_way'))
const i = way.findIndex((p,i)=>i>0 && (p[1]-z)*(way[i-1][1]-z)<=0)
console.log('west, east, gap',at(W[1],W[2]),at(E[0],E[3]),at(E[0],E[3])-at(W[1],W[2]))
console.log('way, reserved',at(way[i-1],way[i])-x,reservesQuarters(x,z,0,.01,.01))
for(const c of controls()) console.log(c.rms,c.prisonError)
NODE
node tools/map-registration.mjs
node --test --test-concurrency=1 test/{agora-quarters,historical-register,athens-board,athens-timeline}.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
git diff --check
```

Working tree based on `63e5d223b9a88793bef6533e6e7d8aeba3b118cd`. All 35 targeted tests passed. Source registers, meshes and exports left unchanged. Original technical plot by pinax, dated 18 December 2026 UTC. The road bands indicate model context. The lower bars use their own linear scale.

| Input | SHA-256 prefix |
| --- | --- |
| data/survey/agora.json | `fd55a42cf80f2adc` |
| data/archaeology/agora.json | `c5636f8f0bf13b93` |
| tools/agora-survey.mjs | `f657ef6a0d971fac` |
| src/city/agora-layout.js | `8f68f14a78ba7066` |
| src/city/agora-quarters.js | `6654f7fbafde1cd7` |
| src/city/athens_master_plan.js | `1f6f32320b786a97` |

