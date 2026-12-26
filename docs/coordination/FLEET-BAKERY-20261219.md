# Kriton's bakery — field framing and access audit

**19 December 2026 UTC · scene-bakery-of-kriton · fleet-summit · cinema review requested from fleet-critic.** Read-only archive and current CPU projection/access audit. No new camera capture, shared geometry, materials, historical source, scene scores or bakes changed. Parthenon remains the first gate.

![Original current-geometry screen projection and local route/utensil diagnostics, not a new render](visuals/fleet-bakery-20261219.png)

## Historical boundary and evidence integrity

[Source record](../scene-reviews/bakery-of-kriton.json), stable `study-bakery-of-kriton` in [generated register](../../data/history/athens.json): `Date of the grain mill` remains **interpretation** (Olynthian hopper mill an early possibility in 406 BCE); `Grain feed in the upper stone` records a corrected V-shaped recess, open 27.8×1.8 cm slit and partial load, dimensions as **reconstruction choices**. Kriton, shop and exact location fictional. No later rotary/hourglass mill inferred or permission to change this dating. [LIFE-04](LIFE.md) calls for actual grain storage, feed slit, lever travel, dough board, heat and customer access. [Prior grain delivery](GRAIN-DELIVERY.md) and [door review](GRAIN-DOORS-REVIEW.md) preserve private-wing constraints.

[Audit runner](evidence/fleet-bakery-audit-20261219.mjs) and [full JSON](evidence/fleet-bakery-audit-20261219.json): **25 archival reports / 50 frame records, 44 declared SHA-256 matches, six older dimension-valid un-hashed images, zero missing/truncated/dimension/hash failures**. Seventeen reports meet current technical static-view gate; all 50 recorded hour 15.25. Full per-report hashes and timing reasons retained. Latest actual native JPEG pairs inspected 1:1: anemone-city and myrtle-city, 16 Dec UTC.

| Round | Threshold fps / peak ms | Inside fps / peak ms |
|---|---:|---:|
| anemone-city | 56.03 / 34.2 | 44.13 / 50.0 |
| myrtle-city | 53.0 / 34.5 | 59.51 / 33.4 |

Both visible quiet WebGL2 1440×810, look like a warm earthen workshop with oven, stack of fuel, shaded plaster, flour and shelves. The oven view is directionally lit and compositionally legible; do not invent lighting faults from missing newer evidence. Neither archived camera checks all of the specific board and mill subjects. Historical outliers include city-attica threshold peak 2483.2 ms and inside 615.9 ms (both below 30fps), ochre threshold 183.2ms and inside 400ms; no new cause attribution.

Current source/terrain fingerprint prefixes (full SHA-256 in JSON):

| Input | SHA-256 prefix |
|---|---|
| src/streaming/bakery-board.js | 18ac51a133f5 |
| src/streaming/workshop-craft.js | a0209df36424 |
| src/streaming/hero-buildings.js | 1758a4d5f8c2 |
| src/streaming/porch-layout.js | 4bb081a6d5ea |
| src/streaming/workshop-layout.js | 1551ea5ddd54 |
| src/streaming/interior_streamer.js | 9c9b19d0644e |
| src/streaming/workshop-people.js | 4759bcaf8e3d |
| src/core/collision_world.js | 7e3b3fe55bdb |
| src/world/athens_heightfield.js | ebba32e3816e |
| tools/city-review.js | 52ff9d5c1baa |
| tools/city-scenes.mjs | f8ef31e907b9 |
| pipeline/room-study.mjs | fcd5712e6e3a |
| scene source record | 161dc8c13284 |
| terrain meta / core / macro | 5a247c34ab35 / 7a2c4490a326 / c53ed3ac9835 |

This fingerprints the **current** inputs, not the old capture builds. No shared input was edited.

## Three measured, actionable gate defects

1. **Specific named subjects fall outside the inside camera.** Latest old inside views plainly center the oven, mill cut to left and counter cut at right. Threshold gives doorway context; nearby doors conceal the details. To quantify the mismatch, project the precise current pin, scoop cup/handle, flour and six board loaf geometries plus mounted hopper stone through archived anemone camera eye, quaternion, 56° vertical FOV and native aspect. This is a **CPU frustum projection with no door/table/hand occlusion, not the old build geometry or a visible-pixel count**. Threshold has all vertices projected in frame but small/far: pin bounding rectangle merely ~58×9px, cup ~20×9px, hopper ~92×32px. Inside: pin x=[1889,2118], cup x=[1627,1712], hopper x=[−537,−165] pixels, each 0 projected vertices within viewport. Five of six scored bread meshes are entirely out, and remaining loaf 1974/5520 vertices (~36%) in viewport. These are **measured** framing failures for the requested pin-to-plank gap, flour scoop and scoring details, not model defects. Preserve the oven context shot; add real-input turn at the board and mill, and check details at 1:1. Candidate current-geometry projections below are merely composition feasibility.

