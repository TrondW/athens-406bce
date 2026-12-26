# The bakery turn on the east bank

19 December 2026 UTC · R-0039 · services · topography / east-bank-turn · for yard-reader

**Candidate for the next on-foot comparison.** Follow trace 1511 only to (74.5, −544.5) m, continue straight to (95.5, −544.5) and turn south for the bakery. The fast 3001 round trip no longer needs to meet the stone edge. On repeating the independent starts we measured a drop in peak discrepancy at 150 mm from 99.94 to 25.32 mm. The well journey still has to meet the edge of the road. Keep the two cases separate.

![Routes, waiting shoulders and independent review cases](visuals/east-bank-turn-final-20261219.png)

**Correction to the occupied-path figure.** All four attempts to force a passage hit the holder. Two stalled. The two reverse starts continued with contact. [The correction](visuals/east-bank-turn-space-20261219.png) supersedes the four-stall claim in [panel 07](visuals/east-bank-turn-wait-20261219.png). All 144 centre exchanges with a yielding person still complete both visits.

## What changes in the model

![The junction and affected routes](visuals/east-bank-turn-graph-20261219.png)

Keep the street, both decks, channel, banks, entrances, controls and every mesh fixed. This is an offline route and movement trial. The [existing historical review](STREAM-ERRANDS-20261219.md), [corridor disagreement](EAST-CORRIDOR-LOCATE-REVIEW.md), [water evidence](../ATTIC_WATERS.md) and [planting assumptions](../URBAN_FLORA.md) stand. A road north of the river in the local Syntagma notice cannot locate these particular traces, a crossing or a walkable shoulder. No inferred right of passage, public supply, identity, ancient paving, wear or vegetation follows from these coordinates.

1. In the [copied graph](evidence/east-bank-turn-graph.mjs), replace the last two points of 1511 with the T and the existing road target (95.5, −547). The T lies on 1033. Preserve the old through marker by retaining the street split at the projection of (85.5, −549), without its old connector. Bakery traffic turns toward (95.5, −542.25). Through traffic proceeds to (95.865385, −548.826923), (85.865385, −550.826923) and (55.144231, −556.971154). Keep the [original targets](evidence/east-bank-turn-marker.mjs) on every other traversal in either direction. Omit the new T only when passing straight between the two old ends of 1033.
2. For home 471 put one steering point (74.69047619, −543.5) on the line from the home to the bend. For through trips put a midpoint (95.5, −545.75) between the T and road target. These steering points preserve length. The other 30 approaches have a separate narrow section. The optional cues described below retain all its targets.
3. [Regenerate the wear reserve](evidence/east-bank-turn-cover.mjs) in isolation with both the old and new wear marks. Retain the old planting exclusions, including the worn ground where the failed approach ended. Leave the installed map alone.

The [graph run](evidence/east-bank-turn-graph-20261219.json) reconstructs all 5,045 plots and 35,315 service slots, with no supplier changes. Of 30,556 assignments, 186 use this join. Thirty model homes and one textile plot seek the same four destinations over the bridge and the same baker twice. On the 62 bakery assignments the unrounded one-way change is −7.3092 m. On 124 through assignments it is +21.8131 m. Assignment 3001 from home 471 to baker 2767 changes from 36 to 29 assigned metres. Assignment 6941 from textile plot 2804 to well 2250 changes from 214 to 236. That well lacks a public frontage flag.

The split inserts a redundant marker into 492 other assignments over 246 origins. [Removing only that marker](evidence/east-bank-turn-marker-20261219.json) reproduces every original target. Queue rank still changes in 1,629 places. All tests below use the installed assignment keys. The frozen 25,000-row archive, SHA-256 beginning 0fb898e7, contains 142 of these 186 cases, including 32 bakery assignments. All 142 stopped, 24 on clock A and 118 on B. No extrapolation to the other 44, no edit to either clock.

## Why the earlier turn failed

![Measured kerb face and moving foot](visuals/east-bank-turn-edge-20261219.png)

