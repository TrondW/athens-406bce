# House C, Room 6 • the east bank still prevents direct discharge

19 December 2026 Pacific · drain28 for topography · agora-industrial-c-drain/build · 7e937dd plus current working files

**Keep the drainage return open.** An isolated terrain mesh clears the upper channel to its tip while retaining the lower channel's burial. Continuing this room cut alone leaves an uphill bank across the lane. Preserve the installed terrain until the street and household sections agree.

![Trial section with measured lane continuation](visuals/drain28.png)

## Evidence and trial

R. S. Young, “An Industrial District of Ancient Athens,” *Hesperia* 20 (1951), pp. 135–288, [p. 204, fig. 11 upper](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=70) and [pp. 205–207](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=71). Follow the [first-period reading](../INDUSTRIAL_HOUSES.md) as a hypothesis for summer 406 BCE. Keep the lower court feed uncertain and exclude the later built drain inlet. Exact grades, the external outfall and simultaneous operation remain unknown. The 22 m siting uncertainty remains. No inference about washing, waste or household identity follows.

[ACCESS20](ACCESS20.md) showed the coarse terrain crossing the high pan. The existing cut tapers near the boundary over a 4.6875 m cell and caps removal at 0.84 m. [This trial](evidence/drain28.mjs) resamples nine cells at 97.65625 mm spacing, retaining the diagonal. Under C6 it caps soil at 65 mm below the house datum. The full cut extends 420 mm east of the wall axis and tapers away by 1.85 m. Maximum cut is 1.157 m. These are trial choices. An indexed patch and matching interpolator live only in the probe process. The installed support, core terrain, masonry, room floor and tile mesh were untouched.

[Measurements and input hashes](evidence/drain28.json) compare both full clay centre lines at 1,001 positions each, 1 mm in from each end. Rays hit the actual clay triangles. Twenty-two indexed mesh spot checks agree with interpolation within 1 µm.

| Probe | Installed | Trial |
| --- | ---: | ---: |
| High pan covered | 846 | 0 |
| Lower pan covered | 1,001 | 1,001 |
| Soil above high tip | 936 mm | −54 mm |
| Soil above lower tip | 1,320 mm | 229 mm |
| Worst soil above C6 reference floor, 10,201 interior samples | 914 mm | −29 mm |

All 17 C and D sill positions retain soil height within 3 µm after rounding. The 73,505 exterior controls outside the bounded cut stay within 4 µm. Existing C5 and D5 failures remain. The upper feed sits 48 mm above the ordinary floor and 84 mm above the recess per [INDUSTRIAL21](INDUSTRIAL21.md). Preserve the unresolved feed and fitted 59 mm fall.

## Limits and handoff

At Z 5.47 m soil rises 733 mm in the first metre east of the terminal. Along a line offset 350 mm east of the fitted wall axis, tested in 10 mm local Z increments, the terrain first exceeds the terminal level 0.48 m north and 2.11 m south. These three sections rule out simple continuation along those traces. A different route needs evidence. No hydraulic simulation was run.

Before integration, register the lane and floor levels with agora-survey, test a continuous downhill route, address the abrupt banks, join mesh edges and reconcile walker and population support. Repeat with adjacent houses, traffic, lighting, D09 matched 1:1 architecture and inhabited motion and independent neighbourhood review. No Chrome, bake or approval.

Nineteen tests passed, including the original 56 masonry rays. Reproduce from the checkout root.

```sh
node docs/coordination/evidence/drain28.mjs | cmp - docs/coordination/evidence/drain28.json
node --test --test-concurrency=1 docs/coordination/evidence/{drain28,access20-replay}.test.mjs test/industrial-{houses,access,masonry}.test.mjs
node tools/athens.mjs check
```