2. **Offline study point is not a grounded player pose; propose reachable turns.** `roomDetail(spec)` gives an offline lens eye (0.93,1.59,.97), aim (1.92,.8122,.686), FOV38; appropriate for an offline study, not automatically a walking route. Current actual terrain + shell floor Y=97.035620m, doorway ground Y=96.557049m, two 0.167274m front risers, 0.38m tread, landing 1.08m and 2.08m door. At the study's horizontal point, normal capsule hits fixture; naively trying toe (0,6.62) → inside (0,2.2) → (.93,.97) → reverse return produces **43 colliding positions** across 401 samples (first near .5544,1.4667). A live walker must not teleport there. Three candidate local X/Z turns with ≤30mm segment samples, actual terrain and current fixture/door hull:
   - Clear board pose (+.25,+.95), return in reverse: 11.3895m / 383 samples / zero hits. Perspective aimed at board, 1.68m eye and FOV56, **all pin/cup/handle/flour and six loaf vertices projected inside**. Pin bbox 30×72px, cup 43×27px, all six loaves approx 80–104px wide. A true field close-up can confirm score grooves, support and clearance, no claim that current geometry is unobstructed visually.
   - Hopper (−1.35,.95), return: 12.5197m / 421 samples / zero hits. Look at mounted hopper center; FOV56 yields all 192 stone vertices projected inside (~240×155px).
   - Oven (0,−.54), return: 14.32m / 481 samples / zero hits. Inspect glow and fuel contact from actual position.
   
   All routes also zero static contacts with the authored baker's capsule enabled (not a moving worker, full street or collision against every city obstacle). Max sample step 0.1673m. The quiet room proxy had fully-open doors; field timing and actual entry/closing/turns remain unmet. Exact current mesh probe confirms pin-to-board smallest margin **14.8457mm**, cup 142.0512mm and handle 55.0115mm. Pin/cup min Y exactly plank surface; not an observed live material/grounding issue. Reproduce near the minimum margin with a close turn rather than widen board or change physics without cause.

3. **Mill function and contrast remain unproven.** Current hopper stone upper geometry vertical 10mm-spaced rays along center z=0 from x=−.13 to +.13m: all 27 miss stone; 21 hit the partial grain load, 6 at x=.08…+.13 miss both. This independently confirms a geometrically open end, but not actual grain flow through the lower bed or safe, meaningful lever motion (the source constructs fixed lever mesh at a modeled angle). Retain the documented early interpretive date and slit size. Test lever travel only as part of the scoped daily routine; do not claim current working animation from static mesh. All old archives at one hour, and only 17 static technical passes; no completed current 9-vs-15.25 contrast, repeat-motion/console detail or inhabited delivery/heat/pass-through proof. These absences are explicit gates, not a claim of invented current runtime bugs.

## Next proof and ownership

After coordinator confirms exclusive foreground Chrome slot and current first-gate priorities permit, record exact build/asset manifest, actual solar getter, quiet WebGL2 1440×810, post/dynamic scale, machinery/browser/GPU/power and console/resources from before navigation. Keep the threshold/inside catalog and new unique quiet pairs at measured 15.25, contrast at 9. The existing stock URL, not executed, is `/tools/city-review.html?scene=bakery-of-kriton&round=ROUND&hour=15.25&profile=1`. Start fresh process cold then matched warm, not a hidden retry. Keep both oven/room views and add targeted board and hopper turns via actual input to the above candidates and back to street, record pose, timings/grounding/collisions and sound. Separate the populated run (actual worker, delivery and customer access, private wing kept closed); no fictional claim that every named person was known. Each pose ≥2s; each pose and movement leg ≥30fps and ≤100ms, no lost input, collision, GL/shader warnings, 404 or missing resources. Independent cinema critic scores both same-hour reviews and contrast ≥9/10 across five rubric categories. Apply current [LIFE-01, 02, 04, 07](LIFE.md) and preserve ancient uncertainty.

Handoff only, no ownership changes: topography (services/markers/light) owns daily routes and report/export/lighting coordination; materials (masonry) construction finish; agora-survey (houses) excavated domestic constraints; hills (lanes) street access; east-location-reader (inhabited) populated pass. No historical correction requested on the evidence here. `study-bakery-of-kriton` remains interpretation/corrected as already labeled. The offline study lens is not itself broken; field route alternate is proposal. Shared source/bakes not edited.

## Reproduce

```sh
node docs/coordination/evidence/fleet-bakery-audit-20261219.mjs > /tmp/fleet-bakery-current.json
cmp /tmp/fleet-bakery-current.json docs/coordination/evidence/fleet-bakery-audit-20261219.json
python3 docs/coordination/evidence/fleet-bakery-plot-20261219.py
node --test --test-concurrency=1 test/workshop-stock.test.mjs test/workshop-craft.test.mjs test/interior-route.test.mjs test/room-light.test.mjs test/hearth-masonry.test.mjs test/grain-delivery.test.mjs test/city-gate.test.mjs test/city-archive.test.mjs
```

**60/60 passed**, no skips. Plot is original technical diagram based on immutable JSON, not field image; use new name after evidence changes. Independent cinema return requested rather than approval: current live matched views, actual interaction, motion/doors, device and console, same-hour pair/contrast remain unsatisfied.
