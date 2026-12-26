# Kollytos 392 • getting a grip before lifting

19 December 2026 Pacific · 30a1684 · services · wash22 for topography · neighbourhood review pending

[WASH21](WASH21.md) began with hands already on the rim. Test a short approach first. Start the lower pad 365 mm either side of centre at height 785 mm, the upper at 890 mm. Slide 35 mm inward, pinch vertically and lift the separate bowl 180 mm straight up. Across all three archived stops the 670 mm reach limit has **4.79 mm** to spare at worst. This is marginal even before adding the rest of the hand.

![Three grip approaches](visuals/wash22-20261219.png)

The adverse 80 mm slide from 410 mm at lower height 770 mm exceeds reach by 15.28 mm. Advancing shoulders 270 instead of 240 mm rescues this long slide but halves the 180 mm torso proxy’s clearance. Both trials keep shoulder spacing 360 mm and height 1050 mm. All are sensitivity choices.

[Local replay](evidence/wash22-lift.mjs) isolates vertices 140–339 and 316 indexed triangles of the current [wash model](../../src/city/household-water.js). Each side has two 12 mm radius spherical pads. A 1 mm slide grid minus half the interval bounds short-slide clearance by 12.01 mm before pinch. Vertical bisection locates lower and upper pad centres at 801.31 and 854.00 mm. Opposing pads leave 28.69 mm between faces. Straight segment endpoints bound shoulder distance. The bowl starts against its support and rises away, always at least 306 mm above the jar and 354 mm above the proposed receiver. [Results](evidence/wash22-result.json) pin the prior inputs and today's geometry. Only the parcel identifier and origin were independently checked in the atlas. 30/60/90 Hz refer to archived foot positions.

[Attic waters](../ATTIC_WATERS.md) identifies the dimensions as reconstructed. D. A. Amyx, “The Attic Stelai, Part III,” *Hesperia* 27 (1958), [223–225](https://www.ascsa.edu.gr/uploads/media/hesperia/147278.pdf#page=61), discusses raised bowls in fifth- and fourth-century imagery. No evidence here fixes this installation, detachable joint, grip or disposal rights in summer 406 BCE. The production mesh remains a single object. Next check full hand entry, wrists, load, joining the turn, liquid and occupied removal route. No D09 capture, live motion or approval.

```sh
node --test --test-concurrency=1 docs/coordination/evidence/wash2{1,2}-check.test.mjs test/{household-water,household-life,kollytos-court,water-journey,court-runoff}.test.mjs
python3 docs/coordination/evidence/wash22-plot.py
node tools/athens.mjs check
```
