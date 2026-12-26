# Can one sack cross the gap?

19 December 2026 UTC · R‑0039 · services · quay-transfer for topography · summer 406 BCE · isolated model study · **operational transfer unresolved**

**A small boat can reach the coping in one static configuration.** A steering oar grounds with just 30 mm more immersion or a 2° roll toward the wharf. Keep the alternative in study. The [source review](quay-transfer-sources-20261219.md) supports traffic to Piraeus while leaving the method and precise shoreline uncertain. The [existing eight ships](harbour-supply-berths-20261219.md) remain where they were. None has a continuous boarding ramp.

![The two assumed reaching poses and the resting sack over the measured coping. Four steering blade clearances with keel and roll controls.](../visuals/quay-transfer-section-20261219.png)

## From one pair of hands to another

QT-11 · Work in [central wharf](../../../src/geo/port-layout.js) metres with origin X,Z = (−7295, 3035), yaw −1.892547 rad, u along the bays, v seaward and y up. Zero is the model sea. The moored merchant at (−3, 29) is bay 7, counting from zero. A sack starts **already held** at its side, above the rail. The hold, hatch, packaging, rigging operation and preparation aboard remain unproved. The test never stands the player on a hull.

Create one temporary [stock boat](../../../src/city/ships.js) in memory, with the same type as on the Phaleron coast. No sail, no rendered crew, 8.036 × 2.312 m nominal hull and 0.45 m central draft. No such craft is assigned to Kantharos in the scene. Its use as a lighter is hypothetical. Include the complete timber geometry, even the outboard steering oars. The 276 triangles span 8.962 × 2.675 m in plan. From alongside at (−7.50, 27.50) the boat translates away parallel to u, reaches u = −12.26, backs to v = 14, pivots in place by +90° and comes sideways to v = 7.20. Its original +v bow now faces +u. This sequence tests available space. It does not simulate propulsive forces, oar strokes, fending, ropes or station keeping.

QT-12 · Clip the [indexed port triangles](../../../src/world/port-model.js) to four bounding prisms for the translations and the full turning circle enclosed in a square. None intrudes. Clip the [built seabed](../../../src/world/athens_terrain_mesh.js) to each footprint and check its summed projected area. Worst vertical separations by prism are at least 1.3677, 0.3012, 0.3010 and 0.0217 m. The first three use maximum draft throughout. For the last, compare extrema of y + 0.078v over boat and bed independently. This function is linear over each triangle and the final straight translation, so vertices and the nearest pose bound the entire passage. The slope is a numerical bound for this run. It carries no archaeological weight.

| Boat centre v | Changed condition | Mid-keel margin | Lowest vertex margin |
| ---: | --- | ---: | ---: |
| 6.80 m | Earlier trial, level | +87.2 mm | **−9.6 mm** |
| 7.20 m | Level | +118.8 mm | +22.7 mm |
| 7.20 m | 30 mm deeper | +88.8 mm | **−7.3 mm** |
| 7.20 m | 2° roll toward shore | +119.1 mm | **−19.0 mm** |
| 7.20 m | 2° roll away | +119.1 mm | +65.0 mm |

The lowest clearance occurs on a steering oar 3.418 m aft, far from the centreline. The four altered poses test vertices only. A negative value proves a conflict. Positive point checks alone cannot prove full clearance. Roll uses a longitudinal axis at the waterline. These are sensitivity tests, with no displacement or load inferred. On the drawing, the blade projects from aft onto a transverse section, and the quay courses below the coping are schematic.

A longer boat does not extend the deck to the stern. In this generator the deck starts one station, L/12, in from the nominal hull end. Holding the aft fitting overhang at 0.472 m beyond that end and just touching it to the face in plan leaves a gap of 1.014, 1.142 or 1.222 m for L = 6.50, 8.036 or 9 m. This alignment convention is a comparison only. It ignores permissible high overhang and steering at the stern. The tested broadside alignment leaves 0.850 m from the nearest deck to the coping face. No ship-to-shore bridge follows from those figures. A different hull, raised steering oars or a relay across a gangway requires another test.

## Bearing, transfer height and reach

QT-13 · The larger [quay sack](../../../src/world/port-model.js) has radius 0.21 m scaled by up to 1.04, nominal height 0.46 m with lip up to 1.01 times that and foot radius 0.1554 m. Enclose it in a 0.44 m square, 0.465 m high. The joint at u = −12 divides two coping stones, so set the load on one at **(−12.26, 5.04, 1.67782)**, giving u, v and base height. All four envelope corners bear on its two horizontal triangles. The slab is about 0.47 m deep. This leaves roughly 15 mm either side even for the full envelope in v. The boat deck at the transfer point is 0.40 m high. The lift to coping level alone is 1.278 m. Game support ends at v = 5, short of the coping face at 5.275. The hypothetical worker stands further inboard on the apron.

Each linear sack move uses the enclosing swept box, checked against the fixed meshes and the temporary boat. The only contacts are with the bearing itself on deposit and pickup. The box is hand-held inside the swept craft bounds during passage. At exchange, ideal opposing grips are 150 mm toward each worker, ±140 mm laterally and 80 mm below the sack centre. Each shoulder is 180 mm off axis. The script checks a 35 mm allowance around each straight arm segment against visible geometry at exchange. Four 240 mm square foot positions have corner support and space above them. These are proxies, with no skeletal or balance simulation.

| Joint handoff | Sack centre, u / v / y | Required reaches with assumed lean | Same heights, shoulders over feet |
| --- | --- | --- | --- |
| Ship to boat | −6.17 / 27.50 / 1.71 | 0.642 and 0.580 m | 0.753 and 0.758 m |
| Boat to shore | −12.26 / 5.56 / 2.00 | 0.608 and 0.654 m | 1.070 and 0.997 m |

The 0.70 m cap is a test parameter. At shore the boat worker projects the shoulders 0.47 m forward from the foot centre, and the crouching receiver 0.37 m forward. Even shifting the handoff to consume the full assumed reach leaves a maximum centre v of 7.346 m for **these shoulder projections and heights**. At that position the same 2° roll still drives a blade vertex about 7 mm into the bed. No assurance of a safe loaded lift or repeatable docking follows. Real handholds in cloth, grip, footing, balance, vessel response, stowage, swell and human animation remain open.

See the [trial](quay-transfer-trial.mjs), [measured poses, bounds and SHA-256 manifest](quay-transfer-20261219.json) and [drawing](quay-transfer-plot.mjs). Run from repository root with the existing Node 25.1.0 installation and local terrain.

```sh
node docs/coordination/evidence/quay-transfer-trial.mjs > /tmp/quay-transfer.json
cmp /tmp/quay-transfer.json docs/coordination/evidence/quay-transfer-20261219.json
node docs/coordination/evidence/quay-transfer-plot.mjs | rsvg-convert -o /tmp/quay-transfer-section.png
```
