# Can a resident get from court to street at 8190?

18 December 2026 UTC · R-0039 · rear-court · Services baseline for the [returned neighbourhood brief](GRAIN-DOORS-REVIEW.md)

**No passage exists in the measured version.** [This household](../Reconstruction.html#lot--2152-3035) is inferred summer 406 BCE infill near South Kollytos Street. No excavated find, social rank or historic right of way is assigned here. Keep it private. The [plot register](../../src/city/residential-paths.js) uses a rear entrance because the generator found no clear front approach.

![Rear wing and study of a screened turn](visuals/rear-court-8190-20261218.png)

## What blocks the crossing

The [saved measurements](evidence/rear-court-8190-20261218.json) use archetype 3 at house centre (−215.176, 303.508), yaw 1.31075 radians. The exterior wear line ends at (−227, 303.75), about 0.592 m short of landing 8190. Its 1.66 m landing width does not describe the timber frame. Each doorway has a closed leaf, recess plane and solid wall behind it. At local height 1.5, centre rays from each side encounter these surfaces in that order. A single collision box covers the whole 14.451 × 19.049 m house including its court.

| Face | Local X, Z | World X, Z (m) | Inside jambs (m) | Sill to lintel (m) |
|---|---|---|---:|---:|
| Outer rear | −3.52, −8.50 | −225.1975, 304.1314 | 1.2013 | 2.4852 |
| Inner court | 0, −4.15 | −219.6697, 302.3123 | 1.3367 | 2.6092 |

The wing is 4.8742 m deep with a 3.1793 m shift between door axes. Removing only the leaf would leave the recess, masonry and box. Altering a shared archetype would affect unrelated homes. Preserve both axes, the outer footprint and the landing. Limit changes to this placement and protect the remaining rooms, court sides, upper structure and porch.

### Grade and household context

The model terrain falls from 91.200 m at the landing through 91.077 m and 90.611 m at the doors to 90.185 m at the house origin. Rays against the fitted terrace give about 91.204 m at the landing bevel and 91.2345 m continuously at the sampled interior stations. The latter level lies just 26 mm below both sill tops at 91.2601 m. Follow the supported floor instead of descending through the terrace. The isolated terrace probe uses a representative corner wear seed. The sampling line stays away from the corners. These are simulation levels, with no claim of surveyed ancient heights.

There are four further homes within 32 m by centre and a model well at [lot--1972-3116](../Reconstruction.html#lot--1972-3116), 19.714 m away beyond the front. None supplies a public cut through this court. The hydria and pitcher are both on the front terrace, over 8 local units along positive Z. The lot has no assigned water or court activity. Keep the inner turn available for setting down goods without inventing a permanent installation or counting the straight line to the well as a water route. See [LIFE-01 to LIFE-03](LIFE.md) and [court evidence](../COURT_LIFE.md).

## A private entry study

One possible passage turns at local (−3.52, −6.35) and (0, −6.35). Its outer and inner legs are respectively bounded by X [−4.32, −2.72] and [−0.80, 0.80]. The crossover occupies Z [−7.10, −5.60]. This gives 1.445 m leg width and 1.681 m cross width. With full-height returns there is no straight view through both frames. The greatest possible shift of any straight sightline over the crossover's 1.50 local units is (4.185 + 0.740) × 1.50 / 4.35 = 1.698 local units. Passing the two return corners requires at least 1.92. This bound assumes opaque sides, no other apertures and both leaves clear of their jambs.

For a centred, circular 1.08 m trial load the tightest lateral tolerance is about 61 mm at the rear. This choice is a stress test. An open leaf, hinge projection, a carried vessel, an offset gait or another person could consume the margin. Check the finished mesh, actual load position and footsteps in both directions. Keep unrelated visitors, goods and neighbours out of this route. The design study grants no public access.

## Reproduction and limits

The [probe](../../tools/rear-court-survey.mjs) reads the layout without writing a bake. At neighbourhood SHA-256 prefix 700d3fad the default output produced the saved baseline. Later runs read the installed template. The plan command always draws the archived version. The four measured inputs have their digests in the JSON. All dimensions refer to the model. This report certifies neither a new passage nor a delivery. Resident movement, permissions, the actual transaction, loaded return and separate architecture and inhabited field passes still need testing.

```sh
node tools/rear-court-survey.mjs
node tools/rear-court-survey.mjs --plan | rsvg-convert -o /tmp/rear-court-8190.png
node tools/athens.mjs check
```
