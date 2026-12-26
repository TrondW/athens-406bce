# The workshop junction needs both approaches

20 December 2026 Pacific · routes33 · independent survey advice on [alley33's trial](ALLEY34MARBLE.md) · agora-marble-workers/locate and roads-f049/locate · 87fd175 with local edits

**Keep both returns open.** The search area around (−491, −279) survives the arithmetic checks. Moving only the shared junction reverses the direction of the first stretch toward the workshops. Refit the adjoining lines and parcels together before relocating any endpoint.

![Direction of the southwest approach under a one-point move](visuals/routes34marble.png)

## Map checks

I independently parsed [© OpenStreetMap contributors, ODbL](https://www.openstreetmap.org/copyright) outlines from the XML identified in the worker report, recomputed the WGS84 radii at 37.9715° N, 23.7267° E and projected east and south in metres. There is no elevation tie. I reused the worker’s [Meritt 1996 fig. 5](https://www.ascsa.edu.gr/uploads/media/hesperia/148455.pdf#page=22) full-sheet readings, fixed 300/580 m per pixel and clockwise arctan(6/960) rotation. This checks numerical reproduction. The drawing, centre identifications and modern map are shared evidence.

The three-site solution (−491.150, −279.107) lies 58.46 m from (−445, −315), beyond the research estimates of 24 m and 42 m. Replacing the three vertex averages with full polygon area centroids shifts the result by only 0.0065 m. The Hephaisteion, Tholos and Aiakeion residuals are 1.21, 1.33 and 1.39 m. The held-out New Bouleuterion and possible Strategeion miss by 2.79 and 13.60 m. These nearly aligned controls cannot resolve common bias. Five vertices inside a large modern prison outline do not identify corresponding ancient corners.

| Horizontal check | Research line | Walking line |
|---|---:|---:|
| Junction to existing Marble Workers polyline | 11.48 m | 11.48 m |
| Junction to existing Piraeus polyline | 46.43 m | 46.83 m |
| Piraeus bearing error to previous point after moving junction | 34.0° | 44.4° |

The [walking streets](../../src/city/athens_master_plan.js) and [Piraeus approach](../../src/city/peiraic-street.js) were imported as model control points. No contact, animation or historical route approval follows.

## Direction test

[Young pp. 161–164](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=27) describes a southwest reach before the west turn. From [fig. 1](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=2), north down, 30/442 m per pixel, I used the [prior full-page readings](evidence/night-valley-20261219.mjs) at 210 dpi. From (508,1544) toward (557,1505) the world vector is (−3.33,+2.65) m. From the trial junction to the retained (−456,−284) point the vector is (+35.15,−4.89) m. The angle between these vectors increases from 31.95° on the current alignment to **149.41°** after the move. The retained point projects 30.55 m behind the new junction along Young's outgoing direction. This failure is common to F047, the Agora survey and the walking street.

Taking each of five single controls, the worker mean and the area-centroid mean against the throat and two farther readings (672,1340) and (720,1288) gives **125.90°–153.65°**. All 21 tests reverse the forward component. The Piraeus test uses the ray from the junction toward (608,1628). These are directional checks at different distances, with no assumed excavation precision or navigating through the later bridge.

Agora-survey and roads-survey should obtain two independent western excavation ties and re-register both approaches with the [E/F frontages, plateia and Poros outline](MARBLE-LOCATE.md), drainage cut and banks in one phase. Preserve Th108, Aristoboule and both gate alternatives. Stop F049 at the workshop junction. No secure 406 crossing, later masonry channel, 8.60 m bridge, later parapet or Roman street is introduced. No production or owner record changed.

## Reproduce

Use the [worker XML instructions](ALLEY34MARBLE.md#reproduction) and the same source snapshot. Run the [independent probe](evidence/routes34marble.py) from the repository root with Pillow and local Arial. A changed OSM snapshot requires a fresh comparison. The worker probe and affected suites passed 26 tests.

```sh
python3 docs/coordination/evidence/routes34marble.py
node --test --test-concurrency=1 docs/coordination/evidence/alley34marble.mjs test/{industrial-houses,agora-drain-approaches,peiraic-street,historical-register,reconstruction}.test.mjs
node tools/athens.mjs check
```
