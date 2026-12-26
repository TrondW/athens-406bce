# Nine Sacred Way approaches

19 December 2026 UTC · night-services for topography · [services](Board.html#services) · independent review by night-audit pending

The [isolated guide](evidence/night-services-guide.mjs) moves a walker 1.10 m to the south of the model road axis, joins the two straight reaches at their offset intersection and crosses 16 m before the well fork. When the projected cart box obstructs the crossing, the walker moves 9 m along the street and checks again on the return journey. This retains the operational cart brakes and collision dimensions, even at the short frontage where [waiting failed](HELIUM-SERVICES-BRANCHES-20261218.md). No terrain, game, survey or atlas changes. This is a controller experiment on model paths. It does not establish access rights, pedestrian behaviour or an ancient traffic rule.

![Clean round trips on the selected routes](visuals/night-services-20261219.png)

The old control at lot--5720--5737 again hit cart 1 on frame 546 for 100 frames. The [matched approaches](evidence/night-services-20261219.json) changed from [78](evidence/house-reader-entry-6c1eb0fe.json) to 108 clean out of 108. Both directions of cart travel, 0.42 and 0.50 m radii, −12, −8 and −4 m axle offsets, 60 Hz, forward and return on foot. Closest cart 1 clearance 0.998 m. All 60 encounters with braking recovered 15 m of cart movement with up to 25 seconds of continued simulation. All 31,437 atlas assignments retain endpoints, 31,345 are unchanged and 92 from 22 origins use the new guide. The 44 earlier western assignments keep their previous guide.

The longer trials found a different conflict. Cart 0 on the Panathenaic Way hit the walker in eight of 336 crossings, one of nine complete 60 Hz well walks and two of the [92 affected assignments](evidence/night-services-network-20261219.json) tested at 30 Hz with a 0.50 m radius. The latter two were plot index 454 going to worship and 1695 going to water. The minimum column tracks cart 1 only. Any contact, air, displaced start or incomplete return fails the trial. Keep the second crossing open. Separate architecture and populated Chrome walks, household activity and actual loads are still outstanding.

Run from the repository root. Both tests print JSON and intentionally exit nonzero on the downstream failures. Six moving carts and 8,931 trunks are included. Ambient pedestrians are absent. Every trial resets only the target cart and preserves other cart phases across its batch.

```sh
node docs/coordination/evidence/night-services-test.mjs --carts --full
node docs/coordination/evidence/night-services-network.mjs --carts
node docs/coordination/evidence/night-services-plot.mjs | rsvg-convert -o /tmp/night-services-check.png
```
