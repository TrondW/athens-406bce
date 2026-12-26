# North houses • nineteen frames and one blocked approach

19 December 2026 Pacific • services • house22 with independent tests by north23 • offline trial against 30a1684

[The baseline](NORTH23.md) pinches all 19 internal frames. [HOUSE22](HOUSE22.md) reached the four courts on exact centres but lost clearance after 11 mm drift. Two isolated patch files retain the four closed street doors and existing count of interior openings. Both pass a dry run. Neither was installed.

![Interior sweep trial](visuals/house23.png)

* [Frame patch](evidence/house23.patch) increases each interior rough opening from 1,040 to 1,180 mm, retaining jamb sections and yielding 958 mm clear. The SW opening at local (7.25, 20.2) m also moves 115 mm west. Widening alone leaves the east fieldstone in the path, with a 92.5 mm deficit for a walker 50 mm toward that side.
* [Optional NW herb patch](evidence/house23-herb.patch) moves one group 700 mm toward the court interior along local negative z. At (6.8, 7.8) m the conservative worst reserve over the long crossing changes from −187.468 mm to +9 mm. Soft foliage is an overlap finding, with no claim of solid collision.
* Combined, all 19 wall crossings pass the static ±180 mm sweep at centre and ±50 mm lateral offsets in both directions. At ±600 mm, 18 clear. **SW jar store** at (1.65, 17.4) m clears ±250 mm depth by at least 4.364 mm. At ±300 mm the conservative bound drops to −21.771 mm, at ±600 mm to −133.220 mm. These bounds alone cannot prove a hit. [North23](evidence/north23-trial.test.mjs) independently hit the west jar from the centreline at 600 mm depth and 720 mm above floor, about 355–362 mm from centre against 420 mm radius. Keep the bed locations fixed and review jar profiles and handling space.

## Scope and retest

[The sweep](evidence/house23-sweep.mjs) uses installed terrain and all local block meshes in a separate process. It checks each axis-aligned path continuously against triangle bounding rectangles intersecting 65–1,865 mm above floor. [The results](evidence/house23-results.json) include source, patch and variant hashes. North23 independently cast 684 world-space rays at three heights, three wall stations and four offsets. At 50 mm drift about 9 mm remains, at 60 mm there is 1 mm overlap. Even centred, the 1,040 mm load is 82 mm too wide. Court legs have positive offset margins individually. No assertion of connected offset turns or accessibility from outside.

[H. A. Thompson, Hesperia 28 (1959), pp. 99–103, pls. 16–17, 20–22](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=10) combines phases and a fourth-century restoration. [L. C. Nevett, BSA 90 (1995), p. 376, fig. 7](https://doi.org/10.1017/S0068245400016257) offers NE layout comparison. Neither secures these widths, planting or jar profiles for summer 406 BCE. Preserve the NE lobby and porch support, unsplit SW and five beds. Later grills remain excluded as phase evidence even though the trial retains the installed meshes. No new access inferred for the twelve isolated targets. Agora-survey should review restoration and lintel bearing, SW handling, controller and floor support before D09 matched 1:1 live architecture and inhabited checks, frame budgets and independent review.

From repository root, 27 tests passed.

```sh
git apply --check docs/coordination/evidence/house23{,-herb}.patch
node --test --test-concurrency=1 docs/coordination/evidence/{house22-path,house23-sweep,north23,north23-trial}.test.mjs test/{agora-quarters,reconstruction}.test.mjs
```
