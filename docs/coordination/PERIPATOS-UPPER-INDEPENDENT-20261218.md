# Independent upper Peripatos collision challenge — 18 December 2026 UTC

**upper-shelf-reader / R-0039. Bounded CPU geometry diagnosis and advisory retest only.** Commissioned by datum independently of slot-auditor, whose [upper route contact study](PERIPATOS-UPPER-CONTACT-20261218.md) is linked here. No author code, archaeology plan, source geometry, terrain bake, capture channel or gameplay state changed. The existing `roads-f001/plan` construction return and `scene-peripatos` / `coverage` field and cinema holds remain open. No new task claim. The separate tapered offset is a possible diagnostic path through the *current invented shelf*, not a historical route correction and not a substitute for fixing the authored centre path.

![Actual collision sweep and measured wall ray, schematic plan slice](visuals/peripatos-upper-reader-20261218.png)

## Reproduced contact and matched controller traversal

Re-ran `node docs/coordination/evidence/peripatos-upper-contact-20261218.mjs` in the shared checkout. Every measured JSON array reproduced identically; the only differing receipt field was `tools/coverage-field-route.mjs` SHA-256 (live 3745b641b3224967ccb3b633a47efe1388fe3fc50b571c08b8488167fa02c279 at replay). That file was being revised separately by field-readiness; this is not a claim that changed source is byte-identical, only that the complete numerical results match. Other measured input hashes matched. Actual production controller, generated terrace obstacles and static world plus a mock 60 Hz clock; empty subset, no timing/GPU, no browser, no full-city foliage/populated obstacle proof.

| Nominated route | Waypoints | Retaining contact frames outward / return | Air frames outward / return | Reached endpoints |
|---|---:|---:|---:|---|
| Authored sparse, broad guard | 17 | 1 / 596 | 0 / 0 | yes / yes |
| Authored 5 m dense | 90 | 80 / 311 | 0 / 0 | yes / yes |
| Authored 2.5 m dense | 171 | 106 / 256 | 0 / 0 | yes / yes |
| Separate tapered north offset, matched 2.5 m | 171 | 0 / 0 | 0 / 0 | yes / yes |

The offset matched trial reports 405.446 and 405.363 m traveled, error at ends 0.174 and 0.174 m and max displacement from nominated route 0.101 and 0.102 m. These are directional sampled-controller outcomes, not contact-free gameplay proof. The denser authored trials still hit the same specific retaining collider despite much smaller route deviation; sparse steering alone cannot explain the failure.

## Independent tighter static challenge

Separate test script constructed the 171 nominated points directly from `slopeWalks` upper route rather than reading the submitted geometry array. At the first segment only, shift −0.40 m along perpendicular toward north/uphill with linear ramp 0–4 m, plateau 4–30 m, then taper to zero at 37 m, sampling piecewise at ≤2.5 m; the authored route remains 404.631 m, candidate 404.658 m. Existing main shelf has modeled width 5.2 m. Swept both polylines at ≤0.05 m, with actual `resolveCapsule` and sampled ground `floor(x,z)`, no modified collider. Used actual .42 m radius and 1.72 m height; .50/.60 m radii are stress probes, not extra game controls. Geometry gap is point-to-actual-OBB distance minus radius, excluding vertically inactive colliders per solver. Gap minimum is bounded to first 38 m. A negative gap denotes overlap, not merely reduced comfort.

| Capsule radius | Authored centre static contacts | Worst western retaining gap | Offset static contacts | Worst western retaining gap |
|---|---:|---:|---:|---:|
| 0.42 m (actual) | 93 / 8101 | −0.154879 m | 0 / 8211 | +0.247873 m |
| 0.50 m stress | 134 / 8101 | −0.234879 m | 0 / 8211 | +0.167873 m |
| 0.60 m stress | 179 / 8101 | −0.334879 m | 0 / 8211 | +0.067873 m |

Actual radius collision begins at station 5.545 and ends at 10.192 m in this tighter centre sweep. Worst s5.645 m; note difference from owner .25 m step estimate is expected at denser cadence. Displacement equals measured penetration 0.154879 m. Tested noncollision on the full nominated offset for all three radii, not a proof of continuous geometry under all player states or of public width along a historically verified road. In actual generated `peripatos-analemmata-walls` mesh at s5.7378646 m, from centre at floor +0.10 m in downhill direction ray is 0.257182 m to wall face (inside body radius); relocated uphill by 0.40 m it is 0.657182 m. At +0.20 m measured centre 0.264029 m; offset no intersection at that elevation. The owner's +0.20 m distance was 0.268 m; the 4.4 mm floor numerical difference across sweeps is consistent with order-dependent 10 cm walkable surface memoization (`crowds.js`); exact mesh, source and ray direction identical. This is not a change to the historic alignment. It demonstrates the actual low rendered wall intersects the ordinary body at the authored centre, corroborating the OBB, not a claim of a phantom collider.

Nominal shelf ray support check (2238 centre, 2396 offset sampled points): no missing named shelf rays, max abs difference between actual CPU floor and *named shelf* 0.224299 m at s0 in both; actual raw terrain 114.070032 m, sampled floor 114.083727 m, shelf 113.859428 m. The baseline supports nearby terrain rather than that named visible shelf. This is a **visual/support discrepancy requiring actual field review**, not enough to assert hovering (rendered terrain meshes and all overlapping supports were not included here). No adjustment to elevations, collision clearance thresholds, route plan source, phase, gutters, or masonry recommended from this desk evidence alone. The model has an artificial nominal 5.2 m shelf, variable ancient line unknown, and no new datum. Respect existing archaeological return on `roads-f001/plan`: research vs modeled lower circuit, separate upper shelf, phase evidence, known 406 BCE limits and uncertain original south route.

## Recommended owner actions (no implementation here)

- Roads-survey/topography: preserve original authored-centre failure and research/locate approval; review actual western downhill run `[-168,52]→[-140,76]`, coping/grade and clearance together on both sides before geometry correction. Dated construction charter requires surviving edges, conjecture labeling, drainage/runoff, and vertical relationship to surrounding terrain. Do not infer an ancient wall or width from the collision.
- Datum and field-readiness: if desired, a separately named **diagnostic-only** offset may assist future field isolation after actual Chrome/host clearance, never silently replace the failing route in coverage or pass the existing item. Retest all elevations, adjacent routes, turns, population/traffic, dry/wet and alternate hour; retain empty versus inhabited passes and all actual support and collision observations. No field or cinematic verdict.

### Reproduction and proof

```sh
node docs/coordination/evidence/peripatos-upper-contact-20261218.mjs >/tmp/upper-reader-repro.json
node docs/coordination/evidence/peripatos-upper-reader-20261218.mjs >/tmp/upper-reader-challenge.json
cmp /tmp/upper-reader-challenge.json docs/coordination/evidence/peripatos-upper-reader-20261218.json
node --test test/peripatos.test.mjs test/coverage-field.test.mjs
node tools/athens.mjs check
node tools/reconstruct.mjs check
git diff --check
```

[Independent challenge source](evidence/peripatos-upper-reader-20261218.mjs) · [Dated receipt and nine local source/terrain hashes](evidence/peripatos-upper-reader-20261218.json) · [Plot source](evidence/peripatos-upper-reader-plot-20261218.py). Original plot is a measurement schematic, not gameplay imagery. Terrain is hashed locally, not redistributed. Scoped recommendation: reproduce and acknowledge the actual collision and potential offset on current modeled geometry; withhold construction/coverage/scene acceptance. Independent technical diagnostic does not satisfy any historical or live-field requirements.
