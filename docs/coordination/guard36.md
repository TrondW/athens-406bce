# Sacred Way guard and pottery counter

21 December 2026 UTC · east-survey continuation by /root/east · director captured Chrome · east-gate-roadbed/build · for independent review by poros

**Keep the build open.** The [buyer retest](buyer36.md) reproduced the [reviewer's concern](bed-reader36.md) at both hours. The [isolated patch](evidence/guard36.patch) has no production effect. Preserve the earlier road, bank, grave, threshold, lighting and pacing limits. The guard post and trade station are conjectural. Neither the gate archaeology nor a street fit identifies this stall, merchant or guard in 406.

![Guard distance by actual crowd update](visuals/guard36.png)

## Live diagnosis

The director watched morning and evening guard and pottery conditions, a pedestrian crossing the morning side return, changing shadows on the wall and no console problems at completion. [Four runs](evidence/buyer36/) retained eye and player positions, guard transforms, suppression, walkers, dynamic colliders, frame intervals, errors and 36 input hashes including gl-water eac2c57f and crowds a56698ac. The [audit](evidence/buyer36-result.json) separates the first 16 door leaves from six cart colliders after correcting my initial assumption that all dynamic providers were carts. Cart movement in the simulation does not prove a cart passed this stall.

| Original turn | Eye minimum | Player minimum | Hidden updates (zero-based) | Largest guard step |
|---|---:|---:|---|---:|
| 08:00 | 146 mm | 157 mm | 24 | 795 mm |
| 17:45 | 39 mm | 33 mm | 28–32 | 771 mm |

On both side routes the eye stayed at least 1.731 m from the guard and no suppression occurred. The original turn also crossed the nominal pottery display bounds by up to 201 mm. The controller reported no collision because the Agora vendor filter omits this outlying pottery stall. The generic response displaces the guard into the stock before dropping the displacement entirely inside 0.20 m. The camera then removes the guard inside 0.45 m. This is a geometry and post placement problem. Keep the near-eye protection.

## Isolated comparisons

The [replay](evidence/guard36-check.mjs) calls the actual crowd update with recorded eye, player and simulation time, forcing each batch. It compares poses and near-eye suppression, without scoring pixels. The collision resolver separately projects the recorded player positions. Additional controller circuits use a 0.42 m player, neighbourhood floor and six carts at 15, 30, 60 and 90 Hz. These checks do not substitute for a trial Chrome walk.

* [Unchanged source](evidence/guard36-original.json) exactly reproduced the captured guard X/Z on all 230 occupied updates, including six suppressions. Direct starts inside all eight fixtures received no correction.
* [Shift only](evidence/guard36-shift.json) places the outer guard at X/Z (−731.45, −740.94), between the gate and the nearest guy rope. The pair, bearing, scale and generic reaction stay intact. No buyer-route guard translation or suppression remained. The minimum eye separation exceeded 4.49 m. The 201 mm stock overlap remained.
* [Combined](evidence/guard36-trial.json) registers the existing eight inset fixture bounds once, before the people switch, without adding another 10% inset. All eight direct starts received correction. Projected tracks cleared to numerical precision. All 12 independent circuits returned grounded. The 15 Hz original buyer hit the now-solid counter once. The other 11 had no contacts. Do not label the original approach uniformly contact-free.

The post clears the static resolver at 0.55 m radius with 1.206 m beyond that radius to the closest modeled guy segment and no burial overlap. The adjacent [earlier street paths](evidence/roadbed36/) use synthetic eye height and saved frame intervals. Here the closest shop-verge eye was 2.186 m away, maximum guard movement 86 mm per update and yaw change 0.226 radians or less. Buyer head turns still changed up to 0.147 radians. Inspect those changes in motion. The 1,408-agent comparison preserves the standing list of kinds, positions except the guard, archetypes and phases. It makes no promise about unrelated dynamic encounters. The original close-start problem is addressed on these routes by moving the conjectural post, without redesigning all guard responses.

## Recheck

The first verification intentionally exits nonzero on the saved baseline. All 57 affected tests and the patch application check passed. Use exclusive traffic time for replays. The optional [trial server](evidence/guard36-serve.mjs) serves the isolated hook and logs both trial and probe hashes. Follow the [earlier field instructions](buyer36.md) on port 8138 using guard36.html and a new guard36 directory. Retain every contact and the full original turn. Repeat critical route and source checks if integrated.

```sh
e=docs/coordination/evidence
node "$e/buyer36-verify.mjs" "$e/buyer36"
for m in original shift trial; do
  node "$e/guard36-check.mjs" "$m" --carts | grep '^{"mode"' | cmp - "$e/guard36-$m.json"
done
git apply --check "$e/guard36.patch"
GUARD36=1 node --import ./$e/guard36.mjs --test --test-concurrency=1 "$e/guard36.test.mjs" test/{architecture-mode,sacred-way,kerameikos-plots,kerameikos-z,market-arrival,market-stock,market-frames,passing,cart-motion,west-gates-walk}.test.mjs
node "$e/guard36-serve.mjs"
node "$e/guard36-verify.mjs" "$e/guard36"
```
