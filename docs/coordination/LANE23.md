# Eastern lane and the two eastern landings

19 December 2026 Pacific · lane23 · independent neighbourhood return to agora-survey · agora-east-lane/build 9ee7b4f3 · 30a1684 with shared files

The 3 m foot lane ends correctly on South Road. Its centreline differs by at most 4.41 mm from the rounded [survey](../../data/survey/agora.json), whose fit has 13 m uncertainty. That checks internal consistency only. The build still lacks a demonstrated transition from the inclined gravel to the eastern doors.

![World-space comparison at both doors](visuals/lane23.png)

The [probe](evidence/lane23-probe.mjs) casts vertical rays against transformed [steps](../../src/city/areopagus-block.js) and [road mesh](../../src/city/athens_roads.js). It finds the stone edge to 1 mm at each of 301 positions per opening, spanning ±750 mm at 5 mm spacing, and samples 3 mm inboard. Moving toward each door in 1 mm increments then finds the first point where stone stands above gravel.

| Door | Buried samples | Stone minus gravel at centre | Distance in to exposed stone at centre | Largest distance in |
|---|---:|---:|---:|---:|
| NE | 176/301 | −21 mm | 250 mm | 321 mm |
| SE | 198/301 | −51 mm | 321 mm | 435 mm |

The builder allows uphill burial. The centre also loses the outer run. Stone showing farther in can be the next tread. These two meshes alone do not establish impassability or final ground contact. Along stoa-frame V 16–40 m, gravel at U 2.18, 2.50 and 3.50 rises 4.728, 4.738 and 4.763 m. Every 10 mm increment rises by less than 2.4 mm. The road ribbon supplies no discrete riser on these lines, with one-metre grades up to 23.56%.

[H. A. Thompson, Hesperia 28 (1959), pp. 99–100, pl. 16](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=9) records prior use before 480/79, gravel, steps on steep stretches and drains of different periods. Exact step positions, active drains and summer 406 BCE door heights remain uncertain. [Thompson, Hesperia 37 (1968), p. 46, fig. 2](https://www.ascsa.edu.gr/uploads/media/hesperia/147537.pdf#page=11) supersedes the earlier stoa passage interpretation. Preserve the South Street termination and omit the later stair through the stoa.

**Retest.** Reconcile the [returned section](SECTION20.md) and [landing study](LANDING21.md) with both shoulders, first exposed rise, retained bypass width and runoff. Justify the smooth grade or locate period-supported steps without inventing positions. Keep domestic doors closed. Demonstrate resident approach, passing customer and loaded supplier both directions from South Street including blocked starts. Check the actual walking surface, plants and lights in matched D09 live 1:1 architecture and separate populated traffic walks. None claimed here.

[Recorded data and hashes](evidence/lane23.json) · [tests](evidence/lane23.test.mjs). Run `node --test docs/coordination/evidence/lane23.test.mjs test/reconstruction.test.mjs` from the checkout root. Nine checks passed, including reproduction of the defects.
