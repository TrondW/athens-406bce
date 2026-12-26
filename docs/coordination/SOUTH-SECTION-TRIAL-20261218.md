# South Road and South Stoa I · a bound on uphill access

18 December 2026 UTC · south-section · R-0039 · agora-south-road/locate · advisory trial for agora-survey. The [survey return](AREOPAGUS-LOCATE.md) remains open.

**Keep this profile out of the game.** It fits both published estimates and leaves the lanes climbing to the houses. It also puts the east front of the stoa 2.28 m below the adjacent ground. A simple change to road and hall heights would bury the entrance terrace.

![Trial profile and residual at the eastern front](visuals/south-section-trial-20261218.png)

## What controls the fit

This extends the [linear sensitivity analysis](SOUTH-ROAD-GRADE-OPTIONS.md) using its offline raycasts. [Thompson 1968, p. 46 and pp. 56–58](https://www.ascsa.edu.gr/uploads/media/hesperia/147537.pdf#page=11) gives approximate construction differences of +1 m west and +4 m east relative to the stylobate. They are inputs here. They cannot independently validate a summer 406 BCE reconstruction. No later aqueduct, open gutter, stair, continuous raised walk or added crossing is assumed.

The model uses metres east, up and south, with u east along the stoa at 10.5° south of east. The fitted road retains v = 13 m behind the hall centre at the west control and both lane junctions, reaching v = 13.461 m at the east control. The 12 m plan uncertainty stands. No new plan registration or ancient elevation datum is claimed.

Let S be the level stylobate height. Set the west road control to S + 1. Require a minimum rising gradient g for 17.735 m eastward to the west lane and another 7.950 m uphill to the NW door station. Assume no transverse fall across the 3 m half-width at the junction. Hold the current lane height beside that door at 63.571 m. Then

    S ≤ 63.570612 − 1 − g × (17.735 + 7.950)

This inequality holds even for a curved vertical profile subject to those assumptions. The current core one metre beyond the east facade at v = −8.445 is 64.589 m. Even g = 0 leaves a 2.018 m conflict. A 2% crown falling toward the lane would recover just 0.060 m of that gap. A change to the assumed west relative height changes the bound metre for metre. None of these gradients are historical observations.

## Trial at 1%

Choose the maximum S at g = 0.01, yielding 62.314 m, down 5.832 m. Interpolate road levels linearly along the fitted polyline from the west terrain tie, through the west control and west lane, to the east control and east terrain tie. The east lane is a check on this profile. The end ties use the current terrain core, excluding gravel thickness. These are segment means, with no smoothing or physical walk simulation.

| Station | Distance along road (m) | Trial Y (m) | Change from raycast (m) | Incoming grade |
|---|---:|---:|---:|---:|
| Western junction | 0 | 62.269 | Terrain tie | — |
| Stoa west | 39.897 | 63.314 | +1.197 | 2.62% |
| West lane | 57.632 | 63.491 | +1.174 | 1.00% |
| East lane | 82.632 | 64.615 | +0.977 | 4.50% |
| Stoa east | 120.414 | 66.314 | −1.823 | 4.50% |
| Eastern crossing | 169.745 | 72.343 | Terrain tie | 12.22% |

The western return meets the trial at Y 63.189 m and falls 12.18% over its first 21 m to the current core. The west front would stand 1.671 m above the existing ground. East and west rear ground, foundations and stairs all require a new section.

| Lane station | Held lane Y (m) | Existing sill Y (m) | Grade from edge or preceding door | Sill above lane axis (m) |
|---|---:|---:|---:|---:|
| NW | 63.571 | 64.221 | 1.00% | 0.650 |
| SW | 64.490 | 65.369 | 15.07% | 0.879 |
| NE | 64.765 | 65.199 | 3.66% | 0.433 |
| SE | 67.290 | 67.696 | 19.27% | 0.407 |

These centreline differences exclude lateral access and treads. They do not establish door clearance. The owner should coordinate with topography, east and roads-survey to compare a local apron cut against revised lane and house levels. Check the Mint shoulder, fountain foundations, stoa roof and west return before considering a mesh change. Keep [F085](SOUTH-ROAD-RETEST.md) and [its shoulder issue](SOUTH-ROAD-BUILD.md) separate. Rebuild ground, stairs, collision and walking heights together for any later trial. Request independent survey retest with withheld controls and distinct architecture and inhabited field walks.

## Reproduction

At working tree HEAD 63e5d22 with concurrent edits, run [the trial](evidence/south-section-trial.mjs) from the root. It calls [the existing probe](evidence/south-road-grade-options.mjs), prints input hashes and checks both controls, rising segments, four lane-to-sill comparisons and the east front conflict. The existing road and hall tests passed 43/43. These test the unchanged game. No capture, terrain or survey write. The [plot script](evidence/south-section-chart.py) uses Pillow and system Arial on macOS with a fresh output path.

```sh
node docs/coordination/evidence/south-section-trial.mjs
node --test test/south-stoa.test.mjs test/southern-roads.test.mjs
node tools/athens.mjs check
```
