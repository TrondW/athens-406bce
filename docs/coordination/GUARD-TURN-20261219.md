# How much room does a carrier need at 1462?

19 December 2026 UTC · R-0039 [services](Board.html#services) · guard-turn for topography · private study for yard-reader

**One slowly moving carrier fits the reconstructed bend. Keep the house private and the existing street unchanged pending review.** The earlier 320 mm setback clears all 40 local loaded legs I tested, even though the reviewer's circular 540 mm test fails at ±25 mm. A second trial clears that stress test with revised steering and 70 mm less protection in front of clay vessels. Neither trial accommodates opposing walkers on the same line.

[Home 1462](../Reconstruction.html#lot-2225-3364) is the generated Kollytos lot `lot-2225-3364`. Both modeled landings face front. The route passes the rear wall. The [access record](evidence/guard-turn-ward-20261219.json) says `public: false`. These are measurements in the summer 406 BCE model. They cannot identify an ancient lane, household, commercial activity, permitted visitor or customary load. No doorway, public right or historical dimension follows from a surviving test.

## Who uses this corner in the model?

The atlas associates the house with `south_kollytos_street`. The [neighbor list](evidence/yard-reader-daily-guard.json) places homes 3134, 1468, 1469 and 4053 next to it. The eight origins are seven homes (1445, 1461, 1468, 1469, 4053, 4064 and 4524) and oven 3141. The [service choices](../../tools/household-routes.mjs) lead to well 2284, shrine 2240, grain 1493, produce 1492, textiles 1969 and bread 3124. In each case the general food and specific produce choices follow the same line. **56 assignments give 48 distinct paths**, each tested in both directions. These hypothetical errands do not measure visit frequency.

All six destination records use front landings. Shrine 2240 and textiles 1969 lack the public flag. Approach does not establish permission to enter, collect water, worship or buy goods. These routes keep the adjacent house out of the path.

## Why the two sides disagree

![Installed rear and trial guard with the terrace contact](visuals/guard-turn-control-20261219.png)

I repeated the [reviewer's 30 circuits](YARD-READER-DAILY-20261219.md#the-rear-corner-of-1462), keeping the three intermediate targets, five common Z offsets, both starts, 60 Hz and six moving carts. The [control replay](evidence/guard-turn-control-20261219.json) matches all frame counts, contacts, turn ticks and closest distances at the two requested heights. Both 420 and 500 mm radii clear all 10 circuits each. At 540 mm only the two centered trials clear.

* At −25 mm along Z, the house guard takes two updates from one start and one from the other.
* At +25 mm, the controller reports no contact. At (224.436878, 342.030856) the swept body reaches terrace 455 face 51. The sample overlap is 0.816 mm at both heights. The moving chord reaches 0.869 mm.
* At +50 mm the reverse start reaches 23.36 mm overlap on the chord. The original graph line also intersects the terrace with the ordinary 420 mm body, even if the lower guard is pulled back.

The [sweep](evidence/guard-turn-sweep.mjs) clips installed triangles to a vertical interval and measures segment distance to their closed XZ projections, including thin edges. The review samples use support +200 to +1,720 mm, then both ends 75 mm higher. The wider screen uses the lower of each pair of supports +125 mm and the higher +1,795 mm. Each chord covers a controller update. The screen tests flexible vegetation separately and caps reported clearance at 200 mm. The [loaded scene](evidence/guard-turn-site.mjs) includes the ordinary houses, fittings, road and living prop groups, flora, 8,931 indexed trunks and nine optional ground tiles. No far house proxies or shader displacement are used.

## Bound the change by the loose fittings

![Offset sensitivity and the nearest pottery face](visuals/guard-turn-trial-20261219.png)

The [earlier study](DOOR-PRIVACY-20261219.md) measured the arch 7 stone base 591.2 mm behind the installed lower guard. The new survey also clips loose dressing across the full guard width between its base and the upper guard. Instance 96 of `house-work-clay` reaches 406.1 mm behind the original edge. A 440 mm change would leave part of the clay outside the guard. I rejected that trial. At 390 mm the reserve is **16.1 mm to clay** and 201.2 mm to the stone base. At 320 mm it is 86.1 and 271.2 mm respectively.

The [second trial](evidence/guard-turn-trial-20261219.json) moves only the lower rear edge in memory. It holds the front, width, height, yaw, visible meshes and entire upper guard fixed. Its three targets are (224, 342.166), (224.5, 341.916) and (225.3, 341.666), each 34 mm north of the earlier trial. At 540 mm with −25, 0 and +25 mm steering errors, the installed guard with new steering clears 0/6, the 320 mm guard with new steering 2/6, the 390 mm guard with previous steering 4/6 and the combined trial 6/6.

| Moving controller test | Clear / attempted | Smallest margin to a guard | Smallest margin to hard mesh |
|---|---:|---:|---:|
| Three radii, through ±25 mm along Z | 324 / 324 | 30.2 mm | 29.8 mm |
| Same series including ±50 mm | 540 / 540 | 6.7 mm | 7.0 mm |
| 540 mm, all 64 corner combinations of independent ±25 mm X and Z offsets at the three targets | 512 / 512 | 17.0 mm | 19.8 mm |
| 540 mm, common ±75 and ±100 mm | 0 / 8 | Contact | Up to 37.3 mm overlap |

The first two rows are nested. They include both directions, 30/60/90 Hz, ordinary walking, strolling and slowing near targets. I shifted the starts and far targets in opposite directions and repeated the circuit from farther out so the body enters the bend moving. The third row uses both starts, ±50 mm start shifts, 60 Hz slowing and 30 Hz ordinary walking. All eight 420 mm controls beyond ±50 mm still clear. These finite probes give no universal tolerance.

## The fitted sack and the smaller parcel

![Sack held at both sides and measured clearances](visuals/guard-turn-carry-20261219.png)

The [pose study](evidence/guard-turn-carry-20261219.json) takes the 420 mm controller traces and fits the outward and return legs independently. It uses the [existing foot placement](evidence/load-turn-plan.mjs), the 18-point outlines of both installed sandals, the actual terrain triangles and a [two-arm solve](evidence/guard-turn-pose.mjs). The loaded steps are slower than the controller, about 32–34 seconds per local leg. The experiment does not include a loaded 180° reversal.

* The larger test uses the [generated 106-face sack](evidence/quay-hands-cloth.mjs), its two supporting palm positions and a center 500 mm ahead of the pelvis. Its horizontal enclosing radius is 218.4 mm. The shell reaches up to 663.4 mm ahead of the reconstructed walking axis. The elbow centers sit 351.4 mm to each side. Including the modeled upper arm radius gives a 407.4 mm lateral reach. The circular stress test reserves 540 mm in every direction.
* The smaller test uses the [3.2 litre parcel model](../../tools/grain-carry.mjs), with a 136 mm outer radius and nominal 365 mm offset. The assigned mass in each case is one tenth of body mass, a sensitivity assumption independent of volume.
* The [fit checks](evidence/guard-turn-carry.mjs) test reach, arm and leg separation, planted support, projected pressure, signed clearance to guards, hard faces, plants and moving carts. They include 75 mm above and below the body and cargo bounds. An initial upright cylinder around a whole arm reached guard or mesh on 21 legs. Each tight segment was covered again in eighths, retaining the first readings. This removes empty space around the elbow while covering the entire joint span.

The 320 mm case cleared 20 sack and 20 parcel legs. The 390 mm case cleared 36 sack and 20 parcel legs. The additional 16 are 30 and 90 Hz checks at ±25 mm. All 190,892 fitted poses retained support. Minimum pressure margin was 37.2 mm. Two 90 Hz solutions failed initially. One converged with smaller corrections, one also required a lower starting pelvis. Both retained the same feet, mass, timing, link lengths and acceptance limits. This offline fit assumes advance knowledge of each path. It does not verify balance during a sudden dodge, cloth, grip strength, local friction or the rendered animation.

## What changes with a longer approach?

![Eastern steering targets, grass extent and return counts](visuals/guard-turn-east-20261219.png)

The [full 390 mm replay](evidence/guard-turn-routes-20261219.json) retains the 56 service assignments from eight origins, with both starting ends. All 112 controller returns completed. All also crossed grass card 360 on the continuation toward (230, 341.25). That point itself lies 56.9 mm inside the 540 mm clearance bound. The [eastern screen](evidence/guard-turn-east-20261219.json) includes the 16 installed triangles. Optional ground tiles regenerated with the trial guard produced the same local fragments. The [grass material](../../src/world/athens_flora.js) uses opacity cutouts and wind. The flag concerns a triangle. Whether a visible blade would touch the walker remains open.

I left the grass in place. With the first avoidance turn, 11 of 180 tests clipped terrace 455 faces 89–90. All 11 failures occurred at ordinary speed with the 540 mm radius. The [next four arcs](evidence/guard-turn-round-20261219.json) each cleared 180 trials. I selected the second, with three extra targets after (227.5, 341.75). It keeps over 90 mm from the plant surface with fewer targets than the last two arcs.

| Private steering point | X (m) | Z (m) |
|---|---:|---:|
| Begin turn | 227.92 | 341.43 |
| North side | 228.30 | 340.40 |
| End of straight | 229.95 | 340.40 |
| Rejoin on the original segment to (238, 341.25) | 230.90 | 341.25 |

The [longer path](evidence/guard-turn-detour-20261219.json) adds 1.13 m per direction over the installed route. The same 112 complete controller returns retained their endpoints and cleared the measured local windows. All 112 reached the central and eastern checks, 98 the additional western check. The graph stayed fixed. The nearest of six moving carts was still 117.5 m away. At 540 mm the local stress series leaves only 7.1 mm to a guard, 7.8 mm to hard faces and 90.7 mm below the upper guard after the 75 mm height allowance. These figures describe the entire tested approach, including the original bend.

The [extended loaded trial](evidence/guard-turn-laden-20261219.json) covered 56 one-way fits, 181,076 poses and approximately 53–55 seconds per leg. All retained positive margins, including 70.0 mm to a guard and at least 85.0 mm to solid faces. The 85 mm value is a conservative lower bound at the arm refinement threshold. Whole-trip returns use the native controller. The detailed anatomy, optional dressing and triangle sweeps cover the local approach only.

## The lane is still contested

A 420 mm second body standing in the bend stopped all four attempted returns. Eight moving encounters finished with contacts, including starts delayed by half a second. The second body follows a recorded line without reacting to the first. Four non-overlapping schedules provide controls. No ambient population was enabled.

For the loaded fits I compared simultaneous projected body and load envelopes on the measured trajectories. All 12 opposing pairs overlapped on each version, even for the tested ten-second delay. Following at ten seconds in the same direction cleared both bodies and loads, including a conservative 665 mm whole-body radius. At seven seconds the simpler body and sack circles cleared but this outer bound did not. These artificial timings do not establish a safe interval, priority rule or social practice.

![Blocked inward attempts and unchanged upper protection](visuals/guard-turn-ward-20261219.png)

The [inward checks](evidence/guard-turn-ward-20261219.json) use three places on the moving trace, three headings, three update rates and two radii. At the installed guard all 54 starts were already occupied, displacing the controller by 138–317 mm. I excluded them from the entry count. All 108 valid starts across the two private trials met the house. None entered. The register still shows two front landings and no rear landing.

One early probe lay inside the 400 mm vertical overlap of the two guard boxes. The first reported contact could differ by one 10 mm sample there. I repeated the check at 81.291 m, 150 mm above the lower top, using 31 lateral positions, two radii and eight offsets including exact equality and ±0.01 mm. All 496 results were identical for the installed, 320, 390 and rejected 440 mm alternatives. There was no high opening.

**For independent review** retain the installed controls, both private alternatives, the failed eastern return and the opposing traffic checks. Review the pottery clearance and the eastern grass at walking height before considering any deployment. The earlier failures at 478 and 2221 stand. No production edit, new public access, Chrome capture, timing acceptance or independent verdict is claimed.

## Reproduction and audit

Run from the repository root at `63e5d22` with the accompanying local evidence and installed assets. Node 25.1.0 read atlas `594c54ad` and residential paths `1dc42c9e`. Each data file lists its input hashes. The private loaders stop for timing reservations. No command below updates the atlas, route catalogue or census journals.

```sh
set -e
work=$(mktemp -d /tmp/guard-turn-check.XXXXXX)
base=docs/coordination/evidence/guard-turn
for key in control trial carry routes east round detour laden ward
do
  entry=$key
  extra=''
  if [ "$key" = laden ]; then entry=detour; extra='--load'; fi
  node --single-threaded "$base-$entry.mjs" --carts $extra > "$work/$key.json"
  cmp "$work/$key.json" "$base-$key-20261219.json"
done
node --test "$base-check.test.mjs"
for key in control trial carry east ward
do
  node "$base-$key-plot.mjs" | rsvg-convert -o "$work/$key.png"
done
```

| Proof | SHA-256 prefix | Program |
|---|---|---|
| Review replication and retained negatives | `2832ed3c` | [Control](evidence/guard-turn-control.mjs) |
| Steering, traffic and guard alternatives | `22c7d6ce` | [Trial](evidence/guard-turn-trial.mjs) |
| Anatomical and load fits | `4c11c10e` | [Carry](evidence/guard-turn-carry.mjs) |
| Full service assignments | `01f3a403` | [Returns](evidence/guard-turn-routes.mjs) |
| Card and adverse corner | `e604a557` | [East](evidence/guard-turn-east.mjs) |
| Smoother arcs | `0409346b` | [Round](evidence/guard-turn-round.mjs) |
| Selected arc and full returns | `a98b9b3c` | [Detour](evidence/guard-turn-detour.mjs) |
| Selected arc with loads | `acc7d8cc` | [Detour with --load](evidence/guard-turn-detour.mjs) |
| Inward and high-only probes | `6adf4f1a` | [Ward](evidence/guard-turn-ward.mjs) |

[Tests](evidence/guard-turn-check.test.mjs) · [Control timeline](timeline.html#m-20261219T133554766Z-services) · [Guard timeline](timeline.html#m-20261219T133942339Z-services) · [Load timeline](timeline.html#m-20261219T134933803Z-services) · [Approach timeline](timeline.html#m-20261219T135527942Z-services)

All nine replays and five plots reproduced byte for byte. The 182 affected tests passed, including 11 checks specific to this study. The read-only coordination, reconstruction and diff checks passed. The history and scene gates still report an open city review and existing Parthenon findings. These remain outside the present study.

```sh
node --test --test-concurrency=1 \
  docs/coordination/evidence/{guard-turn-check,door-privacy-check,load-turn-rig,load-turn-check}.test.mjs \
  test/{athens-board,athens-timeline,household-census,household-barriers,household-routes,residential-paths,side-doors,houses,house-approaches,door-fittings,merchant-frontage,grain-approaches,cart-passage,cart-motion,cart-cargo,house-work,house-margins,house-relief,house-socle,house-street-relief,street-flora,street-herbs,ground-dressing,ground-dressing-edges,carrier-approach}.test.mjs
```
