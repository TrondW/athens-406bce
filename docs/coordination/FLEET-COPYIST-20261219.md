# Copyist and water carrier — field preflight, not scene approval
**19 December 2026 UTC · fleet-copyist · scene-copyist**. Summit retains live-capture priority. This bounded investigation reserves only this new report, matching `evidence/fleet-copyist-*` and `visuals/fleet-copyist-*`; no runtime, terrain, source register, canon, camera, or review scores were changed. Submit for independent cinema critic return/approval of the scene based on the charter; this report does **not** meet scene approval.

## Actual archives inspected
Read all six original 1440 × 810 JPEGs at their native dimensions for both [juniper-callbacks](../../out/city-review/copyist/juniper-callbacks/) (populated, 2026-12-16 22:17 UTC) and [anemone-city](../../out/city-review/copyist/anemone-city/) (architecture, 21:48 UTC). Both capture manifests say visible, WebGL 2, with zero logged page errors and failed resources. This is an archive observation, not a claim about the currently running renderer/console. Across five technical archive manifests every image SHA-256 agrees with its recorded frame hash; all are same survey hour 15.25 (not a contrasting-hour round). Machine-readable [evidence](evidence/fleet-copyist-20261219.json) contains each exact archive/image hash, timing and walk record.

| Archived slot | Populated observation | Architecture observation | Populated FPS / worst ms |
|---|---|---|---:|
| conversation | Damon clear, blur separates wall and herm; roll/hands outside crop | Southern approach, tripod, cart wheel, vendor shade recognizable; ground jar partly overlaps tyre | 32.50 / 66.7 |
| portrait | Actor's head/torso readable, awning pole and pottery occupy left; foreground stock interrupts the wheel | Painted wares/table readable as a composition; cloth survives outside crop; near pole and pots overlap wheel | 28.03 / 66.7 |
| damon | Closed roll partly entering lower frame; grip plausible in still, cart behind poles | Shade and street reads but posts and stocked cart constrain moving passage | 31.71 / 66.8 |
| myrto | Jug and cloth readable; hands/feet partly cropped; busy background | Road to dedication shows posts, verge and packed load, absence of named actor | 34.92 / 50.6 |
| fountain | Central timber post visually splits Myrto; jug visible, no evidential fountain | Tribute/handcart side can be read; near tyre is easier to see, but far tyre not exposed | 28.52 / 66.7 |
| v100 | Huge olive trunk/branch obscures much of principal dedication vessel; nearby actor screens cart | Same heavy branch cuts top of dedication; bare street is clearer but remains occluded | 20.50 / 83.3 |

The 16 Dec populated archive reports both Damon and Myrto found, focused, and restored, 9 footsteps, outbound distance 5.4315 m / 21.25 FPS / 83.3 ms worst and inbound 5.5033 m / 26.25 FPS / 66.6 ms worst, no collisions or input loss; `visit.passed=false`. Generic `entered/returned=false` are not the dialogue criterion: the gate checks actor-specific found/focused/restored and measured walk. Run `technicalIssues` for the exact current gate below. The archive's architecture-only frame rates cannot replace story-mode visits: it records conversation 24.50 FPS / 150.1ms, portrait 40.17 / 133.3ms, damon 22.62 / 199.9ms, myrto 52 / 50, fountain 48 / 50, v100 31.50 / 83.1. Three of six fail either threshold. Earlier populated juniper-court has 133.4ms Myrto hitch; juniper-people and juniper-film have 3884.7ms and 633.4ms conversation spikes. No pair of complete live passes exists.

## Actual model contact and passage
The [diagnostic script](evidence/fleet-copyist-20261219.mjs) builds the production road geometry, terrain core, and parked handbarrow model through the existing offline monument harness (no Chrome, no bake), selects its real iron/wood mesh instance by (222,58), and independently clips tyre vertices to actual road-ray surfaces. Both transforms match. This is geometry-only support, including two legs; it is not a shaded-image review.

| Contact | Signed gap (mm) | Support |
|---|---:|---|
| left tyre | −4.391 | junction apron |
| left leg | −4.780 | junction apron |
| right tyre | −4.955 | Street of Tripods road |
| right leg | −1.227 | Street of Tripods road |

All seat just inside the model surface, no floating tyre in this CPU test; within the existing `parked-wheel-contact.test.mjs` tolerance (−9 mm to +0.1 mm). In archive the near tyre visually meets the shaded ground, but jars/posts partly hide contact and far tyre, so require a low matched before/after orbit. Do not relocate a correctly seated wheel merely for camera occlusion.

Production `AthensCollisionWorld` via `prepareWorld({animals:true})` plus real tripod site bounds; 2,401 grid positions over x=215..227, z=52..64, step 0.25 m, player 0.38 m radius/1.72 m height at road sampler elevation. Raw hit tags and displacements in JSON. Resample archived actual outbound/inbound positional traces to <=0.05 m (rounded archive coordinates) and proposed paths:

