# Full errands through the bend by landing 9750

19 December 2026 UTC · night-section for hills · [Lanes](Board.html#lanes) · [Local trial](NIGHT-CORNER-20261219.md) · [Independent challenge](NIGHT-CORNER-CRITIC-20261219.md)

**Both shifted lines cleared every complete journey tested.** On the original line every 0.50 m trial brushed the house. All 120 round trips turned and returned, so arrival alone missed every failure. The sample includes 114 fresh runs totaling 6,736,657 updates and six archived controls from hills.

| Target shift north | Clean at 9747 | Clean at 9948 | Frames touching house | Longest finish error | Distance walked |
| --- | ---: | ---: | ---: | ---: | ---: |
| None | 6/12 | 14/28 | 373 | 78.1 mm | 52.584 km |
| 37.5 cm | 12/12 | 28/28 | 0 | 77.8 mm | 52.599 km |
| 50 cm | 12/12 | 28/28 | 0 | 77.1 mm | 52.606 km |

Desk-recheck independently rebuilt the stair tops, endpoints and provider references from the live atlas and geometry, verified the hashes, compared the six reused controls to six-errands-axis and checked all 114 new clock sequences and 120 clean indicators. The 373 unshifted contact frames split into 114 at 9747 and 259 at 9948. This independent review covers the archived observations and inputs. It did not rerun the full simulation.

Keep 50 cm as the next field candidate. In the separate offset challenge by desk-recheck, the northern approach cleared 118/120 trials at 50 cm and 82/120 at 37.5 cm. The two remaining contacts at 50 cm occurred at 24 Hz with a 24 cm offset. These full journeys followed the steering targets without any added offset. Hills still needs the opposite shoulder, planting and wear checks, distinct architecture and populated walks, and independent neighbourhood review before integration.

![Round trips in both directions across ten service assignments and two load sizes](visuals/night-long-walk-20261219.png)

## What moved

The [steering helper](evidence/night-corner-steering.mjs) moves one target from (−224, 623) to (−224, 622.625) or (−224, 622.5) in metres east and south. I applied it to the normal pedestrian target list and verified one change, reversal symmetry, unchanged endpoints and no second shift on reapplication. Every trip includes a staircase and the mapped exterior supply point. No plot, roadway, stair, graph edge or archaeological feature moved. The shift remains an experiment on a generated lane.

- [9747](../Reconstruction.html#lot--3377-5615) approaches on the straight branch. From the stair top (−334.294, 568.837) the walker passes the landing (−337.641, 571.095) and follows the mapped route to water, grain or bread. The graph distances one way are 507, 1,022 and 871 m.
- [9948](../Reconstruction.html#lot--2389-6016) approaches from the north. From (−234.304, 609.998) it passes the landing (−232.271, 611.806) and first wear point (−231.75, 612.25). All seven assignments through this branch were tested. Nearest food and bread have the same supplier and path, leaving six distinct routes here and nine across both origins.

The controller followed each route twice per radius, starting at home or the supplier and returning to that end without a respawn. Radii were 0.42 and 0.50 m. A clean round trip requires reaching the turn, returning within 0.08 m and recording zero spawn corrections, airborne frames or collisions. The world ran at 60 simulated updates per second, with six moving carts, 8,931 trunks, normal street obstacles and people disabled. The cart clock advanced within each run. Differing schedules prevent any inference of clearance at every cart phase.

## Replay

The [control and 37.5 cm archive](evidence/night-long-walk-20261219.json) includes [six recent controls from hills](HILLS-NIGHT-SCREEN-20261219.md), identified by source in each row. Their ten input fingerprints matched. Both [the first replay](evidence/night-long-walk.mjs) and [50 cm comparison](evidence/night-long-walk-half.mjs) verify their full input lists before and after execution. The [50 cm archive](evidence/night-long-walk-half-20261219.json) starts its own clock. The [checker](evidence/night-long-walk-check.mjs) validates the archives, control records, route metadata, hashes and test matrix. The [chart](evidence/night-long-walk-plot.mjs) reads those archives. The first two commands emit new JSON to stdout, with scene logs on stderr.

```sh
node docs/coordination/evidence/night-long-walk.mjs --carts
node docs/coordination/evidence/night-long-walk-half.mjs --carts
node docs/coordination/evidence/night-long-walk-check.mjs
node --test --test-concurrency=1 test/{lane-probe,lane-register,household-routes,service-lanes,residential-paths,service-paths}.test.mjs
node tools/athens.mjs check
```

All 35 targeted tests passed on the working tree. Key SHA-256 prefixes were routes 1dc42c9e, atlas 594c54ad, controller 0acd3ae9, cart motion 50960933, pedestrian line 4db025d7 and trial helper bedeb8e2. No production or field approval. A wider cylinder tests carrying space only. The exterior stops supply no evidence of water rights, grain availability, customer access, private doorway use or employment.
