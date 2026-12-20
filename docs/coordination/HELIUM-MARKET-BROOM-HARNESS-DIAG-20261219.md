# Helium Read-Only Diagnostic: Tripods Bread-Oven Peel & Parthenon Walk Booleans

- **Date (UTC):** 2026-12-19
- **Author:** `helium-broom-check` (read-only diagnostician under coordinator `helium`)
- **Scope:** Root-cause diagnosis for (1) the far-left leaning "broom" beside the Tripods bread oven in `scene-market` (`docs/coordination/visuals/helium-market-dprog0-01-20261219.png`), and (2) `ascent.entered/returned` and `east.entered/returned` reporting `false` despite `passed: true` in `scene-parthenon` (`docs/coordination/evidence/helium-parthenon-helium-dprog0-02.json`).
- **Write discipline:** Read-only across `src/`, `tools/`, `data/`, and existing PNGs (`D09`).

## Inspected source fingerprints (short SHA-256)

| Short SHA-256 | File |
| --- | --- |
| `0362b482` | `src/city/oven-bench.js` |
| `a8038be7` | `src/city/street-supplies.js` |
| `96623588` | `src/streaming/hearth-masonry.js` |
| `52e311b3` | `src/city/bread-oven.js` |
| `8a9c9077` | `tools/market-walk.js` |
| `52ff9d5c` | `tools/city-review.js` |
| `56afb209` | `tools/city-gate.mjs` |

---

## 1. Far-left bread-oven "broom" lean angle (`scene-market`)

### Visual inspection (`helium-market-dprog0-01-20261219.png`, 1:1)
Inspecting `docs/coordination/visuals/helium-market-dprog0-01-20261219.png` at 1:1 (and 4x zoom on the far-left bakery corner behind the Tripods street monument) shows:
- The prop is **not a broom** — it is a **2.33 m wooden baker's bread peel** (flat rounded wooden paddle resting on the dirt at the bottom, long turned wooden handle rising to `y ≈ 2.11 m` local). (Actual whisk brooms only exist inside house porches/interiors via `addHandWhiskBroom` in `src/streaming/interior_streamer.js:5058` and `src/streaming/porch-layout.js:31`.)
- Its upper half rises steeply (`12.89°` from vertical) across the pale grey plaster/rubble background wall, leaving a wide open-air wedge between the shaft and the terracotta baking dome. Because the pale stone hearth slab below blends in value with the house rubble wall behind it from `cameras.opening` (`[218.24, 62.83, yaw -0.551, pitch -0.105]`), the low contact point on the hearth corner is visually hard to read and the peel reads as leaning steeply against thin air.

### Exact source locations
1. **Oven & peel placement:** `src/city/street-supplies.js:6,10-15`
   - Tripods oven site: `ovenSites[3] = { x: 215, z: 42, rotY: 0.56 }`
   - Peel local coordinates: `bakery.peel = { x: 1.39, z: 0.62 }` (collision OBB at `src/city/street-supplies.js:50-51`)
2. **World assembly & terrain seating:** `src/city/oven-bench.js:45-53`
   ```js
   // Lean the peel against the outside arris without blocking the opening.
   const low=groundAt(peel.x,peel.z);
   const paddle=breadPeel(1.04/1.2,.904-low);
   const p=paddle.blade.attributes.position;
   let foot=-Infinity;
   for(let i=0;i<p.count;i++)
     foot=Math.max(foot,groundAt(p.getX(i),p.getZ(i)+peel.z-paddle.z)-p.getY(i));
   for(const g of [paddle.blade,paddle.handle])
     frame.merge(g.translate(0,foot-.002,peel.z-paddle.z));
   ```
3. **Peel geometry & lean angle:** `src/streaming/hearth-masonry.js:149-182`
   - Hardcoded `const tilt = .225` rad (`12.89°` from vertical), `const handleR = .023`, handle length `0.385 → 2.328 m`.
   - Solves `x = radius*1.2 + (height + .081 - y)*Math.tan(tilt) + handleR/Math.cos(tilt)` to bear against the slab outer edge `radius*1.2 = 1.04 m` at height `height + .081 = 0.985 m`.
   - Shared with `src/streaming/interior_streamer.js:6416` and verified by `test/hearth-masonry.test.mjs:178-192` — **do not break `breadPeel`'s default contract**.
4. **Hearth & dome geometry:** `src/city/bread-oven.js:13-27,31-110`
   - `hearth()`: lower stone base `x ∈ [-0.965, +0.965]` up to `y = 0.866 m`; overhanging top slab `boxC(m, 0, .938, 0, 2.08, .144, 2.08, .019)` (`x, z ∈ [-1.04, +1.04]`, `y ∈ [0.866, 1.010]`, bevel ends at `y = 0.991 m`).
   - `bakingChamber()`: terracotta dome centered at `(0, y, -0.08)`, max radius `0.889 m` at `y = 1.053 m`, tapering to `0.222 m` at `y = 1.939 m`.

