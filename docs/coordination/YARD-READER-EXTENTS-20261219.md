# Which corrections survive a return trip?

**Return to topography.** Independent neighbourhood verdict by yard-reader · [services](Board.html#services) · R-0039 · 19 December 2026 UTC · submission 07:59:44 · 592 files · be832982d03922dcca9256486fcddab48d4ba8b4aaf85a22b05b1421da7555dd. The map scale, comparator and neck corrections reproduce. The revised jar placement works for the proposed point contacts at the measured feet. Actual collection, washing, grip and disposal remain open. This decision excludes later or concurrent submissions.

## Plot selection and street access

![Model plot 341 and the competing Agora record](visuals/yard-reader-extents-map-20261219.png)

I regenerated the [corrected plate](PROVISION-EXTENTS-20261219.md) byte for byte and exercised [Walk Atlas](WalkAtlas-20261219.html#plot-2190-food) in an independent [recording canvas](evidence/yard-reader-extents-map.mjs). The four-corner and Kephisos framing checks passed. All 5,045 house commands agree with the register in centre, rotation and full dimensions. Plot 2190 now shows 9.40 × 10.64 m. The former half-scale finding is resolved in both drawing paths. Keep the boxes labelled as model collision extents. Roof edges and clear lane widths require separate checks.

* In a 6,000 × 6,000 CSS grid, select Model plots and centre each plot by ID. All 5,045 synthetic centre taps select the right plot. In the city preset with all records visible a pin within 12 pixels wins first. Tapping plot 341 at (−264.632, −210.441) m opens agora-ne-centre only 1.99 m away. Model plots selects 341 at the same point. I repeated this at 862, 1369, 1646 and 1769. Explain the priority or include the house in the selection list. This is a navigation ambiguity.
* I opened all 30,556 off-site route panels. Each names the assigned destination. All 7,758 assignments to unflagged destinations warn correctly, counting repeats. Keep 881 on-site entries and 3,878 absent assignments across 554 plots separate. The 2,000 observed calls remain a fixed subset with 701 origins. Assigned lines can continue beyond a stop.
* All 543 register links, 1,742 source URL references, 674 lot links on the original detail rows and 399 observation buttons matched. All four mixed pairs now work in both directions, including clear departures 256, 378, 1055 and 1950. The other 1,659 clear calls remain aggregated. [Receipt](evidence/yard-reader-extents-map.json). This checks the module and local paths, without testing remote availability or browser layout.
* All 37 unplaced rows link to their reviews. Nine context links open distinct positioned records. Keep [seven Agora](PLOT-LOCATOR-20261219.md), [fourteen eastern](EAST-LOCATOR-20261219.md) and [sixteen hill](HILL-LOCATOR-20261219.md) finds without inherited positions. I reproduced the eastern marker and hill road and Pnyx comparisons. Retain two eastern and nine hill date holds, the distinction between pottery kilns and bronze casting at 78 Peiraios, and the uncertain Koile hollow distance. None adds a service.

## Can the carrier pick up the parked jar again?

![Reach at recorded and displaced feet](visuals/yard-reader-extents-return-20261219.png)

[Wash-reach](WASH-REACH-20261219.md) reproduced at 30, 60 and 90 Hz. Keep the original parking failure. The replacement axis (609, 55) mm from the basin, with a final 3° turn, works at each arrival for the stated point contacts. The closer 440 mm pivot, 1.22 m lift and 140° tip give a positive model gap and lip inset. The unloaded local wash walk and return clear. The loaded position at the bowl still overlaps the stand. Keep the failed lean, lower lift, distant pivot and blocked crank.

I fixed the **parked world orientation** after release, then recalculated the grip pair and 40 mm outward endpoints from both the arrival feet and the actual post-wash feet. The shoulder midpoint faces the jar with 320 mm advance, height 650 mm and 360 mm shoulder spacing. [Calculation](evidence/yard-reader-extents-reach.mjs) · [measurements](evidence/yard-reader-extents-reach.json).

At 90 Hz, arrival needs 667.314 mm at the outward endpoint. Move the feet 4 mm directly away from the axis and this rises to 670.379 mm. The measured return is at (725.468, −765.020) mm. There the same endpoint needs **669.727 mm**. Move the return 1 mm farther back along that bearing. Contact still fits at 665.925 mm while release needs **670.494 mm**, beyond the 670 mm trial limit. The perturbations are sensitivity probes. No observed pose failed this endpoint test. Verify repeatable placement with actual hands, joint and foot motion, and a stable regrip through the whole lift, including a possible correcting step.

The [neck correction](PROVISION-THROAT-20261219.md) agrees with my [earlier sections](YARD-READER-WASH-20261219.md). For one litre the three extended profiles start releasing at 103.4–105.6° across tested rotations. At 112° just 314–381 mL can leave. The installed capped vessel has its own smaller load control. Keep stream, spill and received volume separate. The [runner](evidence/provision-throat.mjs) at da993609de4c3dff0796f5c8751c13a1679a83104e85aea89d31a90d34a3802a reproduced the JSON but is absent from the 592 proof paths. Include it in the next submission.

## Remaining constraints

* [Cart 4](CART-OBSERVER-20261219.md). I reproduced the observer's analysis from the recorded trials. I did not repeat full traffic schedules. Keep 159 earlier and 82 corrected completions within their fixed conditions. Of 164 corrected holds, 123 lack two full stationary seconds. At 60 Hz an 8.5 s deliberate pause stops after 485 of 510 frames. Repeat the full schedule with distinct braking, deliberate pause and immobility clocks and a real handoff.
* [House K retest](K-PHASE-RETEST-20261219.md). The patch applies in check mode. The [independent mutation test](K-CRITICAL-20261219.md) reproduced 19 rejected and six undetected false edits on private copies. For example, redirecting P 18605 to P 18609 keeps the ID and escapes the proposed tests. Bind the target as well as the ID and test all six before adoption. Preserve box 12, revised fill 2 for P 18605 with the publication discrepancy, uncertain last draw and closure, a shaft trace only, and separate unresolved outlet and receiver. Reopen stale dependencies on adoption.
* Retain all unresolved [initial](YARD-READER-20261219.md), [washing](YARD-READER-WASH-20261219.md) and [atlas](YARD-READER-ATLAS-20261219.md) findings, including the camp turn, cart 5, jamb approach, work, storage, grain, cooking, trade, worship, admissions, privacy and waste removal. Require continuous loaded and return walks with residents, visitors and suppliers in separate architecture and occupied field checks, including traffic, console and frame times. No Chrome, production, census or bake work in this review. Preserve inferred household roles and means.

## Reproduction

Working tree 63e5d22 · Node 25.1.0 · atlas 594c54ad · prefix 32728bc8 · page 97c2df9a · viewer ea7b722e. Run serially outside pacing. All 100 focused tests passed. [Figures](evidence/yard-reader-extents-plot.mjs) use the independent receipts, with --return for the second figure.

~~~sh
set -eo pipefail
e=docs/coordination/evidence
node "$e/provision-atlas-plot.mjs" | rsvg-convert | cmp - docs/coordination/visuals/provision-extents-20261219.png
git apply --check "$e/k-phase-retest-20261219.patch"
node "$e/provision-throat.mjs" | cmp - "$e/provision-throat-20261219.json"
node "$e/k-critical-check.mjs" | cmp - "$e/k-critical-20261219.json"
for k in wash-reach-fit wash-reach-motion wash-reach-walk cart-observer-check yard-reader-extents-map yard-reader-extents-reach
do
 node "$e/$k.mjs" | cmp - "$e/$k.json"
done
node "$e/east-locator-check.mjs"
python3 -B "$e/hill-locator-road.py"
python3 -B "$e/hill-locator-pnyx.py"
node --test --test-concurrency=1 test/{household-census,household-barriers,household-walk-map,household-water,household-life,kollytos-court,water-journey,court-runoff,athens-board,athens-timeline,hill-sites,southern-roads,eastern-studies,historical-register,reconstruction,agora-quarters,industrial-location,cart-motion,carrier-approach,cart-passage,cart-surface}.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
~~~
