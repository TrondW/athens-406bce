# Independent neighbourhood review of three research meshes

19 December 2026 Pacific · review25 for topography · working tree over 7e937dd · [inputs and hashes](evidence/review25.sha256)

**Keep all three construction gates open.** The steering correction resolves a reproducible contact in an isolated study. The doorway and buried strip have no defensible public access claim. No shared scene, capture, bake or native verdict changed.

![First and revised two-way probes](visuals/review25.png)

## Southwest ascent, roads-f024

[Ficuciello, Le strade di Atene (2008), p. 92 §2.14.5, nn. 538–540](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=93) relates 25 northwards to 24 between cult areas, with 26 west of the later Odeion. Keep a pedestrian approach as a 406 BCE hypothesis. No measured grade, paving or stairs follow. The surveyed start of 24 is 35.85 m from the northern endpoint of 25. This endpoint separation does not establish the junction or disprove continuity. In the model, the south slope street centre crosses the survey at (−217.485, 95.841) m and the bypass at (−214.241, 96.171) m.

I sampled the [worker’s mesh](evidence/stairs25.mjs) at each control, interpolated lateral displacements from the actual edge vertices and replayed the game controller in both directions. The first bypass passed centrally but at −0.15 m clipped a ledge near (−211.41, 128.89) m at 60 Hz. At −0.30 m it hit at both rates. I returned the conflict to stairs25. Moving the two controls east 0.20 and 0.45 m cleared all ten revised returns with 8,931 tree colliders loaded, zero airtime and return errors under 0.13 m. [Replay](evidence/review25-walk.json) uses the worker’s trial world without traffic. This tests the existing walking surface under a hidden diagnostic, not an installed path. Require current junction and reverse traffic checks, a dated fit and D09.

## House Θ, east-theta

[Eleftheratou, AGO 4021, figs. 1–2](https://chronique.efa.gr/?id=4021&r=report) leaves the southern boundary outside the trench. The [museum chronology](https://www.theacropolismuseum.gr/en/buildings/house-th) spans the target year. The grave may precede household use. Exclude the later laundry. Roads I and II, the house, grave, andron and southern group all share one visitor coordinate. It supplies no transform.

I compared [the two drawings](THETA25.md), raycast the boxes and separately intersected the transformed rectangles with the probe segments. The southern probe crosses 1136b and the adjacent trace labelled 1082a. The room 10 probe crosses 1082b. On the restoration the minimum separations from selected fragments are 18.86 and 14.95 figure pixels respectively. The maximum withheld residual is 4.63 pixels. These are drawing tests only. No threshold, street entry, measured width or occupied household for summer 406 follows.

## Kollytos, hills-kollytos-conduit

[Kreuz (2023), p. 40, nn. 32–38 and fig. 3](https://www.degruyterbrill.com/document/doi/10.1515/9783111248097-003/pdf?licenseType=open-access#page=6) distinguishes an inferred sixth-century predecessor from mostly fourth-century conduits. Keep the [trial](CONDUIT25.md) buried. The axis repeats three points of both F041 and the model stenopos. The minimum nominal road margin at mesh vertices is 0.400 m. Exact planar segment distances with rounded ends identified the same seven path overlaps, 0.258–0.430 m, as the worker’s samples. The model cannot date the invert, establish gravity flow or grant a household tap or right of access.

## Reproduce

Run these from the project root. The first command prints both studies without altering the frozen trace. The 29 registration, research and street checks and three separate stair tests passed. Resident, customer and supplier journeys remain untested in a populated city. Before any installation, review planting and lighting dependencies, then compare live 1:1 moving views in architecture and inhabited modes separately.

```sh
node docs/coordination/evidence/review25-walk.mjs | sed -n '/^{/,$p'
node --test docs/coordination/evidence/{review,theta,conduit}25.test.mjs test/street-grid.test.mjs test/reconstruction.test.mjs
node --test docs/coordination/evidence/stairs25.test.mjs
shasum -a 256 -c docs/coordination/evidence/review25.sha256
```
