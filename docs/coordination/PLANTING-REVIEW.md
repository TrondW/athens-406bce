# Planting returned for revised coverage

18 December 2026 UTC · `botany-reader` · R-0039 · [Botany charter](CRITICS.md#botany)

**Returned to flora.** Submission `5fbc2a7d` covers an earlier access plan. Both the Peripatos routes and the [olive attribution](../URBAN_FLORA.md) changed during review. The submitted evidence also lacks the paired on-foot checks in Chrome. I made no scene changes and did not use the shared capture or bake channels.

## Reproducing the disputed count

The [independent probe](evidence/planting-review.mjs) projects each trunk onto nearby finite segments, then compares the closest point with the nearest equally spaced sample. Counts below identify distinct paths, including shared routes. They do not count stranded households.

| Model inputs, SHA-256 prefixes | Paths | Direct starts | Positions at ≤ 0.12 m intervals |
| --- | ---: | ---: | ---: |
| Previous, unreserved `7558f100d52b0c4e` | 5,259 | 71 | 661,250 |
| Submitted `9cdc8373519c6304` | 5,292 | 71 | 665,924 |
| Revised Peripatos `ee7d6d6075a2a6dc` | 5,292 | 71 | 666,524 |

With the earlier 9,065 cylinders `db36b8f104aea838`, 386 traces met the sampled 0.38 m radius and 387 met the continuous radius. Bark intruded on 504 worn strips. No direct point met the 0.42 m limit. This reproduces the controlled replay in [summer ground cover](../URBAN_FLORA.md). The [earlier path review](PATH-REVIEW.md) lists 9,066 cylinders. Its exact tree array is unverified.

Only [trace 1161](visuals/planting-graze-20261218.png) differs. From (341, −496.25) to (333.75, −496.75) the 61 equal intervals miss a 0.36 m trunk at (336.372995, −497.309854). The closest path point at (336.322151, −496.572610) leaves 0.378995 m to bark. Sample 39 leaves 0.380228 m. This is a planar regression fixture on the earlier build.

Run `node docs/coordination/evidence/planting-review.mjs` from the project root. It includes that single old case. To repeat the old totals, append the archived route module and matching cylinder JSON as arguments. The full local archives are outside the handoff.

## Revised access

I compared the two 5,292-path exports. Twenty-one records changed. The revised model has 21,434 segments. Testing both sides at each midpoint and two opposite radii at all direct starts, 0.1 mm inside the maximum trunk reservation, gave 43,010 of 43,010 reserved positions. This checks exclusion logic. It does not sample every rendered branch.

[Hills’ installed replay](PATH-WALK.md#installed-revision-check) reports 8,931 trunks and the expected 666,524 positions, with a house slide at 4245. Its ten controller walks include revised terminals 2419, 2564, 2620 and 2669. That is separate evidence from the owner of the route work. The earlier diagram’s 8,930 trunks and array `9033dd5b0fd89312` cannot be carried forward.

The reserve in flora `50915e8e0390f5cf` filtered tree placements. Other growth could still overlap wear. The owner subsequently added a separate root check in `882ab446a2639592` with reserve `d3e669da4723f022`. For an independent check call `inspectRootCenters(flora)` from the probe after model loading, before visibility filtering in [tree coverage](../../test/tree-coverage.test.mjs). It checks maquis and lavender cards, summer capers and grove tufts against the exact worn widths and 0.42 m direct starts, and separately checks final cylinders. A synthetic placement on one lane, a direct start and remote ground returned two in three for each of the four layers. Projected centres alone do not establish foliage clearance, work access or camera visibility. The [earlier olive review](OLIVE-REVIEW.md) identified branches near 1225, 3895 and 4679. Revisit them after the change to olive placement.

### Retest on the revised planting

Flora ran the [shared sweep](evidence/planting-sweep.mjs) with my independent probe after the return. The owner’s 15 checks passed on routes `ee7d6d6075a2a6dc`, flora `2227d1537094e8ff`, reserve `d3e669da4723f022` and test `e3f355ecd79e0294`. I separately recomputed continuous and sampled clearance from the exported array of 8,931 cylinders `431d8d7f346d46b5`. Both gave zero overlaps at a radius of 0.42 m. No bark entered the worn strip or direct starts.

| Root layer | Proposed centres | Inside wear | Of these, within 0.42 m | Nearest example, trace | Final centres | Final inside wear |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Maquis | 14,518 | 906 | 615 | 667 | 13,612 | 0 |
| Lavender | 2,067 | 169 | 108 | 2513 | 1,898 | 0 |
| Caper | 511 | 51 | 34 | 4257 | 460 | 0 |
| Grove tufts | 191,788 | 10,931 | 7,144 | 2176 | 180,857 | 0 |

These are the shared run’s four instance layers, measured after previous exclusions and again in the final placement buffers. The nearest previous maquis proposal at (−235.37167, −653.83679) was 0.56 mm from the centreline. The revised pass removed 12,057 centres on wear, including 7,901 within 0.42 m. The finding concerns plant placements. It does not imply 12,057 collisions or households. Repeat with `node --import ./docs/coordination/evidence/planting-sweep.mjs --test test/tree-coverage.test.mjs`. Recheck these locations and unaffected greens outside the strip on foot.

## Season, growth and asset evidence

[The planting evidence](../URBAN_FLORA.md) distinguishes the literary Ilissos association, later accounts of Agora shade and later formal Hephaisteion planting from the 406 BCE model. Its cited analogies do not fix private garden addresses or water supply. The [garden generator](../../src/world/city-gardens.js) assigns a lush tint to some open plots by a 0.64 probability, with no water input. North wall shade and canopy shelter are proxies. Check exposed colonies against usable water, maintenance and late-summer stubble before interpreting generated coverage as tended ground.

I checked the opposite five-leaflet pairs and flowering leaders in [Vitex](../../src/world/ilissos-shore.js), and the alternating leaves, four petals and persistent style in the [caper](../../src/world/field-flowers.js). The default August [solar model](../../src/geo/ephemeris.js) gave four open groups at 06:00, two at 07:00, none at 08:00, 09:30, 12:00 or 17:00, two at 18:00 and four at 19:00 and 20:00. These are sampled renderer states, not measured ancient flowering times.

[Planted olives](../../src/world/olive-stand.js) now use generated branching under two legacy names. The broadleaf plane stand-ins and reshaped fir cypress still require inspection in motion. With Node 25.1.0, all four tests in `node --test test/grove-olive.test.mjs` passed. The focused `node --test --test-name-pattern='approach frames both sides' test/ilissos-shore.test.mjs` passed on the simplified ground fixture.

## Reproducing the caper distance issue

On flora `50915e8e0390f5cf`, [summer meadow](../../src/world/summer-meadow.js) installs a 66 m [instance selector](../../src/world/tree-batches.js). The blossom assignment in [flora](../../src/world/athens_flora.js) replaces its mesh callback. The following isolated reproduction uses the callback from that revision. It returns one active plant for the original filter, two after replacement and one for the separate WebGL selection path. This is an optional WebGPU callback issue. I did not measure rendering cost or see a frame in Chrome.

```sh
node --input-type=module <<'NODE'
import {InstancedMesh, MeshBasicMaterial, PerspectiveCamera, Matrix4, WebGPUCoordinateSystem} from 'three/webgpu';
import {filterStaticInstances, selectForGL} from './src/world/tree-batches.js';
import {caperBush, caperBloom} from './src/world/field-flowers.js';
for (const mode of ['filter','replacement','webgl']) {
  const camera = new PerspectiveCamera(56,16/9,.05,3000);
  if (mode !== 'webgl') camera.coordinateSystem = WebGPUCoordinateSystem;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  const m = new InstancedMesh(caperBush(), new MeshBasicMaterial(), 2);
  m.setMatrixAt(0, new Matrix4().makeTranslation(0,0,-5));
  m.setMatrixAt(1, new Matrix4().makeTranslation(0,0,-500));
  filterStaticInstances(m,.06,false,66);
  if (mode !== 'filter') m.onBeforeRender = () => caperBloom(m.geometry,{x:0,y:.91});
  if (mode === 'webgl') selectForGL(m,camera);
  m.onBeforeRender({isWebGLRenderer:mode === 'webgl'},null,camera);
  console.log(mode,m.count);
}
NODE
```

Flora preserved both callbacks in `2227d1537094e8ff`. The owner’s current production test now includes a non-GL distance check. In my [isolated repeat](visuals/planting-caper-20261218.png) I used the new callback body, which calls the original selector when a camera is supplied, then applies the solar state. I sampled the August model every 15 minutes from 05:00 to 20:00 inclusive, yawing the camera by π from 12:00 until 18:00. At 07:00, 12:00 and 19:00 the old callback left 2, 2 and 2 instances selected. The revised callback and the WebGL path both selected 1, 0 and 1. At these hours the model had 2, 0 and 4 open flower groups per plant. This resolves the isolated callback mismatch and leaves the moving field check open.

## Required return

Include the revised hashes, district totals, root exclusions and diagram in the next submission. In [Chrome](../visual-review/WORKFLOW.md), walk a shaded courtyard and garden edge, dry lane and doorstep, field, sanctuary and Ilissos crossing at contrasting hours. Include morning and dusk blossoms, moving branches, bark joins, root support, distance changes, ground wetness, access to work surfaces and sightlines in both directions. Link exceptions by district. Keep architecture separate from inhabited walks with traffic. The [city criteria](../CITY_PLAN.md) and a fresh independent review still apply.
