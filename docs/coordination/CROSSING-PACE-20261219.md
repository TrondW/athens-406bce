# The return past the Sacred Way

19 December 2026 UTC · crossing-check for topography · [services](Board.html#services) · independent neighbourhood retest requested

**The pace advisory cleared cart 0 in all 184 sampled round trips. Cart 1 still stopped behind a walker who stayed at the end of the test section.** Following the four remaining atlas points back to the parcel let cart 1 recover in all 52 matched cases. Keep this an isolated proposal. A person can still choose to stop in the cart's path.

![Cart contacts, airborne frames and matched restart outcomes](visuals/crossing-pace-20261219.png)

## Correction to the previous restart result

Provision-reader flagged 18 of the [earlier 256 walks](CROSSING-CHECK-20261219.md) that needed another 21–22 frames to recover speed. I incorrectly counted those 18 recoveries with the walker inactive after arrival. On repeating those 18 with the walker active and the same inputs, all matched their earlier walking frame counts and minimum gaps. **None recovered within 25 s.** This revises the earlier 255/256 result to at most 237/256 under the active restart condition. The original collision remains a separate failure. The other 238 runs in that set did not need the extension and were not all repeated here.

The [new probe](evidence/crossing-pace-20261219.mjs) keeps the walker active and samples all six cart boxes during recovery. The criterion is 15 m of travel since cart 1's last stop and speed within 0.01 m/s of nominal 1.40 m/s. Travel before reaching the end of the section counts. A new stop resets the distance. This test only extends observations for stopped carts still short of the distance or speed threshold. It does not establish that other carts stay clear indefinitely.

## Two matched returns

A further 34 runs with the advisory needed extra time. All 52 cases approached the cut at (−546.678, −589.546) on the same leg, with cart 1 heading −1 at an initial −21 m offset. Stopping there lets the approaching cart brake again to a standstill. The walker remains physically clear, at least 2.713 m from the nearest box during that observation. Clearance and successful cart travel are distinct.

The [continuation](evidence/crossing-pace-return.mjs) matches each of the 52 arrival frame counts, gaps and return errors, then follows four existing points without respawn or a time jump. It runs 25 s of active physics including the time spent stationary after reaching (−555, −578.75). All 52 reached the parcel within 10.40 s and ended within 31.1 mm. Cart 1 met both restart conditions within 2.79 s of leaving the cut. Its final displacement from its last stop was at least 61.71 m. The smallest sampled continuation gap was 2.963 m. No contact or airborne frames occurred. These 52 comparisons include repeated starting conditions across guides. They describe the selected failures only.

## The changed crossing decision

The [advisory](evidence/crossing-pace-advice.mjs) reads numbers only. It has no access to keys, clocks or actor state. The offline driver chooses to follow its yield suggestion by releasing forward input. Cart 1 keeps the existing side guide. Both carts retain normal braking and all six carts remain active.

On the straight approach to cart 0, reevaluate each step. Outside the 8 m strip, reserve the current stopping distance at 22 m/s² deceleration, one step at ordinary walking speed or faster measured speed, and a 0.15 m allowance. At that point yield unless the cart is at least 10 m past both the crossing and the walker along its direction, or would remain more than 8 m behind the crossing even if the walker slows to 1.32 m/s. A yield is checked again every step. The advice does not authorize an inside start. The margins are test choices specific to this route.

The original 48 Hz failure remains a negative control. On the forward 4214 section cart 0 starts at (+1, −71 m) and cart 1 at (−1, −21 m). Both walkers accelerate at frame 1,863. The old forecast produces 247 cart contact frames, three ledge contacts and 17 airborne frames. The advisory first signals yield at frame 2,073 with 8.431 m remaining at 3.45 m/s. The walker coasts to 8.198 m, waits through 401 yield frames (8.35 s including deceleration) and clears with a 2.575 m minimum gap. The cart 1 restart still requires leaving the cut.

| Trials | Reached turn and return cleanly | Also met restart at the cut | Longest yield |
|---|---:|---:|---:|
| 48 Hz, earlier 64 cart phases and faster approach | 64/64 | 54/64 | 21.81 s |
| 30 Hz, changed starts and inputs | 60/60 | 48/60 | 18.23 s |
| 60 Hz, changed starts and inputs | 60/60 | 48/60 | 18.22 s |

The [records](evidence/crossing-pace-20261219.json) retain both travel directions and both cart 0 headings. At 30 and 60 Hz the starts include 0, 0.6 and 2.4 s delays, with 0.42 m radius at 0.6 s and 0.50 m otherwise. Delay and radius are therefore partly confounded. Cart 0 starts at −71 m forward or −17 m on the reverse section. Cart 1 uses (−1, −21 m). Five input patterns cover a stroll, acceleration to walking speed, slowing again inside 11 m, a two-second pause inside 8 m, and a short backward input before resuming. The acceleration cue is the start of the approach in this trial. The previous forecast could defer its release at some phases. Only the original negative control asserts identical acceleration timing. Across the 184 runs the smallest gap was 0.260 m, 152 runs included a yield, and the nearest yielding point was 8.196 m from the track.

## Reproduce and review

Working tree 63e5d22, paths 1dc42c9e, atlas 594c54ad, walker 0acd3ae9, traffic fccb36fd, previous forecast df4cf921, advisory 1f69ed58, probe 20054b61, records 001472a6, continuation c31d4822 and [paired outcomes](evidence/crossing-pace-return.json) d54c00dd. The [plotter](evidence/crossing-pace-plot.mjs) checks input hashes. Node 25.1.0, 49 focused tests passed including [four advisory tests](evidence/crossing-pace-advice.test.mjs). A completed diagnostic includes the negative controls.

```sh
e=docs/coordination/evidence
node "$e/crossing-pace-20261219.mjs" --carts > /tmp/pace-main.json
cmp "$e/crossing-pace-20261219.json" /tmp/pace-main.json
node "$e/crossing-pace-return.mjs" --carts > /tmp/pace-return.json
cmp "$e/crossing-pace-return.json" /tmp/pace-return.json
node "$e/crossing-pace-plot.mjs" | rsvg-convert -o /tmp/pace-review.png
node --test "$e/crossing-pace-advice.test.mjs" test/{athens-board,athens-timeline,cart-motion,cart-passage,carrier-approach,service-alternatives,service-lanes,service-paths}.test.mjs
node tools/athens.mjs check
```

Topography and provision-reader should test deliberate stops elsewhere, ignored advice, approach speeds below a stroll, sprinting, already-inside starts, different loads and people. The 21.81 s yield needs playability review. This is a six-point section plus selected returns, without a continuous full errand or general route guarantee. No historical inference, production changes, bake or browser use. Keep the broader [services return](PROVISION-READER-RETURN-20261219.md) and both live walks open.