### Exact 3D measurements on live terrain (`heightAt` via `prepareWorld()`)
- Oven center world ground: `base = heightAt(215, 42) = 97.0989 m`
- Local terrain under hearth edge `(1.04, 0.62)`: `-0.1727 m`
- Local terrain at `bakery.peel = (1.39, 0.62)`: `low = -0.2023 m`
- Final local bounding boxes:
  - Blade: `x ∈ [1.1062, 1.4720]`, `y ∈ [-0.1904, 0.3208]`, `z ∈ [0.6080, 0.6320]` (world foot `[216.41, 96.91, 41.85]`)
  - Handle: `x ∈ [0.7879, 1.2538]`, `y ∈ [0.2104, 2.1109]`, `z ∈ [0.5950, 0.6450]` (world top tip `[216.00, 99.21, 42.11]`)
- **Measured clearances from oven surfaces:**
  1. **Hearth stone top slab (`x = +1.04`, `z = 0.62`):** minimum horizontal X gap = **`+1.3 mm`** at `y = 0.991 m` (`handleLeftX = 1.0413 m` vs `stoneX = 1.0400 m`), and **`+2.7 mm`** at the intended bearing height `y = 0.985 m`.
     - *Cause of the +1.3..2.7 mm slope gap:* `oven-bench.js:46-47` passes `low = groundAt(1.39, 0.62) = -0.2023 m` into `breadPeel()`, then lines 49-53 lift the mesh to `foot - 0.002 = -0.1904 m` (`+11.9 mm` higher, driven by the uphill blade corner at `x = 1.213 m`). Lifting the `0.225 rad`-tilted shaft by `+11.9 mm` pushes its contact X outward by `+11.9 × tan(0.225) = +2.7 mm`.
  2. **Lower hearth masonry (`y = 0.50 m`):** `stoneX = 0.9600 m` vs `handleLeftX = 1.1537 m` → **`0.194 m`** gap.
  3. **Terracotta baking dome (`street-oven-dome`) — primary visual cause:**
     - Because `bakery.peel.z = +0.62 m` stands **`0.70 m` forward** of the dome center (`z = -0.08 m`), the dome has already curved sharply inward (`domeX = 0.536 m` at `y = 1.186 m`, `0.264 m` at `y = 1.50 m`).
     - Horizontal X gap at `z = 0.62`: **`0.462 m`** at `y = 1.186 m` (`0.663 m` at `y = 1.50 m`).
     - Nearest true 3D vertex-to-vertex distance handle-to-dome: **`0.356 m`** (handle `[1.033, 1.042, 0.609]` to dome `[0.713, 1.053, 0.454]`).
     - Distance from upper handle tip `[0.827, 2.111, 0.620]` to nearest dome surface: **`0.657 m`**.
     - **Cantilever:** `1.12 m` of handle (`y = 0.991 → 2.111 m`, 49% of total vertical height) projects unsupported into empty air above the low stone slab arris.

### Minimal 1–2 line fix options (verified in Node against real terrain & meshes)

#### Recommended Option A — Two-point solid rest against BOTH hearth arris AND terracotta dome flank (`z = -0.08`)
Move the peel back to the dome equator (`z = -0.08` in `src/city/street-supplies.js:14`, keeping `7.76 m` clear of Tripods Street) and pivot `paddle.blade`/`paddle.handle` an extra `+0.258 rad` around the hearth slab arris `(1.04, 0.991)` in `src/city/oven-bench.js:46-53` so the handle seats solidly on **both** the stone slab arris (`-2.0 mm` contact at `y = 0.990 m`) **and** the terracotta dome body (`+4.7 mm` at `y = 1.420 m`, or `0.0 mm` at `+0.264 rad`), dropping the open-air gap from **`0.462 m` to `< 0.005 m`**:

