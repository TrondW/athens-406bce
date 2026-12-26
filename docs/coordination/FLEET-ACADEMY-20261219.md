# Academy and Eridanos crossings — archived camera drift and route/water checks

19 Dec 2026 UTC (18 Dec Pacific), fleet-summit. D09/R-0039 evidence-only work: **not scene acceptance**. No shared sources, geometry, history or score edited, no Chrome/capture/bake. The first scene remains Parthenon.

![Original archived pose displacement and current CPU crossing diagnostics](visuals/fleet-academy-20261219.png)

## Historical limits, actual old archive and current inputs

[Historical source scene](../scene-reviews/academy.json) and stable study-academy in [historical register](../../data/history/athens.json): all four findings remain interpretation. Dromos traversed public cemetery; approximately 40m evidence corridor near gate vs 16m travelled reconstruction strip; memorial positions, road edge and grove placements estimates. Fifth-century exercise and shaded Academy walks; omit later fourth-century peristyle, do not represent latter as 406. Dromos and Sacred Way distinct, open Eridanos course/bank coping/5m width and graded waterline modeled, grave and herbs placement conjectural. Late fifth-century canal widening/division and covers near Painted Stoa support some covered lengths; portal/covered length/alignment in compressed plan conjectural. Timber crossing parallel from Amphipolis is not evidence for these exact bridges; no later arch or fourth-century corbelled form asserted in 406 BCE. Existing source still says approach stops short of Academy itself. No historical reinterpretation.

[Audit script](evidence/fleet-academy-audit-20261219.mjs), [raw JSON](evidence/fleet-academy-audit-20261219.json): 24 reports/133 frame records, 123 SHA matches and 10 older dimension-valid without declared hashes; zero missing/mismatched/invalid images. Three technical still passes Marjoram, Laurel, Cypress, but none match every current authored position. Old hour sequences mixed (newest 9.25/16.2/10.3/16.2/16.2/16.2, earlier five-view reports), no independently accepted current fixed-hour pair/complete contrast. Native latest attic-recovery **all six actual JPEGs** inspected at 1:1: v052 broad path ascending between stone tombs and repeated cypress; v053 open water and cemetery margin; v054 masonry bank bending between tall houses; v055 open-water and residential bank, staircase beyond; v094 reflective open channel and distant wall/towers; crossing shows close timber plank/deck and channel. These are old camera captures, not proof of current sources, physically connected journey or actual hydraulic function.

| View | attic-recovery old quiet fps / peak ms | attic-light old quiet fps / peak ms |
|---|---:|---:|
| v052 | 29.50 / 133.4 | 56 / 85 |
| v053 | 32.68 / 100.5 | 39.35 / 115.2 |
| v054 | 9.29 / 800 | 42.31 / 84.7 |
| v055 | 8.85 / 366.5 | 28.5 / 134.9 |
| v094 | 18.77 / 700 | 50.11 / 50.1 |
| crossing | 4.32 / 683.3 | 42.64 / 85.2 |

Current exact input SHA-256 in raw JSON. Key prefixes: athens_roads.js 40863a5e57ac, athens_master_plan.js 1f6f32320b78, kerameikos-plots.js 7d3fbbe4bbce, athens_neighborhoods.js a5b6b12f15f5, collision_world.js 7e3b3fe55bdb, walker_controller.js 0acd3ae9ed21, crowds.js e6306cfae6c2, terrain placement ebba32e3816e, city-views.mjs 9cd67ef58c25, city-scenes.mjs f8ef31e907b9, city-review.js 52ff9d5c1baa, west-gates-route.js 56eab4bbc18c, scene history 11380b0d7f25; terrain meta/core/macro 5a247c34ab35/7a2c4490a326/c53ed3ac9835. Full historical archive report digests and pose deltas retained.

## Three concrete gate discrepancies

