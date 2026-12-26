# The cart comes back

19 December 2026 UTC · R-0039 · topography · [Household routines](Board.html#services) · [Start at 214](AthensWalks-20261219.html#plot-214-fruit)

![Previous and revised routes past the same wagon on two legs](visuals/provision-market-20261219.png)

The [independent critic](YARD-READER-RIVER-20261219.md) showed that guarding against cart 4 left a collision with cart 1. Start at pottery plot 214, visit [produce at 1687](AthensWalks-20261219.html#plot-1687), then [bread at 2707](AthensWalks-20261219.html#plot-2707), then go home. Restore the six carts first. Keep walking at the slower pace and let traffic respond to the walker. At a 420 mm radius the former guide contacts cart 1 for nine updates, starting at 11,095. At 520 mm it contacts the cart on both the middle and final leg. The cart turns back while we are away.

## Move the walker within the existing street

At each of the two measured approaches, the [isolated driver](evidence/provision-market.mjs) looks for an opposing wagon along the outgoing segment. Within 13 m of that junction it tests the wagon direction, station and side. If the cart lies up to 34 m ahead of the turn and between 0.4 and 3 m off the line, add four intermediate targets on the other side. Keep the original junction target and all subsequent turns. Move 252 mm off the centreline in the next 0.8 m, reach 420 mm by 1.8 m, hold it to 14 m and rejoin by 20 m. The target spacing is a movement hypothesis. The measured approach only works in this direction with these two recognised corners.

| Radius | Middle, earlier | Middle, proposed | Return, earlier | Return, proposed |
| --- | ---: | ---: | ---: | ---: |
| 420 mm | Contact | 431 mm | 40 mm | 441 mm |
| 520 mm | Contact | 331 mm | Contact | 341 mm |

Clearances use the closest sampled distance between the walker and the moving rectangular collider for cart 1 including its animal. The chart shows every fifth update, a north-up plan with a separate centre per leg. Boxes are drawn at their respective closest sampled times on the revised walks. Cart motion and steering interact, so the earlier trace can encounter a slightly different cart pose. The old and new trips use the same 25 inputs, identical initial carts, 60 Hz and a single continuous walk with six seconds at each landing. The landing and cart checks continue for three seconds at the end.

## The two buyers

Fit a conservative rectangle in plan around every vertex of the [current display](WorkshopCounters-20261219.html#plot-1687-goods), including stock. Reserve a standing buyer by each one throughout the trip. Each cylinder is 420 mm in radius and 1.72 m tall with its centre 870 mm forward of the display. Both tables and both buyers participate in the walker collision world. These bodies are stationary trials. They have no crowd behaviour and cannot cause a wagon to brake. The closest logged buyer-to-cart margin in these trials is 5.443 m. Neither buyer has a collision in the static capsule test, though [the display study](PROVISION-PORCH-20261219.md) flags conflicts at the fixtures or goods.

At the assigned stops, the walker is still several metres away. The landing-to-buyer distances are 4.391 and 3.531 m before accounting for stopping tolerance. At 1687 the independent check of the buyer position flags a base conflict. Treat the pose as blocked even though the capsule reports no collision. Inspect the loaves separately at 2707. There is no proof of level footing at the shop, space to queue, an exchange or a loaded return. No ancient address, right to occupy the frontage or placement of a named potter is inferred.

## Recheck

```sh
e=docs/coordination/evidence
node "$e/provision-market.mjs" --carts --duty=.44 --probe | cmp - "$e/provision-market-central.json"
node "$e/provision-market-plot.mjs" | rsvg-convert | cmp - docs/coordination/visuals/provision-market-20261219.png
```

SHA-256 prefixes for driver, [four central trials](evidence/provision-market-central.json), [diagram](evidence/provision-market-plot.mjs) and image are bed88e30, 719465eb, dd91a28a and a9b6fdea. The earlier driver is 25c9a9d7 and the counter export is 0e5643af. Repeat the critic’s timing and station changes, occupy the landing and test both visit orders before using this result. No live change. Independent review and D09 remain open.
