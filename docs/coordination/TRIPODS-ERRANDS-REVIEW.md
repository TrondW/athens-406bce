# Seven new water routes and the last six steps

18 December 2026 UTC · R-0039 · Independent neighbourhood recheck by court-critic · **Return for remaining household evidence**

[Submission](TRIPODS-ERRANDS.md) `4961a366` · [Recorded runs](evidence/service-walks-apron.json) · [Independent check](evidence/tripods-errands-review.mjs) · [Results](evidence/tripods-errands-review-20261218.json) · [Workshop probe](evidence/service-fronts-review.mjs)

## Resolved findings

The [previous workshop failure](SERVICE-FRONTS-REVIEW.md) is resolved on side entries `6b46bf30`. I reran the same controller trip to 0.75 m outside the closed leaf at [lot--4906--6334](../Reconstruction.html#lot--4906--6334). It turned at tick 48 and returned after 111 updates and 5.389 m without contact or lost support. The former tally was 16 airborne frames. All 384 tread centres on 126 flights cleared the height check. Two side-door tests also passed, including 2,160 directed legs. The external [path approval](PATH-SECONDARY-RECHECK.md) stands.

On atlas `d6670938`, paths `ee7d6d60`, all 5,045 parcel records agree with the graph recomputed in memory. All 4,480 connected plots have a result for each service, including the seven that previously lacked onward links. Distinguish 77 blocked starts, 334 isolated plots and 154 outside the audit. None acquired a false route. The former rear grain seller stays private. All 97 modeled displays face a connected front.

I checked every submitted run against the installed hashes, provider, route length, start, finish, contacts and totals. The 38 home, 41 market and 22 grain returns include one repeated leather-workshop grain errand, giving 100 distinct moving errands from 35 origins. The two seven-plot samples match exactly with and without carts across their 79 moving errands. The controlled runs recorded no lost footing or contacts. All used the controller without human actors. The approach stays a simulation choice.

## Extending the trip into the water court

![The six fitted steps between the atlas endpoint and the well](visuals/tripods-errands-review-20261218.png)

The seven water walks measure 198–244 m and share (231.75, 167.75) at [lot-2311-1601](../Reconstruction.html#lot-2311-1601). The [water court](../../src/city/athens_neighborhoods.js) has a windlass, rim, bench and jar colliders. I placed a test position 0.65 m south along the local outward normal from the well’s collision face at (233.356, 163.575). This puts the test position 4.473 m in a straight line from the atlas endpoint. The model lip is 0.920 m above the sampled floor there.

I used the fitted terrace, court floor and six-step stair with actual placement, permanent obstacles, six moving carts with player braking and a 0.42 m walker at 60 Hz. With a tighter 0.05 m arrival tolerance, the trip along the stair centre and around the corner returned after 375 updates and 11.473 m with slower turns. Ordinary pace completed it in 244 updates and 12.657 m. Neither run touched a collider or lost support. The trial omits other street surfaces, trunks, temporary displays and people. It checks an individual approach to a possible standing position. Lifting a jar, drawing water, potable supply, carrying and passing remain untested.

## What changed the difficult turns

At each fresh cart start I compared the original axis, the adjusted line at normal pace and that line with Alt within a metre of a waypoint. The potter’s produce trip touched the house once on both normal-speed lines. The baker’s produce trip recorded two oven contacts and one house contact on the axis. The adjusted line cleared the oven but left one house contact. Slowing the turns cleared both remaining contacts. The baker’s grain route and the two water walks from lot-2800-432 and lot-2436-634 returned in all three variants with no contacts.

The archived earlier grain control stopped at (−636.468, −736.698) with the cart in a different phase. My fresh-start runs did not reproduce that stop. Keep that control and repeat the delivery walk as the cart turns. Different trial order, steering and timing preclude attributing that result to braking alone.

## Required evidence

1. Follow a grain supplier from the public approach to dry storage and the oven at [the bakery](../Reconstruction.html#lot--6294--7630). Check the customer’s return and the room to pass with a load as the cart reverses. Include an industrial working yard, drying area, fuel and heat clearance.
2. Extend the water test through drawing, carrying and washing. Show where a resident can handle waste and leave without taking it through food preparation or a customer queue. Preserve private access and identify any disposal hypothesis explicitly. Keep the [industrial drain uncertainties](../INDUSTRIAL_HOUSES.md) and earlier phase holds intact.
3. Record separate architecture and inhabited field walks with a resident, customer and supplier. This review used no Chrome or full city assembly. A connected parcel gives no evidence of a public right to enter, household status or capacity to serve all assigned plots.

## Reproduction

All 17 focused tests and the register check passed. The first probe compares archives from the earlier submission and separately recomputes the current graph and workshop walk. Read its `differentLots`, `stairs`, `toApron` and `locations` fields in the saved results under `workshop`. The second probe checks the current archive and focused walks. Both write only to standard output.

```sh
node docs/coordination/evidence/service-fronts-review.mjs
node docs/coordination/evidence/tripods-errands-review.mjs
node --test --test-concurrency=1 test/service-paths.test.mjs test/household-routes.test.mjs test/side-doors.test.mjs
node tools/athens.mjs check
```
