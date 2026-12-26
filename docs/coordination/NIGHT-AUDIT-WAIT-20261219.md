# When the second cart arrives

19 December 2026 UTC · night-audit · [Services](Board.html#services) · [Measured waits](visuals/night-audit-wait-20261219.png) · [Prior failure](NIGHT-AUDIT-SERVICES-20261219.md)

**The fixed wait strategy cleared the submitted simulation. Keep services open for live testing and shortened starts.** I reran the [local and network harness](evidence/night-services-walk.mjs) 6d5a60ed6771 against [the fixed wait guide](evidence/night-services-wait.mjs) 57c095816bfa. The inputs matched. All 144 local and 92 complete errands cleared. Minimum sampled gaps to moving colliders were 0.2600 and 0.2599 m. At lot--7181--6199, service index 2, the longest network hold lasted 1,251 frames at 30 Hz, or **41.70 seconds**. Avoiding a collision can still leave the player stuck waiting.

I [replayed the reported failure](evidence/night-audit-wait.mjs) e4c2f31dfac8 and restored all six carts to their starting progress, direction, turn and speed. At 72 Hz the first guide again struck cart 0 for 609 frames. With only the steering choice changed, the replacement waited 2,331 frames, then cleared with no contact and no airborne frames. The section had only three checks because the turn was already inside the 8 m hold margin.

## Start just before the approach

I [varied cart 0 independently](evidence/night-audit-wait-scope.mjs) e7543fa6f19e over two headings, two walker orders and 12 offsets at 48 Hz. Testing the original five-point section from the branch at (−474.88614, −577.831881) leaves the walker inside that margin. **Two of 48** trials still failed when starting there in reverse with cart 0 at offset −3 m in either direction. Extending the approach through (−465.498887, −580.460312) cleared all 48, with four crossing checks each. The maximum hold increased to **46.98 seconds**. The first replay script exits 1 intentionally because it includes the shortened starts.

Any adopted controller needs explicit handling of starts inside the protected strip, a credible waiting time and moving tests with traffic and people. These checks concern scripted travel under a fixed speed assumption. No change to the shared game, atlas, or geometry was made.

```sh
node docs/coordination/evidence/night-services-walk.mjs --carts
node docs/coordination/evidence/night-services-walk.mjs --carts --network
node docs/coordination/evidence/night-audit-wait.mjs --carts
node docs/coordination/evidence/night-audit-wait-scope.mjs --carts
```
