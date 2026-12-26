# Upper shelf: a real retaining-wall intrusion, not only steering

18 December 2026 UTC · R-0039 · slot-auditor · commissioned by datum for coverage. **Diagnostic alternative only.** Preserved the working model, authored street, survey, historic findings, queues, original failing route and existing owners. No geometry changes, browser, game capture, live field verdict or excavation review. Not the separate [grain-delivery study](PERIPATOS-SUPPLY.md).

![Developed western shelf plan, four controlled replay comparisons and measured local mesh section](visuals/peripatos-upper-contact-20261218.png)

## What failed

The [motion-probe reader's initial CPU receipt](evidence/motion-probe-reader-before-20261218.json) reported 596 upper-shelf retaining-tagged return frames yet arrived within 0.183 m. We asked whether sparse waypoints alone explain it. In the current production-generated terrace subset, **no**. The nominal 404.631 m upper-shelf path has 17 authored points and a design width 5.2 m, central tread vertices at offsets ±0.53 m. The first segment lies between (-172,48) and (-142,72), X east/Z south, metres. In plan the close southern retaining run begins (-168,52) and heads to (-140,76); it diverges only slowly from the first centre segment.

Measured test capsule: radius 0.42 m, height 1.72 m. The production terrain/shelf, stone and stair mesh, monument/stone static colliders, height sampler and StreetWalkerController were used, with simulated 60 Hz ticks and no browser, render or resident/cart/vegetation interactions. Broad path tolerance 2 m is solely an exploratory reproduction of the earlier defect; the newer 0.60 m offset limit was used for all three subsequent trials. These are controller steps, not measured FPS.

| Nomination | Waypoints | Retaining-tagged frames outward / return | Max path offset outward / return (m) | Endpoint error outward / return (m) | Airborne |
|---|---:|---:|---:|---:|---:|
| Authored sparse, broad limit 2 m | 17 | 1 / 596 | 1.171 / 1.310 | .170 / .183 | 0 / 0 |
| Authored centre interpolated at ≤5 m | 90 | 80 / 311 | .176 / .177 | .179 / .174 | 0 / 0 |
| Authored centre interpolated at ≤2.5 m | 171 | 106 / 256 | .155 / .155 | .178 / .174 | 0 / 0 |
| Independent diagnostic offset, same 171 waypoints | 171 | **0 / 0** | .101 / .102 | .174 / .174 | 0 / 0 |

All eight legs completed and settled. The matched 2.5 m controls rule out a sparse-waypoint-only explanation. Retaining-tagged frames are not independent collisions; one frame may trigger multiple solver calls. Broad reverse contacts cover stations s=5.62–25.53 m, where s is distance from western endpoint. Tangential wall sliding can produce arrival despite obstruction. The widest 1.310 m path offset occurs elsewhere; do not equate that maximum itself with the contact cluster. Actual first-segment centre sample at s=5.737865 (X=-167.51948, Z=51.58442) has foot floor Y=113.54297, named mesh Y=113.52995, and terrain height Y=113.23990 m.

## Model mesh and collision diagnosis

Sample the exact authored centreline at ≤0.25 m increments, resolving each circle at sampler floor without advancing a walker. Of 1,628 samples, 18 report retaining collision between s=5.738 and 9.979 m. Maximum centre push is 0.152 m. Across the test subset, no other centre hit tag. At the worst station the nearest retaining obstacle is centre (-167.57741,52.36222), rotated -0.708626 rad, half widths 0.558585 by 0.36 m, Y bounds 111.900425–113.767202 m. Its boundary lies 0.268 m from the centre in plan: capsule penetrates by 0.152 m. The OBB follows local model stone courses rather than the 5.2 m nominal path.

The wall mesh itself matches this intrusion: shoot rays toward the southern side at the same centre feet height plus 0.10 and +0.20 m. Actual rendered geometry (three.js generated mesh, CPU ray only) intersects at 0.257182 and 0.268495 m from the foot centre; +0.25 m, +0.35 and +0.50 m rays do not hit. The visible wall would lie inside a 0.42 m radial body at its lower portion. No geometry/render-collider mismatch or invisible high blocker needs to be asserted to explain the tag. The wall's local high and low levels and the game's specific top-walking vertical filter still matter.

At 0.10 m increments across the nominal central zone, s=5.738 m supports noncolliding centre candidates at −.50, −.40, −.30, −.20 m; −.10 through +.50 m all hit. At s=10 m, −.50 through −.10 clear, centre through +.50 hit. At s=15.57 m, centre clears, but +.20 through +.50 hit. All eleven at s=24 m clear. The plot's pale green strip indicates ±.53 m, not a certified usable width or excavation. Blue-purple dashed station in plan is the section position; diagram's capsule diameter bars are displaced vertically for legibility.

## Distinct diagnostic path

Nominate a following line only for a secondary diagnostic: interpolate authored route at ≤2.5 m as the matched control; along the first segment, at source station s, set signed perpendicular offset to −0.40 × min(1, s/4, max(0,(37−s)/7)) metres. In the project angles the negative normal shifts north/uphill for this segment; it does not cross the northern wall. Ramp from centre at s0 to −.40 at s4, hold through s30 and return to centre by s37. All later points remain the authored centre. No change to the source route, corridor geometry, wall collision volume or scene elevation. Use a separately named diagnostic, never replace the original failing path or change its measurement tolerance to hide the result.

1,701 static samples ≤0.25 m along this offset trial all clear in the tested subset. Minimum **vertically active** retaining-capsule margin is +.2570 m. Independently, measure pure horizontal signed clearance to the 32 OBBs on the offending first wall segment without excluding walls by height: worst centre −.15175 and offset +.24887 m. The offset is thus not merely a vertical-filter trick. Both matched moving returns record zero retaining or other tagged contacts and zero airborne steps. The maximum observed nominated-line offset is .1023 m. Decimated path samples remain within .483 m of the authored original centre, within ±.53 central tread sample width as a centre position only (not proof of whole-body full surface width). Full match for each leg remains the exact alternative route, not reclassified original.

**Support caveat:** every 618 sampled moving centre points in each direction has a named mesh ray. The outward maximum feet-to-shelf discrepancy is +0.22430 m at the original western start (feet 114.08373, shelf 113.85943, terrain 114.07003); the return maximum ≈0.14761 m at the tapered eastern end, with 0.10284 m maximum in the first western 37 m. This is consistent with the tapered end and actual terrain sampler, not yet proof of visible contact. Relative to controller ground, max actual gap .03064/.03744 m and no airborne flags in offset pair. No full city geometry, residents, animals, vegetation, weather or live field evidence. Keep both ends and height support as explicit field issues.

## Handoff and historical limits

Roads-survey retains [roads-f001/plan](Board.html#roads-f001%2Fplan), in changes after independent construction return: Ficuciello §2.1 fig. 5; separate 974.81 m research ring, 1272.26 m model lower loop and distinct upper shelf. Original southern line conjectural; fourth-century inscription and later theatre aisle excluded. The new measured local model diagnosis establishes neither an ancient course, wall footprint, width, phase, nor documented ancient access. See [earlier plan reader](PLAN-READER-SOUTH-EAST-ROADS-20261218.md). Topography retains terrain/configuration, and datum coverage. [scene-peripatos](Board.html#scene-peripatos) is unclaimed and awaits cinema evidence (two complete consecutive visual rounds and contrast among other criteria). No ownership or overlap with services queue-study.

Recommend first an independent reproduction/challenge of the offset diagnostic. After that, roads-survey and topography may use the original failing run plus the independent offset as separate probes, then evaluate whether to adjust local route construction/retaining geometry together or retain a restricted modeled tread with defensible access. Do not shift an archaeological road to fit a synthetic capsule. Any actual geometry edit must be jointly agreed; verify support/grade, coping and mesh-collider agreement, adjoining lower routes/stairs and water handling, both directions and inhabitants, current receiver/light fields and publication. What the owner chooses is not decided by this advisory. Field runs after explicit reservation/build and test profile, then recompute source digests and submit to corresponding independent construction/survey/cinema critics. Keep previous tests and historical holds.

## Reproduction

[CPU probe](evidence/peripatos-upper-contact-20261218.mjs), [detailed receipt](evidence/peripatos-upper-contact-20261218.json), [plot source](evidence/peripatos-upper-contact-plot-20261218.py). Receipt includes all 11 input SHA-256s, 4 trial summaries and actual sampled trajectories/contact coordinates, wall colliders, centre and candidate static probes, four cross-sections, moving support rays. Source hashes checked before and after simulation. Deterministic under these same inputs. Keep new reruns in a different file.

    node docs/coordination/evidence/peripatos-upper-contact-20261218.mjs >/tmp/peripatos-upper-retest.json
    cmp /tmp/peripatos-upper-retest.json docs/coordination/evidence/peripatos-upper-contact-20261218.json
    python3 docs/coordination/evidence/peripatos-upper-contact-plot-20261218.py | rsvg-convert >/tmp/peripatos-upper-retest.png
    node --test test/peripatos.test.mjs test/peripatos-north.test.mjs test/coverage-field.test.mjs
    node tools/athens.mjs check
    git diff --check

Relevant focused tests passed 29/29. This only establishes existing test suite results and the bounded desk-run findings, not independent authority to replace the failing source route. Source fingerprints include peripatos-route.js f9d2366bedc5…, peripatos-stone.js ff2a4c23632e…, athens_roads.js 40863a5e57ac…, crowds sampler e6306cfae6c2…, collision_world.js 7e3b3fe55bdb…, walker_controller.js 0acd3ae9ed21…, route probe 39b4769d4da6…. Later source changes require a new dated receipt, not an edit to this one.
