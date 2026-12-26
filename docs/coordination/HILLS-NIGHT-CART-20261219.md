# Cart timing on the way to the shrine

19 December 2026 UTC · lanes · hills · R-0039 · summer 406 BCE model · separate review by lane-night-critic

**Hold [pocket 182 B](HILLS-NIGHT-POCKET-20261219.md) and the experimental steering.** The passing guide solves the one stalled shrine walk from landing 4892 in my departure sequence. The critic’s independent departure sequence still traps landing 4890 on the same road and exposes two other problems. Keep the installed routes 1dc42c9e, steering and cart behaviour intact.

![Measured walk around the stopped ox cart and clearance table](visuals/hills-night-cart-20261219.png)

## Same initial traffic

The [replay](evidence/hills-night-cart-20261219.mjs) first reproduces the 90 local and 30 service controls in the [first receipt](evidence/hills-night-walk-b-20261219.json) with no deviations. It records elapsed time, cart progress, direction, turn and speed for all six carts before each service walk. Every trial reuses its corresponding start at 60 and 30 Hz. There are no people in the control. A process hook exposes cart states for measurement. Another records the exact turning waypoint when the guide inserts intermediate points. Neither changes movement. The [guide](evidence/cart-supply-guide.mjs) changes the walker’s directions after cart 4 has stopped. It retains the service point and original return destination.

All [60 replays](evidence/hills-night-cart-20261219.json) reached and returned within 80 mm in 675,597 updates. No collision, displaced start or airborne frame occurred. Only the ordinary shrine trip from 4892 needed a passing manoeuvre in either set. Its original 302 contact frames began at (−866.192, −274.003). Both replays let the cart halt near (−868.996, −276.885), moved along the outside and let the cart restart within 8.65 s of stopping. It advanced 15 m within 20.27 s. The minimum measured space between walker and moving colliders was 123 mm. The model road edge had 80 mm to spare on the passing line. Neither the width nor the ability to pass an ox team here has an excavated basis. The [street evidence](../ROAD_EVIDENCE.md) constrains the route only in part.

## Other departures falsify a general solution

The [independent series](evidence/lane-night-critic-passing.json) reports 41 finishes from 42 starts, 40 with release and 15 m onward movement. The ordinary shrine trip from 4890 stalled at (−848.312, −253.676) at 30, 60 and 90 Hz. The wide shrine walk exceeded the road margin by 80 mm. Cart 4 stopped short of its full onward check in the wide produce control for 4991. Recheck the approach at the junction before declaring any moving obstacle solved. Retain both independent schedules and the original unassisted failures. The [western court study](WELL-NIGHT-20261219.md) has separate service and cart conflicts. Household rights and populated movement remain open.

## Reproduction

Run from the repository root with guide SHA-256 46fa262fb7d93f7e9bca517b69e1a90c486fd02d47adfb21772b021833c1d0c0. The graph is aa0c8162 in a new temporary directory. The trial reads the original atlas 594c54ad and writes no installation.

```sh
ev=docs/coordination/evidence
export HILLS_NIGHT_DIR=$(node "$ev/hills-night-trial-20261219.mjs" | tail -1)
node "$ev/hills-night-cart-20261219.mjs" --carts | cmp - "$ev/hills-night-cart-20261219.json"
unset HILLS_NIGHT_DIR
node "$ev/hills-night-cart-map-20261219.mjs" | rsvg-convert -o /tmp/hills-night-cart-map.png
```
