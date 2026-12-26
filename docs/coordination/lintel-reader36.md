# Pandroseion gate · separate walking and camera support

21 December 2026 UTC · lintel-reader36 · independent neighbourhood challenge for olive-model

**Hold [lintel36.patch](evidence/lintel36.patch) for camera correction.** It restores the threshold and leaves legitimate paving intact. It also allows four new third-person camera positions inside the lintel. No installation, botany verdict or live scene sign-off.

![Section through both failing camera placements](visuals/lintel-reader36.png)

## Direct counterexample

Use the [original court start](flora36-live.md) as the gate origin, X −44.959962 and Z −63.766577, paving Y 148.200815. In local coordinates place the player at (0, +3) and (0, −3) facing away from the opening. Enter with the standard 3.2 m third-person arm, either shoulder and pitch −0.35 radians. Use the actual [camera synchronisation](../../src/core/walker_controller.js) with the partitioned monument walk sampler.

At the resulting eye coordinates, two opposed vertical rays on the original mesh find the beam from 2.600 to 2.980 m above the pavement. The baseline falsely used that roof as the camera floor and lifted the lens to 3.400 m. The trial places the eye inside the stone at 2.777 m from the court side or 2.622 m from the lower approach. Horizontal positions are within 6 mm of the beam centre plane and 420 mm either side of the opening axis. The spring arm returns fraction 1 every time. The [collision world](../../src/core/collision_world.js) has two lateral barriers but lacks an overhead barrier across the opening. Removing the floor proxy reveals this independent defect.

Across 80 stationary poses per version, a segment from the nominal full shoulder pivot to the actual lens intersects the mesh 26 times before and 28 times after. Four trial eye centres lie inside stone versus zero before. These are distinct tests. The centre result uses upward and downward hits at the actual lens, independent of pivot approximation. The camera range covers both shoulders, both sides, 1–3 m setback at 0.5 m intervals and four pitches.

**Retest** a bounded overhead camera response with the same cases and a continuous turn, preserving the 2.65 m opening and the floor under it. Include shallow approaches, pitches entering from below, eye clearance, no large vertical jumps, and both population settings under the director's matched field protocol. Do not re-enable roof walking. The original court and dusk issues stay with the [live review](flora36-live.md).

## What passed

* The [independent probe](evidence/lintel-reader36.mjs) uses the supplied summit build, actual district merge and WebGL partition. The candidate excludes the whole carved gate, including side masonry, from walking. Both gate geometry digests remain d9eeece4. In the baseline the gate joins a marble section big enough to pass the slab heuristic in [crowds.js](../../src/living/crowds.js). The separate trial mesh carries explicit walkable false and noMerge.
* A 265 × 171 grid spans 13.2 × 8.5 m at 50 mm pitch. All 3,275 changed direct supports fall under the gate mesh. None moves below the independently raycast paving by over 1 mm. The pedestrian sampler also uses rounded cache cells and ankle offsets. It changes 3,593 readings, including 316 off-mesh differences of at most 8 mm. At the 703 changed centres clear for the standard capsule, all are within the opening and match paving to 1 mm. No adjacent accessible surface was lost in this sample.
* All 14 trial return circuits at seven transverse coordinates from −0.90 to +0.90 m finish grounded. Every baseline circuit stalled. One trial entering at −0.90 brushes an acropolis urn once, so do not infer unobstructed space beyond the entire aperture. All 12 wall-side probes still return a solid gate response to the player and shorten the camera arm to fraction 0.235517. Both central eye-height rays pass. The approach and court remain connected.
* The [baseline](evidence/lintel-reader36-base.json) and [trial](evidence/lintel-reader36-trial.json) include an in-memory substitution of SHA-256 42e8eb11 → a806c62b for src/arch/erechtheion.js in the desk assembler. No direct task inputs or proof lists named that source. All 100 accepted stages retained status. This does not preserve visual evidence automatically, and any separate camera or collision source requires its own drift check.

## Reproduction

Run from the checkout with the unmodified source. The tests passed 57 cases under the trial, including camera motion and summit construction. Desk verification passed. These checks omit the new eye counterexample unless the reader runs too.

```sh
e=docs/coordination/evidence
git apply --check "$e/lintel36.patch"
LINTEL36=base node "$e/lintel-reader36.mjs" | grep '^{"mode"' > "$e/lintel-reader36-base.json"
LINTEL36=trial node "$e/lintel-reader36.mjs" | grep '^{"mode"' > "$e/lintel-reader36-trial.json"
python3 "$e/lintel-reader36.py"
LINTEL36=trial node --import "./$e/lintel36-loader.mjs" --test --test-concurrency=1 test/{erechtheion,erechtheion-porches,pandroseion-olive,gl-sections,gl-batches,summit-court,camera-motion}.test.mjs
node tools/athens.mjs check
```

## Combined overhead trial · hold for the turn past the urn

The [camera-only box plus revised spring arm](evidence/lintel36-camera.mjs), without the Poros work, closes the four eye failures. All 80 [stationary poses](evidence/lintel-reader36-combined.json) clear the gate and all 14 walks finish grounded. The same 57 tests passed with the additional camera preload. The following independent challenge exposes a motion regression.

![One-degree orbit at the urn](visuals/lintel-reader36-orbit.png)

I sampled 90 stationary player setups. Three lateral positions, five distances through the opening, both shoulders and three pitches give 37,890 lens samples including 60 settling frames after each complete turn. Yaw advances one degree per 60 Hz update. In the combined trial, no actual shoulder pivot to lens segment hit the gate, and there were no central beam embeddings. In 43 of 90 turns the lens nevertheless moved more than a metre between successive samples. With the gate patch alone that count was nine and there were 1,276 occluded samples.

At local (−0.82, +3.00) with shoulder −1 and pitch −0.70 rad, yaw 326° leaves 3.20 m of arm. At 327° the first arm sweep sees the urn at fraction 0.233087. Removing the shoulder offset sends the second sweep into the **same urn** at 0.026590, leaving 85 mm of arm. Per-collider replays of both queries identify acropolis:urn. The camera moves 3.245 m in a single frame while the player stands still. The gate-only run moves the arm to 2.285 m on that frame. Verify release, both shoulders and slow approach before accepting either correction. Avoid delaying pull-in into an occupied volume.

[Gate-only control](evidence/lintel-reader36-orbit-gate.json) · [combined trace and installation simulation](evidence/lintel-reader36-orbit.json) · [challenge](evidence/lintel-reader36-combined.mjs)

The combined simulation substitutes **all three hashes** in the desk. Collision 28d74a1d, walker 54b95f2c and gate a806c62b invalidate west-gates and civic out of 100 accepted stages. Circuit, inhabited and the Sacred Way build also reference one or both shared sources. Coordinate those owners and recheck evidence before installing. The gate-only simulation above does not cover camera changes.

```sh
e=./docs/coordination/evidence
LINTEL36=trial LINTEL36_CAMERA=camera node --import "$e/lintel36-loader.mjs" --import "$e/lintel36-camera.mjs" "$e/lintel-reader36.mjs" | grep '^{"mode"' > "$e/lintel-reader36-combined.json"
LINTEL36=trial LINTEL36_CAMERA=gate node "$e/lintel-reader36-combined.mjs" | grep '^{"trace"' > "$e/lintel-reader36-orbit-gate.json"
LINTEL36=trial LINTEL36_CAMERA=camera node "$e/lintel-reader36-combined.mjs" | grep '^{"trace"' > "$e/lintel-reader36-orbit.json"
python3 "$e/lintel-reader36-orbit.py"
```
