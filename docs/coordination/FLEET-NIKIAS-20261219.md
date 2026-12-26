# House of Nikias — threshold, loom and walking preflight
**19 December 2026 UTC · fleet-copyist · scene-house-of-nikias.** This is a bounded CPU and immutable archive diagnosis for independent cinema critic; summit has exclusive live priority. No shared scene source, cam, baked surface, materials, scene rating, chronology or assets edited. No live visual gate attempted here.

## Archive evidence and historical distinctions
Inspected both original 1440×810 views directly at native size for the newest three visible WebGL 2 architecture-only rounds: [anemone-city](../../out/city-review/house-of-nikias/anemone-city/) (2026-12-16 21:50 UTC), [myrtle-city](../../out/city-review/house-of-nikias/myrtle-city/) (21:12 UTC), [marjoram](../../out/city-review/house-of-nikias/marjoram/) (20:55 UTC). These six stills show open double timber leaves and bronze fittings framing a white-colonnaded sunny court. The entrance jar/stand and opposite basket leave the middle visually open; actual movement remains unproved. Interior image shows unfinished textile on rear left, shaded partly by courtyard columns, with weights and fine threads visible only as small clustered light lines and red weights. The loom occupies roughly 135×205 px of the native inside view (qualitative visually estimated extent), so the authored composition reads the room's use, not individual crossings/ties between rods. Threshold masks part of the loom with the left column. A broad white lighting band crosses the fabric, rear wall and hanging, rendering near-weight contrast and timber detail difficult. Bright and dark exposure balance may be plausible but requires current lower-angle review and a contrasting hour. Front altar/fittings partially cropped, as expected for the view; verify in motion.

Nine archive manifests are hashed individually in [machine-readable evidence](evidence/fleet-nikias-20261219.json); every JPEG hash matches its metadata. All nine are at logged 15.25 in both slots, people false, current scene approval not established. Recent raw archive static frames:

| round | threshold FPS / max ms | inside FPS / max ms | technicalIssues |
|---|---:|---:|---|
| anemone-city | 50.50 / 33.8 | 50.59 / 49.9 | [] |
| myrtle-city | 57.03 / 33.3 | 53.50 / 50.0 | [] |
| marjoram | 50.16 / 50.0 | 52.56 / 66.6 | [] |

Older ochre threshold 116.9ms, kilnlight inside 134.6ms, cypress inside 166.7ms spikes fail the current gate. Recent manifests show zero page errors and failed resources, but no continuous interior walk telemetry, opening/closing/pitch/turn sequence, contrasting hour, populated adjacent street or criteria scoring. Empty architecture-only frames cannot supply that proof. `locationProblems` remains `Need two consecutive visual reviews`.

Local registered [scene history](../scene-reviews/house-of-nikias.json) keeps summer 406 BCE and distinguishes comparatives from invention. Per its Plutarch/general narrative, the historical general died after the 413 BCE expedition; the fictional household label does **not** locate his house, show him alive in 406 BCE, or identify this property. The mixed couch/dining/loom domestic arrangement is an interpretation of Attic comparative imagery rather than a measured enclosed andron or evidence that both were used together in this precise place. The rear water jar replaces erroneous bust and the existing record identifies the horizontal lifting pair/vertical pouring handle. Preserve this historical correction; tripod street site and exact textile geometry are plausible reconstructions, not archaeological measurements of surviving cloth. No new history claim or source accepted/reclassified here.

## Current production model geometry
Run [diagnostic](evidence/fleet-nikias-20261219.mjs) against `nikiasLoom(1.06)`, the same width/actual source called from the Nikias furnishing builder. Measures actual vertex end-ring averages in every five-sided yarn mesh, each of 48 hems, joins, and distances to rods in yz space minus rod and yarn radii, and actual weight box containment. Output reports:

- 3 cloth panels + 2 dyed stripes, 144 yarn segments (48×3), 12 ties, 12 four-sided fired clay weights; 48/48 strand ends sit within matching weight bounds (four per weight).
- Maximum hem deviation 0.000000052m; maximum join deviation 0.000000025m.
- Tightest upper 0.72m-high rod clearance **2.598mm**, lower 0.52m-high rod clearance **1.130mm**. Opposite banks alternate. Weight feet lie 142.0–191.8mm above loom origin/platform; hanging, not resting on the floor. Small positive clearances are valuable evidence but verify actual rendered joins at glancing view because of material aliasing, possible source/runtime drift and near-edge occlusion.

These are actual local procedural mesh geometry + rod axes modeled by builder; not new photographed loom or shader proof. No modification made to existing tested loom.