1. **Five of six latest archival poses differ materially from current authored location.** Compare native report eye X/Z and current selectLocation('academy').views positions used by tools/city-review.js. Deliberate old reframe or changed geometry/build is possible; no root cause assumed. No current captures have been made. The latest two reports and Juniper-gates have exactly same old X/Z set, though current source differs; all 24 reports have at least four displaced views (>0.25m); 18 reports have five displaced, 6 have four. None fully match current poses. This is frame selection/epoch drift not proven present renderer bug. The shifts are substantial:
| View | attic-recovery actual eye X/Z | current authored X/Z | displacement m |
|---|---|---|---:|
| v052 | −743, −852 | −743, −852 | 0 |
| v053 | −742, −717 | −746.94, −759.69 | 42.9749 |
| v054 | −724.8, −691.1 | −691.67, −717.63 | 42.4433 |
| v055 | −738, −708 | −725.5, −732.22 | 27.2554 |
| v094 | −585, −608 | −482.9, −570.5 | 108.7688 |
| crossing | −519.697, −564.539 | −486, −574.72 | 35.2014 |
The latter shifts distinguish actual bank, gate and current road-deck positions, not harmless jitter. Current v094 authored X/Z over open water; crossing current deck eye above walk 2.134m, old archived crossing eye at different position is 3.6813m above current walk at old point. Old view intended architectural lens, not walking pose. Preserve old gallery for regression but require current source hash, actual eye/quaternion and matched current native locations; audit real view and not silently judge different camera. Coordinate with render and gate owners to reconcile intended authored field before any new historical conclusion.

2. **Static collision-free is not necessarily a dry walking route.** Current roads/waterworks meshes, actual CPU walk height sampler, production .42m/1.72m static capsule against the current monuments/props and layout house colliders, actual water surface/overlying deck ray results. At current v094 X/Z [−482.9,−570.5], sampled foot surface y55.9218, water y56.4699 (0.5481m above feet), no overhead deck, zero static contact. Appropriate scenic camera only, not a human-eye spawn. Negative transverse 12m control from [−487.29548796,−566.41592292] to [−478.50451204,−574.58407708] 122 samples at ≤.1m: 50 real water-surface hits, all 50 below water, zero deck, zero static contacts. First submerged sample [−484.2441,−569.2511], depth .6424m. Do not conclude real walking comfort from zero static collisions; preserve open water and use designed crossings rather than add invented crossing.
   - Current Dromos 59…208m interval with grove (not entire artery): nine lateral offsets −7.5,−7,−5,−3,0,3,5,7,7.5m along first segment, each 298m out/back, 2,981 samples, total 26,829; zero static hits/burial reservation OBB overlaps incl .42m margin. Least reserve clearance 1.0848m at −7.5m, max .0157m step per sample. Center route candidate from source formula at 59,208,59m. Actual trees and moving people not part of this static set, no promise of complete archaeology or continuous live comfort.
   - Collector current bridge RING_CROSSING.point(r.half*f+r.skew*v,v), f=−.9,−.75,−.4,0,.4,.75,.9, v=−10→10→−10: 7×451 samples each, zero static hit, all 784 actual water-ray positions have dry deck support; min deck-water separation .8908m, max step .1977 at outer narrow approach. Prefer interior lines f≤.75 abs (max .0401m step). Centre points [−475.16777758,−577.75302228]→[−496.83222242,−571.68697772]→return. Footbridge near Panathenaic Way: seven longitudinal offsets −1.1…+1.1 and each transverse ±6m return, 243 samples each; zero static hits, all 700 water-ray positions deck rays, min .9037m separation and max .1765m step. Centre [−433.64850528,−546.90863743]→[−432.16008847,−558.81597195]→return. Off-route footbridge u=4 control still has over-cover rays but largest successive height change 1.363m; do not treat roof/cover as a usable shortcut. Preserve source uncertainty around cover and bank bounds. 
   - Existing short Sacred Way regression formula imported by reference from west-gates-route: exterior [−773,−753.03829787]→[−725,−732]→interior [−702,−712.64827586], reverse, 164.9324m/829 samples at ≤.2m, zero static hits, river margin 12.0585m, max .0137m step. This is supplemental current sampled case, not replacement of primary field gate owners' real controller routes. Current archive/site names do not guarantee dry route through the channel. Shared runtime obstacles/trees/people not included; bank collision/water interactions must be checked in live route, no model editing without owner agreement.