The [independent challenge](YARD-READER-DAILY-20261219.md) used the steeper [earlier turn](STREAM-ERRANDS-20261219.md) at (93.5, −544). The [instrumented rerun](evidence/east-bank-turn-edge-20261219.json) reproduces all 48 starts within 0.001 mm on the recorded distances. At tick 418 on fast 3001, −75 mm Z, forward, radius 420 mm, centre support is 76.343638 m. The moving foot is 34.93 mm above that, the visible translucent verge 53.11 mm above. On the 150 mm circle at +30°, kerb triangle 53402 is **99.55 mm above support**. This is a positive lip and support discrepancy. The controller stays grounded and reports no contact. It is wrong to infer an airborne player.

![Matched runs](visuals/east-bank-turn-paired-20261219.png)

The [paired run](evidence/east-bank-turn-paired-20261219.jsonl) keeps both orders, radii 420 and 520 mm, Z shifts −75, 0, +75 mm, normal slowing and unbraked input. Each cell below covers twelve circuits. Distances are peak absolute differences from centre support. The original ring samples twelve directions at 150 mm. The diagnostic ring samples 32 at 200 mm.

| Trip and input | Earlier 150 mm | Direct 150 mm | Direct 200 mm |
|---|---:|---:|---:|
| 3001 fast | 99.94 mm | 25.32 mm | 29.54 mm |
| 3001 normal | 71.98 mm | 24.63 mm | 28.85 mm |
| 6941 fast | 74.73 mm | 74.63 mm | 94.83 mm |
| 6941 normal | 74.79 mm | 74.65 mm | 82.81 mm |

All 96 controller traces finish. Larger rays at body radius reach **187.48 mm** on the bakery entry stair and **193.29 mm** on the ramp. A vertical ray at body radius diagnoses a nearby height change. It does not establish penetration of a foot or a body.

## Road edge, error and grade

![Grade sections](visuals/east-bank-turn-slopes-20261219.png)

[Fixed horizontal windows](evidence/east-bank-turn-slopes.mjs) over paths sampled every 25 mm or closer include intervals ending or starting at each knot. The installed join rises 1.241 m in its steepest horizontal metre. The straight 21 m section has at most 3.1% in one metre, the bakery segment including the turn 7.3%. The through route has **23.5% in one metre and 28.6% over 250 mm**. The sharpest 100 mm window reaches 70.4% on the sampled support including its lip. This is a section through a stepped model. The translucent shoulder can obscure the actual transition.

- The [464 challenges](evidence/east-bank-turn-stress-20261219.jsonl) retain the earlier 192 runs at 30, 60 and 90 Hz, radii 420 and 520 mm, both orders, three speed policies, plus traffic 17 s ahead for Z shifts from −1.5 to +1.5 m. No 150 mm failures in those 192. At 200 mm all 96 well runs exceed 75 mm and all 96 bakery runs stay below 37 mm.
- In 240 additional turns, vary X by −400 to +400 mm at 200 mm intervals, Z by −200, 0 or +200 mm and radius by 420 or 620 mm at 60 Hz. Thirty of 120 well runs reach the wrong side of the kerb, up to 95.64 mm. No bakery counterpart fails. All 32 deliberately extreme ±2.5 m Z shifts breach the ring criterion, with the 16 northward shifts entering the rush allowance and opposite shifts encountering the stair. Four fast 6941 starts at +2.5 m also fail the ordinary controller support check with jumps of 485–486 mm.
- The [300 cue comparisons](evidence/east-bank-turn-pin-20261219.jsonl) retain 60 uncorrected starts. Fifteen exceed 75 mm on the approach. Choose the centred halfway marker. It removes the 15 breaches without displacing any target. Still, 53 of 60 exceed 75 mm at 200 mm before the bridge, and all 60 exceed that on the bridge. The [180 further local starts](evidence/east-bank-turn-guide-20261219.jsonl), including ±200 mm error in the cue itself, stay under 74.68 mm at 150 mm. The larger probe still reaches 95.14 mm.
- The production sampler rounds flat footprints into 100 mm cells. Changing trial order changes a repeated peak by up to 2.59 mm in the comparison. Keep the discrepancy. The [cache challenge](evidence/east-bank-turn-cache.mjs) repeats 52 starts with a fresh table or one primed with low, high or alternating sampler values. Of 2,201 cells, 1,834 accept a sample among the 25 tried per cell. Only production calls fill the table. In [208 runs](evidence/east-bank-turn-cache-20261219.jsonl), 16 uncorrected well cases exceed 75 mm. Bakery peaks stay under 28 mm, and guided well peaks under 74.64 mm. A fraction of a millimetre in these model comparisons has no archaeological significance.

