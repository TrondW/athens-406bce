# Kantharos geometry budget · 21 December 2026

Port58 for flora. The [water-port review](evidence/water-reader47.md) reproduced 179,340 triangles before the new seawall and 180,684 after it. The harbour test requires fewer than 180,000. No vessel, render batch or permitted threshold was removed.

## Source and independent checks

The first geometry probe used fdf52d3 and SHA prefix 1de62a68. Another author seated the middle course against the wet blocks during capture. The mixed run cannot establish a matched comparison. Use the [fresh inputs](evidence/water57-tide.sha256) for 5fd0eecb. The [candidate](evidence/port58-source.mjs) retains that complete joint change. The [comparison](evidence/port58-compare.mjs) checks the retained vertices, normals, UVs, colours and feature records in order. [Independent geometry](evidence/bank58.json) verifies positive winding, rim matching and the unchanged 176,332 other triangles.

On the flat ends of closed objects the ring already defines a convex polygon. Joining the first rim vertex to the other perimeter edges saves two triangles, one centre vertex and the repeated seam vertex per cap. The 604 ends use the existing 4, 6 and 8 sided rims. Keep open arcs, shared lathe code and the 14 sided mole cylinders untouched. The four affected batches lose a total of 1,208 triangles. New count 179,476, with 34 batches and 15 vessels. The measured maximum departure from the original centre plane after coordinate quantization is 0.475 mm. No claim of pixel identity.

[Geometry comparison](visuals/port58.png) · [Reproduction](evidence/port58.py) · [Independent mesh check](evidence/bank58.mjs)

## Installed result

The [installed receipt](evidence/port58-installed.json) identifies 52f5d6436067. The existing coast suite passed all five checks and all 86 targeted water, steering and timing tests passed. [Matched walking evidence](evidence/bank58-walk.json) covers two quay approaches, outward and back in quiet and inhabited conditions, eight legs per source. The 6,545 moving frames showed no collisions, blocks or lost footing. The nearest inhabited views differ in position by 0.30 mm and 2.23 mm at the two turns. Quiet offsets there are 54.86 mm and 15.19 mm.

I inspected the native exchange view on each source. Cargo ends and mooring profiles remain intact. The hard rectangular transition between dry ground and water at the right of this view remains visible in both. Keep harbour approach, vegetation, cadence and historical approval separate. The captures only compare recorded inputs. A concurrent Nikias porch update changed the wider checkout. No whole-city equality is asserted.

Recheck on Athena with node docs/coordination/evidence/water57-check.mjs out/water57-tide out/water57-caps and node docs/coordination/evidence/port58-compare.mjs. The raw motion and native views remain in the local field archive.
