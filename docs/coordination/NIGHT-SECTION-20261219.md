# South Stoa I and the two lane junctions

**19 December 2026 UTC · night-section for agora-survey · [Location](Board.html#agora-south-road%2Flocate) and [plan](Board.html#agora-south-road%2Fplan)**

Keep the survey return open. A change to the road profile alone cannot reconcile the eastern forecourt with the western road. Under the current five-course design, at least one terrain sample must change by **2.213 m** even if we can choose the height of the whole hall. At this best compromise the old NW and NE sills would sit 0.366 and 0.478 m below the trial lane axes. The rear foundation needs separate treatment too.

![Street and platform trial showing a 2.21 m opposing road lift and cut at the lowest east tread](visuals/night-section-joint-20261219.png)

## New evidence from the drawing

I read the labels directly on [Thompson 1968, fig. 2, printed p. 45](https://www.ascsa.edu.gr/uploads/media/hesperia/147537.pdf#page=10) at 340 dpi. Turn the page clockwise. The restored section labels the front stylobate **65.30**, road west **66.35**, road east **69.36** and floor **65.25**. Thus the drawing gives +1.05 and +4.06 m relative to the stylobate. These refine the rounding of the approximate estimates on p. 46. They come from the same interpretation and do not independently validate it. The road labels may describe local edge levels. Applying them to the fitted centreline is a trial convention. The offset from this published datum to game Y remains unknown.

The floor label is 0.05 m below the stylobate. The [modeled clay floor](../../src/arch/south-stoa-hall.js) instead stands 0.025 m above it. Trace the room and phase before changing that 75 mm difference. The drawn middle stair is late and the upper floor conjectural. The earlier [Thompson 1959, p. 99](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=9) reading of a connected eastern lane must be checked against the later excavation of steps over the original floor and door sockets. Leave the through-route closed. Figure 3 shows a restored street including later hydraulic works. Keep the fourth-century poros aqueduct and open channel, second-century barriers and continuous curbs out of the summer 406 BCE default.

## Why the previous eastern gap persists

The [prior trial](SOUTH-SECTION-TRIAL-20261218.md) held the modeled lane levels and measured 2.28 m above the proposed stylobate at u 40.235 and v −8.445. The current lowest platform tread extends farther, to v −8.805 and u ±41.595, and stands four 0.19 m drops lower. Across 1,001 stations at that line the highest core terrain is Y 64.733768 at the eastern tip. Keeping the lowest tread clear there requires stylobate S ≥ 65.493768 if ground stays fixed.

For a maximum allowed shift T, the east cut requires S ≥ 65.493768 − T. The west gravel raycast at Y 62.116959 requires S ≤ 62.116959 + T − 1.05. Hence T ≥ 2.213404 m, with equality at S = 63.280364 m. The road between stations can curve without removing this bound. Using the text's +1 m lowers it by 25 mm. Omitting all four drops still leaves 1.833 m for these same two sample locations. A 2% fall over a 3 m half-width changes a transferred edge height by 60 mm, moving this bound by only 30 mm. These are model sensitivities.

The [read-only trial](evidence/night-section.mjs) meets that bound for the five road heights, four lane ordinates and sampled cuts along the tread. This objective excludes the hall translation of −4.865 m, other terrain, buildings and unsampled positions. A linear rise along the full stoa, balancing only the lane lifts and toe cut, instead requires a 3.032 m lift at the west lane. Breaking the profile at the west lane keeps every sampled road change within 2.214 m.

| Station | Trial Y in m | Change from gravel in m | Incoming grade |
| --- | ---: | ---: | ---: |
| Western tie | 62.269 | Held core | — |
| West return | 64.084 | — | 5.17% |
| Hall west | 64.330 | +2.213 | 5.17% |
| West lane | 64.508 | +2.190 | 1.00% |
| Middle | 65.523 | +2.085 | 4.51% |
| East lane | 65.636 | +1.997 | 4.51% |
| Hall east | 67.340 | −0.796 | 4.51% |
| Eastern tie | 72.343 | Held core | 10.14% |

The first 21 m of the 3.25 m west return drop 16.44% to the held terrain. The lane trial assumes flat transverse half-widths, a minimum uphill grade of 1%, and no reduction of the lane surface at a door. Existing sills and lane centre heights are design choices. An equal vertical shift of house and lane is a diagnostic only.

| Door | Proposed lane Y | Lane lift | Existing sill minus new lane | Sill if moved equally |
| --- | ---: | ---: | ---: | ---: |
| NW | 64.587 | 1.017 | −0.366 | 65.237 |
| NE | 65.677 | 0.911 | −0.478 | 66.110 |
| SW | 64.648 | 0.158 | +0.720 | 65.527 |
| SE | 67.290 | 0 | +0.407 | 67.696 |

## Rear foundation and runoff

Both [visual placement](../../src/world/athens_monuments.js) and [collision placement](../../src/arch/south-stoa.js) require S at least 0.72 m above each of the rear footprint terrain samples. At u = 41.485, v = 8.695 the nominal road edge lies at v = 10.656. Under the trial's flat crossfall, rising from the maximum permissible terrain there to that edge takes 4.847 m over 1.961 m, **247%**. A 2% road crossfall toward the stoa still gives 244%. This is a bank section, never a proposed walking gradient. The central and western sections require 227% and 131%. Raising the rear terrain without modifying the footing law would lift the entire building again.

At the eastern front corner a hypothetical 1% fall away from the lowest tread first meets existing core at 21.65 m on a 1 cm grid. That line is a cut estimate only. No historical outfall or clear corridor is documented. The west end would still need lower approach steps. Before any build, topography, east, roads-survey and agora-survey should test an explicit terrace datum shared by visible and collision geometry, a retained rear section, surveyed west return, north landing and four house bases together. Retest the adjacent fountain, Mint, Aiakeion, roof and both-way door approaches. This study adds no stairs, drains, street, terrain or landmark.

## Plan controls and retest

The game uses metres east, up and south with WGS84 origin 37.9715° N, 23.7267° E. The long axis points 10.5° south of east. Replaying [the map fit](../../tools/map-registration.mjs) gave Shear and Gadbery scales 0.4731 and 0.4759 m/px, rotations −0.04° and +0.04°, withheld RMS 5.53 and 5.15 m and held-out stoa errors 2.62 and 3.79 m. The [plan probe](evidence/south-plan-section.mjs) kept all nine corresponding road points within 5.4 mm of rounding, the central v = 13 m offset and two 3 m foot lanes. Retain the 12 m Agora and 14 m F085 location estimates, western gap and separate [Mint obstruction](SOUTH-ROAD-BUILD.md). Neither plan validates a vertical datum. No independent early height tie emerged.

Run from the working tree at HEAD 63e5d22. The script includes SHA-256 prefixes of terrain, placement, collision and survey inputs. The 55 tests passed on unchanged production code. The project and excavation checks passed. No live capture, geometry change, walk, bake or approval. Independent review requested from night-audit. Only the owner can resubmit the native correction for the survey critic.

```sh
node docs/coordination/evidence/night-section.mjs
node docs/coordination/evidence/south-plan-section.mjs
node tools/map-registration.mjs
node --test --test-concurrency=1 test/south-stoa.test.mjs test/southern-roads.test.mjs test/agora-quarters.test.mjs test/agora-drain-approaches.test.mjs test/reconstruction.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
```

Pipe the first command into [the plotter](evidence/night-section-chart.py) with a fresh PNG output path on macOS.
