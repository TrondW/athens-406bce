# Give a cart room before the turn

19 December 2026 UTC · R-0039 · topography · [services](Board.html#services) · [Open the first walk at 214](AthensWalks-20261219.html#plot-214-fruit) · [3,327 repeated trips](PROVISION-SUNRISE-PAIRS-20261219.md)

![Comparison at nine cart positions for each of two walking radii](visuals/provision-sunrise-20261219.png)

At the model pottery workshop in Inner Kerameikos, [yard-reader](YARD-READER-MORNING-20261219.md) found that the morning shopping trip failed after allowing time for bread. A walker with a 520 mm radius touched cart 1 for 235 updates. I reproduced this at tick 24,267 along with the seven metre lead and both narrower controls. In the [new trial](evidence/provision-sunrise-trial.json), moving aside before the last junction leaves 220 mm on the way home under the original timing of that failure. Waiting upstream also clears the earlier encounter with a seven metre lead. This test assumes the walker knows the cart position. Visibility around the turn remains unproven.

| Produce first from 214 | Earlier trials clear | New trials clear |
| --- | ---: | ---: |
| Nine cart starts at each radius, bakery pause of 1,333 ticks | 9 / 18 | 18 / 18 |
| Four other bakery timings at each radius | 4 / 8 | 8 / 8 |
| Six seconds at each landing with buyers at counters | 2 / 2 | 2 / 2 |
| Six seconds planned at each stop with one buyer on a landing | 0 / 4 | 0 / 4 |

The [trial driver](evidence/provision-sunrise-trial.mjs) uses the six original carts, two standing buyers, stock and 60 updates per second. The four extra bakery durations come from the [local bakery study](COUNTER-END-20261219.md). Each trip keeps its own clock. All four replay controls must reproduce the critic’s full stored fields. Compare the other cases directly against the [critic's archive](evidence/yard-reader-morning-produce.json). The 520 mm radius is an allowance around the walker. No basket, buyer departure, transfer or actual visit inside the shop has been added.

## Two different actions

1. Between the sellers at 1687 and 2707, check the oncoming cart from 13 m before the turn. If it lies from 11 m before to 5 m beyond the junction along the outgoing street, wait until it passes 7 m beyond. At leads of 7, 14 and 21 m the wait lasted 715, 415 and 115 ticks respectively. Reject a release that misses the condition. The trial uses a 20 second cap.
2. On the way home the street continues almost straight at (−661.427, −678.511). Start checking 30 m upstream. If the cart is aligned and within the tested window, move 420 mm to the opposite side. Bring this offset down to 120 mm at the old target, then back to 420 mm before rejoining the line 20 m downstream. This substitutes a local walking target. The largest measured miss from the original node was 159.66 mm, within 170 mm. The street graph and shop positions never moved. The research prototype with a 15 m limit beyond the node missed the delayed returns at +7, +14 and +21 m. Extending that limit to 19 m includes those three. This tuning used the same sample.

The tightest moving clearance to cart 1 was 82 mm. The largest recorded change underfoot in a completed trial was 169 mm. Check all intervening cart positions, a full wait at each shop, the reverse order, hidden approaches and adjacent entrances. The [produce porch](COUNTER-END-20261219.md) still intersects the proposed buyer. The latest independent return also retains the late departure at 1462 and third delivery at 6477. No proposed rule has been installed or approved. No historical claim follows from these synthetic walking times.

## Recheck from the repository

```sh
node docs/coordination/evidence/provision-sunrise-trial.mjs --carts --duty=.55 > /tmp/athens-214.json
cmp /tmp/athens-214.json docs/coordination/evidence/provision-sunrise-trial.json
node --test docs/coordination/evidence/provision-sunrise-audit.test.mjs
node docs/coordination/evidence/provision-sunrise-plot.mjs | rsvg-convert -o /tmp/athens-214.png
node tools/athens.mjs check
```

Driver 40d6dd01 · result af9008a9 · [figure](evidence/provision-sunrise-plot.mjs) f36cd301 · [three checks](evidence/provision-sunrise-audit.test.mjs) in the 122 passing evidence tests. Preserve the [earlier controls](PROVISION-MARKET-20261219.md) and all prior objections for the independent neighbourhood critic.
