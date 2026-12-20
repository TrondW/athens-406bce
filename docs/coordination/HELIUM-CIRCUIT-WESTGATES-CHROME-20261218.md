# Live Chrome Field Verification: `circuit` and `west-gates`

19 December 2026 UTC · `helium-field` (exclusive Chrome slot under coordinator `helium`) · **Evidence only — no claim changes, no source edits, no self-approval.**

Companion structured telemetry: [helium-field-chrome.json](evidence/helium-field-chrome.json) · Script: [helium-field-chrome.mjs](evidence/helium-field-chrome.mjs)

## Environment and revision

- **Commit (`HEAD`):** `63e5d223b9a88793bef6533e6e7d8aeba3b118cd` (shared dirty tree preserved; zero `src/`, `data/`, `pipeline/`, or `tools/` edits made by `helium-field`).
- **Browser:** `Chrome/159.0.8154.110` (`headless: 'new'`, ANGLE Metal WebGL 2).
- **WebGL backend:** `WebGL 2.0 (OpenGL ES 3.0 Chromium)` · `unmaskedVendor`: `Google Inc. (Apple)` · `unmaskedRenderer`: `ANGLE (Apple, ANGLE Metal Renderer: Apple M4 Max, Unspecified Version)`.
- **Viewport:** Outer Chrome `1440 × 810` (`deviceScaleFactor: 1`). Inside `tools/west-gates.html`, the game `<iframe>` canvas ran at `960 × 540` with `pixelRatio: 1`.
- **N-map test viewports:** `1440 × 810` (inner map canvas `760 × 570` CSS px) and `333 × 640` (inner map canvas `299.69 × 224.77` CSS px).

| File | SHA-256 (first 12) |
| --- | --- |
| `tools/west-gates.html` | `3fc0c34bb8d6` |
| `tools/west-gates-route.js` | `56eab4bbc18c` |
| `tools/survey-gates-route.js` | `5ae52e0faee9` |
| `src/ui/athens_map_overlay.js` | `6818d02d95b4` |
| `src/city/athens_roads.js` | `40863a5e57ac` |
| `src/city/survey-fortifications.js` | `bae1b804da8d` |
| `src/core/walker_controller.js` | `0acd3ae9ed21` |
| `src/core/collision_world.js` | `7e3b3fe55bdb` |
| `src/city/kerameikos-z.js` | `b8460f5cab99` |
| `src/city/athens_master_plan.js` | `1f6f32320b78` |
| `src/geo/fortification-survey.js` | `55e572b242d6` |
| `src/world/eridanos-bed.js` | `d1fbcb444d3d` |

## 1. `circuit` (owner: `roads-survey`) — `tools/west-gates.html?survey` & `?survey&hour=8`

![Geographic study ?survey completed in live Chrome](visuals/helium-circuit-survey-20261218.png)

Both runs used `people=false`, `animals=false`, `houseCount=0`, `citizenCount=0`.

| Run | URL | Boot | Total | Avg / p50 / p95 / Max rAF | Console errors | `GL_INVALID_OPERATION` warns |
| --- | --- | ---: | ---: | --- | ---: | --- |
| Default | `tools/west-gates.html?survey` | 26.3 s | 110.8 s | 16.66 / 16.7 / 16.7 / 16.8 ms (60.02 FPS, 4000 samples) | 1 (`404 Not Found`; URL not logged by script — `favicon.ico` also returns 404 on this server) | >100 logged (`Mismatch between texture format and sampler type`) |
| Morning | `tools/west-gates.html?survey&hour=8` | 11.6 s | 96.6 s | 16.66 / 16.7 / 16.7 / 16.8 ms (60.01 FPS, 4000 samples) | 0 | >100 logged (`Mismatch between texture format and sampler type`) |

> **Caveat on `hour=8`:** `iframeSearch` confirmed `?review=city-west&renderer=webgl&people=0&animals=0&survey=1&hour=8`, and `west-gates.html` passed `hour=8`, but `__ATHENS` did not expose a `getHour()`/`.hour` getter for the probe to read back the runtime sun hour directly.

