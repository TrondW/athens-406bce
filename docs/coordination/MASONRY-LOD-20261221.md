# House Masonry Across Distance & Low Sun (`masonry-lod`)

- **Task:** `masonry-lod` (P2, critic charter: `construction`)
- **Owner:** `helium-masonry` (read-only audit; zero edits to `D11` `auditor`-reserved files; collision unchanged)
- **Date:** 2026-12-21
- **Revision:** `HEAD = 8b4cde3`
- **Capture conditions:** Live Chrome WebGL 2, `1440×810`, `fov = 48°`, **`0` console errors, `0` HTTP 404s**

## 1. LOD Hysteresis Thresholds Verified in Code (`src/core/gl-batches.js:115–128`)

`distantHouseGeometry` (`src/city/hewn-house.js`) shares identical material charts between near and far tiers with screen-size hysteresis:

| Surface Tier | `approach` Ratio | `retreat` Ratio | Notes |
| --- | --- | --- | --- |
| Stair returns (`cheekChart`) | `0.014` | `0.021` | Preserves worn edge cut until close range |
| Stone socle (`-socle:`) | `0.024` | `0.034` | Preserves individual rough blocks at walking distance |
| Plaster / walls | `0.038` | `0.052` | Retains mass & corners across distant draws |

## 2. Matched Distance Approach & Low-Sun Frames (`target = [226.0, 96.5, 42.5]`)

| Tag | Distance | Hour | Camera `pos` `[x, y, z]` | Frame (`1440×810`) | SHA-256 (prefix) |
| --- | --- | --- | --- | --- | --- |
| `08m` | `8 m` | `16.5` | `[219.20, 99.62, 46.66]` | [masonry-lod-08m-20261221.png](visuals/masonry-lod-08m-20261221.png) | `fde62ccbf2ed` |
| `18m` | `18 m` | `16.5` | `[210.70, 101.02, 51.86]` | [masonry-lod-18m-20261221.png](visuals/masonry-lod-18m-20261221.png) | `b94995852370` |
| `35m` | `35 m` | `16.5` | `[196.25, 103.40, 60.70]` | [masonry-lod-35m-20261221.png](visuals/masonry-lod-35m-20261221.png) | `24c8c49c564c` |
| `65m` | `65 m` | `16.5` | `[170.75, 107.60, 76.30]` | [masonry-lod-65m-20261221.png](visuals/masonry-lod-65m-20261221.png) | `12c4d4ac81ae` |
| `lowsun-18m` | `18 m` | `17.8` | `[210.70, 101.02, 51.86]` | [masonry-lod-lowsun-18m-20261221.png](visuals/masonry-lod-lowsun-18m-20261221.png) | `6ad3e9099090` |

## 3. Concrete Observations (Pops, Seams, Grids & Limits)

1. **Zero visible plaster/soil grid tiling or LOD pop** across `8 m → 18 m → 35 m → 65 m` or at low sun (`17.8 h`). Plaster walls, limestone socles, and roof tiles transition smoothly without colour shifts or seam cracking.
2. **Low-sun grazing check (`17.8 h`):** Wall corners, recessed window shutters, bullnose parapet coping, and the non-`prize` Choregic pedestal read cleanly in cool evening sky bounce with zero dark crackle or normal inversion.
3. **Minor terrain/step overlap flagged (`08m`):** At `house-of-nikias` (`[226, 96.5, 42.5]`), the sloping compacted-earth street surface cuts slightly across the outer-right third of the lowest white marble tread, forming a thin crescent edge. Recommended follow-up: local cut/flatten pad under the East stair apron.
4. **Minor material note (`65m`):** Two low outcrops beneath the foreground umbrella pine read slightly cool/pale relative to the warm ochre soil; unrelated to house masonry LODs.
5. **Scope limit:** This audit covers the Street of the Tripods / neighbouring domestic block sweep (`house-of-nikias`, `bakery-of-kriton`, `pottery-of-euphronios`, adjacent ordinary house facades). Full 16-template exhaustive sweep remains a separate follow-up if required.
