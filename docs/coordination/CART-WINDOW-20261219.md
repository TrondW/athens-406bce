# When to step onto the Street of the Marble Workers

19 December 2026 UTC · cart-window for topography · [services](Board.html#services) R-0039 · independent neighbourhood review requested from yard-reader

**The revised walk cleared 113 of 121 earlier stops on the original departures.** It also retained all 35 clear controls and cleared three trips that had finished with contact. Reversing one trip put the walker behind a departing cart and produced a new collision. Across six schedules, 104 of the 121 earlier stops cleared every time. A short retreat resolved the rear collision in a separate trial. The workshop bend still rejected every wider walker on the proposed timing.

This is a private trial of suggested walking lines and waits in the summer 406 BCE model. No scene, route, traffic, controller, census, atlas, pacing or bake changed. The local trials below remain separate. None of their improvements has been applied to the main counts.

## Reconstructing the traffic

The [8,000 assignments](evidence/provision-coverage-8000-20261219.json) comprise 6,592 journeys from the front of the queue and 1,408 from the back, on separate clocks. All 124 records mentioning cart 4 use clock A. Of the 121 stops, 74 occur before the turn and 47 on the way home. Three trips finish with cart contact. The [sample](evidence/cart-window-sample.mjs) adds 35 clear controls using over 5 m of the street axis and sharing a destination with an affected journey. Sixteen share both endpoints. These rates apply to the selected journeys.

![Where the 121 journeys first touched the cart](visuals/cart-window-map-20261219.png)

Of 121 stops, 77 first touch cart 4 west of X −669 m on the conjectural extension. [Street evidence](../ROAD_EVIDENCE.md#reconstruction-and-remaining-work-by-sector) separates this extension from Piraeus Street and the later cart bridge. Cart use here is a [gameplay choice](LIFE.md). Keep the gate, wall, alignments, kerbs, herms, assignments, loading points and [phase controls](HISTORY.md#H04) fixed. These trials establish no ancient right of way, private access, opening hours, ownership or supply.

The [reconstructed clock](evidence/cart-window-clock.mjs) ran all 68,144,394 updates. Every serialized row including support samples matched [the checked journal](evidence/provision-path-proof.mjs), with final digest `feb49a5f`. The six carts retain advance, braking, horizontal boxes and yaw. This run skips reactive pigeons and defers wheel seating where either horizontal distance from the player exceeds 16 m. At each spawn all six sit on the actual ground. The [saved states](evidence/cart-window-states-20261219.json) keep direction, normalized axle position, turn fraction and speed, excluding wheel spin, animation and birds. Row 67 matches [the bread study](evidence/cart-bread-phase.json) exactly.

[Paired journeys with different cart conditions](visuals/cart-window-clock-20261219.png)

Of 159 departures, 22 inherited a stationary cart, including six clear walks. In 2232 and 2234 the same 112 m route from 2975 to 1192 starts with axle positions 0.421 m apart. In 2232 a stationary cart moves away. In 2234 the cart approaches at 1.32 m/s and the walker stops after 511 contact frames. Queue order links unrelated households.

The [rig](evidence/cart-window-rig.mjs) resets the six saved states. The [individual replays](evidence/cart-window-baseline-20261219.jsonl) restore full wheels, birds, 8,931 trunks, street obstacles, structures and six boxes, without residents. All 989,585 ticks, landings, times, movement, classifications and contacts match, including 63,155 cart 4 contact frames. All 121 stops end with cart 4 stationary. The [height cache](../../src/living/crowds.js) retains the first flat sample in each 100 mm cell. Running just these 159 journeys gives 49 different peak foot steps and five different peak support changes. Largest differences are 0.01845 mm and 0.000005 mm respectively. The ledger keeps each difference. No threshold classification changed.

## What the walker does

The [first guide](evidence/cart-window-guide.mjs) adapts the stationary pass from [CART-BREAD-SAFE](CART-BREAD-SAFE-20261219.md) and the bend forecast in [CART-YIELD](CART-YIELD-20261219.md). [Earlier crossings](NIGHT-SERVICES-FORECAST-20261219.md) showed that avoiding one wagon can expose another. The [replay](evidence/cart-window-replay.mjs) measures all six horizontal boxes after each walker step, before and after traffic advances. Only cart 4 gets a passing plan. A fixed radius represents the standard 420 mm walker or a 520 mm screen for the bread study’s 500 mm proxy with 20 mm reserve. There is no cargo, seller or handoff.

1. Visit the original landing then walk home with one spawn and 170 mm tolerance. The census holds W, adding Alt within one metre of targets. The [stroll control](evidence/cart-window-stroll-20261219.jsonl) and both main guides hold Alt throughout for 1.32 m/s.
2. The [Melite herm](../../src/city/athens_living_props.js) at (−514.2, −128.4) lies 1.10765 m from the line. Its [crowd exclusion](../../src/living/crowds.js) of 1.65 m gives a [solid radius](../../src/core/collision_world.js) of 693 mm. The walker needs 1.113 m. [HERM-ROUTE](HERM-ROUTE-20261219.md) studies a different base on Tripods. Here, add targets ±5 m and ±1.4 m along the line from the nearest point. Shift the inner pair 450 mm northwest. Retain the herm, 3.6 m road and original vertices.
3. At 10–58 m, check every half second. Forecast a constant stroll in 0.1 s increments, allowing 0.27 s times the cart speed for coasting. For an unsafe encounter within 20 s, try waits of 1 through 29 s and one second longer. Require 9 m of axle clearance during the forecast wait. Choose the midpoint of the first acceptable pair, releasing early at 8.9 m.
4. On an obstructed approach within the 7.2 m brake zone, let the wagon stop. The live rule also brakes within 3.6 m on any side. Test both sides at 1.47 m off axis. Aim via five targets 5.35 to 3.75 m ahead, stay parallel to 2.45 m behind and rejoin 4.3 m behind. Keep subsequent targets. Require 5 mm to box, nominal width, [gravel and kerbs](evidence/cart-window-edges.mjs) on the proposed pass at 50 mm spacing or finer. Check the same line with a 2 mm enlarged capsule. Mesh checks cover the added pass only.
5. Stop after eight seconds of failed input. Track deliberate pauses separately. Following the [timing challenge](CART-OBSERVER-20261219.md), require two complete stationary seconds after braking at each end with the player active. Allow 25 s to settle and clear. Recheck position, require the axle at least 15 m away at over 1.30 m/s and require 15 m of subsequent travel after every observed stop. Reject spawn correction, contact, airborne motion, support changes over 200 mm or gaps of 2 mm or less to passing edges, cart boxes or the herm.

[The herm offset and five failed landing waits](visuals/cart-window-first-20261219.png)

The [first guide](evidence/cart-window-matched-20261219.jsonl) completed 144 of 159. Five walkers held cart 4 at the destination, five could not fit the pass and six exceeded the support limit, including one blocked destination. No contact occurred, yet 1358 and 4520 lost their previously clear outcomes. Row 4276 left 6.85 mm to gravel.

## Let the cart go first

Changing the walking pace and adding endpoint checks altered the encounters. With the original line at a stroll, 72 of 159 cleared, including 41 of the 121 prior stops. Of the other 87, 76 stopped at cart 4, six held it at a destination and five touched the Melite herm. The three compound failures 251, 3492 and 3992 no longer saw a close cart encounter at that pace. A 450 mm offset on the five affected paths cleared the herm by about 436 mm without a through pass or an advance wait. The first guide preserved all 72 successes at the same speed.

The [second guide](evidence/cart-window-approach.mjs) adds a [side approach check](evidence/cart-window-stage.mjs). Between 10 and 13 m off the axis and within 22 m of a junction on the planned path, project the cart to the same junction. Include a possible turnaround and a short acceleration allowance. If both travel in the same direction and the predicted walker position is between 4 m behind and 24 m ahead, wait to bring the cart about 10 m ahead at the join. This is a time estimate. No one steps aside onto adjacent land. At a bend, first seek a through pass with 520 mm radius and at least 5.5 m to any vertex turning by at least 0.08 radians. If no delay fits, retry the forecast at the actual radius without that bend restriction. Keep both road and box checks. Return to the walking line 4 m behind the axle, at the distance used by CART-YIELD.

[Wait outside the braking distance on row 132](visuals/cart-window-stage-20261219.png)

On the [revised 60 Hz departures](evidence/cart-window-approach-matched-20261219.jsonl), the guide preserved all 144 previous successes and completed seven more, including both lost controls. There were 80 through passes on the 151 completed journeys. Their smallest margins were 109.28 mm to any box and 78.40 mm to gravel. Cart 4 resumed within 8.75 s of every stop in those journeys and reached 15 m of subsequent travel within 28.17 s. The longest deliberate wait before braking was 29.5 s on row 2421. Repeated hesitations remain a cost. Row 1415 takes four 1.5 s pauses in addition to braking.

Two failures still concern the cart. At the first destination on 614 it remains parked 6.92 m away. Row 3132 declines a pass near the workshop bend, 372.22 m along the street. Another six trips finish with a support change above 200 mm. They are 2039, 2177, 2725, 3949, 4256 and 6089. Five also exceed the limit at census speed. Row 160 clears at a stroll, while 2725 reaches a later change above the limit.

## Change the departure

For each of 159 assignments start at each end, always returning to the starting landing with the walker and cart clocks continuously active. Restore the original traffic state again for each independent comparison. In the offset trials only cart 4 moves along its route before departure. Its original speed stays fixed, even if inherited at rest. Negative offsets step back in travel distance, allowing for the two turnaround arcs. The other five start unchanged and then react normally. This isolates a phase change. It does not reproduce the next journey after a new delay.

![Each of six departures across all 159 assignments](visuals/cart-window-phase-20261219.png)

| Start | Rate | Cart shift | Previous stops cleared | Previous clears retained | Arrivals with contact recovered |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Origin](evidence/cart-window-approach-matched-20261219.jsonl) | 60 Hz | 0 m | 113/121 | 35/35 | 3/3 |
| [Destination](evidence/cart-window-approach-unshifted-reverse-20261219.jsonl) | 60 Hz | 0 m | 112/121 | 34/35 | 3/3 |
| [Origin](evidence/cart-window-approach-forward30-20261219.jsonl) | 30 Hz | 0 m | 113/121 | 35/35 | 3/3 |
| [Origin](evidence/cart-window-approach-earlier-20261219.jsonl) | 30 Hz | −9 m | 111/121 | 35/35 | 3/3 |
| [Destination](evidence/cart-window-approach-reverse30-20261219.jsonl) | 30 Hz | 0 m | 112/121 | 34/35 | 3/3 |
| [Destination](evidence/cart-window-approach-later-20261219.jsonl) | 30 Hz | +13 m | 112/121 | 34/35 | 3/3 |

All six departures cleared on 140 assignments, including 104 earlier stops, 33 controls and the three arrivals with cart contact. The same six support failures recur throughout. Thirteen assignments give mixed results. At 30 Hz a 9 m earlier cart on the original departure loses 160, 964 and 1981. It gains 3132, now leaving 4.61 mm to gravel. The +13 m offset wins 1052, 1358, 2909 and 3602 and loses 67, 2908, 4276 and 4599. Both reverse counts are 149. The +13 m reverse on the bread trip, row 67, accumulates 13 s of advance waits and declines near X −481.39, Z −269.81 m. The [earlier bread study](CART-YIELD-20261219.md) used different timing, widths, exit and retreat logic. Its successful schedules do not transfer to this simpler guide.

Across 898 successful trips there were 501 passes. Cart 4 resumed after 509 stops within 9.54 s and had travelled another 15 m within 29.54 s of stopping. The closest approach during 217 advance waits was 9.47 m from its axle. On 1495, starting at the destination at 30 Hz, these waits totalled 47 s, or 50 s including pauses for braking. All 18 departures on 251, 3492 and 3992 cleared with at least 435 mm to the Melite base. Six required a through pass elsewhere.

[Rear brake and first contact on 1052](visuals/cart-window-reverse-20261219.png)

The 60 Hz reversed start on 1052 puts the walker 3.302 m from the departing axle, inside the 3.6 m rear brake. After 3.04 m the walker meets the wagon from behind. The guide looks for an oncoming team and misses this rear approach. The [night crossing study](NIGHT-SERVICES-FORECAST-20261219.md) also found failures inside the holding band.

In a [separate retreat](evidence/cart-window-rear.mjs), turn the other way at the original street junction (−808.17, −214.37), walk 5 m to (−811.66, −217.95) and wait for two stationary seconds, at least 15 m of separation and cart speed over 1.30 m/s. Walk back to the same junction and continue. The [60 trials](evidence/cart-window-approach-rear-20261219.jsonl) use both radii, three rates and offsets −0.6 to +0.6 m in 0.3 m steps. Following the team clears 6/30 and hits it on the other 24. Retreat clears 30/30, leaving at least 239 mm to every box and 9.88 m to the axle at rest. The longest wait is 3.86 s. All 24 stops resume within 1.34 s.

[A five metre retreat and the shorter first legs](visuals/cart-window-start-20261219.png)

## Waiting space and interrupted walks

[Removing the advance waits](evidence/cart-window-approach-no-wait-20261219.jsonl) while keeping the same brake, pass, herm targets and endpoint checks cleared 138/159 at 60 Hz. Restoring advance waits preserved those 138 and recovered 13, including 11 earlier stops. In these matched controls the pass and steering alone account for much of the gain from 72 on the original line.

The most promising [waiting place](evidence/cart-window-approach-refuge-20261219.jsonl) is on 3145, near X −732.97, Z −130.31 m. Between them 3145 and 132 completed 36/36 trips without stopping cart 4 at both radii, 30/60/90 Hz and −4/0/+4 m. The closest axle on any wait stayed over 12.33 m away. An extra 100 mm of radius during the waits revealed no contact. On 3145 the pauses took 10.08–16.15 s, versus 18.67–24.78 s on 132.

[Measured waits and differences in support](visuals/cart-window-refuge-20261219.png)

The [stance check](evidence/cart-window-refuge.mjs) takes 32 samples on each of two rings at 220 and 420 mm from rest. The largest centre-to-ring differences were 38.8 and 60.7 mm on 3145 and 50.8 and 79.6 mm on 132. These cached controller samples differ from the [grain study](GRAIN-RECEIPT-20261219.md) with its smaller 150 mm ring and visible mesh. Check the actual stance, especially on 132.

The [short trips](evidence/cart-window-approach-short-20261219.jsonl) to 811 test both radii, all three rates and offsets −8, −4, −1, 0, +1, +4, +8 m. At a stroll 614 clears 0/42. Taking the ordinary first leg and slowing within one metre of each target clears 30/42. A +4 m start holds the cart at the destination. All +8 m starts decline before walking, including the 12 intended faster tests. On 1358 both the stroll and the one metre rule clear 42/42. Slowing only within 0.6 m instead loses all three wider −8 m trials on 1358.

![The controlled comparisons of waiting and motion](visuals/cart-window-results-20261219.png)

The [16 selected assignments](evidence/cart-window-approach-sentinel-20261219.jsonl) use three schedules at 30, 60 and 90 Hz. At 520 mm radius, 36/48 original departures and 39/48 reversed departures with +5 m and four additional seconds at the first end cleared. Reversed 251 declined at 363.54 m before it reached the herm. In the 420 mm test with −4 m, interrupt walking for 4.5 s the first time the axle comes within 27 m. The wait triggered on only 36 of 48 trials. Of those, 27 cleared. All 12 without an interruption cleared, including the three compound herm cases. Across 114 successes the smallest gaps were 9.26 mm to a cart, 8.98 mm to gravel and 8.11 mm to a kerb.

## The workshop bend

The two walkers in 964 and 3132 both set out from landing 2985 on return. In the main 60 Hz runs, 964 met the stationary axle 368.375 m along the street and passed. On 3132 the stop was at 372.215 m. A [section through both sides](evidence/cart-window-section-20261219.json) leaves just 234 mm for a radius on the better side there, limited by a kerb. The other line leaves the nominal street.

The [static test](evidence/cart-window-section.mjs) shifts the stopped axle by 10 mm at a time, both headings, from 356 to 380 m. Try 1.47 m offsets along the parallel segment from 5.35 m in front to 2.45 behind. Sample the box, nominal width, gravel and kerbs every 50 mm. In the direction of these carts the 5 mm reserve fits a 420 mm radius from 367.84 to 368.73 m around the earlier successful stop. At 520 mm that interval contracts to 368.26–368.28 m. Even there, approach, departure or another solid may block the pass.

![The two axle positions and timed departures](visuals/cart-window-bend-20261219.png)

The [corner trial](evidence/cart-window-bend.mjs) keeps the walker on the landing after normal endpoint checks, then leaves as the approaching axle reaches the existing corner at (−609, −94.2). Replace advance forecasts on this return only, keeping live braking and both pass checks. Test both trips at −9, −4, 0, +4 and +9 m and all three rates. The [120 moving trials](evidence/cart-window-approach-bend-20261219.jsonl) cleared **90/90 at 420 mm**, including 30 each with a 330 mm early or late release, equivalent to a quarter second at full cart speed. The walker waited 1.73 to 16.30 s beyond the endpoint check. The axle of cart 4 stayed over 23.64 m away throughout these waits. The smallest gravel gap was 35.1 mm. At 520 mm every one of the 30 on-time releases declined, with the axle stationary at 368.19–368.23 m. This timing requires a sight line to the approaching cart. Neither its visibility nor the practicality of judging a quarter second is established.

## Independent challenge and reproduction

Recheck positions and phase at 67, 132, 614, 964, 1052, 1358 and 3132, including ordinary walking, a late pause and a second walker occupying the suggested wait. Challenge 2725 at (−777.32, −185.69) for a 202 mm support change and 3949 at (−678.78, −108.35) for 218 mm. Test both shoulders at each speed. Check the visibility of the incoming team before treating axle position as a cue. A measured position can be hidden by the turn, workshop or crowd. Inspect the approaches, spurs, animal, wheels, load, kerbs, waiting stance and exchange on foot. Separate matched architectural and inhabited Chrome runs at 1:1 with console and frame timing remain for [D09](DECISIONS.md). This work used no live slot and offers no verdict.

Checkout 63e5d22 with local work · Node 25.1.0 · paths 1dc42c9e · atlas 594c54ad · controller 0acd3ae9 · traffic fccb36fd. The [digest list](evidence/cart-window-files-20261219.sha256) covers this report, the private scripts, ledgers and figures. [Summary](evidence/cart-window-summary-20261219.json) retains rejected trials and paired differences. Paired counts give successful and attempted trips, in that order. Beyond the 159 baseline replays, the comparison groups include 2,043 attempts and 32,244,438 updates. They overlap and should not be pooled into a success rate. Run serially with both [local journals](evidence/provision-coverage.mjs) present, outside reserved pacing. Input, reservation and pause checks stay active. Run both blocks in the same zsh shell. The first inspects the archive. The second repeats the motion and writes only to pipes. Add `--full` to the clock to seat all distant wheels and retain birds throughout the prefix.

~~~sh
set -eo pipefail
export UV_THREADPOOL_SIZE=1
e=docs/coordination/evidence
v=docs/coordination/visuals
p="$e/cart-window"
shasum -a 256 -c "$p-files-20261219.sha256"
node "$p-sample.mjs" | cmp - "$p-sample-20261219.json"
node "$p-summary.mjs" | cmp - "$p-summary-20261219.json"
node --single-threaded --test --test-concurrency=1 --test-skip-pattern='concurrent processes' \
  "$e"/{cart-window,provision-path}-check.test.mjs \
  test/{household-census,cart-motion,carrier-approach,cart-passage,cart-surface,service-paths,athens-board,athens-timeline}.test.mjs
node "$p-map.mjs" | rsvg-convert | cmp - "$v/cart-window-map-20261219.png"
for g in clock first stage reverse phase refuge start bend results
do
  node "$p-$g-plot.mjs" | rsvg-convert | cmp - "$v/cart-window-$g-20261219.png"
done
node tools/athens.mjs check
~~~

~~~sh
node --single-threaded --v8-pool-size=1 "$p-clock.mjs" --carts --duty=.60 | \
  node "$p-states.mjs" | cmp - "$p-states-20261219.json"
for g in baseline matched stroll
do
  node --single-threaded --v8-pool-size=1 "$p-series.mjs" --carts --duty=.62 --group="$g" | \
    cmp - "$p-$g-20261219.jsonl"
done
for g in matched unshifted-reverse earlier later forward30 reverse30 sentinel no-wait
do
  node --single-threaded --v8-pool-size=1 "$p-approach.mjs" --carts --duty=.62 --group="$g" | \
    cmp - "$p-approach-$g-20261219.jsonl"
done
for g in refuge short rear bend
do
  node --single-threaded --v8-pool-size=1 "$p-$g.mjs" --carts --duty=.62 --group="$g" | \
    cmp - "$p-approach-$g-20261219.jsonl"
done
node --single-threaded --v8-pool-size=1 "$p-section.mjs" --carts --duty=.62 | \
  cmp - "$p-section-20261219.json"
~~~