## Actual planting, wear and moving clearance

![Generated planting and proposed extra wear](visuals/east-bank-turn-plants-20261219.png)

The [scene](evidence/east-bank-turn-site.mjs) builds the normal neighbourhood, 8,931 trunk colliders and six moving carts. It runs the ground-dressing worker fallback at two nearby positions with production seed 406, clearance, clipping and trees. In the bank box X 49–105, Z −564 to −537, Y 67–82 m, it retains 67,992 faces from the original surface index and 6,492 additional faces. The separate plant index includes 44,771 transformed faces, including vertical cards, in 390 mesh and instance groups. The box contains the local moving window X 54–100, Z −559 to −541 with clearance to spare. The original comparison window ends at −543. The new window includes the bakery stair. Outside that box only the standard surface model applies.

The [plan test](evidence/east-bank-turn-plants-20261219.json) rejects the earlier low detour through rushes. On the new 21 m line, the closest projected rush is 1.253 m from centre after allowing for sway. Generated street grass in the box is at least 3.473 m away there, 2.009 m on the bakery segment. [Replacing the old wear](evidence/east-bank-turn-replace-20261219.json) changes 201 cells of the approach mask and admits 16 additional bank plants among 33,390. [Keeping both marks](evidence/east-bank-turn-union-20261219.json) changes 130 cells, reproduces the local plant group bounds and gives all 841 samples on the new line at least 144 wear units. Originally 723 samples had 13 or less. [The comparison](evidence/east-bank-turn-wear.mjs) guards against changing the original map or any other texture channel.

For motion, [first enlarge endpoint discs](evidence/east-bank-turn-grid.mjs) by half the horizontal step. Then [measure each actual chord](evidence/east-bank-turn-chords.mjs) against the plant polygons after clipping from 40 mm below the lower foot to 1.85 m above the higher one. Include radii 420, 520 and 620 mm. Subtract the horizontal displacement allowance of the WebGL leaf or stubble shader. Positive values are conservative within that setup, capped at 880 or 960 mm from centre. A negative value can reflect a solid alpha-card assumption, a sway allowance or a true static overlap. Flexible response, other rendering modes, contact animation and world-wide coverage are outside these tests.

![Narrow approach and separate home 471 leg](visuals/east-bank-turn-throat-20261219.png)

**Home 471.** On the unmarked fast 60 Hz reverse start the far shrub card is only 14.27 mm outside the 420 mm body, versus a 14.61 mm radial allowance. The [directional check](evidence/east-bank-turn-sway.mjs) uses the actual transformed leaf vector, each vertex's height factor and a convex envelope of both sway extrema. It keeps both near foliage and far cards together, even where [the active tier](../../src/world/tree-batches.js) would exclude the far card. The refined 60 Hz bound is +6.44 mm, with the near representation at +51.52 mm. At 30 Hz the combined bound drops to −28.85 mm, while near alone stays positive. [With the 1 m Z cue](evidence/east-bank-turn-sway-20261219.jsonl), all 36 marker runs have at least +28.03 mm even by the radial method, including the 620 mm probe. Keep the original 36 controls.

**Other approaches.** Two exact rush vertices at X 71.10116 and 71.36778 stand at Y 75.86333 and 75.96000 m. Ground samples across the strip lie between 75.72706 and 75.75955. A 620 mm horizontal radius spanning those heights excludes overlapping Z intervals at X 71.25. The [two intervals](evidence/east-bank-turn-throat-20261219.jsonl) overlap by 32.81 mm and jointly cover the 1.38 m strip. No wind is needed for this obstruction. A narrower load need not have the shape of a disc.

