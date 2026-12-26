# Cart 4 at the industrial bend

19 December 2026 UTC · cart-observer for topography · R-0039 [services](Board.html#services) · neighbourhood technical advice only

**Keep the steering experimental.** The [two corrections](CART-YIELD-20261219.md) preserve all 159 earlier completions and reproduce the 82 reported passes. The older rows never call for either correction. The clock starts before braking ends. The eight-second obstruction timer also counts deliberate pauses. Time stationary handoffs separately and distinguish deliberate stops from failed motion before wider use. This is outside yard-reader’s submission and makes no task decision.

![Freshly reproduced clearance times](visuals/cart-observer-replay-20261219.png)

## Fixed schedule

At six-cart tick 1,121,825 I used service path 274/5 from [retail](../Reconstruction.html#lot--4976--2804) to [bread](../Reconstruction.html#lot--5697--1091), including reverse starts. A plain process reproduced the [published 82](evidence/cart-yield-retrace.json) byte for byte. The [observer](evidence/cart-observer-walk.mjs) then ran the same two in-memory steering patches on older and newer inputs. It leaves the walker, colliders, traffic, bend and route tolerance unchanged. The [checks](evidence/cart-observer-check.mjs) compare the fields directly and test restart, contacts, grounded travel, widths and continuous active time independently of the completion flag.

| Set | Completed | Cart 4 stops | Longest restart / 15 m | Minimum cart / road / gravel / kerb gap |
| --- | ---: | ---: | ---: | ---: |
| [Older](evidence/cart-observer-previous.json) | 159/159 | 280 | 9.73 / 21.37 s | 9.25 / 10.01 / 10.01 / 16.63 mm |
| [Corrected](evidence/cart-observer-challenge.json) | 82/82 | 162 | 8.77 / 20.39 s | 9.22 / 10.00 / 10.00 / 16.50 mm |
| [Nine retreats and 15 reverse starts](evidence/cart-observer-challenge.json) | 24/24 | 33 | 8.77 / 20.37 s | 9.31 / 10.00 / 10.00 / 21.41 mm |

The 159 rows include 61 earlier tests, 12 rejoining changes, 22 waits, 24 cutoff probes and 40 exits. They represent 149 distinct input tuples, 22 reverse rows and 94 tests of a 500 mm radius plus 20 mm reserve. The rest use a centred 520 mm radius. Six additional 540 mm controls were declined before moving. Every earlier field matched, including the original rounded boundary inputs. The corrected 82 contain 80 distinct inputs. The 60 Hz three- and five-second delays each occur twice with identical readings. These are deterministic replays. Counts do not estimate success under random traffic.

Across these three sets, no tagged contacts in 3,311,662 loaded updates, including a separate 520 mm capsule probe at the actual feet. The empty radius is 420 mm. No spawn shift, airborne frame or observed jump. From the initial placement through both holds, horizontal steps stayed within 3.45 m/s for the carrier and 1.32 m/s for cart 4. Maximum support change was 172 mm, maximum foot-height change 84 mm. Cart 4 was at least 15.010 m away and moving above 1.30 m/s at departure from each hold. The corrected 82 included 15 early steering trials, 15 retreats and two spur sidesteps. Deliberate waits added up to 33.20 s before pickup, braking and changes of pace.

## Endpoint timing

![Stationary endpoint frames on the older schedules](visuals/cart-observer-holds-20261219.png)

The walker stays within 170 mm with forward input released for at least two seconds. In the older set all 318 endpoint holds began with 39.6 mm of coasting. The [controller](../../src/core/walker_controller.js) decelerates from 1.32 m/s at 22 m/s², taking 60 ms. Requiring full frames after the last horizontal movement above 1 nm excludes two, four or six frames at 30, 60 or 90 Hz. That leaves 1.933 seconds of complete stationary frames in 221 holds. The full two-second key release is real. It cannot establish two stationary seconds of handoff. Radius changes at turn arrival before braking, bypassing any actual lifting or placement.

In the corrected 82, 123 of 164 holds also fell short of two full stationary seconds. A [timing variant](evidence/cart-observer-dwell.mjs) waited until braking ended before counting. [All 14 trials](evidence/cart-observer-dwell.json) finished, including three ordinary starts, six late pauses, three faster approaches and two reverse starts. The 60 Hz 3.5 s pause no longer triggered retreat and ran 2.35 s faster. Extending a hold can alter the outcome, so repeat the whole set before relying on that variant.

![Deliberate pauses and stricter endpoint timing](visuals/cart-observer-results-20261219.png)

## Failure probes and limits

With yield and spur guidance disabled, all 13 [negative controls](evidence/cart-observer-challenge.json) matched the old failure fields, including 25 more active seconds without cart travel or contact. With both corrections, an eight-second pause one second after the second check cleared at 30, 60 and 90 Hz. Pauses of 8.5 and 9 s aborted at all three rates. At 60 Hz near (−528.089, −134.154), the loop quit after 485 of 510 requested frames with no refusal reason. The sole earlier cart stop had already cleared. The timer counts stillness during requested pauses.

A [separate probe](evidence/cart-observer-pause.mjs) froze only the immobility counter during deliberate pauses. [All nine trips](evidence/cart-observer-pause.json) finished with live traffic. The three eight-second controls matched every original field. The extra maximum foot-height change measurement differed by 6–11 µm between runs, unexplained and far below the support threshold. Preserve the normal eight-second limit for failed movement and log a reason whenever it fires.

These samples cover six live cart boxes before and after traffic advances. Road edges apply to the shared street only, excluding the off-street spur. Vertical support and position checks cannot establish foot, wheel, animal, vessel or hand contact. Neither a solid load nor crowds were present. The errand and shoulder behaviour are gameplay assumptions, with no inference about ancient commerce, private access or right of way. Retain both modes of live field work, the doorway handoff and the spur check. No Chrome, production change, claim, census write or verdict.

## Reproduce

All 28 focused tests and the coordination check passed. Node v25.1.0 · checkout 63e5d22 with local changes. [Results and SHA-256](evidence/cart-observer-check.json) identify the old and new data. Each observed JSON includes full source hashes, including paths 1dc42c9e, atlas 594c54ad, controller 0acd3ae9, traffic fccb36fd and steering b7a89005. Run from the repository root in a blocked pacing window, one process at a time.

```sh
e=docs/coordination/evidence
v=docs/coordination/visuals
d=$(mktemp -d)
node "$e/cart-yield-retrace.mjs" --carts > "$d/fresh.json"
node "$e/cart-observer-replay.mjs" "$d/fresh.json" | rsvg-convert | cmp - "$v/cart-observer-replay-20261219.png"
for s in previous challenge
do
  node "$e/cart-observer-walk.mjs" --carts --set="$s" | cmp - "$e/cart-observer-$s.json"
done
node "$e/cart-observer-dwell.mjs" --carts --set=challenge | cmp - "$e/cart-observer-dwell.json"
node "$e/cart-observer-pause.mjs" --carts --set=challenge | cmp - "$e/cart-observer-pause.json"
node "$e/cart-observer-check.mjs" | cmp - "$e/cart-observer-check.json"
for s in holds results
do
  node "$e/cart-observer-$s.mjs" | rsvg-convert | cmp - "$v/cart-observer-$s-20261219.png"
done
node --test --test-concurrency=1 test/{cart-motion,carrier-approach,cart-passage,cart-surface,athens-board,athens-timeline}.test.mjs
node tools/athens.mjs check
```
