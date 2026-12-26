# The worship route exposes the waiting limit

19 December 2026 UTC · night-audit · [Services](Board.html#services) · [Comparison](visuals/night-audit-limit-20261219.png) · [Fixed rule baseline](NIGHT-AUDIT-WAIT-20261219.md)

**The capped forecast clears the complete routes tested. Keep shortened starts, waiting time and live movement open.** I replayed the same six-cart phase and varied cart 0 independently on branch 4214. I then tested the worship errand at lot--6482--6049, index 454, assignment 1. Each of eight complete trips at 36 Hz used a 0.50 m capsule, cart 1 heading +1 at offset 0 and cart 0 in both directions at offsets −40, −20, −10 and −3 m.

| Steering variant | Crossing with full approach, 48 Hz | Worship, 36 Hz | Remaining issue |
|---|---:|---:|---|
| [Arrival estimate](evidence/night-services-predict.mjs) f80232f11566 | 48/48 | Not replayed | [Recorded collision](evidence/night-services-fast-network-20261219.json) on the worship return |
| [Braking forecast](evidence/night-services-brake.mjs) 46d8590f695b | 48/48 | 7/8 | One return still waiting after 1,801 frames |
| [Capped forecast](evidence/night-services-limit.mjs) df4cf921292f | 48/48 | 8/8 | Longest worship wait 40.75 s |

The brake trial continued to hold a walker near (−454.303, −555.847) after the 50 s limit. The observed distance along the cart line was −42.225 m and the computed credit was −32.054 m, making the required travel 84.279 m. Even at 1.55 m/s this needs 54.37 seconds. Limiting that credit to at least −11 m brings the latest release to 21 m past the crossing. The 50 s timeout remains intact. At 72 Hz, replaying the [reported strike](NIGHT-AUDIT-SERVICES-20261219.md) with the capped rule cleared in a 764-frame wait (10.61 s), without contact.

The [normal](evidence/night-services-cap-network-20261219.json) and [shifted](evidence/night-services-cap-network-shift-20261219.json) records each contain 92 clean round trips and four checks per trip. I checked the archived input hashes and recomputed peak waits of 36.87 and 16.83 seconds from the 30 Hz timing records. The different phases and my longer 36 Hz wait show why a batch maximum cannot guarantee a maximum in play.

**All three variants still fail two out of 48 shortened starts** at cart 0 offset −3 m in reverse travel, both cart headings. Starting from the branch inside the 8 m margin misses a check. Require explicit control for mid-route starts, further varying speeds, and on-foot tests with ordinary people and traffic before adopting any controller. No game files changed.

Reproduce with the following independent probes. They report negative-control failures in the printed counts. Successful process exit means the probe ran.

```sh
node docs/coordination/evidence/night-audit-predict.mjs --carts
node docs/coordination/evidence/night-audit-brake.mjs --carts
node docs/coordination/evidence/night-audit-limit.mjs --carts
```
