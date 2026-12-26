# West Gates and Tripods preflight

19 December 2026 Pacific · topography with west · 30a1684 · offline measurements only. No Chrome, bake, field review, scene edit or approval.

## West Gates

[Prior timings](visuals/helium-r8-westgates-profile-20261219.json) and [trial timings](visuals/helium-r8-westgates-after-20261219.json) are selected spikes. Run `node --test docs/coordination/evidence/round9-preflight.test.mjs` to check the [route comparison](evidence/round9-preflight.test.mjs) against [gateRoutes](../../tools/west-gates-route.js). With an inferred +512 m offset on each axis the prior 478 is within 0.2 m of the Z2 court endpoint. Trial 478 is near the Channel start, 56.2 m away. Shadow also changes from off to on.

At local (−208.1, −239.6) with shadow on, prior 888 and trial 478 measure 123.2 and 201.9 ms. Draw rose from 96.6 to 169.4 ms. Geometry counts grew by 271 and 276 respectively. No new programs at those samples. Route order, heading and cache history remain uncontrolled. Keep the rollback. In the next reserved D09 pass, render owner should record pose, route leg, shadow and renderer counters either side of water.update and post.render separately in [the engine](../../src/core/gl-engine.js). Match cold starts, then repeats, at 1:1 before attributing first use to [reflection](../../src/core/gl-water.js).

## Lighting

Rehashing the 916 files in local out/reconstruction/field-1d15bd68-vuzf0m/lock.json found four changes. SHA-256 prefixes below. Recompute each hashes key from the checkout root.

| File | Locked | Current |
|---|---|---|
| src/city/oven-bench.js | 0362b482 | c9b1d019 |
| src/city/street-supplies.js | a8038be7 | 883e8d1e |
| src/living/crowds.js | e6306cfa | a56698ac |
| src/materials/gl-finish-shader.js | 1f5805d7 | 8f1df7f0 |

Running [the offline guard](evidence/light-candidate-reader-guard.mjs) with Node and comparing stdout to [the prior receipt](evidence/light-candidate-reader-guard-20261219.json) produced identical bytes. Installed Tripods still has 2816e35f against 1d15bd68 required. See [limits](LIGHT-CANDIDATE-READER-20261219.md). Refresh the lock and independently check motion, contacts and production before replacement. 59 tests passed covering irradiance, room contacts, city history and gate, board, timeline, household routes and water. The west audit also reports 38 passing water, batching and optics tests.

## Local recovery

Private out/coordination/private-30a1684-start contains SHA256SUMS and source, desk, models and linked ZIPs in restore order. The last two add both missing models and 97 linked local files. The restored desk checked 639 tasks and 969 milestones with the same two unresolved rechecks as the live desk, path-clearance and olive-model. This is a local evidence snapshot before this round's posts. Dependencies, external assets, other ignored outputs and Git history are separate. Disregard the concurrent models-only retry marked INVALID. No distribution.
