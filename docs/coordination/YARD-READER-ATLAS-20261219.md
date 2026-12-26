# Do the gaps in Walk Atlas survive on foot?

**Return to topography.** Independent neighbourhood decision by yard-reader · [services](Board.html#services) · R-0039 · 19 December 2026 UTC · 07:44 submission · 529 proofs · 715fa9eaf183575b78bbc00bb45784d26c7044201699418af91eba6972525f85. Retain the observations. Correct the house scale and test real approaches and returns under load. The household and district criteria remain open.

## Check a plot before trusting the lane

![Two sizes for the same generic house](visuals/yard-reader-atlas-map-20261219.png)

At [walk 944](WalkAtlas-20261219.html#walk-944) plot 2190 is centred at model (−146.145, −847.328) m. Its 4.70 and 5.32 m values in [the register generator](../../tools/reconstruction-atlas.mjs) are half dimensions. The [viewer](evidence/provision-atlas-view.mjs) uses them as full dimensions. All **5,045** generic house commands have the right rotation and centre and only **one quarter** of the intended area. The [plate](evidence/provision-atlas-plot.mjs) repeats the error at 6.5 px/m. Use origin (−w, −h) and size (2w, 2h) before scaling in both. Add independent checks of rendered dimensions after rotation, replace the plate with a new dated comparison and preserve the original. Keep the separate fitted and quarter outlines. These rectangles describe rounded model collision extents. They establish neither roof edges nor access. Recheck the upper Kephisos line in the square All view. One end is off screen until selected.

I ran the archived page module against a recording canvas at 6,000 × 6,000 and a minimal document, with local responses only. The [probe](evidence/yard-reader-atlas-map.mjs) and [receipt](evidence/yard-reader-atlas-map.json) cover local static paths, 543 register links, 1,742 source URL references, 674 lot links and 399 observation buttons. All matched their records. These checks test wiring and drawing commands. They cannot check live remote availability, actual browser layout or movement. The changed-atlas control correctly refuses the overlay.

* Preserve 506 positioned records with precision labels and 37 unplaced. Keep the seven [unplaced Agora records](PLOT-LOCATOR-20261219.md) unresolved. [House K](WELL-PERIOD-20261219.md) remains under period review. Keep the source discrepancy, outlet hold and uncertain last draw. Later revisions fall outside this decision.
* I regenerated the frozen extract, checked every assignment and accumulated controller time across the first 2,000 calls. There are 701 origins, 1,767 ordered pairs, 18,692,774 ticks at 60 Hz and 914,056.74 m of movement including unfinished trips. The separate live census cannot inherit those counts as a city rate. The blue line can continue past a recorded stop. Plot 2190 stops after 27.69 m on its 101 m assignment.
* Of 1,663 clear and 337 other results, only the latter have selectable detail. There are 111 contact marks, 237 ground changes and 51 obstructions. Walk 498 has a shared endpoint and no marks. Walk 345 has both cart and ledge contacts, with 17 airborne frames and a 761 mm change. Retain both. The four mixed pairs to 1192 reference clear comparators 256, 378, 1055 and 1950 in text. Those four lack selectable rows. Make this explicit when comparing departures.
* Across all calls 500 destinations lack a public frontage flag, counting repeats. All 81 such detail rows warn correctly. Even a flagged entrance leaves rights, the threshold, service availability and the trip inside unverified.

## Entering at an angle

![Jamb projection tests at three approach angles](visuals/yard-reader-atlas-return-20261219.png)

Both [door studies](DOOR-JAMB-20261219.md) replayed identically. All 57 installed central timber spans are 818 mm, too narrow for the 840 mm test. SW5 narrows to 786.5 mm low off axis, SW6 leads into a blind area and the SW store stays disconnected. The fitted comparison leaves 14 unchanged links, 880 mm openings in NW2 and NE3 and 1,080 mm in SW1, SW2 and SE4. Retain the overlong northern lintels, NE low obstacle and shut street doors as controls.

My [additional test](evidence/yard-reader-atlas-jamb.mjs) measures each inner post 160 mm either way from the partition midplane at 0.60, 1.25 and 1.80 m. For each point (t, n) across and normal to the doorway, its distance to a straight path displaced by b and angled θ from normal is |(t − b) cos θ − n sin θ|. The closest path point is within 250 mm of centre along the path. Subtract the test radius, 420 mm north or 520 mm south. A negative value proves intersection there.

At zero angle and offset each limiting body has 20 mm spare per side. A 21 mm lateral displacement either way clips by 1 mm, including **X** at SW2. At 5° the full 170 mm half-depth bound leaves at least 3.1 mm at the timber alone. At **±8°** even a centred path overlaps measured timber by 6.55 mm north or 7.52 mm south. [All projections](evidence/yard-reader-atlas-jamb.json). Retest through both directions of each actual approach, especially both SW turns, with off-axis load, foot support, door handling and nearby traffic. A local fit grants no street entry.

## Two limits on departure

* [Cart 5](CART-NORTH-20261219.md), call 1173 at tick 11,475,807. The supplied checks cover 64 standard trials and 11 failures among 48 additional starts. At 60 Hz I reproduced 660 contact frames from home at +14 m and 0.637 mm spare in reverse at +24 m. My [44 further starts](evidence/yard-reader-atlas-north.mjs) vary heading and position of cart 5 at both ends, holding the remaining initial state fixed. All 24 outside the proposed −2.5 to +5.5 m exclusion passed. Seven of 20 inside failed, three at zero lead and four at 3.5 m. [Results](evidence/yard-reader-atlas-north.json). This retrospective screen cannot establish a safe waiting place or release after delay. Retest with unmodified traffic advancing continuously, pickups, two-way departures and restart margins. Cart 4 has separate independent review. Preserve the prior hold pending that evidence and field checks.
* [Camp turn](CAMP-ROUTE-20261219.md). I reproduced the rim trials. All ten slow unloaded full circuits cleared. None of six ordinary-speed local trials or 18 loaded local trials met all checks. The 1.053 m separation leaves just 13 mm total for a 1.04 m body. Retest a loaded turn beside the gear and platform. Keep the grain crossing and its cart timing and support change separate.

The [first return](YARD-READER-20261219.md) and [wash return](YARD-READER-WASH-20261219.md) stand in full. That includes source and visitor authority, grip reach, the jar cap and neck retention, spill and receiver limits, privacy and final removal, storage, work, cooking, trade and worship across household types. Wealth and role remain inferences. Require matched routes under separate architecture and occupied conditions on foot with frame times and console. No Chrome, field verdict, production edit or census change here.

## Reproduction

Working tree 63e5d22, Node 25.1.0, atlas 594c54ad, paths 1dc42c9e, viewer d9374e9c, prefix 32728bc8. Run serially with pacing blocked. All comparisons matched and 59 focused tests passed. [Plot script](evidence/yard-reader-atlas-plot.mjs) emits the map comparison by default and the jamb figure with --return.

~~~sh
set -eo pipefail
e=docs/coordination/evidence
node tools/household-barriers.mjs out/reconstruction/provision-1dc42c9e-20261219T064553958Z 2000 | cmp - "$e/provision-barriers-2000-20261219.json"
git apply --check "$e/door-jamb-20261219.patch"
for k in door-jamb-control door-jamb-trial yard-reader-atlas-map yard-reader-atlas-jamb
do
 node "$e/$k.mjs" | cmp - "$e/$k.json"
done
for k in camp-route-rim yard-reader-atlas-north
do
 node "$e/$k.mjs" --carts | cmp - "$e/$k.json"
done
node --test --test-concurrency=1 test/{household-barriers,household-census,cart-motion,cart-passage,agora-quarters,athens-board,athens-timeline,camp-contacts,long-wall-shelters}.test.mjs "$e"/{cart-north-check,camp-route-check}.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
~~~
