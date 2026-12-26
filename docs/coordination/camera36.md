# Poros camera arm · isolated controller correction

20 December 2026 Pacific · camera36 · agora-poros/build · follow-up to [bounded posts](pier-reader36-bounded.md)

**Candidate for independent review only.** Both runs include the isolated bounded Poros posts. No installed source, task claim, annex, phase or ownership changes. The director retains the live review channel. The latest [camera-only diff](evidence/camera36-low.patch) excludes the separate gatepost plan and bounds work. It passes a dry application check on the installed files. Applying that diff alone would leave the missing original post solids.

![Comparison of sphere overlaps in the measured controller positions](visuals/camera36.png)

## Root causes and response

The old 14% arm minimum could exceed the physical gap even once settled. Easing inward through stone also put the camera beyond a newly detected wall after a fast turn. A 0.24 m shoulder test left a 0.36 m camera sphere partly exposed, and a 1.52 m pivot placed the top of that sphere above a standing capsule.

The [first trial](evidence/camera36.mjs) opts the third-person controller into an unobstructed fraction between zero and one. Legacy ray queries, including labels and song interactions, retain their old behaviour. A swept disc checks rounded box corners and cylinders, including vertical entry through top or bottom bounds. Vertical padding is conservative near edges. The shoulder uses the camera radius even for small offsets. The arm pulls in on the same frame and releases exponentially. Terrain-induced lift is checked again and falls back to the clear pivot on obstruction. A subsequent [headroom sweep](evidence/camera36-low.mjs) raises the pivot from crouching height only as far as the sphere permits.

## Verification

[Control](evidence/camera36-0.json) and [latest](evidence/camera36-low.json) run the actual third-person camera method against the bounded gate and synthetic walls. The [probe](evidence/camera36-probe.mjs) measures the sphere against nearby boxes and cylinders independently of the cast. Both jambs, both shoulder sides, crouch and standing, three arm lengths, four frame intervals including zero, four pitches and 24 turn directions are exercised. Each reversal starts from a reset arm, renders the opposite heading and then samples a 180° snap. Overlaps fell from 5,036 of 18,432 to zero. The smallest sampled separation was 0.54 mm. All 12 first turns and 768 settling frames cleared, including the 12 final frames. All 75 samples parallel to a synthetic wall cleared while retaining full 3.20 m reach. Corner, passability, cylinder, lift fallback and outward recovery checks passed.

The [first trial](evidence/camera36-1.json) still produced [48 overlaps](evidence/camera36-ceilings.json) in [72 ceiling probes](evidence/camera36-low-probe.mjs). The [follow-up](evidence/camera36-low-ceilings.json) produced zero. The lowest 1.61 m underside is a deliberate edge probe of the controller's 0.12 m head allowance. Each of the 139 affected tests across 20 files passed under both trial hooks.

Run from the repository root with the pinned source versions.

```sh
D=docs/coordination/evidence
CAMERA36=0 node --import ./$D/camera36.mjs $D/camera36-probe.mjs
CAMERA36=1 node $D/camera36-low-replay.mjs
for mode in camera36 camera36-low; do
  CAMERA36=1 node --import ./$D/$mode.mjs $D/camera36-low-probe.mjs
done
CAMERA36=1 node --import ./$D/camera36-low.mjs --test --test-concurrency=2 $(rg -l 'StreetWalkerController|raycastCameraArm' test -g '*.test.mjs') test/poros-building.test.mjs
git apply --check $D/camera36-low.patch
```

## Remaining checks

The controller probe uses fixed feet and a flat camera ground sampler per gate position. It cannot establish camera comfort, moving traffic behaviour, terrain lift stability across irregular stairs, performance or third-person continuity in Chrome. A camera-only obstruction containing even the crouched starting pivot cannot be solved by shortening the arm. Retest low thresholds, corner glances, abrupt reversals and moving shoulders in both population modes. Keep the existing survey and neighbourhood returns open. A simulated combined update newly invalidates west-gates and civic (east) and affects already stale circuit (roads-survey) and blocked inhabited (east-location-reader). The director has these dependencies for coordination. No shared integration before independent critique, matching live views and owner rechecks.