3. **Latest real quiet frame pacing misses every view and contrast/motion gates.** Recovery all six peak >100ms; five below 30fps. Worst v054 800ms, v094 700ms, crossing 683.3ms and 4.32fps. Earlier three technical quiet archive passes do not prove current pose or runtime. Only mixed-hour or incomplete comparisons; no current fixed-hour round pair or contrast. No cause attribution to water shader from old report: coordinate render/pacing owner, capture clean device/build manifest and actual water/reflection update profiles. Check material repetition and timber grain/contact/bridge joins against current still at 1:1 and turns, banks and grave interactions. Preserve geometry/hydrology and archaeology unless evidence supports changes.

## Exact next live proof

After explicit foreground Chrome handoff by root/current capture owner and Parthenon priority, record current scene/terrain/build and actual native camera pose/quaternion/solar getter. Keep diagnostic old mixed hour separately; complete all six fixed-hour=16.2 quiet passes twice and complete fixed-hour=9.25 contrast. Use correct current posXZ, no teleport presented as walk. Current actual v094 is over water scenic camera, not walker; use bank walkway turn/collector or footbridge route and log actual reaches. From Dromos 59m station follow central line up toward grove and back, walk along near-bank views, preserve grave placement and uncertain grove. Recheck shared Sacred Gate regression route with east/roads-survey owner, no direct open-channel traverse. From collector centre crossing use actual graded deck and return, inspect joists, banks, opening/coping and reflections; separately cross footbridge and return. No jump across the controlled transverse water sample. Quiet vs populated including cemetery walkers/cart activity separately. Cold/warm actual input with movement and all poses ≥2s, ≥30fps and ≤100ms; no input loss or unexpected contact, sky/water/ground artifacts, GL or missing resources. Independent cinema evaluates both fixed-hour sets and contrast for five category scores≥9 each plus actual console/timing/adjacent walk. 
   
Ownership handoff only: roads-survey (circuit) and east (west-gates/path clearance) own related field/gate reconciling; flora (water-port/planting), topography (markers/services/light), hills (lanes), render (pacing). Preserve all current owner instructions and uncertainty. Current reports cannot grant scene acceptance.

## Reproduce

```sh
node docs/coordination/evidence/fleet-academy-audit-20261219.mjs > /tmp/fleet-academy-current.json
cmp /tmp/fleet-academy-current.json docs/coordination/evidence/fleet-academy-audit-20261219.json
python3 docs/coordination/evidence/fleet-academy-plot-20261219.py
node --test --test-concurrency=1 test/eridanos-footbridge.test.mjs test/kerameikos-plots.test.mjs test/city-gate.test.mjs test/city-archive.test.mjs
```

**28/28 focused tests passed**, zero skips. Reconstruction and diff checks pass; global board pre-submission separately reports Kerameikos and Ilissos in recheck. Independent return requested for bounded diagnostic only.

### Independent gate correction
[Independent cinema return](FLEET-CRITIC-ACADEMY-20261219.md) verified exact audit, 28 tests and native Dromos/crossing views. The latest attic-recovery raw capture further reports people=false, citizens=0, errors=["Unexpected people in architecture pass"], failedResources=[]; internally contradictory. This is a recorded page/validation error, not proof that people actually appeared or that the console was clear. Resolve/check the architecture pass flag on current live run and log actual runtime population counts and console before requesting acceptance. All previous route, camera-drift and timing blockers remain.
