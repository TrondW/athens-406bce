# House of Nikias (`REF-13`) — Read-Only Architectural & Look-Dev Diagnosis

- **Handle:** `helium-oikia-beam` (read-only diagnostician under coordinator `helium`, `D09` Rule 3)
- **Date:** 2026-12-19 UTC (Round 4 prep, dated report `20261218`)
- **Task:** `scene-house-of-nikias` (House of Nikias — Courtyard *Oikia* & *Andron*, `HERO_ENTERABLE_BUILDINGS[0]`)
- **Primary Visual Inspected 1:1:** [`docs/coordination/visuals/helium-r3-ref-courtyard-20261218.png`](visuals/helium-r3-ref-courtyard-20261218.png) (`SHA-256: 1ee360f40417`, `1440×810`, WebGL 2, HUD-free, `hour = 10.0`, camera `x = 224, z = 43.3, yaw = -1.7, pitch = 0.03`, `baseFov = 56°`)
- **Scope:** Strictly read-only code & headless `prepareWorld()` geometry/collision analysis. Zero edits to `src/`, `tools/`, `data/`, or existing PNGs; Chrome was not launched.

## Inspected Source Fingerprints (Short SHA-256)

| File | SHA-256 (12) | Role |
| --- | --- | --- |
| `src/streaming/grapevine.js` | `156dfcd993c9` | Exterior `porchVine()` pergola frame, slats & diagonal knee braces |
| `src/streaming/interior_streamer.js` | `c1c2b0644f06` | `buildEnterableShell()`, `lGlow` (`mats.oilLampPool`), interior *andron*/court layout |
| `src/streaming/door-fittings.js` | `c77aadebc84f` | `hangingLamp()` bronze bowl, chains, spouts & `wickFlame()` geometry |
| `src/streaming/hero-buildings.js` | `1758a4d5f8c2` | `house-of-nikias` footprint `(232.0, 42.5)`, `rotY = -1.42`, `11.4 × 10.6 × 4.5 m` |
| `src/streaming/workshop-layout.js` | `1551ea5ddd54` | `doorway`, `frontOpenings`, `court`, `portico`, `interiorRise`, `workshopFixtures` |
| `tools/city-scenes.mjs` | `f8ef31e907b9` | `roomCamera(entry, 'inside')` official catalogue pose |

---

## Defect 1 — Blunt Diagonal Dark Timber Beam Stub Above Right Wall Sconce