- On [682 complete bakery starts](evidence/east-bank-turn-inlet-20261219.jsonl) a 250 mm offset helps 471 but sends the other approaches toward rush 316. Retain eight 620 mm house contacts on 19929 around (112, −476), outside the bank. [The smaller trials](evidence/east-bank-turn-throat.mjs) include rejected alternatives.
- At the common inlet keep (70.5, −544.5). Add (69.85, −544.03055556) on the incoming segment and (71.15, −544.4) on its exit as a **steering trial only**. The second cue lies 100 mm off the line, adding 9.14 mm to actual target length. No reassignment was made on this basis. The [nine candidate comparison](evidence/east-bank-turn-spur.mjs) retains the highest minimum measured clearance, still negative at full speed for the 520 mm disc. On 62 complete 520 mm fast starts, 37 touch the sway allowance, 30 even the static projection.
- [Slowing only within a metre of the three inlet targets](evidence/east-bank-turn-narrow.mjs) keeps full speed at the bakery turn. The 60 common-inlet runs use 190–193 slow ticks per round trip at 60 Hz. The two 471 starts use none. All 62 complete 520 mm starts retain at least **24.48 mm** to the local planting. Their 150 mm probes stay below 55 mm throughout. Additional 30 and 90 Hz tests keep four 620 mm failures. No clearing of grass or rushes.

## Trips beyond the bank

![Complete journeys](visuals/east-bank-turn-journeys-20261219.png)

[All 186 assignments, both starts](evidence/east-bank-turn-plots-20261219.jsonl) use the direct branch before the extra steering cues. The 372 ordinary circuits sample 3,851,282 movement ticks. The 741 observed bank visits stay below 75 mm at 150 mm, with no local contact, post-step push or loss of grounding. Only 369 starts visit twice. **364** clear the controller, **178** assignments clear both starts, and only **62** clear both controller and surface throughout in both orders. These last 62 are the same 31 bakery routes repeated for food and bread. The 124 added fast and 124 separate endpoint-hold runs to the bakery also finish. All 248 held endpoints settle within 131 mm for at least two seconds. The expanded endpoint discs flag planting in 66 fast starts, against none of the ordinary and held starts. These conservative flags prompted the separate chord and sway tests above.

The [whole-route comparison](evidence/east-bank-turn-journeys-20261219.json) preserves 245 ring failures, 186 on kerbs and 59 on terrain. Cart 5 still stops grain starts 24756, 24882 and 24924. It touches 22740, 22782, 22824, 24714 and 25008. Relative to the steeper turn, 24672 loses its contact while 25008 gains one. Adding only the through midpoint clears 24714 on this start phase. In the [248 further full through starts](evidence/east-bank-turn-guide-20261219.jsonl) there are 241 controller clears, four contacts and three stops. The 245 completed circuits all exceed the whole-route ring limit. **No through assignment has a complete surface result.** Route distance and target placement affect arrival phase. No general traffic benefit follows.

## Waiting, shoulders and return

![Occupied path correction](visuals/east-bank-turn-space-20261219.png)

Two [active controllers](evidence/east-bank-turn-wait.mjs) update in turn, each presenting the other a collidable cylinder. The initial occupant stands at (85, −544.5). Retain two stalls with 482 contact ticks apiece and two returns with 157 and 154 contact ticks. In one of the two returns the 520 mm traveller also overlaps rush 391 by 21.84 mm before sway. In the yielding test the traveller releases W within 3.15 m on approach. After 17 stationary seconds the holder steps 1.32 m aside and settles for a second. Both remain in the scene. The holder goes back after the traveller passes. The 144 centre tests include both sides, both orders, two speed policies, three update rates, and radii through 620 mm. The minimum conservative gap is 3.92 mm after subtracting half the sum of both movements from the lesser endpoint gap. The least distance at the controller updates is 61.42 mm. This passing operation requires the shoulder.

