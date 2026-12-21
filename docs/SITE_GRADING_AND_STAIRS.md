# Classical Athenian Site Grading, Foundations & Entrance Stairs

*Research synthesis and live codebase audit for the summer 406 BCE Athens reconstruction.*

## 1. Historical Construction Principles (5th Century BCE)

Excavations of the Athenian Agora, the **Industrial District** (R. S. Young, *Hesperia* 20, 1951), **Areopagus north slope**, and **Olynthos** (Robinson, North Hill) show consistent economic and structural logic:

1. **Cut-and-fill terracing beats tall free-standing basements:**
   - Cutting soft marl/soil and shallow bedrock uphill to form a level terrace deck (*euthynteria* / levelled floor plane) is far cheaper than importing tons of rubble masonry to raise an entire house above the highest corner of a sloped lot.
   - Standard Classical *oikiai* graded a **narrow working/drainage apron (~0.6–1.2 m)** around exterior walls (or stepped rooms across two terrace levels on steep hillsides like Melite and Koile), rather than elevating the whole footprint above the uphill margin.
2. **Stone socle & damp-proofing, not monumental podiums:**
   - Ordinary houses used a low rubble/poros stone **socle** (~0.45–0.80 m exposed on level ground, deeper only where retaining a hillside cut or downhill slope) to protect mudbrick walls from splashback and rising damp.
   - Formal stepped podiums (*krepidoma*) belong to temples, stoas, and civic sanctuaries — not everyday residential lots.
3. **Low doorway thresholds (0–2 steps on typical streets):**
   - Primary street doorways opened onto heavy stone threshold blocks (*oudos* / *limen*) set **0.15–0.35 m** above the street drainage grade — typically **0, 1, or 2 steps** up.
   - Four or five open steps projecting into a lane were rare and avoided where a cut pad or stepped interior room plan could keep the threshold near street level.
4. **Flanked stairs (*parotids* / cheek walls) when ≥3 steps are unavoidable:**
   - On steep rock slopes (Acropolis approach, Areopagus lanes, Tripods retaining terrace, monumental temple fronts), staircases of 3 or more risers were flanked by stepped or raked **cheek walls (*parotids*)**, curbs, or recessed side walls to retain earth fill, shed runoff, and prevent falls from exposed sides.

## 2. Codebase Audit Summary (Measured Against Live 406 BCE DEM)

| Area | Root Cause | Measured Impact |
|---|---|---|
| `src/city/athens_neighborhoods.js` (5,045 lots) | `yDoorWorld = Math.max(hC + 0.16, hMax + 0.08)` hoists entire house above highest footprint + apron sample; `basementSpots` extends `+0.9 m` outward into rising uphill ground (`7.6 m` battered skirt). | **3,926 / 5,045** lots on tall battered skirts; **2,139 / 3,926** have uphill terrain poking up to **0.877 m** above terrace deck; **2,023 / 5,045** have terrain rising above `wallBot` (up to **0.264 m**); **1,242** urban lots have downhill drop `> 2.0 m` (324 `> 3.0 m`). |
| `src/city/athens_neighborhoods.js` (suburban Pass 2, 139 lots) | No `terrain.dh` filter (slope-only check `> 0.16`). | Worst suburban drops reach **5.80–6.39 m** (`attica_suburb`). |
| `src/city/athens_neighborhoods.js` (Archetype 12, split-level) | Rear door (`doorLocalY = 2.62`) is included in `hMax`, which is then applied to front door (`doorLocalY = 0.72`). | Rear uphill door hoisted ~`1.98 m` above uphill grade. |
| `src/streaming/hero-buildings.js` (8 Tripods buildings) | `floorY = maxFootprintH + 0.36` over 9 footprint + apron points. | East-side houses get **3–6 front steps**; West-side retaining-slope houses expose **2.53–2.78 m** downhill skirts (already cheek-walled parallel stairs). |
| `src/city/areopagus-block.js` (4 excavated houses) | `floorY = edge + 0.57..0.78 m` even though `refineNorthTerrain` already cuts the interior ground; **open-sided** 3–5 step flights. | Excess rise + open stair edges protruding into narrow lane. |
| `src/city/access-doors.js` (inferred service doors) | `n = 4..6` steps, **open on both sides**. | Exposed drop-offs at side/rear service entrances. |
| `src/city/hill-sites.js` (Koile / Pnyx West) | `level = max(corners) + 0.14`, fixed `2.5 m` stair run, **open on both sides**. | 3–8+ open-sided steps on hillside houses. |
| `src/city/industrial-houses.js` (Houses C & D) | Fixed court datum (`dh = 4.99 m` on C, `3.43 m` on D), `terraceCut` capped at `0.84 m`, **open on both sides**. | Up to 25-step open flights; uphill rooms C3/C9 meet terrain. |
| `src/arch/council.js` (Tholos North Kitchen) | 12-step exterior stair (`2.04 m` wide), **open east side**. | Exposed 2.38 m drop on the square-facing flank. |

*Well-behaved existing references:* `src/city/agora-quarters.js` and `src/city/kerameikos-z.js` fit each door threshold directly to local street grade (**0–1 step**).

## 3. Phased Remediation Plan

### Wave 1 — Eliminate Open-Sided Multi-Step Stairs (Low Risk, High Safety/Realism Win)
Add stepped stone cheek walls (*parotids*) to every `≥ 3`-step open exterior staircase:
- `src/city/access-doors.js` (flanking stepped stone cheek walls on both sides for `n >= 3`)
- `src/city/areopagus-block.js` (flanking stepped cheek walls on both sides for `steps >= 3`)
- `src/city/hill-sites.js` (flanking stepped cheek walls on both sides for `step.n >= 3`)
- `src/arch/council.js` (`tholosKitchenStair`: stepped cheek wall along the exposed east side)

### Wave 2 — Lower Threshold Elevations Toward 0–2 Steps (Balanced Cut-and-Fill Datums)
- `src/city/athens_neighborhoods.js`: decouple Archetype 12 front `yDoorWorld` from uphill rear door; evaluate balanced door-anchored / mid-cut datums with uphill stone retaining socles so typical lots drop from 3–6+ steps to **0–2 steps**.
- `src/city/areopagus-block.js`: lower `floorY` from `edge + 0.57..0.78 m` toward `edge + 0.18..0.34 m` (since `refineNorthTerrain` already cuts the interior ground).
- `src/streaming/hero-buildings.js`: lower East-side Tripods houses (`house-of-nikias`, `pottery-of-euphronios`, `bakery-of-kriton`, `olive-press-house`, `choragos-house-south`) from `maxFootprintH + 0.36` so front stoops sit at **1–2 steps**.
- `src/city/industrial-houses.js`: add cheek walls on exposed flights (`n >= 3`) and review `terraceCut` bounds for C3/C9.

### Wave 3 — Local Terrain Pad Subdivision (Full Citywide Cut-and-Fill)
- Extend the proven local patch subdivision pattern from `refineNorthTerrain()` (`src/world/house-terraces.js:37-81`) to a general **per-lot pad registry** synced between the rendered terrain mesh and CPU `atticaGround()` sampler while keeping all original 512×512 core vertex IDs intact for tile caching and GI bakes.
- Add `terrain.dh` rejection/terracing filter to Pass 2 suburban plots (`attica_suburb`) in `src/city/athens_neighborhoods.js`.
- Re-evaluate `basementSpots` skirt width so it never protrudes `+0.9 m` uphill above the sampled pad edge.
