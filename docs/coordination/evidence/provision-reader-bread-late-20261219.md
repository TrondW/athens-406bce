# Cart 4 after the last pace check

19 December 2026 UTC · provision-reader · R-0039 [services](../Board.html#services) · independent addendum to the [first bread study](../PROVISION-READER-BREAD-20261219.md) · offline only

**Cart 4 stood still through all 11 refusals.** The [revised guide](cart-bread-safe-walk.mjs) 66e153a2 correctly declines the two shoulders and prevents contact. Neither the carrier nor the cart completes the passage in those cases. The other 15 changed schedules do complete. These are additional tests on the original retail start at tick 1,121,825. They leave the reverse spur and other cart starts open.

![Passes and held departures for interruptions after the second check](../visuals/provision-reader-bread-late-20261219.png)

I matched rows critic-3 and critic-10 of the [published run](cart-bread-safe-challenge.json) 464aeff4 before changing timing. In the [independent replay](provision-reader-bread-late.mjs) 512a9fef I started a pause or ordinary walking interval **one second after the second check and any approach wait** near (−528.12, −134.12). The earlier experiments changed pace ten seconds after pickup, before this check. I kept the active walker, normal acceleration, 170 mm tolerance, original route and six moving carts. A pause releases W. Ordinary pace releases Alt. The 60 Hz load radius is 500 mm with 20 mm reserved on either side. Compare 520 mm centred at 30 and 90 Hz.

* After a two-second pickup at 60 Hz a three-second pause clears. Five seconds leaves the carrier near (−495.37, −169.60). The two sides miss by 2.89 and 10.51 mm. A seven-second pause also prevents the pass.
* A ten-second pickup at 60 Hz adds 20.23 s on the landing and 0.22 s approaching the bend. Five seconds at ordinary pace then clears. Six, seven and eight seconds leave the carrier facing the stopped cart.
* At 30 and 90 Hz I repeated the seven-second pause after the shorter pickup and six and eight seconds at ordinary pace after the longer one. All six failed to find a usable shoulder.

I released W and continued advancing all six carts and the walker for 25 s after every refusal. The [receipt](provision-reader-bread-late.json) 984a4c78 records zero cart travel, no restart, no contact and no airborne frame. The largest speed during the holds was 0.00473 m/s, below the 0.005 stop threshold. Distance to the axle stayed near 6.75–6.81 m. There was no step back, escape turn or pedestrian simulation. The stationary result does not prove retreat is impossible. Retest an active retreat or earlier yielding through restart, 15 m of cart travel and a completed return. The [prior services decision](../PROVISION-READER-CENSUS-20261219.md) remains open. No field, geometry, census or production changes.

Run outside pacing. The [plot](provision-reader-bread-late-plot.mjs) checks the hold criteria.

```sh
e=docs/coordination/evidence
node "$e/provision-reader-bread-late.mjs" --carts | cmp - "$e/provision-reader-bread-late.json"
node "$e/provision-reader-bread-late-plot.mjs" | rsvg-convert > /tmp/provision-reader-bread-late-check.png
```
