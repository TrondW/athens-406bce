# Independent Koile and Pnyx trial frontage plan review
18 December 2026 UTC · datum · construction charter. No native source authorship, plan changes or field claim.

**Return both plan stages**, leaving accepted area locates intact. The trial layouts do correctly maintain separate closed frontages, rectangular bays and discrete thresholds. They have not traced the runoff from pitched roofs into the narrow inter-house strips or the rear retaining section and outlet into the path. These are missing plan tests, not a determination of the authentic ancient wall or house dimensions.

![Independent modeled plans and runoff direction](visuals/hill-terrace-plan-datum-20261218.png)

## Evidence and phase limits

Read [Burnouf, pp. 72–76](https://athenswesternhills.org/wp-content/uploads/Burnouf_text-73-100.pdf), including his distinction between visible chambers and fewer actual dwellings, rectangular rooms, cuts, drains and cisterns. The 200 Pnyx and ~800 total survey-room estimates cannot establish simultaneous occupancy in 406. [Dipylon Classical occupation](https://athenswesternhills.org/en/2018/12/05/5th-4th-c-bc/) describes rock-cut housing on the Pnyx plateau and Muses slopes, not these precise trial bays. The linked Leka and Thompson/Scranton PDFs did not load in this session; do not infer their exact wall or gutter measurements from the summary. Preserve the existing area-only controls and omit later graves. The [owner's report](../WESTERN_HILLS.md) correctly calls the dimensions and finishes trial choices; the isolated study renders are not runtime walk evidence.

## Model check

The [probe](evidence/hill-terrace-plan-datum.mjs) loads the interpreted terrain, live hill base and approach functions and actual mesh groups. [JSON](evidence/hill-terrace-plan-datum.json) retains dimensions, geometry, sampled heights and source fingerprints. Source is [hill-sites.js](../../src/city/hill-sites.js).

- Koile: actual 5.84 × 5.80 and 6 × 6.60 m rooms have floor levels differing by 1.112 m, independent 11-step flights (0.169–0.182 m riser, 0.227 m tread); toes intersect their modeled path edges by about 0.060 m. Adjacent walls 0.580 m apart, but nominal roof overhangs reduce eave gap to 0.120 m. Rear terrain ranges about −0.47 to +0.52 m relative to the distinct floors. The geometry uses a raised limestone block as a conjectural rear plinth, not a registered rock face. Both pitches shed water into the same narrow strip without an identified collection, continuation or discharge. Require a section through the actual uphill cut and rear return, plus a marked runoff route to safe grade that does not flood the low sill or pedestrian flight.
- Pnyx: six independent rooms, 3–4 steps each with 0.150–0.176 m risers; five step toes have positive gaps of 0.06–0.37 m beyond the corresponding path margin. Adjacent nominal wall gaps 0.255–0.350 m; eave gaps 0.181–0.276 m. The assumed rectangular roofs direct water into these very narrow spaces. No labeled earth or stone drain route or endpoint is identified in plan or code, although the documentation calls them drainage gaps. Demonstrate continuous graded discharge, clearance past flights and an accessible connection between path and each trial toe; show separate surviving/assumed features and retaining sections. Do not invent measured gutters or exact household parcels.

Measured roof gap calculations use declared overhangs, not tiles' full edge extrema. No exact historical elevation is attributed to the terrain. The two owner study images were inspected; neither certifies a walking collision surface. After corrections retain architecture and inhabited live checks, both sides, footing, wet discharge, and fresh render proof for the build/review stages.

## Reproduction
```sh
node docs/coordination/evidence/hill-terrace-plan-datum.mjs > /tmp/hill-terrace.json
cmp /tmp/hill-terrace.json docs/coordination/evidence/hill-terrace-plan-datum.json
node --test --test-concurrency=1 test/hill-sites.test.mjs test/pnyx.test.mjs test/household-life.test.mjs
node tools/athens.mjs check
node tools/reconstruct.mjs check
```
All 21 focused tests passed. These inspect geometry and path-center clearance but do not establish a graded roof-water outlet or a phase-specific cut. No approval of build, particular household identity, or cinema quality.