All five short circuits finished cleanly in **both** default and morning runs (identical table rows):

| Route | Walked | Airborne frames | Bank margin | Contacts | Return |
| --- | ---: | ---: | ---: | --- | --- |
| Thriasian − | 69.1 m | 0 | 47.48 m | None | Complete |
| Thriasian + | 69.1 m | 0 | 51.50 m | None | Complete |
| Sacred Way | 58.0 m | 0 | 8.92 m | None | Complete |
| Western outlet | 54.1 m | 0 | −3.40 m | None | Complete |
| Eastern inlet | 36.0 m | 0 | −3.40 m | None | Complete |

Final walker position (default / morning): `(529.192, -676.397)` / `(529.193, -676.398)`, `feetY=92.545`, `grounded=true`, `lastHitTag=null`.

### N-map real Chrome pointer checks (`?review=city-west&renderer=webgl&people=0&animals=0&survey=1`)

Booted in 12.1 s (also emitted the `GL_INVALID_OPERATION` sampler-format warnings in `?survey=1` mode, 0 console errors). Map opened with real `n` keypress and clicked with `page.mouse.click(...)` at rounded CSS client coordinates:

| Viewport / Inner canvas | Gate ID | Clicked px | Target X, Z (m) | Arrival X, Z (m) | Error (m) | Modal closed |
| --- | --- | --- | --- | --- | ---: | --- |
| Desktop `1440×810` (`760×570`) | `acharnian` | (869, 202) | 175.7329, −1054.4614 | 175.7329, −1054.4614 | 0.0000 | Yes |
| Desktop `1440×810` (`760×570`) | `koile` | (463, 639) | −1185.9150, 412.7578 | −1185.9150, 412.7578 | 0.0000 | Yes |
| Desktop `1440×810` (`760×570`) | `eriai` | (659, 262) | −527.1987, −854.6687 | −527.1987, −854.6687 | 0.0001 | Yes |
| Desktop `1440×810` (`760×570`) | `itonian` | (940, 645) | 415.6083, 432.8842 | 415.6083, 432.8842 | 0.0001 | Yes |
| Small `333×640` (`299.69×224.77`) | `eriai` | (144, 320) | −527.1987, −854.6687 | −527.1987, −854.6687 | 0.0001 | Yes |
| Small `333×640` (`299.69×224.77`) | `itonian` | (254, 471) | 415.6083, 432.8842 | 415.6083, 432.8842 | 0.0001 | Yes |
| Small `333×640` (`299.69×224.77`) | `koile` | (66, 469) | −1185.9150, 412.7578 | −1185.9150, 412.7578 | 0.0000 | Yes |
| Small `333×640` (`299.69×224.77`) | `acharnian` | (226, 297) | 175.7329, −1054.4614 | 175.7329, −1054.4614 | 0.0000 | Yes |

### Visual and console observations (`circuit`)

- Screenshot [helium-circuit-survey-20261218.png](visuals/helium-circuit-survey-20261218.png) shows the final frame of the **Eastern inlet** channel probe (open bed, not a street or ford) looking straight up a water-filled channel climbing a grassy slope.
- All three `?survey=1` runs repeatedly emitted `GL_INVALID_OPERATION: glDrawElements[Instanced]: Mismatch between texture format and sampler type (signed/unsigned/float/shadow).` (capped at 200 entries in the JSON log). Neither non-survey run emitted this warning.

## 2. `west-gates` (owner: `east`) — `tools/west-gates.html?last=2` & `?inhabited&last=2`

![Architecture ?last=2 completed in live Chrome](visuals/helium-westgates-last2-20261218.png)

Runs kept separate per [GATE-BANK-RECHECK.md](GATE-BANK-RECHECK.md):

