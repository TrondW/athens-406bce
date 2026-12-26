# Fix the rough opening and measure the timber

19 December 2026 UTC • R-0039 • lobby-turn for topography on services • geometric comparison of the [fitted trial](../DOOR-JAMB-20261219.md) returned by [yard-reader](../YARD-READER-ATLAS-20261219.md). No change to a model, claim, historical width or service count.

![Limiting half section and separate north and south projections](../visuals/lobby-turn-profile-20261219.png)

The [replay](lobby-turn-limits.mjs) compares the two [inputs](door-jamb-trial.json) and [measurements](yard-reader-atlas-jamb.json), checks all five links against the returned mesh witness and prints [the constraints](lobby-turn-limits.json). Dimensions in mm. Within each fixed rough opening of half-width H place a symmetric lining of width w at depth n from the partition centre. The perpendicular distance from a straight path through that section at angle θ and lateral offset b to the nearer post, less radius R, is bounded below by

    (H − w − |b|) cos θ − |n sin θ| − R.

For a symmetric section the worst combination occurs on one side of one face. The minimum on each straight portion is at an endpoint. The bound decreases monotonically up to 8° and 21 mm, so the joint limit covers both signs and all smaller values in the isolated slot. The 160 mm reading is the reviewer's witness inside the old bevel. It does not bound the old post's full projection. Its 30 mm high rectangular pad extends to 185 mm and gives a still tighter constraint near the ground.

Keep NW2 and NE3 at H = 520 and R = 420, SW1, SW2 and SE4 at H = 620 and R = 520. With the 8° and 21 mm objection combined, the southern wall allows at most 73.89 mm of lining at centre and 47.89 at the far end of the pad. Even a 60 mm rectangular replacement fails there. The trial retains each installed axis and both rough cuts of the **fitted comparison**. Keep the post 60 mm thick through 90 mm about centre, taper it to 40 mm at each face 170 mm away and taper its pad to the same 40 mm at 185 mm. The pad covers the post footprint. The head remains fully supported on 130 mm of adjacent masonry at each end in the comparison's geometry. Any load transfer, strength, joints or historical form remain open. The post section falls from 27,200 to 17,900 mm². The northern 1,040 mm body cannot clear its bare opening at an angle even with the posts removed.

At zero angle and offset the proposed limiting margin is 40 mm. At 8° with 21 mm offset either way the limiting near-side margins are 8.46 mm north and 7.49 mm south. An offset of 29 mm at 8° fails in the south. A 12° approach at 21 mm fails in both halves. This is a design bound for one internal slot. Full sweeps, supports, opposing movement, closed street leaves, NE pavement and both SW turns require separate tests.

Run at the project root with pacing blocked.

~~~sh
set -eo pipefail
e=docs/coordination/evidence
for f in door-jamb-control door-jamb-trial yard-reader-atlas-jamb lobby-turn-limits
do
  node --single-threaded "$e/$f.mjs" | cmp - "$e/$f.json"
done
node --single-threaded "$e/lobby-turn-profile.mjs" | rsvg-convert > /tmp/lobby-turn-profile.png
~~~
