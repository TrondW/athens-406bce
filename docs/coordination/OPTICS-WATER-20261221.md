# Wet Surfaces & Reflective Water Audit (`optics-water`)

- **Task:** `optics-water` (P2, critic charter: `rendering`)
- **Owner:** `helium-masonry` (read-only audit; zero edits to `D11` `auditor`-reserved files)
- **Date:** 2026-12-21
- **Revision:** `HEAD = a85cd9b`
- **Capture conditions:** Live Chrome WebGL 2, `1440×810`, `fov = 48°`, `hour = 16.5`, exact `window.__heightAt(x, z)` elevations, **`0` console errors, `0` HTTP 404s**

> **Note:** Earlier `optics-water-*.png` frames fell below terrain because `window.__groundY` was undefined; the four immutable `v2` frames below use `window.__heightAt(x, z)` and supersede them.

## 1. Captured `v2` Frames

| Tag | Water Type / Weather | Camera `pos` `[x, y, z]` | Target `tgt` `[x, y, z]` | Unique `v2` Frame (`1440×810`) | SHA-256 (prefix) |
| --- | --- | --- | --- | --- | --- |
| `eridanos-bridge-v2` | Shallow urban channel (clear) | `[-426.0, 59.38, -550.0]` | `[-432.9, 57.21, -557.0]` | [optics-water-v2-eridanos-bridge-20261221.png](visuals/optics-water-v2-eridanos-bridge-20261221.png) | `5636fe143204` |
| `ilissos-dry-v2` | Shallow natural river (clear) | `[532.0, 67.39, 490.0]` | `[540.0, 64.09, 480.0]` | [optics-water-v2-ilissos-dry-20261221.png](visuals/optics-water-v2-ilissos-dry-20261221.png) | `b0134a03d6b7` |
| `ilissos-wet-v2` | Shallow natural river (`rain`) | `[532.0, 67.39, 490.0]` | `[540.0, 64.09, 480.0]` | [optics-water-v2-ilissos-wet-20261221.png](visuals/optics-water-v2-ilissos-wet-20261221.png) | `258e6db26284` |
| `aegean-deep-v2` | Deep open sea / harbour (clear) | `[-5800, 18.0, 4200]` | `[-6200, 0.5, 4500]` | [optics-water-v2-aegean-deep-20261221.png](visuals/optics-water-v2-aegean-deep-20261221.png) | `93357432270f` |

## 2. Concrete Findings & Defects Logged

1. **Passing optics:**
   - Planar/Fresnel reflections on the **Ilissos** cleanly reflect riparian trees, clouds, stepping stones, and city wall towers with physically plausible ripple breakup.
   - Deep **Aegean** open water shows smooth cloud reflection, horizon blending, and solar glint with no shoreline Z-fighting against the distant headland.
   - Shallow **Eridanos** channel renders clear depth over submerged mossy boulders and cobbles.
2. **Defect — submerged grass tufts in Eridanos foreground (`eridanos-bridge-v2`):** A few dry meadow grass stalks emerge inside the shallow water strip next to the submerged masonry coping.
3. **Defect — muted wet-surface darkening & specular under rain (`ilissos-wet-v2` vs `ilissos-dry-v2`):** Rain streaks, overcast sky reflection, and aerial mist update immediately, but foreground dry boulders, bank gravel, and wet soil darken very modestly and lack a stronger wet roughness/specular sheen.
4. **Minor note — shallow shoreline wet band (`ilissos-dry-v2`):** The foreground left curve transitions fairly crisply from water to pebble bed with minimal darkened damp-margin band.
5. **Minor bridge-edge note (`eridanos-bridge-v2`):** The dark timber footbridge deck meets its pale stone ramp coping cleanly in elevation, though the exposed plank end reads slightly cantilevered from this oblique angle.

## 3. Limits

- Fixed-camera stills at `16.5 h` (`clear` and `rain`). Continuous in-motion shoreline/refraction sweep and low-sun (`17.6 h`) coastal glint remain follow-up checks.