```diff
--- a/src/city/street-supplies.js
+++ b/src/city/street-supplies.js
@@ -11,7 +11,7 @@ export const bakery={
   oven:ovenSites[3],board:{x:-2.47,z:.47,w:2.26,d:.846},
   // Wrap the sack around the end of the bench, clear of the diagonal
   // foot course of the dedication above it.
-  grain:{x:-3.92,z:1.24},peel:{x:1.39,z:.62},
+  grain:{x:-3.92,z:1.24},peel:{x:1.53,z:-.08},
 };
```
```diff
--- a/src/city/oven-bench.js
+++ b/src/city/oven-bench.js
@@ -45,12 +45,13 @@ export function ovenBench(ground){
   // Lean the peel against the outside arris without blocking the opening.
   const low=groundAt(peel.x,peel.z);
   const paddle=breadPeel(1.04/1.2,.904-low);
+  for(const g of [paddle.blade,paddle.handle])g.translate(-1.04,low-.991,peel.z-paddle.z).rotateZ(.262).translate(1.04,.991,0);
   const p=paddle.blade.attributes.position;
   let foot=-Infinity;
   for(let i=0;i<p.count;i++)
-    foot=Math.max(foot,groundAt(p.getX(i),p.getZ(i)+peel.z-paddle.z)-p.getY(i));
+    foot=Math.max(foot,groundAt(p.getX(i),p.getZ(i))-p.getY(i));
   for(const g of [paddle.blade,paddle.handle])
-    frame.merge(g.translate(0,foot-.002,peel.z-paddle.z));
+    frame.merge(g.translate(-foot*Math.tan(.487),foot-.002,0));
```
*(Note: Because `tilt` becomes `0.487 rad ≈ 27.9°` so the handle crosses the `15 cm` slab overhang and physically touches the dome at `y = 1.42 m`, verify visually in Chrome whether the steeper contact-on-dome silhouette reads better than Option B.)*

#### Alternative Option B — Lay the peel flat on the ground along the oven flank (zero cantilever)
If any steep leaning stick beside the low hearth still reads awkwardly against the pale plaster wall, lay the peel flat on the terrain slope using `streetPose()` (already imported at `src/city/oven-bench.js:6`, same pattern as `grainSack` on lines 56-58). Verified `streetPose(groundAt, 1.32, 0.35, 0.08, 1, 0.022)` yields `{ x: 1.32, y: -0.137, z: 0.35, rx: 0.144, ry: 0.074, rz: -0.084 }` (`7.89 m` clear of Tripods Street):
```diff
--- a/src/city/oven-bench.js
+++ b/src/city/oven-bench.js
@@ -46,11 +46,8 @@ export function ovenBench(ground){
   const low=groundAt(peel.x,peel.z);
   const paddle=breadPeel(1.04/1.2,.904-low);
-  const p=paddle.blade.attributes.position;
-  let foot=-Infinity;
-  for(let i=0;i<p.count;i++)
-    foot=Math.max(foot,groundAt(p.getX(i),p.getZ(i)+peel.z-paddle.z)-p.getY(i));
+  const rest=streetPose(groundAt,1.32,.35,.08,1,.022);
+  const mat=new Matrix4().makeRotationFromEuler(new Euler(rest.rx,rest.ry,rest.rz)).setPosition(rest.x,rest.y,rest.z);
   for(const g of [paddle.blade,paddle.handle])
-    frame.merge(g.translate(0,foot-.002,peel.z-paddle.z));
+    frame.merge(g.translate(-paddle.x,-paddle.blade.boundingBox.min.y,-paddle.z).rotateZ(-.225).rotateX(Math.PI/2),mat);
```
*(Note: if adopting Option B, reduce `bakery.peel` OBB height in `src/city/street-supplies.js:50` from `2.2` to `0.15`.)*

#### Minimal strict contact-only patch (not visually sufficient by itself)
Keeping `z = 0.62` and `tilt = 0.225` and only adding `dx = -(foot - .002 - low) * Math.tan(.225)` (`-2.7 mm`) at `src/city/oven-bench.js:53` eliminates the `+1.3..2.7 mm` slope-lift gap at the hearth arris (`minStoneGap = -1.4 mm`), but leaves the `1.12 m` upper cantilever `0.36–0.66 m` clear of the terracotta dome visually unchanged.

---

## 2. `ascent.entered/returned` & `east.entered/returned` reporting `false` despite `passed: true` (`scene-parthenon`)

### Exact root cause
In **`tools/market-walk.js:6-10`**, the shared walk helper `movement(game, tick)` initializes `result` with two **`walkToMarket`-only** booleans:
```js
function movement(game,tick){
  const walker=game.__WALKER, song=game.__SONG;
  const at=()=>walker.worldPos.clone();
  const stage=song.stage;
  const result={entered:false,returned:false,footsteps:[]};
```

Across all four callers of `movement()` in `tools/market-walk.js`:
1. **`walkToMarket` (`tools/market-walk.js:91-131`, `scene-market` → `report.walk` at `tools/city-review.js:378`):**
   - The **only** function that sets `result.entered` (line 107: `result.entered = !!(song.talk() && song.inspecting);`) and `result.returned` (line 114: `result.returned = !song.open && !song.inspecting && stage === song.stage;`).
   - Those booleans specifically record **opening and closing the Song/hydria inspection UI** without advancing `song.stage`, and are checked exclusively on `report.walk` by `tools/city-gate.mjs:68` (`if (!w?.entered || !w?.returned || ...)`) and `tools/import-city-review.mjs:60`.
