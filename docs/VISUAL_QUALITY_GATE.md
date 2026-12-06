# Athens 406 BCE — V6 Visual Quality Gate (Rich Color, Zero Checkerboards & Monumental Athens)

**Hard Owner Directive:**
> "why is everything so bland looking? why are there checkerboard patterns for textures so plainly visible. Why does it feel like we're still so very far off. I also think we have a lot of missing monuments that we could add to the city that we may not have factual evidence of, but would improve our city"

---

## 1. Zero-Tolerance Hard Fail Caps (Automatic Rejection!)
1. **ANY Visible Checkerboard or Voronoi Polygon-Grid Floor Pattern:**
   - Check `crop7_dionysus_v6.png` (Sanctuary courtyard — MUST NOT have alternating light/dark chess tiles!).
   - Check `crop3_cobble_repetition_v4.png` (V4 Agora street — MUST NOT have giant dark-outlined Voronoi turtle-shell polygons!).
   - Check `crop2_edge_weathering_v3.png` (Ashlar walls & roofs — MUST NOT have alternating dark/light brick checkerboards or rigid parallel stripe carpets!).
   - **Any checkerboard/grid artifact at 1:1 → CAP `<= 5.0 / 10`!**
2. **Bland Monochrome Sand-Beige Soup:**
   - The city MUST have rich Mediterranean visual contrast matching AC Odyssey (`ac_landmarks_01.jpg`, `ac_rebuilt_02.jpg`, `ac_tour_04.jpg`) & `media/shot1–5`:
     - **Crisp sun-struck warm cream-ivory walls** contrasting sharply against **rich warm Mediterranean terracotta roofs** (`#b86a43`–`#cf8b5e`),
     - **Deep lush dark-emerald cypresses** (`#1f3b1b`–`#3d6131`) & **rich sunlit olive/plane groves**,
     - **Gleaming turquoise-azure reflecting pools & aqueduct channels**,
     - **Vibrant Aegean royal-blue, crimson, saffron & gold banners, shade sails, and Classical polychromy**!
   - **Bland washed-out monochrome beige → CAP `<= 5.5 / 10`!**
3. **Missing Epic Monumental City Landmarks:**
   - Every major vista (`V1, V3, V4, V6, V7, V9`) MUST feature dramatic Classical monumental architecture breaking up the residential fabric:
     - **Gilded-Dome Classical Marble Rotundas** (Areopagus, Hill of the Nymphs, Kydathenaion, Kerameikos, Ilissos),
     - **Grand Arched Stone Aqueducts** carrying turquoise water across valleys (visible in V9, V6, V7),
     - **Colonnaded Nymphaeum Reflecting-Pool Plazas** with marble lions & turquoise basins (visible in V3 & V6),
     - **Academy Peristyle Gymnasium** outside Dipylon Gate (V9) & **Tall Fluted Votive Columns** with gilded statues (V1, V3, V4, V6, V9)!
   - **Flat uniform house sea lacking epic landmarks → CAP `<= 6.0 / 10`!**
4. **Performance & Technical Hygiene:**
   - **0 console errors, 0 page errors, 0 HTTP 404s**, AND **`>= 30 FPS` true 1-second `rAF`** across ALL 7 views (`1,2,3,4,6,7,9`) at `1440×810` → **any violation CAP `<= 5.5 / 10`!**

---

## 2. The 8 V6 Audit Categories (ALL 8 MUST HIT `>= 9.0 / 10` — Minimum 2 Full Rounds!)
1. **Zero Checkerboards & Natural Multi-Scale PBR Surfaces** (V4 cobbles, V6 sanctuary, walls, roofs)
2. **Rich Mediterranean Color Harmony, Contrast & Polychromy** (ivory walls, warm terracotta roofs, crimson/indigo/gold accents — ZERO beige soup!)
3. **Epic Monumental Landmarks Across Every District** (Golden Rotundas, Arched Aqueducts, Nymphaea Reflecting Pools, Academy Gymnasium, Votive Columns)
4. **Lush Deep-Emerald Cypresses, Sunlit Groves & Terraced Gardens**
5. **Terrain-Integrated Hillside Architecture & Zero Buried Doors** (`maxDoorBurial = 0.00m`, stepped limestone terraces)
6. **Cinematic Golden-Hour Lighting, Turquoise Water & Atmospheric Depth**
7. **Living Agora, Vibrant Draped Sails, Props & Vivid Crowds**
8. **Performance & Technical Hygiene** (`>= 30 FPS` true 1s `rAF` ALL 7 views, 0 errors / 0 404s)