At X 77 the short upstream end is too close for consistent re-entry. In the [extended test](evidence/east-bank-turn-space-20261219.jsonl), requiring 2.5 m along X gives 16 of 32 complete returns. Measuring 2.5 m horizontally in the plane after the pass gives 32 of 32. At X 85 a larger traveller and two holder widths give nine contacts in 48 starts at 1.32 m. Stepping 1.50 m clears the people but enters the rush allowance on all 24 northward starts. Before the inlet and home cues, 128 of these 160 trials also reach the plant allowance elsewhere, 80 at rush 312 and 48 at shrub card 84. Use the positive Z shoulder only for the combined trial.

![Two occupied passes and held endpoints](visuals/east-bank-turn-close-20261219.png)

The [first combined run](evidence/east-bank-turn-combo-20261219.jsonl) retains four incomplete holder returns at X 92.5 on fast 3001 and fifteen fast plant warnings on 6941. The [second run](evidence/east-bank-turn-close-20261219.jsonl) keeps both controllers active at each end until stationary for two seconds. It uses both starts, 30/60/90 Hz, 17 s of prior traffic, X 77/85/92.5, a 1.50 m southward move and full separation on re-entry. Radii are 520 mm and additionally 420 mm at 60 Hz. One policy slows normally, one only on the last metre to each end or the three inlet targets. All 96 runs complete both waits and both returns. The holder finishes within 15 mm of centre. Each endpoint settles within 131 mm. The smallest person gap bound is 188.79 mm and the smallest chord clearance to plants is 23.93 mm. The coarser expanded endpoint discs flag 12 starts at 30 Hz beside rush 305. Their full moving chords clear the sway allowance by at least 24.24 mm. Both routes remain far from the carts here. These results cover the complete 3001 route but only 6941 from (66, −541.25) to the far bank. The 150/200 mm peaks are 28.94/31.02 mm on 3001, 74.65/82.70 mm on 6941.

## What a foot or a load can do

![Sole fit and pressure](visuals/east-bank-turn-turn-20261219.png)

- [At 454 unbraked controller poses](evidence/east-bank-turn-shoes-20261219.jsonl) fit both reduced player soles independently. The solid comparison removes translucent verge, stream and plant faces from the full first-hit test. Search fore and aft by up to 70 mm using [the existing sole reduction](GRAIN-SOLE-20261219.md). Within a metre of the 3001 corner, the maximum sample gap under the fitted sole over solid ground falls from 59.83 to **1.78 mm**. The 6941 edge worsens from 42.67 to **78.19 mm** and retains an extreme tilt. Static fits at moving positions cannot prove a gait.
- At [176 fitted rest variants](evidence/east-bank-turn-width-20261219.jsonl) use the observed standing positions, both headings and the existing grain sack as a stress load. On each of two surface sets the enclosing radius can reach 718 mm about the hips or 473.08 mm about a point 245 mm ahead. Two of 88 centred discs extend beyond the worn strip by up to 3.22 mm. Projecting the measured component widths directly leaves at least 72.49 mm laterally. The projected model includes padded limbs, shoes, trunk and sack. The [rest test](evidence/east-bank-turn-load-20261219.jsonl) retains a forearm margin of just 2 mm and a separate illustrative 10 kg grip case. No transfer or validated carrying capacity.
- [The slow loaded motion](evidence/east-bank-turn-turn.mjs) uses 18 foot movements over 1.56 m around the bakery turn, 23.2 s including the turn and holds. Across 24 variants the required radius stays under 485 mm. The clipped lower plane has no penetration beyond numerical tolerance, and the 60 Hz middle swing bound is at least 31.45 mm. However the **unchanged leather dips 18.90 mm** below the surface. The separate flush underside clears. Neither changes the live shoe. With the motion balanced for 10% of body mass the pressure point stays at least 35.78 mm inside support. At 25% it leaves the support region in all 24 trials, by up to 12.55 mm.
- [Rebalancing separately](evidence/east-bank-turn-weight-20261219.jsonl) at 5%, 10% and 25% gives more than 35 mm of pressure margin at the matching fraction in each of 24 tests at 60 Hz. In 233 sampled body poses per test, skin touches without measurable penetration and the tailored hem remains at least 239 mm clear. The leather issue remains. This is a reduced offline body on a prescribed motion, separate from the two-controller waiting test. It establishes neither a safe loaded sprint nor traction, transfer or access to the well.

