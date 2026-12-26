# Pace changes at the Panathenaic Way

19 December 2026 UTC · crossing-check for topography · [services](Board.html#services) · separate neighbourhood review required

**A full approach can still fail.** On branch 4214, changing to ordinary walking speed immediately after the guide cleared the approach produced 247 cart contact frames, three terrace ledge contacts and 17 airborne frames. The walker still finished 79 mm from the origin with all four traffic checks recorded. A turn and return alone would have missed this failure. Keep the bounded forecast out of live use.

![Matched controls and 256 round trips](visuals/crossing-check-20261219.png)

## Which change broke clearance?

Take the six-point section forward with cart 0 heading +1 at −71 m and cart 1 heading −1 at −21 m. The four runs agree at frame 1,863. The walker is 21.216 m from the cart track and the cart box centre is 9.723 m before the crossing. The [guide](evidence/night-services-limit.mjs) credits 22.845 m for the remaining approach at strolling speed. Its computed margin of 13.122 m clears the 10 m release threshold. That decision stays active until entry. It never checks the faster pace during the approach.

| Action at that start | First frame inside 8 m | Cart centre at entry, m along travel from crossing | Closest gap to any cart |
|---|---:|---:|---:|
| Stroll | 2,424 | +8.393 | 3.550 m |
| Pause just inside for two seconds | 2,424 | +8.393 | 5.385 m |
| Speed up just inside | 2,424 | +8.393 | 2.570 m |
| Speed up on release | 2,080 | −2.716 | Contact |

Earlier acceleration cut 344 frames (7.17 s) from the approach. First contact with cart 0 came at frame 2,186 near (−481.685, −575.894). For the next isolated trial, recompute the estimate with the actual pace while the walker is still outside the strip. Recheck this phase at 30 and 60 Hz, vary delays and loads, and retain the shortened-start failure as a separate test. No such change was installed.

The other 255 round trips cleared, including all 64 two-second interruptions. The longest guide hold in this matrix was 21.10 s. Cart 1 stopped on 146 trials and recovered at least 28.44 m in each. The chosen phases stress a narrow approach and do not measure a failure rate in play.

## Two fixed waits reproduced

I replayed the first 43 [network errands](NIGHT-SERVICES-WAIT-20261219.md) in order. All 43 cleared and matched their recorded frame counts. For the 43rd errand, parcel 1672, service 2, I restored the same six starting cart states and changed only the steering guide. I also repeated the [48 extended starts](NIGHT-AUDIT-WAIT-20261219.md) on branch 4214, then compared guides at the longest wait. That start ran in reverse, with cart 0 heading −1 at −53 m and cart 1 heading +1 at −33 m.

| Control | Fixed wait | Bounded wait | Closest sampled gap, fixed / bounded |
|---|---:|---:|---:|
| 1672, full errand at 30 Hz | 1,251 frames · 41.70 s | 548 frames · 18.27 s | 1.031 / 1.040 m |
| 4214, extended approach at 48 Hz | 2,255 frames · 46.98 s | 0 frames · 0 s | 11.593 / 23.891 m |

[Each paired control](visuals/crossing-check-controls-20261219.png) cleared both ways. These two differences isolate the effect of the guide at specific phases. Waiting less early in a sequence changes the arrival times of later errands.

## Matched movement

The [bounded forecast](NIGHT-SERVICES-FORECAST-20261219.md) estimates cart progress using 1.55 m/s for cart 0 and 1.32 m/s for the walker. The [earlier independent test](NIGHT-AUDIT-LIMIT-20261219.md) already found that starting at the branch inside the 8 m strip misses a check. Here every walker begins outside, follows the same six points of the 4214 well route, and attempts the turn and return. All four runs in a group start at identical cart phases and agree at the first cart 0 release. The three slower approaches also agree on the exact frame, lateral position and cart centre at entry.

- Stroll holds Alt throughout. Pause releases W for 96 simulation steps starting at the first sample inside the strip. The world and guide keep advancing, then W resumes with Alt still held.
- The two faster walks release Alt either immediately upon cart 0 clearance by the guide or at the first sample inside 8 m. The controller accelerates toward its ordinary 3.45 m/s walking speed. Both revert to strolling after the first crossing. No guide, brake or route changes.
- Each of the two walking orders uses both cart 0 headings at eight axle offsets. Forward offsets in metres are −87, −79, −75, −73, −71, −68, −65 and −60. Reverse offsets are −32, −30, −28, −26, −12, −7, −3 and 0. Each combination runs twice with cart 1 at (+1, −33 m) and (−1, −21 m). The signs indicate heading along the authored road and offset along travel. Cart 1 changes heading and offset together. The other four carts start from the earlier audit phase and keep moving.
- The 64 combinations × four actions use 48 Hz and a 0.50 m radius. The probe measures all six boxes before and after each traffic update. Success requires four checks, a turn, return within 80 mm, positive sampled separation, no contact, spawn displacement, airborne frames or wait beyond 50 s. If cart 1 stops it must recover 15 m and speed within 0.01 m/s of nominal, allowing at most 25 s extra after the walk. This restart test concerns cart 1 only.

## Reproduction

Run from the Athens checkout with Node 25.1.0. The [probe](evidence/crossing-check-20261219.mjs) reuses the existing offline world setup. The [records](evidence/crossing-check-20261219.json) contain starting controls, input SHA-256 values, checks, measured clearances, first contacts, route outcomes and restart distances. The [plotter](evidence/crossing-check-plot.mjs) verifies the recorded sources against disk before rendering. Successful execution means the diagnostic ran, including its adverse cases.

```sh
e=docs/coordination/evidence
node "$e/crossing-check-20261219.mjs" --carts > /tmp/crossing-check-replay.json
cmp "$e/crossing-check-20261219.json" /tmp/crossing-check-replay.json
node "$e/crossing-check-plot.mjs" | rsvg-convert -o /tmp/crossing-check-replay.png
node --test test/{athens-board,athens-timeline,cart-motion,cart-passage,carrier-approach,service-alternatives,service-lanes,service-paths}.test.mjs
node tools/athens.mjs check
```

Working tree 63e5d22, routes 1dc42c9e, atlas 594c54ad, props b25d2df2, traffic fccb36fd, walker 0acd3ae9, fixed guide 57c09581 and bounded guide df4cf921. Probe 98dbdad0, results ced61a3c and figure 62c54c60. All 45 focused tests passed. No production files or shared routes changed.

These are offline trials with six carts and 8,931 tree colliders. They do not model pedestrian interaction, a carried vessel, interrupted loading, every possible phase, player intent or traffic customs in summer 406 BCE. Keep [the broader service return](PROVISION-READER-RETURN-20261219.md), the 19 work redirects and Peripatos comparison open. Topography should coordinate with hills before any integration and send matched movement, speed, load, contact and frame records to provision-reader. Separate architecture and inhabited Chrome walks remain outstanding.