## Entrance and adjacent walk preflight
Real loaded terrain and `prepareWorld` current collision layout with `AthensInteriorStreamer.getInteriorFloorY`; architecture-only CPU. Local house at (232,42.5), rotation −1.42 radians, 11.4 × 10.6m. Floor absolute Y=96.135914m. Front stair has three 0.178526m rises, 0.38m treads; actual stair/landing/sill/platform support raycast from assembled `buildEnterableShell` and streamed furnishing geometry, using the actual limestone, trim, flagstone and room finish meshes. Eleven probes at each tread midpoint, landing, sill (+0.024m), threshold/court (+0.02m), edge (+0.14m) and raised platform (+0.168m) all match the walking target at 1µm rounding. Interior ground transition max 17.31mm between <=25mm horizontal samples on the proposed loom route; front stair transitions of 178.53mm correspond to discrete treads and require real footfall/grounded play, not a guarantee of dynamics.

Current static player radius 0.38m and height 1.72m:

| path | samples | contacts |
|---|---:|---:|
| open front stair toe via threshold to court | 303 | 0 |
| reverse court to stair toe | 303 | 0 |
| inside view to nearby loom viewing bay (local x=-2.6,z=-3.7), 86-node grid route | 470 | 0 |
| loom viewing bay to inside (reverse) | 470 | 0 |
| closed threshold negative control | 41 | 34 (door) |
| loom body negative control | 12 | 12 (fixture) |

Grid 14,690 sampled capsule centers at spacing 0.1m. The BFS axial route from inside (0,2.2) to loom bay then reverse was additionally resampled ≤0.025m with production world collision and height sampler. It passes around fixtures without teleporting mathematically; this is a static checked candidate, **not** evidence a live player took this route. Model furnisher mocked asynchronous texture/GLTF mount as in existing interior-route tests; loaded visual props, articulated doors, frame deltas and moving population require real Chrome. Closed roof/walls and non-path geometry remain collision-bearing. [Original diagnostic chart](visuals/fleet-nikias-20261219.png) plots actual warp centerlines, schematic cloth/rod elevation and two rod axes, clearance samples, doors and route; it is not a new rendered image.

## Worst three live targets and exact unblock
1. **Loom close reading**: authored inside image does not resolve all four distinct threads per weight or near clearance from both rods. Follow proposed route at eye height and capture additional 1:1 close low oblique front and side inspection, compared against original threshold/inside. Check cloth edge and hangers, weight free suspension, rendered thread readability in sun/shade, no masked/aliased lines. The current CPU positive clearances argue against arbitrarily moving the rods.
2. **Real walk with transition, door and adjacency**: archive gives stationary view pair rather than actual continuous step-up and release. With architecture/no actors and occupied adjoining Tripods street separately, walk in from road, open doorway normally, cross all three treads/landing/sill, round entrance stock and pillars, continue toward loom bay, turn and walk back outside. Check actual rendered contact, prop/door swing, input, footsteps, support, absence of clipping/pop-in. Compare same slots before/after, don't move correct sill/fixtures on isolated static evidence.
3. **Light/texture and performance contrast**: latest bright band across partly masked loom and textured wall needs close/peripheral check; capture contrasting hour and same matched baseline. Earlier 117–167ms hitches prove live risk despite recent static ≥50 FPS. Verify actual visible WebGL2 1440×810, HUD off, runtime hour directly, ≥30 FPS each view and continuous walk, ≤100ms worst frame, console/resource/shader warnings/404 clear. Do not treat archive times as present.

All require live 1:1 matched before/after in exclusive Chrome with summit priority; record two consecutive complete same-profile passes scoring ≥9/10 each lighting/materials/composition/movement/rendering with specific observations and distinct contrasting-hour archive, adjacent turn and continuous walkthrough. Independent critic must inspect and require missing field proof; do not mark scene accepted from this preflight.

## Checks and reproduction
```sh
node docs/coordination/evidence/fleet-nikias-20261219.mjs
python3 docs/coordination/evidence/fleet-nikias-plot-20261219.py
node --test test/nikias-loom.test.mjs test/fired-clay.test.mjs test/interior-route.test.mjs test/door-fittings.test.mjs test/household-life.test.mjs
node tools/athens.mjs check
node tools/reconstruct.mjs check
node tools/city-history.mjs
node tools/city-gate.mjs
```
Targeted tests 29/29 pass. JSON includes shared runtime source hashes measured after diagnostic. No shared runtime file modified by this task; if others drift any of these hashes, rerun before field signoff. Global gate remains summit first; exact local gate and per-archive `technicalIssues` included in machine-readable evidence. Current dossier must remain open pending independent cinema critic and actual field work.
