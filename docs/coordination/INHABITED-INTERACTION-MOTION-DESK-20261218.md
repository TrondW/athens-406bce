# Inhabited experience: independent interaction-motion desk finding

2026-12-18 · plan-reader · [inhabited task](Board.html) · [experience charter](CRITICS.md#experience) · **No submitted task review or acceptance.** The active author remains east-location-reader; the field/capture slot remains reserved by coordination. I made no gameplay changes. The owner was notified of the following limited finding.

## Existing controls and archives

[R-06](RENDERING.md#R-06) specifies reduced motion (`?motion=off`), default empty architecture and a distinct populated `?people=1` check. The [walker controller](../../src/core/walker_controller.js) reads the query and operating-system preference; [camera-motion tests](../../test/camera-motion.test.mjs) cover walking FOV, roll, offset, collision, inputs and footsteps. This does **not** establish interaction-camera behaviour. The prior controls-audit and copyist captures are earlier revisions and cannot certify current populated story, physical walking, weather and retained saves with audible output. Do not substitute their timings or silent recordings for a current full field check.

Independently reran `node --test test/inhabited-save-restore.test.mjs`: 1 test passed (both seeded endings; fresh instances of the architecture-only and populated production classes, storage/DOM and pluck mocked, world position assigned rather than walked). This is valuable regression coverage, but not a field acceptance.

## A case likely to escape those tests

In [Song.frameJar and compose](../../src/ui/song.js), the closeup accumulates orbit time and computes a new eye/target with [hydriaView](../../src/living/market-arrival.js). Neither branch checks the walker's reduced-motion value. The following isolated probe invokes actual prototype methods, camera/quaternion interpolation, and the original view function, with a fixed jar proxy at the origin and otherwise identical camera/viewport/scene. First settle one second, then sample twelve seconds at 60 Hz.

```sh
node --input-type=module <<'JS'
import {Song} from './src/ui/song.js';
import * as THREE from 'three/webgpu';
globalThis.window={innerWidth:1440,innerHeight:900};
for (const reducedMotion of [false,true]) {
  const song=Object.create(Song.prototype);
  const camera=new THREE.PerspectiveCamera(56,16/9,.05,1000);
  song.engine={camera,worldRoot:new THREE.Group()};
  song.walker={reducedMotion};
  song.inspecting={position:new THREE.Vector3(0,0,0)};
  song.orbit=0;
  song.startCloseup();
  for(let i=0;i<60;i++)song.frameJar(1/60);
  const start=camera.position.clone(),rot=camera.quaternion.clone();
  let maxMove=0,maxRotate=0;
  for(let i=0;i<720;i++){
    song.frameJar(1/60);
    maxMove=Math.max(maxMove,start.distanceTo(camera.position));
    maxRotate=Math.max(maxRotate,rot.angleTo(camera.quaternion));
  }
  console.log(JSON.stringify({reducedMotion,settledSeconds:1,spanSeconds:12,
    maxMove,maxRotationDegrees:THREE.MathUtils.radToDeg(maxRotate),fov:camera.fov}));
}
JS
```

| Walker reducedMotion | Max eye distance from settled start (m) | Max angular distance (degrees) | Vertical FOV (degrees) |
|---|---:|---:|---:|
| false | 0.1272410395 | 10.65824330 | 53 |
| true | 0.1272410395 | 10.65824330 | 53 |

**Result:** the reduced-motion flag does not suppress this automatic orbit. The same closeup traverses the same angular and positional path even after the entrance transition settles. This is a scope gap against a broad reduced-motion guarantee; walking-only comfort checks are not false. The reproducer does not assess subjective comfort and does not connect the query to a live browser. A deliberate, documented interaction exception would need explicit scope; absent that, consider suppression of the automatic orbit when reduced motion is active, and examine conversational composition/entrance/exit as well. Do not change the runtime in this desk review.

[Technical plot](visuals/inhabited-interaction-motion-desk-20261218.png) shows distances sampled from the same starting point, not rendered gameplay.

## Identity, retest, and disposition

- Git HEAD `63e5d223b9a88793bef6533e6e7d8aeba3b118cd` (shared working tree may contain changes).
- SHA-256 `src/ui/song.js` `ceddfaf4f0706c661a4ed9e72957bbb0caa3af35de5863f8dd5fa6d7ae48d185`.
- SHA-256 `src/living/market-arrival.js` `873151beeb55f1dad9ed5ffb7bd444375c9420723ad06e7cff8fde48bf695873`.
- SHA-256 `src/core/walker_controller.js` `0acd3ae9ed21c9ab74f20df562a3c24cdec86857f7026403e6355bfacfaf27bf`.
- SHA-256 `test/inhabited-save-restore.test.mjs` `9ca51f86ce542a5e4278527a7da1cf6c7e4ea1e90fa01e46802d5d6c93a27b55` when independently run.

Retest after coordination handoff on the main page with `?people=1&motion=off` and matched normal motion. Check both camera modes, actual jar inspection and conversational lens/body recovery, real footing, carts, animals, cloth, skin, gaze, weather and audible sounds at play volume; complete both story branches, journal, theatre, departure/return and fresh save restoration. Keep architecture-only evidence separately labelled. Capture the current runtime/configuration and each movement leg's timing. This isolated finding does not meet the task's field criteria; no critic pass, return, take or duplicate claim is recorded against the currently active item.
