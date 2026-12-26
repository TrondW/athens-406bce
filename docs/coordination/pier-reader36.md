# North gate pier review · return the camera bounds

20 December 2026 Pacific · pier-reader36 · agora-poros/build · neighbourhood · agora-survey retains ownership

The [isolated pier change](evidence/pier36.mjs) fixes walker overlap on both sides. Return it for a bounded camera solid. The [annex return](poros-reader36.md) stands separately. The gate remains a model interpretation. No conclusion follows here about the building’s use, exact approach or current plan acceptance.

![Rising spring arm reaches an invisible extension above the gate](visuals/pier-reader36.png)

## Independent results

The [probe](evidence/pier-reader36.mjs) compares [original](evidence/pier-reader36-base.json) and [trial](evidence/pier-reader36-trial.json) results. The vertex position hashes and annex match. In local coordinates let v be the northward offset from the jamb centre and u the westward offset from the gate axis.

* At u = ±0.90 m a 0.42 m capsule initially overlaps 90 mm of the stone on its flat face. Both trial faces resolve flush to floating point precision. Sampling v = ±0.294 m gives a conservative 12 mm margin against the bevel. The three walking radii 0.38, 0.42 and 0.52 m leave centre offsets of ±0.85, ±0.81 and ±0.71 m.
* At each radius, both sides and both travel directions, 50 mm incremental glances at −10, +10, +90 and +180 mm overlap all passed. All 36 intended contacts registered in trial, up from 12. All 12 clear paths stayed clear. The 27 × 59 blocked start grid at each side and radius left zero unresolved trial overlaps with the pier and wall footprint above 0.01 mm. These are direct capsule checks without the full walking controller.
* Eye-height camera arms down the centre clear. At u = ±0.93 m and v = −2 to +2, a 0.36 m camera arm now correctly shortens at eye level. At 3.5 m the same shortening from full to 30.625% is erroneous. The inherited [monument volume](../../src/core/collision_world.js) reaches 10.717 m above the gate floor. The posts end at 2.60 m and timber at 2.89 m.
* Reproducing [standing spring arm parameters](../../src/core/walker_controller.js), place feet at u = ±0.51, v = ±2.35 with a 1.52 m pivot and 0.42 m outward shoulder offset. Aim the arm toward the opening with pitch −0.90 rad, distance 3.2 m and endpoint lift 0.16 m. At first possible horizontal contact the arm is already 3.642–3.996 m above the sill, exceeding even lintel plus camera radius. All four arm fractions drop from 1 to 0.82212. These are analytic arm probes using the real raycast and model floor, without camera damping or Chrome.

## Required follow-up

Bound the two additional pier volumes to their own gate sill and stone height. Keep the room, wall and annex geometry separate. Repeat both rising and level probes with the adjusted collision consumer, check dependent reviews and verify live views. Preserve the pending plan, public link, delivery, privacy and traffic checks in the neighbourhood brief.

Run from repository root using the original pier trial revision. Preserve the recorded results when retesting changed candidates.

```sh
PIER36=trial node --import ./docs/coordination/evidence/pier36.mjs --test test/poros-building.test.mjs
for mode in base trial; do
  PIER36=$mode node --import ./docs/coordination/evidence/pier36.mjs docs/coordination/evidence/pier-reader36.mjs
done
```

All six supplied trial tests pass. They do not sample high camera arms. No production edits, browser sessions or task ownership changes by this critic.