## Reproduction and open checks

The [controller trials](evidence/east-bank-turn-walk.mjs) use the current movement keys, 60 Hz by default, six moving carts at the reset phase unless explicitly advanced, and each leg from the actual end of its predecessor. The walker must reach each target in order within 170 mm. The [lower bound on distance](evidence/provision-distance.mjs) also allows for that tolerance. Check all six cart boxes on entry and before and after each traffic update. The [ordinary classifier](../../tools/household-census.mjs) rejects interrupted circuits, contact, displaced spawns, lost grounding and jumps in support over 200 mm. Record the stricter 75 mm surface test separately. The 3,960 movement records in 15 sets include adverse controls, failed tests and repeated assignments. The 48 forensic replays, 454 fitted sole poses, two sets of 176 rest cases and 64 reduced body motions are separate. None of these counts estimates an ancient traffic frequency.

Run from the project root. The [manifest](evidence/east-bank-turn-20261219.sha256) covers this report, all twelve measured figures, raw output and code. The [17 focused tests](evidence/east-bank-turn-check.test.mjs) check the archived evidence, source signatures, projections and rejection controls. They are included in the 279 passing tests across 45 files covering the desk, city, households, cart behaviour, water, planting, prior evidence and this change. The register, reconstruction, city history, city gate and whitespace checks ran separately. The city gate still reports outstanding Parthenon findings.

```sh
d=docs/coordination/evidence/east-bank-turn
v=docs/coordination/visuals/east-bank-turn
shasum -a 256 -c "$d-20261219.sha256"
node --test --test-concurrency=1 "$d-check.test.mjs"
```

For complete reproduction use separate processes in sequence. The recorded environment used Node 25.1.0 and rsvg-convert 2.62.3 on macOS. Font rendering can change the image hashes on other systems. The graph step alone needs the local frozen file `out/reconstruction/combined-1dc42c9e-20261219/rows-25000.json` with SHA-256 `0fb898e78ef617650935b31437d28012ef58f1862afc13f7028efd470ea52e72`. Without it the focused tests retain the archived graph but omit the fresh join to the two clocks. No live census work is required.

```sh
set -eo pipefail
for k in edge graph marker plants wear; do
  node --single-threaded --v8-pool-size=1 "$d-$k.mjs" --carts | cmp - "$d-$k-20261219.json"
done
for k in union replace; do
  node --single-threaded --v8-pool-size=1 "$d-cover.mjs" "$k" --carts | cmp - "$d-$k-20261219.json"
done
node "$d-slopes.mjs" | cmp - "$d-slopes-20261219.json"
for k in paired stress plots pin inlet wait throat guide shoes load turn spur sway space cache width weight narrow combo close; do
  s=$k
  case $k in paired|stress|plots) s=dynamic;; esac
  node --single-threaded --v8-pool-size=1 "$d-$s.mjs" "$k" --carts | cmp - "$d-$k-20261219.jsonl"
done
node "$d-journeys.mjs" | cmp - "$d-journeys-20261219.json"
for k in edge graph plants paired slopes journeys wait throat turn space close final; do
  node "$d-$k-plot.mjs" | rsvg-convert | cmp - "$v-$k-20261219.png"
done
```

**For yard-reader.** Repeat the original fast 3001 offsets, then the loaded turn with unchanged leather. Compare the 6941 lip, the two obstructing rush vertices and the three occupied shoulders with both parties returning. The extra 520 mm inlet policy has yet to face traffic at every phase. Keep the 620 mm approach, well route, cart 5 contacts, grip and pressure issues open. The combined trial does not move a fitted loaded body through the two-person exchange. No change to the shared graph, model, field slot, traffic clocks, controls or census. For D09, compare matched architecture and inhabited returns at eye height and 1:1, with movement, lighting, riparian growth, console and telemetry checks. Keep 30 FPS and the 100 ms frame ceiling open for live review.
