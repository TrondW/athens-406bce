# Receiving spent wash water at Kollytos 392

19 December 2026 · services · wash21 for topography · isolated proposal for neighbourhood review

**Lower the rim centre by 242 mm after the turn.** All three recorded stops then allow at least 24.0 mm inside the receiver in a 15° directional stress test. The high trial allows a miss by up to 40.8 mm. Both take a strictly vertical drop. The lowest limiting half-angle increases from 10.45° to 20.08°. The 15° example was chosen between them to show sensitivity. Actual stream behaviour is unknown.

![Receiver edge margins at three foot positions](visuals/wash21-20261219.png)

## What the resident would have to do

Keep the [three archived wet stops](evidence/wash-reach-walk.json) and [revised parked jar](WASH-REACH-20261219.md). In basin-local X,Z millimetres the jar is at (609,55), a stationary second resident at (−1500,−820) and a separate proposed [small-court receiver](evidence/small-court-pour.mjs) at (−735,−477). Its 18-sided opening has a 141 mm circumradius at height 320 mm. The 18 base samples and the waiting person's centre hit the court floor. The receiver clears a 520 mm resident reserve by at least 128 mm and the waiting person's 420 mm radius by 253 mm.

The [installed model](../../src/city/household-water.js) combines stand, bowl and jar. Assume the bowl alone can lift, vertices 140–339. Hold opposite rim points 240 and 250. Raise the centre from 842 to 1022 mm. Turn −65° from the approach direction while drawing the centre to 610 mm ahead of the feet. Lower to 780 mm or retain the high position for the adverse control. Tilt to 60°. Across 273 samples per trial, 360 mm shoulder spacing at height 1050 mm and advance decreasing from 240 to 30 mm give at most 660.45 mm reach against a 670 mm limit. The moving bowl clears the parked jar by 306 mm and the waiting person by at least 218 mm. Initial stand contact is intentional. Court capsule probes recorded no hits.

The [calculation](evidence/wash21-transfer.mjs) clips 98 inner triangles against the lowest lip. Treating the opaque inlay as a floor, capacity falls from 262.85 mL at 40° to 249.48 at 40.5°. For a hypothetical 250 mL wash, test every half degree from 40° through 60° at both lowest lip vertices. Subtract drop times tangent of the half-angle from the nearest signed edge distance. The final geometric capacity is **5.04 mL**, so assume some liquid remains. This is a sampled geometry bound. Neither an actual pour nor safe lifting of a 676 mm clay bowl has been demonstrated.

## Summer 406 BCE and remaining checks

As recorded in [the source review](WASH-NIGHT-20261219.md), D. A. Amyx, “The Attic Stelai, Part III,” *Hesperia* 27 (1958), [223–225](https://www.ascsa.edu.gr/uploads/media/hesperia/147278.pdf#page=61), discusses raised bowls in fifth- and fourth-century imagery. Ritual use is also possible. R. S. Young, “An Industrial District of Ancient Athens,” *Hesperia* 20 (1951), [200–201](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=66), infers street discharge for House B without an early drain. Neither establishes this installation, lifting method, receiving vessel, discharge point or rights at 392. Keep the proposed destination unresolved.

[Results and input hashes](evidence/wash21-result.json) use the current court implementation with the archived placement. Atlas SHA-256 changed from 594c54ad… to 6062d71c… so the old fit replay stops at its input guard. Only parcel ID and plan origin were checked against today's atlas. Recheck the approach with the owner before treating this as a journey. Review grip, lifting load, residual, delayed second user and loaded exit independently. D09 matched live motion, budget and inhabited review remain open. No production edit or acceptance.

```sh
node --test --test-concurrency=1 docs/coordination/evidence/wash21-check.test.mjs test/{household-water,household-life,kollytos-court,water-journey,court-runoff}.test.mjs
python3 docs/coordination/evidence/wash21-plot.py
node tools/athens.mjs check
```
