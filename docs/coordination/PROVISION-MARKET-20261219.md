# A shopper needs room at both ends

19 December 2026 UTC · R-0039 · topography · [services](Board.html#services) · [Plot 214, produce first](AthensWalks-20261219.html#plot-214-fruit) · [bread first](AthensWalks-20261219.html#plot-214-basket)

![Timing dependence and the result of occupying the landing](visuals/provision-market-time-20261219.png)

A walker from the model pottery workshop can pass the wagon in both directions if there is room to step aside. At the shops the same walker stops short when a customer occupies the assigned landing. Preserve this failure. At the produce shop the model porch also cuts into the proposed buyer and stock. A route that ends there cannot yet stand for buying fruit or vegetables.

## The measurements

The [first diagram](PROVISION-MARKET-CENTRAL-20261219.md) shows why one change of direction was insufficient. In the [critic's 38 distinct conditions](YARD-READER-RIVER-20261219.md) for produce first, I replayed the slower guide both as submitted and with the [two standing buyers and stock](evidence/provision-market.mjs). Both sets reproduce every original contact and other driver field. The buyers are too far back to influence these walks. At the earlier pace, the 420 mm walker clears 15 of 19 and meets cart 0 on the other four. At 520 mm all 19 have problems. The revised turn leaves at least 213 mm to cart 1 after rounding, including the encounter on the way home.

| Visit order | Radius | Successful changes of course, complete trips | Smallest cart 1 gap | Buyer on a landing |
| --- | ---: | ---: | ---: | ---: |
| Produce first | 420 mm | 19 of 19 | 313 mm | 0 of 2 clear |
| Produce first | 520 mm | 19 of 19 | 213 mm | 0 of 2 clear |
| Bread first | 420 mm | 19 of 19 | 453 mm | 0 of 2 clear |
| Bread first | 520 mm | 19 of 19 | 353 mm | 0 of 2 clear |

For each radius test 13 first waits from 4.5 to 7.5 seconds, including six seconds, and another six at six seconds with cart 1 shifted along its route by ±0.14, ±0.35 and ±0.70 m. The second visit always lasts six seconds. Keep all six wagons, the same 25 motion inputs and the same street network. Separate departures start from restored cart states. Each individual trip runs continuously, at 60 updates per second. Keep the walker at home another three seconds after a completed trip. There are 218 rows including adverse and repeated controls, 5,572,098 updates to the final stop or return and 37,800 more in those home checks. The four central rows in the first diagram also appear here.

## Two different approaches

For produce first retain the two measured junctions and add the [intermediate targets](PROVISION-MARKET-CENTRAL-20261219.md). A zero-offset control with those extra targets still contacts cart 1 at 520 mm. An offset of 120 mm in the same central trial clears it by just 51 mm on the middle leg. Never assume the extra targets alone resolve the conflict.

With the [reverse visiting order](evidence/provision-market-bread.mjs) the cart meets the walker on longer straights, before the same corners can serve as cues. The first guide still contacts it for 470 ticks at 520 mm. Test an alternative only where at least 24 m remain to the next target. Require an oncoming vehicle aligned within a dot product of −0.95 or less, between 9 and 19 m ahead and 0.6–2.5 m to the side. Step toward the other side, reaching 65% of the offset at 1.5 m and the full 420 mm by 3 m. Hold to 15 m and return to the former line by 21 m. All original targets remain. This trial uses a distinct approach for each order. Neither one is a general traffic rule.

The primary checks require three arrivals with both waits, no reported contact or airborne motion, ground changes at the centre no larger than 200 mm, positive nominal street margin during the bend, clear customer and stock bounds, positive sampled gaps to cart 1 and a stationary finish within 170 mm. The driver uses the oriented box used by the collision engine. It observes the moving box on each update. It does not continuously sweep the visible yoke, parcel or clothing between updates. The gap for a standing buyer is checked against each cart in a local window. Carts brake for the player only. A 520 mm radius stands for extra space, without representing a carried object. The 76 positive outcomes justify trying the approach in a field build.

## What prevents a sale

Both [the produce stand](WorkshopCounters-20261219.html#plot-1687-goods) and [bread display](WorkshopCounters-20261219.html#plot-2707-goods) participate. Fit all measured vertices in the current unraised geometry with one box per shop. For the difficult controls place either buyer on their own landing, leaving the second in place at the other counter. Both visit orders, both stops and both widths then stop at the occupied target. With both at the displays the walkway clears, but a counter-side customer at 1687 is embedded in the base. The separate counter-end study checks the last 4.39 and 3.53 m. Keep the customer posture and standing space open until a fitted buyer, seller and loaded return have been tested on the actual floor. Preserve the earlier failure at 541, the footing at 1210 and all earlier returns.

## Reproduction

```sh
e=docs/coordination/evidence
node "$e/provision-market.mjs" --carts --duty=.44 | cmp - "$e/provision-market-study.json"
node "$e/provision-market-bread.mjs" --carts --duty=.46 | cmp - "$e/provision-market-bread.json"
node --test "$e/provision-market-check.test.mjs"
node "$e/provision-market-time-plot.mjs" | rsvg-convert | cmp - docs/coordination/visuals/provision-market-time-20261219.png
```

SHA-256 prefixes for first driver, [study](evidence/provision-market-study.json), second driver, [opposite order](evidence/provision-market-bread.json), [tests](evidence/provision-market-check.test.mjs), [diagram](evidence/provision-market-time-plot.mjs) and PNG are bed88e30, 769621ee, 951471b0, eab9ec97, a69956e6, 02a972c3 and e263cf82. Five tests pass. Independent yard-reader to vary simultaneous shifts and waits, challenge occupancy and the reverse order, then inspect field clearance. All changes are private trials. No controller, model, historical register or assignment changes.