- Archived outbound 153 samples and inbound 167, **no collision hit** or push. These are static footprints, not a new keyboard walk.
- Proposed western turn toward dedication, from (218.24,62.83) through (218.9,59.15), (219.2,57.4), (217.1,57.0), to (216.3,54.45): **212 samples, zero hits**.
- A deliberately close load-side probe (220.5,60.8) → (220.5,60.1) → (220.52,58.6) → (220.55,57.15) → (221.85,56.15) → (223.75,56.1) gives 31 blocked of 152; first contact rehearsal post, near (220.9833,56.8167), max static correction 0.4195 m. This is not a regression by itself; the route deliberately approaches the occupied bay and should *not* be approved as through-access.
- At cart centre the negative control yields 4/4 collisions (`prop:cart`), max correction 1.0061 m, while the open western lane shows the intended alternative.
- Actual stationary vendor geometry (`Tripods:fruit-vendor`) upward ray-probed at 380 local points (0.17m spacing); use collision-free samples only for player headroom. The main shade interior 182 probe points are all collision-occupied at adult radius. There are 19 unobstructed adjacent shade-edge samples with actual geometry overhead (min 2.7197m, zero <1.72m). The cart and stock fill the main covered area by arrangement; one can stand in adjoining cover, not infer passage everywhere from cloth height. This is a CPU, wind-free geometry probe using road-grade floor; live floor, animated fabric, actor/animal motion and rendered shadows may differ. Camera passage must be tested in Chrome.

Original [diagnostic visual](visuals/fleet-copyist-20261219.png) draws these CPU observations and archive FPS without modifying archive evidence. No archived still was repackaged as a new render.

## 406 BCE and mode split
The existing scene history record already marks both story findings **interpretation**. Its Douris school-cup comparative source supports a Greek written roll, not a biography of Damon, his 25.5cm closed wooden spindle, a paid commission or song dispute. Myrto's metal jug, sale and route are imagined; the Met amphora comparative is fetching water at a fountain house, not street-corner provenance. Dedication motifs, placement, gear, decoration and neighboring workshop arrangement in this visual reconstruction remain interpretations; this dossier supplies no new archaeological dating, measured dimensions of antiquity or exact fountain position. Retain summer 406 BCE, no later Lysikrates monument or invented evidence. In `tools/city-scenes.mjs`, architecture-only route remaps the title to *The cart and the dedication* and six slots to southern approach, painted wares, shade/street, road/dedication, tribute/cart, street frontage. Do not treat those slots as named-person documentation or use them to certify dialogue.

## Worst three required live improvements / proof
1. **Throughput and interaction pacing (hard gate)**: investigate the specific v100/portrait/fountain draw burden and the walking-loop throughput rather than suppressing resident visibility. At baseline archive 3/6 views and both motion legs fail; contrasting architecture archive has three hitches. Re-capture six full populated views and both continuous walking legs at ≥30 FPS and ≤100ms peak, with clean GL console/resources, visible at native 1440×810, HUD off and actual runtime hour readback. No new perf claim from current CPU checks.
2. **v100 composition/occlusion and fountain post**: actual archive large olive foreground hides dedication bowl and interrupts road/cart silhouette; post bisects Myrto's face/body reading in fountain, not a reason to invent fountain placement. Compare fixed matched original shots with contact sheet + 1:1 crop after a carefully coordinated sightline improvement; use additional peripheral turn, preserve vegetation/site constraints. No camera/asset relocation authorized before live reproduction and geometry owner agreement.
3. **Load, tyre and shade access**: archive near jars/poles occlude tyres and stocked bay looks traversable despite collision occupancy. Show current low bilateral tyre contact, walking-height full turn beside load, western approach round dedication and into adjoining shade without clipping or impossible path through posts/pots; architecture-only view separately. If access is still confusing, adjust stock placement only after collision/asset owner agreement and verify both modes, no new route or history assertion.

All three require two consecutive complete same-hour matched populated reviews, contrasting-hour archive, each lighting/materials/composition/movement/rendering ≥9/10 with specific observations and direct actual Chrome checks; adjacent route beyond authored cameras and raw motion, errors, 404s, shader warnings/hitches must be addressed. Independent cinema critic to inspect live files and return current dossier if these remain missing. Summit retains exclusive live slot; no duplicate field capture requested.

## Reproducibility and checks
```sh
node docs/coordination/evidence/fleet-copyist-20261219.mjs
python3 docs/coordination/evidence/fleet-copyist-plot-20261219.py
node --test test/market-stock.test.mjs test/market-arrival.test.mjs test/copyist.test.mjs test/architecture-mode.test.mjs test/attention.test.mjs test/awning-contact.test.mjs
node --test test/parked-wheel-contact.test.mjs
node tools/athens.mjs check
node tools/reconstruct.mjs check
node tools/city-history.mjs
node tools/city-gate.mjs
node --input-type=module - <<'JS'
import {technicalIssues,locationProblems} from './tools/city-gate.mjs';
import {locations} from './tools/city-scenes.mjs';
import {readFileSync} from 'node:fs';
const s=locations.find(x=>x.id==='copyist');
for(const n of ['juniper-callbacks','juniper-court','anemone-city'])
 console.log(n, technicalIssues(s,JSON.parse(readFileSync('out/city-review/copyist/'+n+'/capture.json'))));
console.log(locationProblems(s));
JS
```
Targeted tests: 30/30 pass + full parked-wheel contact 4/4 pass. Board/register/timeline check and reconstruction check pass at run. City history overall 34 reviewed, one elsewhere flagged; scene gate still returns `Need two consecutive visual reviews`. Global gate still starts at summit/parthenon. `technicalIssues` latest populated explicitly flags portrait, fountain, v100 below 30 FPS and both movement legs; architecture separately requires dialogue/walk enabled. Keep source hashes in JSON; this investigation modifies no shared runtime source, so no downstream hash drift caused by this lane. Shared source can drift during parallel work: rerun the diagnostic under exclusive proof if any listed hash changes.

