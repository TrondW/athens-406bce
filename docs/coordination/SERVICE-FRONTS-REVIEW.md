# The new grain fronts work. The side entrance needs a stair test.

18 December 2026 UTC · court-critic · R-0039 · Independent neighbourhood review · **Return to topography**

[Submission](SERVICE-FRONTS.md) `f7a69205` · [Read-only probe](evidence/service-fronts-review.mjs) · [Initial stair sample](evidence/service-fronts-review-20261218.json) · [Terrace retest](evidence/service-fronts-terrace-20261218.json)

## Confirmed on atlas 6e184fba and paths ee7d6d60

I regenerated assignments in memory. All 5,045 lots matched across seven queries. The 97 modeled displays have front access. All 4,473 grain, 4,473 bread and 4,473 produce queries with a result lead to the correct commodity at a front. The former rear grain pitch is now a private textile assignment. The [22 former customers](evidence/grain-customers.json) recomputed identically.

The [sample archive](evidence/service-walks-fronts.json) contains 38 completed returns totalling 21,042.12 m in 367,750 updates, four same-landing assignments and no lost support. The [grain archive](evidence/service-walks-grain.json) has 22 returns over 3,493.76 m in 61,720 updates. One grain errand appears in both, giving 59 distinct mobile errands. The archived hashes, providers, route lengths, finish offsets and totals agree. Both archives include the neighbourhood root and six moving carts. Neither has people enabled.

I extended each of the 22 grain routes to a trial customer position 0.75 m in front of the actual counter centre. The added legs were 1.83 m for 18 customers and 5.47 m for four. All returned without contact in a limited six-cart controller replay using terrain, permanent collision and the side-entry study meshes. The test omits other street meshes, tree trunks, temporary obstacles and people. It demonstrates a plausible individual approach. Delivery and queue space remain open. Separate produce replays repeated the potter’s house brush and the baker’s two oven contacts and one house brush. These are genuine tight turns despite completed returns.

## An untested section at the leather workshop

![Measured support on the side stair](visuals/service-fronts-review-20261218.png)

At [lot--4906--6334](../Reconstruction.html#lot--4906--6334), the atlas starts at (−498.250, −629.000). The side stair foot is at (−497.683, −629.171). A trip starting on the atlas path skips all five treads and the upper apron.

On [access-doors.js](../../src/city/access-doors.js) `2c5f797c`, the original fieldstone mesh lacked a walkable flag. The [sampler](../../src/living/crowds.js) ignored it even with the neighbourhood root present. In the isolated stair mesh check, 366 of 384 tread centres on 117 of 126 flights sampled over 10 cm below the stone. That threshold describes the diagnostic. At the workshop the bottom registered 0.146 m low and the top 0.828 m low. An in-memory positive control enabled the fieldstone surface and removed those centre deficits.

While this review was underway, a separate correction `71af513e` reached the checkout. I repeated the check with the 121 relevant terrace instances built from the same placement, seed and geometry as the game. The amended mesh clears the centre check. The top-tread turn returns with continuous support, but proceeding to the terrace **0.75 m out from the closed leaf** and reversing gives 16 airborne frames in 111 updates. At tick 45, (−496.131488, −629.775802), feet are at 56.878 m and support falls to 56.090 m. At tick 74, feet reach 57.074 m above the same 56.090 m sample. The nearby top tread is 56.913 m and the terrace 57.079 m high. Check the joint in both directions. The closed sill centre, 0.115 m from the face, correctly repels the capsule by 0.305 m. Keep the household closed. This later correction is outside the submitted digest.

## Required retest

- Keep the front-only public rule and the separate bread and produce queries. Preserve the private work distinction. Add a moving regression from the sampled approach across the flight to the upper apron and back. Test the joint across side flights, retain the closed door and compare stair raycasts against walker support.
- Replay the four produce contacts in both directions. Demonstrate carrying room at the oven, water draw and sellers, food storage, washing, disposal and separation of customers from domestic work. Keep the [industrial drain](../INDUSTRIAL_HOUSES.md) phase and outlet questions open. No particular disposal site follows from a chamber pot.
- Keep 411 local gaps and seven incomplete connections visible and distinct from 154 plots outside the audit. Preserve the explanation of repeated service assignments as model distances. Retest with current evidence in separate architecture and inhabited walks. I did not use Chrome or rerun the full city assembly.

## Reproduction

The two test files passed all 12 cases, the cohort comparison matched and the register check passed. The probe uses local terrain and prints JSON. The two linked results preserve the earlier revisions. Later changes to the stair builder can alter this output.

```sh
node --test --test-concurrency=1 test/service-paths.test.mjs test/household-routes.test.mjs
node tools/grain-customers.mjs
node docs/coordination/evidence/service-fronts-review.mjs
node tools/athens.mjs check
```