### Exact Source Locations
- **Geometry creation:** [`src/streaming/grapevine.js#L79-L88`](../../src/streaming/grapevine.js#L79-L88) (`porchVine(ground)`, specifically lines **83–88**, brace index `2` at `x = +1.76`).
- **Mount onto `house-of-nikias`:** [`src/streaming/interior_streamer.js#L5153-L5161`](../../src/streaming/interior_streamer.js#L5153-L5161) (`if (spec.id === 'house-of-nikias')`, merging `[...plant.frame, ...plant.slats, ...plant.braces]` into `pergolaGeos` translated by `(0, 0, hd)` -> rendered with `mats.darkTimber` at line **5222**).
- **Adjacent wall features on the same facade:**
  - Plain timber door lintel right end: [`src/streaming/interior_streamer.js#L4722-L4730`](../../src/streaming/interior_streamer.js#L4722-L4730) (`x ∈ [-1.47, +1.47]`, `y ∈ [2.58, 2.785]`, front `z = hd + 0.271`).
  - Forged-iron wall sconce: [`src/streaming/interior_streamer.js#L5006-L5018`](../../src/streaming/interior_streamer.js#L5006-L5018) (`sxR = doorW * 0.5 + 0.56 = +1.60`, plate `y ∈ [2.08, 2.52]`, `z = hd + 0.025`).
  - Right shuttered window opening: [`src/streaming/workshop-layout.js#L12-L16`](../../src/streaming/workshop-layout.js#L12-L16) (`centre = +3.37`, `w = 1.06` -> `x ∈ [2.84, 3.90]`, `y ∈ [2.02, 3.16]`).

### Root Cause (Verified by 3D Projection at `fov = 56°`)
`porchVine(ground)` builds a cantilevered grapevine pergola along the `house-of-nikias` street wall (`y = 3.46 m`, `span = 9.63 m`, wall ledger at `z = +0.04 m`, front beam at `z = +1.12 m`) with four transverse arms and 45.2° diagonal knee braces at `x ∈ [-4.56, -1.76, +1.76, +4.56]`:

```js
// src/streaming/grapevine.js:83-88
for(const x of [-4.56,-1.76,1.76,4.56]){
  const rise=.585,reach=.589;
  frame.push(new BoxGeometry(.10,.10,1.18).translate(x,y-.102,.59));
  braces.push(new BoxGeometry(.08,Math.hypot(rise,reach),.08)
    .rotateX(Math.atan2(reach,rise)).translate(x,y-.434,.285));
}
```

1. **Missing third member of the gallows bracket:** The carpenter's bracket has the horizontal cantilever arm (`y = 3.358, z ∈ [0, 1.18]`) and the diagonal strut (`L = 0.830 m`, rotated `+45.2°` about X), but **omits any vertical timber wall cleat/post, stone corbel, or forged-iron wall shoe** where the brace meets the plaster facade (`z = 0`, i.e., `z_shell = hd = 5.30`). Compare `shopAwning()` in [`src/streaming/shop-awning.js#L128-L132`](../../src/streaming/shop-awning.js#L128-L132), which anchors every diagonal brace into a bolted iron wall plate (`board(.123, .215, .054, x, 2.568, .025)`).
2. **Blunt oblique termination into raw plaster:** The lower end of `braces[2]` (`x = +1.76`) sits at local `(1.76, 2.7335, -0.0095)` with box bounds `y ∈ [2.705, 2.762]` and `z ∈ [-0.0377, +0.0189]`. Its square-cut back corner embeds `3.8 cm` into the bare lime plaster while the front corner hovers `1.9 cm` proud of the wall with zero housing or bracket — only `21 cm` above the iron sconce backplate (`y = 2.52`).
3. **Framing amplification in `REF-13`:** From `(224, 43.3)` (`eyeY = 97.383 m`, `floorY = 96.136 m`, `pitch = 0.03`, `fov = 56°`), the entire upper pergola (`y = 3.36..3.55 m`) sits above the top of the frame. Exact projection of `braces[2]` onto `1440×810`:
   - `Brace[2]` bottom `(1.76, 2.734, hd - 0.010)` -> **`px [1029, 82]`** (wall exit **`[1031, 79]`**)
   - `Brace[2]` midpoint `(1.76, 3.026, hd + 0.285)` -> **`px [1078, -24]`** (exits top frame border at `~[1067, 0]`)
   - Reference landmarks: lintel right corner **`px [1014, 28]`**, sconce top plate **`px [1007, 122]`**.
   This matches pixel-for-pixel the diagonal dark timber stub seen in the upper-right of `helium-r3-ref-courtyard-20261218.png`.

### Cleanest Minimal Fix
- **Recommended (1-line carpentry completion in `src/streaming/grapevine.js:85-87`, zero caller/material/bake changes):** Add the missing **vertical timber wall cleat (gallows-bracket back post)** at each of the 4 brace stations (`x ∈ [-4.56, -1.76, +1.76, +4.56]`) so every diagonal brace seats cleanly into a vertical wall-mounted timber member running down from the ledger:
  ```js
  frame.push(
    new BoxGeometry(.10,.10,1.18).translate(x,y-.102,.59),
    new BoxGeometry(.10,.80,.075).translate(x,y-.44,.0375), // vertical wall cleat: y in [2.62..3.42], z in [0..0.075]
  );
  ```
  - **Verified clearances:**
    - Meets underside of wall ledger (`y = 3.405..3.515`) and completely encloses the diagonal brace foot (`y ∈ [2.705, 2.762]`, front corner `z = +0.019 < 0.075`).
    - Right wall sconce (`x ∈ [1.552, 1.648]`, `y ∈ [2.08, 2.52]`): clears by **`6.2 cm` in X** (`1.71 vs 1.648`) and **`10.0 cm` in Y** (`2.62 vs 2.52`).
    - Door lintel (`x ≤ 1.47`): clears by **`24.0 cm` in X**.
    - Left votive `pinax` + `pinaxSprig` (`apX = -1.78`, cap top `y = 2.278`, sprig max `y ≈ 2.31` per `doorway-garlands.js:56-59`): clears by **`31 cm` in Y**.
    - Safe for all existing unit tests (`test/courtyard-roof.test.mjs` probes `y ≥ h + 0.014 = 4.514 m`; `test/facade.test.mjs` only checks `choragos.bin` where `spec.id !== 'house-of-nikias'`).
- **Optional companion polish:** Shift `braces` slightly forward by `+0.02 m` (`z = 0.305` instead of `0.285`) so the brace foot embeds centrally inside the `7.5 cm`-thick cleat (`z ∈ [0.00, 0.075]`) rather than piercing behind `z = 0`, and optionally add a stepped lower corbel cap (`BoxGeometry(0.11, 0.06, 0.095).translate(x, y - 0.82, 0.0475)`) or forged-iron mounting straps matching `shopAwning`.

---

## Defect 2 — Oversized Radial Bloom/Glow Halo Around the Hanging Oil Lamp (`10:00` Daylight)

### Exact Source Locations
- **Halo mesh creation (unconditional on all 8 enterable buildings):** [`src/streaming/interior_streamer.js#L5029-L5038`](../../src/streaming/interior_streamer.js#L5029-L5038) — specifically lines **5034–5037**:
  ```js
  const {boss,eye,bowl,chains,flames,spouts,y,z}=hangingLamp(doorH,hd);
  bronzeGeos.push(boss,eye,bowl,...chains,...spouts);
  lampGeos.push(...flames);
  const lGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.56), mats.oilLampPool);
  lGlow.position.set(0,y+.08,z+.02);
  lGlow.castShadow = false; lGlow.userData.castShadow = false;
  g.add(lGlow);
  ```
- **Hanging lamp geometry:** [`src/streaming/door-fittings.js#L242-L271`](../../src/streaming/door-fittings.js#L242-L271) (`y = doorH - 0.419 = 2.161`, `z = hd + 0.166`, bowl radius `0.152 m`, flames at `x = ±0.172, y + 0.088`).
- **Radial gradient texture:** [`src/streaming/interior_streamer.js#L3755-L3767`](../../src/streaming/interior_streamer.js#L3755-L3767) (`oilLampPoolTex`, `128×128` canvas radial gradient `r = 4..62 px`: `rgba(255,186,88,0.72)` -> `rgba(255,146,52,0.36)` -> `rgba(235,110,32,0.12)` -> `0.0`).
- **Additive unlit material:** [`src/streaming/interior_streamer.js#L3936`](../../src/streaming/interior_streamer.js#L3936) (wired to `mats.oilLampPool` at line **4309**):
  ```js
  oilLampPool: new THREE.MeshBasicNodeMaterial({
    map: oilLampPoolTex, transparent: true, opacity: 0.34,
    depthWrite: false, blending: THREE.AdditiveBlending,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    side: THREE.DoubleSide,
  }),
  ```
- **Precinct batching & shared-material hazard:**
  - `mergeStaticShellsIntoPrecinct()` ([`src/streaming/interior_streamer.js#L7145-L7150`](../../src/streaming/interior_streamer.js#L7145-L7150)) only excludes `mats.lampFlame` and `mats.emberGlow`, so all 8 buildings' `lGlow` quads merge into one static precinct mesh using `mats.oilLampPool`.
  - **Important:** `mats.oilLampPool` is **shared** with the dark interior tavern (`06`) tabletop and wall bounce decals at [`src/streaming/interior_streamer.js#L6749`](../../src/streaming/interior_streamer.js#L6749) and [`#L6754`](../../src/streaming/interior_streamer.js#L6754). Mutating `mats.oilLampPool.opacity` globally would also dim the dark interior tavern!

### Root Cause
1. **Interior decal misused as an exterior daytime sprite:** `oilLampPool` was authored for dimly lit tavern tabletops (comment at line 3755) as a fixed-opacity (`0.34`) `AdditiveBlending` `MeshBasicNodeMaterial` with **zero modulation by `SKY_UNIFORMS.dayFactor`** (unlike interior daylight pools updated at `interior_streamer.js:7629, 7677`).
2. **Oversized quad placed in front of the bronze bowl:** `PlaneGeometry(0.56, 0.56)` (`56 cm` across — nearly 2× the `30.4 cm` bronze bowl diameter) is placed at `z + 0.02` (`hd + 0.186`), projecting to a **`164 × 181 px`** (`px [545..709, 42..223]`, center `[629, 135]`) soft additive orange fog disc directly over the bronze bowl, chains, and oak doors in bright `10:00` shade.
3. **Inconsistency with adjacent exterior lamps:** Neither the exterior wall sconce lamp (`interior_streamer.js:5016`) nor the porch coping lamp (`line 5141`) uses an `oilLampPool` quad — both render cleanly via sculpted `mats.lampFlame` (`line 4407-4412`) alone.

### Cleanest Minimal Fix
- **Option A (cleanest, 4-line deletion at `src/streaming/interior_streamer.js:5034-5037`):** Remove `lGlow` from the exterior vestibule hanging lamp so it matches the wall sconce lamp (`line 5016`) and porch lamp (`line 5141`), leaving `mats.oilLampPool` untouched for the dark tavern interior (`lines 6749, 6754`).
- **Option B (dusk/night halo only, daylight = `0`):** Create a dedicated material `vestibuleLampGlow` (cloning `oilLampPoolTex` with `opacity: 0.0`), shrink the quad to `PlaneGeometry(0.24, 0.24)` positioned behind the bowl axis at `(0, y + 0.09, z - 0.01)` so it never washes across the bronze bowl face, and modulate `this.mats.vestibuleLampGlow.opacity = 0.24 * Math.pow(1 - SKY_UNIFORMS.dayFactor.value, 2)` inside `InteriorStreamer.update()` (`interior_streamer.js:7629`). At `10:00` daylight (`dayFactor ≈ 1.0`), opacity is `0.00`; at dusk/night, a tight warm glow appears naturally against the dark oak doors.

---

## Defect 3 — Verified Interior *Oikia* Courtyard Camera Inside `house-of-nikias`

### Building Footprint & Open Sky Lightwell Bounds
From [`src/streaming/hero-buildings.js#L5-L12`](../../src/streaming/hero-buildings.js#L5-L12), [`src/streaming/workshop-layout.js#L81,L162-L221`](../../src/streaming/workshop-layout.js#L81), and [`src/streaming/interior_streamer.js#L4844-L4895`](../../src/streaming/interior_streamer.js#L4844-L4895):
- **Origin & rotation:** `x = 232.0, z = 42.5, rotY = -1.42` (`w = 11.4 m, d = 10.6 m, h = 4.5 m`, `hw = 5.7, hd = 5.3`).
- **Real terrain elevation (`prepareWorld()`):** `floorY = 96.136 m` (`hDoor = 95.415 m`, `doorDrop = 0.721 m`).
- **Inner wall clear envelope:** `lx ∈ [-5.28, +5.28]`, `lz ∈ [-4.88, +4.88]` (front door at `lz = +5.30`, open door leaves sweep inward to `lz ≥ +4.285` at `|lx| ≈ 0.90`).
- **Open sky *pastas* / lightwell:** `|lx| < 2.565 m`, `lz ∈ [-2.226, +5.002 m]` (4 fluted Doric columns at `(±2.565, ±2.226)`, `r = 0.22 m`; 4 diagonal cedar shade beams overhead at `y = 4.30 m`).
- **Key courtyard & *andron* fixtures (local `(lx, lz)`):**
  - Fluted poros wellhead (`puteal`): `(-1.73, +0.80)`, `r = 0.464`
  - Marble altar of Zeus Herkeios: `(+1.80, +0.44)`, `0.74 × 0.74`
  - Potted courtyard olive tree: `(-3.45, -0.45)`, `r = 0.22`
  - Raised *andron* pebble-mosaic platform (`rise = +0.16 m`): `lz ∈ [-5.25, -1.70]`
  - Symposium table `(-0.06, -2.80)`, central *kline* `(+0.04, -3.96)`, warp-weighted loom *histos* `(-2.62, -4.58)`, rear wall tapestry `(+0.06, -4.72)`
  - Entrance amphora `(-0.92, +3.45)` and entrance fruit basket `(+0.89, +3.29)`

### Headless `prepareWorld()` + `world.resolveCapsule()` Verification (`r = 0.42 m, h = 1.78 m`)

Every candidate below was probed against the full city + interior `CollisionWorld` (`prepareWorld()` from `tools/city-geometry.mjs`) at exact `feetY = floorY + interiorRise(spec, lx, lz, doorway.width)`, plus an 8-point `25 cm` radial safety halo, and projected at runtime `baseFov = 56°` (`1440×810`):

| Candidate | World `(x, z)` | `feetY` | `yaw` | `pitch` | Local `(lx, lz)` | Capsule Drift | `25 cm` Halo Drift | Landmarks In Frame (`1440×810`, `fov=56°`) |
| --- | --- | ---: | ---: | ---: | --- | ---: | ---: | --- |
| **Recommended Hero (`SE-Diagonal`)** | **`228.547, 45.402`** | `96.156` | **`-1.04`** | **`0.06`** | `(+2.35, +3.85)` | **`0.00000 m`** | **`0.0000 m`** | **12/12:** wellhead, altar of Zeus Herkeios, potted olive, 3 fluted Doric columns (incl. foreground-right framing column), *andron* mosaic/table/*kline*/loom/tapestry, architrave **+ open sky lightwell (`655, 24`)** |
| **Alternate Axial (`Center-Vestibule`)** | **`228.095, 43.093`** | `96.156` | **`-1.42`** | **`0.06`** | `(0.00, +3.95)` | **`0.00000 m`** | **`0.0000 m`** | **10/12:** symmetric view framing wellhead (`291, 749`), altar (`1118, 668`), olive (`119, 503`), rear Doric columns, *andron* table/*kline*/loom/tapestry & architrave (`720, 142`); clear of open door leaves (`lz ≥ 4.285`) and entrance vessels |
| Official `roomCamera('inside')` (`tools/city-scenes.mjs:104-114`) | `229.825, 42.830` | `96.276` | `-1.42` | `-0.11` | `(0.00, +2.20)` | `0.00000 m` | `0.0000 m` | **6/12:** tighter *andron* focus (rear columns, table, *kline*, loom, tapestry) — crops out wellhead, altar, olive tree, and open sky lightwell |

### Exact Live Chrome Capture Invocation (for Round 4 Chrome Slot)
Because `InteriorStreamer` hides/lazily streams interior furnishings until opened (`src/streaming/interior_streamer.js:7496-7506`, `src/athens_main.js:737-750`), call `__openInterior('house-of-nikias')` and await GLBs before teleporting inside:

```js
window.__setHudVisible?.(false);
window.__setHour?.(10.0); // or 15.25 for warm afternoon shafts across the court
window.__openInterior?.('house-of-nikias');
await window.__INTERIORS?.waitForAssets?.();
window.__WALKER?.setThirdPerson?.(false);
window.__enterWalk(228.547, 45.402, -1.04, 0.06); // Recommended SE-Diagonal interior court/pastas/lightwell shot
```
