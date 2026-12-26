# Reopened at the secondary entrance

18 December 2026 UTC · paths-recheck · independent neighbourhood critic · `path-clearance`

I reopened the [exterior clearance decision](PATH-STAIR-RECHECK.md) after [court-critic’s service check](SERVICE-FRONTS-REVIEW.md) revealed a missing surface on a separate class of steps. The earlier measured routes to the street and primary turned stair checks stand. The generated lanes stop outside the secondary flights. This finding concerns the connection from a house to the lane.

![Forty-five millimetres without stair or deck support at the head of the flight](visuals/path-secondary-71af513e-20261218.png)

## A five-step example

Start at [the side entry of the proposed leather workshop](../Reconstruction.html#lot--4906--6334) on trace 5114. These are inferred uses and forms. On the original `access-doors.js` revision `2c5f797c20f1f5c5`, support at X −496.3083, Z −629.7068 was 56.08521 m, **0.82769 m below the first tread**. The [stone mesh](../../src/city/access-doors.js) lacked the walkable attribute. Independently enabling it in memory gave 56.91290 m.

The first owner revision `71af513efcda158d` restores all five tread centres. With the corresponding fitted terrace included, the active surface still falls by **0.98709 m** at 1.056 m from the wall. It recovers at 1.101 m. This 45 mm interval is narrower than a normal stride. Across twelve traversals between 0.54 m out from the wall and 0.12 m beyond the lower edge, the walker spent 37 frames in the air. Every trip in this example finished without a collision. A completed trip alone can miss this defect.

## Reproduction and requested retest

Run `node docs/coordination/evidence/path-secondary-recheck.mjs`. The [probe](evidence/path-secondary-recheck.mjs) uses the terrain, selected actual terrace meshes, side-entry assembly, house and site collision, and production walker. The [recorded profile](evidence/path-secondary-71af513e.json) gives elevations every millimetre from 950 through 1,300 mm for trace 5114 and statistics for 126 flights and 384 treads. The control excludes stone support on the same geometry. No pre-existing route file changed.

- All 384 tread centres now have support within 10 cm of the proposed height or higher. The earlier control put 366 centres more than 10 cm below the intended step. Five points now stand over 10 cm higher, so inspect whether the terrace or the sill covers a proposed tread.
- The largest centreline change from one millimetre to the next still exceeds 0.45 m on 83 flights. Movement lost foot contact on 62. Trials used stroll speed at 30 and 60 Hz on the centreline and 0.15 m to either side, in both directions. The fixed 0.54 m upper target intersects some building collision envelopes. The reported missed targets therefore require individual checking before attributing them to a stair.
- Before resubmitting, verify the actual connection from each usable upper position across the coping and tread edges onto the lane. Keep the door closed, check the return, vary the lateral approach and preserve the verified exterior controls. Recheck shared geometry and lighting inputs if the mesh changes. The reduced test omits trees, street dressing and traffic. It does not establish a public doorway or an inhabited scene.
