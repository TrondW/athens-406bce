# Google Colab GPU Playbook — Athens 406 BCE

Operational guide for running heavy offline bakes and look-dev jobs on Google Colab (Google AI Ultra / `Colab Pro+`) and bringing compact outputs back into the Three.js runtime.

---

## 1. Account & Measured Runtime Profile

Measured on **2026-12-19** (the owner's account, Google AI Ultra / `Colab Pro+` UI):

- **Starting CCU balance:** `4,476.59` compute units (`4,476.13` after full setup + `3,072 spp` bake + download = **`0.46 CCU` total**).
- **Available accelerators:** `CPU`, `H100 GPU`, `G4 GPU`, `A100 GPU`, `L4 GPU`, `T4 GPU`, `v6e-1 TPU`, `v5e-1 TPU` (High-RAM enabled).
- **Recommended default (`L4 GPU`):**
  - GPU: `NVIDIA L4` (`23,034 MiB` / `~22.5 GB` VRAM, Driver `580.82.07`, CUDA `13.0`)
  - CPU / RAM / Disk: `12` cores (`nproc`), `53.0 GB` RAM, `235.7 GB` disk
  - Burn rate: **`~2.73 CCU/hr`** (~`0.046 CCU/min`)
- Switch to `A100` or `H100` only for **GPU-accelerated** jobs (Blender Cycles/OptiX, CUDA ray tracing, texture synthesis). For CPU-only `out/baker` runs, `L4` (12 cores) is already very fast and inexpensive.

---

## 2. Priority Order (by Visual Impact)

1. **Dense Nested District Irradiance Fields (`1.5 m` probes, `768–3,072 spp`, 5–6 bounces)**
   - [gl-irradiance.js](../src/core/gl-irradiance.js) currently has dense nested grids only for `summit` (`1.55 m`) and `tripods` (`1.5 m`); other districts fall back to `city.bin` (`22.02 × 22.00 m` spacing).
   - Highest-value additions: **Theatre of Dionysus** (proven below), **Piraeus Emporion**, **Kerameikos / Dipylon**, and multi-hour solar sets (`09:00`, `12:00`, `15:15`, `16:30`).
2. **Blender Cycles (OptiX) Ground-Truth Reference Stills**
   - Path-traced stills matching `tools/city-review.html` cameras so critics can compare WebGL 2 marble/ochre/sky exposure against physically accurate references.
3. **Hero Contact, AO & Light-Transfer Re-bakes**
   - `pipeline/bake_citizen_light.py`, `pipeline/parthenon-cast.py`, `pipeline/naos-panoramas.py`, `pipeline/house-light.py` at `4–8×` higher sample counts.
4. **Offline PBR Textures & KTX2 Compression**
   - High-variation stone/terracotta/plaster maps packed into mipmapped Basis/KTX2 to reduce WebGL 2 upload hitches.

**Do NOT use Colab for:** live `city-review.html` / `west-gates.html` WebGL 2 frame-pacing benchmarks (`16.8 ms` targets must be measured in real local Chrome on target hardware).

---

## 3. End-to-End Workflow (Verified)

### A. Prepare a Branch (Keep `main` Clean)
- Push your runnable code branch (e.g., `checkpoint/2026-12-19`) and include the notebook (`tools/colab/*.ipynb`).
- **Gotcha — `.gitignore`d terrain files:** `external_assets/terrain/` (`athens_terrain_meta.json` `1 KB`, `athens_core_2400m.bin` `4.0 MB`, `athens_macro_30km.bin` `4.0 MB`) is `.gitignore`d on `main`.
  - For fast Colab runs, force-add those 3 files (`8.0 MB` total) **only** onto your dedicated Colab/checkpoint branch:
    ```bash
    git add -f -- external_assets/terrain/athens_terrain_meta.json \
                  external_assets/terrain/athens_core_2400m.bin \
                  external_assets/terrain/athens_macro_30km.bin
    ```
  - Or store them once in Google Drive and copy them in Cell 2 (`USE_DRIVE = True`).

### B. Open in Colab Directly from GitHub
- Do **not** rely on browser file-upload tools for `.ipynb` files (they may hit workspace-path restrictions). Open directly via GitHub URL:
  ```text
  https://colab.research.google.com/github/<owner>/<repo>/blob/<branch>/<path/to/notebook.ipynb>
  ```
- **First-run consent gate:** First visit shows a **Review Terms of Service** modal (`Agree` / `Decline`). The human owner must click **Agree** directly in Chrome.

### C. Clone, Update & Build
- Shallow clone (`git clone --depth 1 --branch <branch>`) finishes quickly (`~50 s` including Node 22, `g++`, `npm ci --ignore-scripts`, `out/baker` compile, and `test_baker.py`).
- **Gotcha — updating after a new push to a shallow clone:**
  ```python
  !git fetch --depth 1 origin checkpoint/2026-12-19 && git checkout FETCH_HEAD -- external_assets/terrain/
  ```
- **Gotcha — headless Node DOM dependency:** Some monument builders (e.g., `buildArchaicDionysus`, `buildOdeionOfPericles`) expect `document`. Standalone Node exporters should reuse `pipeline/bake-irradiance.mjs`'s headless helpers or provide a minimal DOM stub when full surrounding-building occlusion is needed.

### D. Download Outputs Safely
- **Quick single-job runs (`USE_DRIVE = False`):** Avoids an extra Google Drive OAuth popup, but VM files vanish on disconnect. Download each file in its **own separate code cell** (Chrome can silently throttle or prompt when multiple downloads fire together):
  ```python
  from google.colab import files
  files.download('/content/athens/out/colab/theatre-light.ato')
  ```
  ```python
  from google.colab import files
  files.download('/content/athens/out/colab/theatre-gi-pilot.json')
  ```
- **Long / multi-district background runs (`USE_DRIVE = True`):** Authorize Drive once and copy every finished `.ato` / `.bin` / `.json` / `.png` directly to `/content/drive/MyDrive/athens-406bce-bakes/`.
- Verify every downloaded file actually landed in `~/Downloads/`, check its magic header/SHA-256, and copy it into `out/colab/` (or `src/data/`).

### E. Shut Down Idle Runtimes
- Once downloads are verified locally (or copied to Drive), **disconnect the Colab runtime** to stop idle CCU burn (`~2.73 CCU/hr` on L4).

---

## 4. Measured Reference Benchmark — Theatre of Dionysus GI Pilot

- Scene: `156,980` tris, `2,800` floor texels, `26,163` probes (`1.50 × 1.52 × 1.65 m` spacing, **`14.7×` finer** than `city.bin`'s `22.02 × 22.00 m`).
- Exact deterministic input hash across local Mac and Colab VM: `617bc04970b4fc5b639172f0e00758a2887ae866007e736d32e813567704fde4`.
- Output sizes: `theatre-scene.ati` `9.1 MB`, `theatre-light.ato` `1.2 MB` (`1,289,520` bytes, `ATO1`), `theatre-gi-pilot.json` `329 KB`.

| Run | Host | `spp` / bounces | Time | Spatial grad (`city.bin`: `0.00377`) |
| --- | --- | --- | ---: | ---: |
| Local pilot | Mac (8 threads) | `128 / 5` | `1.17 s` | `0.02375` |
| Local match | Mac (8 threads) | `768 / 5` | `5.09 s` | `0.02040` |
| **Colab production** | **L4 VM (12 threads)** | **`3,072 / 6`** | **`46.53 s`** | **`0.01989` (`5.28×` sharper)** |

Comparison visual: [helium-theatre-gi-pilot-20261219.png](coordination/visuals/helium-theatre-gi-pilot-20261219.png).

---

## 5. Bring-Back Checklist

1. Convert `.ato` → compact Float16 `.bin` via `src/core/irradiance-data.js` (`encodeRegion`) and keep all shipped assets well under Cloudflare's **25 MiB** per-asset limit.
2. Verify determinism (`inputSHA256`), `ATO1` magic header, and payload byte length before committing to `src/data/`.
3. Re-verify visuals and **`60 FPS / ≤ 100 ms`** pacing in **live local Chrome** (`tools/city-review.html` at `1440×810` WebGL 2) with matched before/after renders reviewed by an independent critic.
