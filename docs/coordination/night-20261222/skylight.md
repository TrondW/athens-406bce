# skylight: sky, light, weather, night

Branch `skylight`. Pictures are under `athens-work/skylight/shots/`.

## What changed
- **Sky.** The photograph is gone. `src/core/attic-air.js` computes the air by single scattering (sun height, dust, ozone). `gl-clouds.js` ray-marches cumulus and cirrus into a two-layer dome, one tile per frame, drifting with the wind. Water and image light read the same dome. `night-sky.js`: about 145 catalogued stars precessed to the date, plus a procedural Milky Way.
- **Light.** `sun-and-shade.js` sets key, shade, fog and moon for each hour. Shade is now a colour (warm at noon, blue at low sun). Far air has three colours: gold under the sun, violet opposite. `gl-daylight.js`: cloud shadows on the ground are larger, stronger and drift with the wind. They are not the shadows of the particular clouds overhead.
- **Night.** `night-lights.js`: 4,120 fires. about 200 are braziers, hearths and torches already modelled; the rest are small clay lamps beside about 60% of the street doors. The strongest 24 nearby light the street in the half-resolution atmosphere pass. Nothing is added to the city's own materials.
- **`insideInterior` question.** The weather system and the room streamer were both writing the same two point lights each frame. The weather system no longer touches them; street lamps switch off inside a room.
- **Weather.** Rain is one draw of 9,000 lines fixed to the world. `gl-puddles.js` adds wet stone, puddles and drop rings to roads, paving and terrain. Streets dry over about a minute after rain. Storms cut direct sun by 95%.
- **Grade.** Bloom .048 to .082. Exposure adaptation, contrast curve and lens are unchanged.

## Small hooks in others' files
`src/core/gl-engine.js` (wiring, air tint in the terrain, no panorama/HDR download), `src/city/athens_neighborhoods.js` (4 lines: records door sills), `src/preload.js` (regenerated).

## Second round (lead's notes)
- **Black floors.** The light bake stored exactly zero for ground that lay inside a solid, here the old altar slab. The new floor sits at almost that same height and read the zero. About a fifth of the texels in the market, Tripods and theatre fields are zero, so any floor laid there later had the fault. `gl-irradiance.js` now treats zero as "no measurement" and uses the probes above. This covers every material that takes the baked light. Only the altar floor was photographed.
- **Night ground.** Moonless and moonlit ambient raised by up to 55%, and the night key light too. Lit house windows now cast light outward within 46 m and compete for the same 24 places as the lamps. By starlight colours fade towards silver, so the marble is less pink. The exposure meter itself is unchanged: it was already at its limit.
- **Day clouds.** Small cumulus over Hymettos, Parnes and across the gulf, almost none overhead, with eroded edges, shaded bases and less clipping. The dome is now 2560 px and spends more of it near the horizon. Zenith deeper blue. Cirrus thinner.
- **Contrast.** Sun up 15%, noon shade warmer, ground cloud shadows rarer.
- **Eridanos.** The teal silt colour is gone: thin brown-green water over pebbles, weed along the banks. The same shader serves the Ilissos and the drains; the Ilissos was photographed again (`end/ilissos.jpg`), the drains not.

## Before and after
`oldsky/` is the city with the photographic sky (`next` before this merge), `g3/` is this branch. Old left, new right in `g3/pairs.jpg`.

| Place | Hours | Camera |
|---|---|---|
| Agora | 10, 14, 17 | `-400,1.65,-450;-150,40,-200;60` |
| Dipylon | 10, 14, 17 | `-740,1.65,-690;-400,45,-450;60` |

- Altar floor: `athens-work/next/shots/n1/agora.jpg` and `night.jpg` against `g1/tg16.jpg` and `g2/tg21.jpg` (`-352,1.65,-470;-345,3,-400;60`)
- Eridanos: `athens-work/walls/shots/r2g/erid.jpg` against `g1/erid.jpg` (`-716,2.2,-750;-690,.5,-738;64;10`)
- **Final state: `p2/all.jpg`** (street and Dipylon 14h, Hymettos 19h, Agora 21 and 23.5h, street 23.5h) and `end/all.jpg` (Eridanos, Ilissos). Clouds in `g3/pairs.jpg` predate the last softening; `p2/d14.jpg` is current.
- Others: `g2/open.jpg` (Hymettos 11h), `g3/open.jpg` (18.4h), `g3/street21.jpg`, `g3/market22.jpg`, `a6/sheet.jpg` (dawn to night), `w1/sheet.jpg` (Ilissos, shore)

