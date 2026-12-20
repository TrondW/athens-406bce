# Fix Loop & Orchestration Upgrade Report (`D09`)

19 December 2026 UTC · coordinator `helium` (with read-only diagnosis by `helium-gl-debug` and independent review pending from `helium-visual-critic`). **Evidence and minimal fixes only — no board task claims modified, no self-approval.**

## Summary of Round 1 fixes (worst 3 defects)

| Defect | Task | Root cause | Fix | Verification |
| --- | --- | --- | --- | --- |
| Submerged armorer stall, sacks & drying rack in wet Eridanos (`west-gates`) | `west-gates` | `market-pitches.js:33` (`-724, -754`, `1.16 m` from centerline), `athens_living_props.js:3573` (`-720, -751`, `0.39 m`), `:3597` (`-727.5, -757`, `3.00 m`) sat inside the wet `±3.4 m` Eridanos channel; headless capsule checks missed them because props had no blocking collision. | Relocated cluster outside `THEMISTOCLEAN_WALL_RING` onto open Sacred Way ground: stall `(-757.0, -729.0)`, sacks `(-752.4, -724.6)`, rack `(-762.6, -731.7)` (`rotY/ry: -0.41`). First candidate `(-716, -735.5)` was caught visually against `gate-court:sacred`; Round 1b cleared the crate/FL-post interpenetration caught by `helium-visual-critic` (`3.09 m` clear of FL post, `3.05 m` from `Guy 1` stake, `3.05 m` from `Guy 3` stake). | **34/34** market/Kerameikos/chamber tests pass. Chrome `?last=2` (`maxMs = 83.3 ms`, `59.65 FPS`, **0 errors/warnings/HTTP errors**); channel visually clear; `1440×810` Round 1b view (`helium-westgates-cluster-fixed-20261218.png`) shows clean 3D separation. |
| Frame-0 WebGL 2 `GL_INVALID_OPERATION` × 111 draws & `/favicon.ico` 404 (`circuit`) | `circuit` | `?survey=1` spawns `56.88 m` from Eridanos, triggering `gl-water.js:308` planar reflection before `sun.shadow.map` exists; Three.js r185 `setValueT1Array` omits `emptyShadowTexture.compareFunction` (`null` vs `sampler2DShadow`). `tools/west-gates.html` also lacked an inline SVG `<link rel="icon">`. | Guarded `src/core/gl-water.js` before `capture()` to skip frame 0 while `sun?.castShadow && renderer.shadowMap.enabled && !sun.shadow.map`. Copied inline SVG favicon from `index.html:6` to `tools/west-gates.html`. | Chrome `?survey`: **0 `GL_INVALID_OPERATION` warnings** (was `> 100`), **0 console/HTTP 404 errors** (was `1`), `bootMs = 11.6 s` (was `26.3 s`), **`maxMs = 16.8 ms` (60.00 FPS)**, 5/5 circuits complete. |
| `THREE.AttributeNode: Vertex attribute "aux" not found` (`athena`) | `athena` | `src/materials/parthenon.js:94` called `attribute('aux','vec4')` unconditionally, unlike line 87 guarding `color`. | Guarded with `mesh.geometry.hasAttribute('aux')?attribute('aux','vec4'):vec4(0)`. | `test/chamber-light.test.mjs` passes with **0 warnings**. |

## Orchestration & guideline upgrades (`D09`)

1. **`AGENTS.md` (Rule 8):** Added concise tool-use visual-loop mandate (diagnose root causes before editing, disjoint swarm write sets, matched before/after live Chrome 1:1 inspection, fix worst 3 per round, early frame budgets, SHA-256 drift alerts).
2. **`docs/coordination/DECISIONS.md` (`D09`):** Recorded the 6-point Visual-First Tool-Use Loop and Swarm Orchestration contract (world bible/reference discipline, 6-view render→inspect→fix-worst-3 loop, runtime-first read-only diagnosis, disjoint parallel ownership with one Chrome slot, SHA-256 drift disclosure, exposed inspection harness & `D03` perf gate).
3. **`docs/coordination/README.md`:** Updated decision index to `D01–D09` and added the 6-step **Orchestration checklist (parallel swarms & visual loops)** including explicit warning to check `THEMISTOCLEAN_WALL_RING` + positional `world.resolveCapsule(x, z, feetY, radius, height)` + live Chrome visual clearance before relocating props.

## Changed file SHA-256 fingerprints (first 12 chars)

| File | SHA-256 (12) | Downstream tasks to notify |
| --- | --- | --- |
| `src/core/gl-water.js` | `051d91bc363f` | `water-port`, `roads-survey`, rendering reviews |
| `src/materials/parthenon.js` | `0b9def627462` | `athena` (H07 findings remain open) |
| `src/city/market-pitches.js` | `d16a843aff34` | `east`, `agora-*` market tests |
| `src/city/athens_living_props.js` | `615e9fe753c4` | `east`, `flora`, prop reviews (Round 1b rack/sacks clearance) |
| `tools/west-gates.html` | `0693adc58ac0` | `roads-survey`, `east` |
| `AGENTS.md` | `11ecbdbbbb60` | all agents |
| `docs/coordination/DECISIONS.md` | `9c8961440f73` | coordination / stewardship |
| `docs/coordination/README.md` | `37b39229ce84` | coordination / stewardship |

## Matched visual evidence

- `west-gates` before/after: [before](visuals/helium-westgates-last2-20261218.png) · [after](visuals/helium-westgates-last2-after-20261218.png)
- Relocated stall street-level views: [Round 1a](visuals/helium-westgates-stall-relocated-20261218.png) · [Round 1b clearance fix (1440×810)](visuals/helium-westgates-cluster-fixed-20261218.png)
- `circuit` before/after: [before](visuals/helium-circuit-survey-20261218.png) · [after](visuals/helium-circuit-survey-after-20261218.png)
- Structured telemetry: [helium-fixloop-after-chrome.json](evidence/helium-fixloop-after-chrome.json) · Scripts: [helium-fixloop-after-chrome.mjs](evidence/helium-fixloop-after-chrome.mjs), [helium-stall-verify.mjs](evidence/helium-stall-verify.mjs)

## Remaining open items (explicitly NOT closed here)

1. **Eastern `upperEridanos` uphill ramp (`x = 545..650`, +17.3 m / >20% grade):** Root cause isolated in `src/city/athens_master_plan.js:411` + `src/world/eridanos-bed.js:75-76` + `src/city/survey-fortifications.js:637,648-650`. Left untouched because rerouting a historical river polyline requires terrain/history owner review (`D05`).
2. **Pre-existing `keram (-692, -772)` wall collider:** Noted during scanning (`world.resolveCapsule` hits `wall:themistoclean`). Not in scope of this fix loop; flagged for `east`.
3. **Tree trunk / awning edge & guy-rope / sack spacing** on relocated Cluster A (`-757, -729`): Disclosed for independent 1:1 inspection by `helium-visual-critic`.
4. **`__ATHENS` inspection ergonomics:** No `getHour()` or floating-origin-safe `setCamera()` helper currently exposed; `window.__WALKER.enterAt(wx, wz, yaw, pitch)` is the reliable street-level entry method.
5. **Unre-run modes:** `?survey&hour=8` and `?inhabited&last=2` were not re-captured after these edits; only `?survey` and `?last=2` + street-level stall view were re-captured.
6. **Athena H07 findings:** `history.findings[]` supplement sync remains open under `athena`.
