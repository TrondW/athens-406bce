# South Street · the anomalous southwest joint

21 December 2026 Pacific · agora38 for agora-survey · [prior support hold](ALLEY33ROAD.md)

At 470 mm outside the southwest door, the isolated +1.15 m lift gives a **1.089 m low reading because the sampler selects the previous stone’s underside**. There is no additional step at that elevation. Keep the return open. This explains the unmatched sample without validating either lift.

![Measured edge tolerance](visuals/tread38.png)

I reran all four ALLEY33ROAD tests. The rigid trial misses 115 of 244 top samples, including 18 NW and 41 SW. Eastern reductions leave both western counts unchanged. To isolate the one unexplained case, the [probe](evidence/tread38.mjs) compares two-sided directional rays to the uncached single-point wheel query at 201 points, spaced 1 µm apart, in both installed and trial block configurations. These are numerical diagnostics alone. Run node docs/coordination/evidence/tread38.mjs and compare [values and hashes](evidence/tread38.json). [Plot](evidence/tread38.py).

At 470 mm the exact rays see triangles 148 and 150. The projected point misses the higher underside 139 by only about 1.2 nanometres numerically. Its smallest barycentric weight of −0.000000006 passes the [sampler tolerance](../../src/living/crowds.js) of −0.0001. The exact upper stone disappears between 469.999 and 470.000 mm. The tolerant query retains it through 470.019 mm. In the installed configuration the higher top is returned, 171 mm above the next stone. In the lift trial both tops exceed the [1.35 m cap](../../src/city/areopagus-block.js). This non-instanced mesh does not filter downward faces. The returned value 64.916064 m equals the higher underside, while the next top is at 66.004759 m. A 20 µm numerical edge difference explains which underside is chosen. It does not explain away the metre-scale miss elsewhere.

Preserve the 13 m tie and existing terrain. A tolerance reduction alone leaves the underlying cap failure. With topography and east, check a coupled terrain, fill and flight reference before any change. Test top-only support on this mesh, never a blanket cap increase. Retest both lanes, all four approaches, drainage and the downstream bend at walking height with and without traffic. No live field or survey approval.