My reading: the new sky wins clearly at 10h in both places. At 14 and 17h it is cleaner and bluer at the Dipylon. From the Agora at 14 and 17h only thin cirrus is in frame, where the old sky had a large cloud, so that is a matter of taste.

## Cost
1440x810 with a GPU readback per frame, median / p90 ms, one run each. `next` was the merged city without this branch (5e9553d).

| View | this branch | next |
|---|---|---|
| Street 14h | 46.3 / 49.9 | 60.1 / 67.6 |
| Market 15h | 44.1 / 45.4 | 56.1 / 60.8 |
| Dipylon 17h | 53.4 / 59.2 | 53.6 / 56.8 |
| Eridanos 10h | 49.8 / 53.6 | 50.8 / 54.8 |
| Tripods 21h | 33.8 / 43.3 | 48.0 / 52.3 |
| Town 20.4h | 36.8 / 40.6 | 46.0 / 49.3 |

- The two runs were about an hour apart on a machine whose load swung widely. Read this as "no visible increase", not as a gain.
- By this method most views are at 19 to 30 fps in both copies, so the 30 fps budget is not shown to be met.
- Not in these numbers: the corrected window lights, the last cloud and night-colour changes, and the newest base.
- Lamp ranking per frame on the CPU: median under .1 ms, worst 1.5 ms. The first dusk gathers all lamps once, 60 ms. The first sky update after an hour change took 60 to 68 ms. Both are over the 50 ms hitch limit, once each.
- Cloud dome memory rises from 67 to about 105 MB. Draw calls and triangles were not captured. By construction this adds rain 1, stars 1, flames 1, lamp bodies 1 (up to 72 lamps).

## Tests
- Last run, on the final commit 5cf4c60, 14 files: 106 pass, 1 fail, 1 skipped. The failure is `gl-finish` (Parthenon shaft edges), which is in the baseline list. The full suite was not run.
- The last merge of base (18 commits) was tested but not photographed; the pictures in `p2` are from 7587c9d.
- New: `test/night-lights.test.mjs` (lamps, windows, puddles). The first test in `gl-sky` was rewritten because it checked the removed panorama. Its "day brightens" check first failed on `gain`, which is not a brightness, and now checks horizon air with 3% tolerance. The door-lamp test was changed when the lamps moved.
- `?ibl=0` and `?crowd=film` loaded and drew one picture each without page errors, before the second round.

## Mistakes found on the way
- In the first round the clay lamps stood behind the door leaf: the light showed, the lamp did not. Pictures `a5` to `a7` and `r3` have this. Now on the landing (`L1/door.jpg`).
- Window numbers repeat between houses, so the first window lights were averaged into mid-air (orange specks over the roofs in `g3/street21.jpg` and `L1/street21.jpg`). Fixed, with a test: 22,137 lit windows.

## Sources and invention
- No public street lighting, lamps and torches carried by hand: Aristophanes, Wasps 219-262. Clay lamps: Howland, Agora IV (1958). Both cited from memory, not looked up.
- Violet Hymettos follows Pindar's "violet-crowned" Athens, also from memory.
- Conjectural: lamps left on sills, their number and places, the clay stand, the particular clouds.

## Weak or not verified
- Motion was not watched: cloud drift, layer crossfade, rain, lamp flicker, puddle rings and drying are judged from stills only. No walking hitch test.
- Not every hour was photographed; 7, 8, 16 and 22h were not checked in the final state.
- The Southeast Fountain House camera landed badly, so that water was not seen. Shore foam was not worked on.
- Lamp light passes through walls. Sill lamps are masked behind their door only.
- Puddles can lie under roofs, and stop in a hard line where two ground meshes meet (`r4/puddle.jpg`).
- Cirrus still looks slightly brushed. The dark pits in the altar marble at night belong to the stone texture and remain.
- On a large jump of the hour the old sky can stay for a moment while the new one is painted (`L1/rn.jpg`).
- The last cloud and night-colour change was not photographed in rain, at dawn, or at 10 and 17h.
- Interior-to-street exposure and sun shafts were neither changed nor checked.