2. **`walkToMyrto` (`tools/market-walk.js:136-196`, `scene-copyist` → `report.visit` at `tools/city-review.js:356`):**
   - Never writes `result.entered`/`result.returned` (reports `damon`/`myrto` `{ found, focused, restored }` instead).
3. **`ascendParthenon` (`tools/market-walk.js:200-254`, `scene-parthenon` → `report.ascent` at `tools/city-review.js:365`):**
   - Never writes `result.entered` or `result.returned`.
   - Instead it records `station`, `offset`, `rise`, `inside`, `outside` and validates them in `result.passed` (`tools/market-walk.js:227-228,250-251`: `inside > -15 && outside < -26.7 && ...`).
4. **`visitEast` (`tools/market-walk.js:258-295`, `scene-parthenon` → `report.east` at `tools/city-review.js:370`):**
   - Never writes `result.entered` or `result.returned` (line 271 declares a **local** `let entered = false` used only to emit `status('Approaching Athena')` once when `z < 24` on line 275).
   - Instead it records `inside`, `outside` and validates them in `result.passed` (`tools/market-walk.js:291-292`: `inside > 8.5 && inside < 10 && outside > 28.5 && outside < 30.5 && ...`).

### Verification against `helium-parthenon-helium-dprog0-02.json` & `tools/city-gate.mjs`
In `docs/coordination/evidence/helium-parthenon-helium-dprog0-02.json`:
- **`report.ascent`:** `entered: false`, `returned: false`, **`passed: true`**, `station: -27.257`, `offset: -1.95e-14`, `rise: 7.590 m`, `inside: -14.437` (`∈ (-15, -13)`), `outside: -27.250` (`∈ (-28.5, -26.7)`), `climb.displacement: 37.52 m`, `inward.displacement: 12.82 m`, `outward.displacement: 12.81 m`, `footsteps: 54`, `collisions: []`, `fps: 60.0`, `worst: 16.8 ms`.
- **`report.east`:** `entered: false`, `returned: false`, **`passed: true`**, `inside: 9.451` (`∈ (8.5, 10)`), `outside: 29.223` (`∈ (28.5, 30.5)`), `inward.displacement: 24.55 m`, `outward.displacement: 19.77 m`, `footsteps: 38`, `collisions: []`, `fps: 60.0`, `worst: 16.8 ms`.
- **`tools/city-gate.mjs:39-65`:** Never reads `ascent.entered/returned` or `east.entered/returned`; it validates the numeric station bounds (`inside`, `outside`, `station`, `rise`), `displacement`, `footsteps`, `collisions`, `inputLost`, `fps`, and `worst`. Therefore the Parthenon run genuinely passed all walk checks; the `false` booleans are **harmless leaked defaults from `movement()`**.

### Cleanest minimal fix (2 lines in `tools/market-walk.js`)
Move `entered`/`returned` out of the shared `movement()` initializer into `walkToMarket()` (where they are defined and gated by `city-gate.mjs:68`), so `ascent`, `east`, and `visit` stop emitting misleading `entered: false, returned: false` fields:

```diff
--- a/tools/market-walk.js
+++ b/tools/market-walk.js
@@ -7,7 +7,7 @@ function movement(game,tick){
   const walker=game.__WALKER, song=game.__SONG;
   const at=()=>walker.worldPos.clone();
   const stage=song.stage;
-  const result={entered:false,returned:false,footsteps:[]};
+  const result={footsteps:[]};
   const dwell=async ms=>{ const t=await tick(); while(await tick()-t<ms){} };
   async function move(key,limit,finished) {
     const start=at(), times=[await tick()], path=[];
@@ -90,6 +90,7 @@ export async function marketPan(walker,tick){
 
 export async function walkToMarket(game,tick,status,filming=false){
   const {walker,song,stage,result,at,dwell,move}=movement(game,tick);
+  result.entered=false; result.returned=false;
   const aim=()=>{
```

*(Optional alternative if a reporting script wants chamber-entry booleans on `ascent`/`east`: keep `result = { footsteps: [] }` in `movement()` and explicitly assign `result.entered = result.inside > -15; result.returned = result.outside < -26.7;` in `ascendParthenon` and `result.entered = result.inside > 8.5 && result.inside < 10; result.returned = result.outside > 28.5 && result.outside < 30.5;` in `visitEast`. Moving them to `walkToMarket` is cleaner and avoids overloading `entered`/`returned` with two different meanings — UI inspection vs. doorway crossing.)*