| Run | URL | Population | Boot | Total | Avg / p50 / p95 / Max rAF | Console errors | Page errors |
| --- | --- | --- | ---: | ---: | --- | ---: | ---: |
| Architecture | `tools/west-gates.html?last=2` | `people=false`, `animals=false`, `houseCount=5045`, `citizenCount=0` | 46.8 s | 75.6 s | 17.36 / 16.7 / 16.8 / **700.0 ms** (57.59 FPS, 1651 samples) | 0 | 0 |
| Inhabited | `tools/west-gates.html?inhabited&last=2` | `people=true`, `animals=true`, `houseCount=5045`, `citizenCount=2497` | 34.3 s | 63.1 s | 17.63 / 16.7 / 16.8 / **533.3 ms** (56.72 FPS, 1629 samples) | 0 | 0 |

### Route results

| Mode | Route | Walked | Airborne frames | Bank margin | Contacts | Return |
| --- | --- | ---: | ---: | ---: | --- | --- |
| Architecture (`?last=2`) | Z2 court | 55.2 m | 0 | 15.37 m | None | Complete |
| Architecture (`?last=2`) | Channel probe | 40.1 m | 0 | −3.40 m | None | Complete |
| Inhabited (`?inhabited&last=2`) | Z2 court | 55.1 m | 0 | 15.37 m | None | Complete |
| Inhabited (`?inhabited&last=2`) | Channel probe | 40.1 m | 0 | −3.40 m | None | Complete |

Final walker position (Architecture / Inhabited): `(-719.929, -751.459)` (`feetY=45.964`, `grounded=true`) / `(-719.913, -751.445)` (`feetY=45.965`, `grounded=true`). Zero console errors, zero WebGL sampler warnings, zero failed requests on both runs.

### **Visual field defect caught in Chrome (`west-gates`)**

- In [helium-westgates-last2-20261218.png](visuals/helium-westgates-last2-20261218.png), at the end of the **Channel probe** near `(-719.93, -751.46)`, a **canopy stall matching the bronze-smith/armorer prop kit** (3 round hoplite shields on a rack with spears, wooden awning/posts, stone forge/table with glowing pink embers, ceramic vessels on wooden boards, and a tray) sits **partially submerged across the wet Eridanos channel** (source match: `src/city/athens_living_props.js:753`, type 3 workshop — not modified here).
- The `Channel probe` table row reported `Contacts: None` because the prop lacks blocking collision or is offset along the submerged bed path. The automated return alone would have missed this visual defect.
- No separate PNG was saved for `?inhabited&last=2` (only the two assigned visual filenames were written); its full telemetry is in `helium-field-chrome.json`.

## What remains open

1. **`circuit` (`roads-survey` → `bank-critic`):** Submit this live Chrome evidence and review:
   - The `GL_INVALID_OPERATION: Mismatch between texture format and sampler type` WebGL warnings unique to `?survey=1` mode (needs diagnosis in renderer/material setup).
   - The 404 resource error on the first load (`favicon.ico` returns 404 on the local server; script did not record the failed response URL).
   - Full on-foot human visual inspection of all five study legs (not just the final Eastern inlet frame) and an inhabited vs. study separation check.
   - Note that the Eastern inlet channel probe climbs water uphill in the study terrain view; keep channel probes distinct from streets/fords.
2. **`west-gates` (`east` → `bank-critic`):**
   - **Action needed:** Investigate and relocate/remove the smith/armorer workshop stall (`src/city/athens_living_props.js` type 3 kit) encroaching into the wet Eridanos channel near `(-719.93, -751.46)`, then re-verify visually in live Chrome.
   - Retain separate six-cart and empty-controller evidence per `GATE-BANK-RECHECK.md`.
   - Note the single 533 ms (Inhabited) / 700 ms (Architecture) max rAF hitch during the two-route walk.
   - Flood line, canalization dating, and Z2 plan uncertainties remain open as recorded in `GATE-BANK-RECHECK.md`.
   - No live screenshot was captured of `?inhabited&last=2` or of the `Z2 court` leg itself; only the final `Channel probe` frame of `?last=2` was saved.
