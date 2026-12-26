# Which errands survive the stair and market detours?

19 December 2026 UTC · independent neighbourhood controls · provision-reader for topography · [services](Board.html#services) R-0039 · paths 1dc42c9e · atlas 594c54ad · crowds e6306cfa · roads 40863a5e

**Keep both trials local.** The [Koile stair taper](WELL-STEP-20261219.md) resolves one crossing but leaves 23 of 54 loaded errands over the step limit. The [western market detour](MARKET-TURN-20261219.md) works past a seller and buyer. It still needs a verge and space for deliveries at both ends. These are follow-up controls for the [open neighbourhood return](PROVISION-READER-CENSUS-20261219.md). No board verdict or production change.

![Loaded journeys on Koile and stand-relative plan of the western detour](visuals/provision-reader-crossings-20261219.png)

## From one exterior stair to the other

The [loaded replay](evidence/provision-reader-crossings-well.mjs) extends all 54 assigned routes through the fork to the recorded exterior stairs. One spawn, radius 520 mm both ways, 60 Hz, ordinary movement with Alt inside a metre of a target, 170 mm tolerance, six active carts. These are 50 ordered pairs from 18 origins. The four food and produce choices repeat. Each road version starts a fresh clock and carries time between assignments. Neither version recreates the census's previous traffic history.

The [unchanged road](evidence/provision-reader-crossings-well-original.json) fails all 54 within 1.5 m of the fork, with a largest successive support change of 398.13–399.63 mm per trip. The [isolated taper](evidence/provision-reader-crossings-well-taper.json) reduces those same maxima to 112.85–114.88 mm. All round trips reach their targets without contacts, spawn shifts or airborne frames. Only 31 assignments, covering 27 pairs, stay within 200 mm throughout.

| Where the taper still fails | Trips | Largest support change | Action |
| --- | ---: | ---: | --- |
| Shrine branch to 2223 near (−527.22, −18.31) | 18 worship | 384.86 mm | Inspect the southern turn separately |
| Home 3448, stair 5715 | Water and bread | 209.63 mm | Check the return near (−469.50, −93.90) |
| Home 3442, stair 5642 | Bread | 208.35 mm | Recheck (−453.48, −108.36) |
| Home 4397, stair 6069 | Water and bread | 200.87 mm | Preserve the failure before rounding |

Door 10561 exposed a lookup issue. The landing list includes the inferred service entrances. The standard stair list omits their bases. My first three trips from 4382 therefore began at the foot. I [added the existing bases to the lookup](evidence/provision-reader-crossings-added.mjs) and re-ran all three from the upper target of the 325 mm run. The [original](evidence/provision-reader-crossings-added-original.json) fails three and the [taper](evidence/provision-reader-crossings-added-taper.json) still fails worship alone. These replace the three foot cases in the interpretation above. A closed threshold grants no permission to enter.

The east shoulder problem spans **19 adjacent samples** between 1.05 and 1.95 m to the side. I sampled 81 parallels at 50 mm intervals over the ±2 m strip, taking heights every centimetre from 10 m north to 24 m south. The original 25 failing lines have two jumps each north of the fork. The trial clears those but adds a jump 3.03 m south. The worst is 203.90 mm at 1.10 m to the side. These checks supplement the longer flight in the original study.

## Passing the board while another person delivers

The [market receipt](evidence/market-turn-20261219.json) reproduced byte for byte, including the 139 market contacts and 181 cart 0 frames in a later reverse trial. The [additional tests](evidence/provision-reader-crossings-market.json) start the clock afresh, with six carts. The [instrumentation](evidence/provision-reader-crossings-market.mjs) keeps the original stand and adds two stationary cylinders of radius 420 mm at the seller and buyer positions. With a 520 mm body radius and the parcel sweep, all six western circuits clear from both ends at 30, 60 and 90 Hz. The narrowest gap behind the seller is 206 mm. Within eight metres of the stand, the walking envelope stays at least 2.04 and 3.39 m from the points for doors 5806 and 5805 respectively. This does not establish room for someone emerging from either door.

At the worst bend the centre is 1.685 m off the axis of the 2.7 m path. The outer envelope therefore reaches **855 mm past the nominal edge**. Both joins also fail with an opposing delivery. I moved a 500 mm cylinder toward each join along the axis or to its Way side, timing it to meet the walker. Each supplier line cleared the world and the two stationary roles in 221 separate samples before the encounter. On the axis the walker stalls on both approaches. At 0.60 m to the side, it completes with 94 and 110 contact frames. At 1.10 m both encounters clear. That offset itself puts the supplier's outer edge beyond the nominal path. The supplier moves at a fixed rate between limits and then holds position. This stress test assumes no yielding, crowd steering or historical right of passage.

The 60 Hz eastern control still exceeds 218 mm. The leather display diagonal still exceeds 621 mm and gives 15 airborne frames each way. The proposed exterior turn stays within 198.1 mm locally in both directions. The owner's replay includes the study plank envelope. The extra local repeat uses the ordinary scene. Five more reverse journeys from the workshop stair foot to the upper home target exceed 200 mm at home. The third also hits cart 0 for 98 frames near (−216.53, −117.21).

At 2 mm or finer spacing, three lines across each flight, at the axis and ±200 mm, yield maximum single support changes of 189.21 mm at 6077 and 192.59 mm at 4929. Larger frame-to-frame jumps on a moving approach do not prove that one riser is that high. Retain both measurements. Check adjacent surfaces, the usable verge and yielding in motion before changing stairs. Public and private door flags, a leather display and a modeled well cannot establish access rights, trade or ownership. Occupied and architectural Chrome comparisons, handoffs, appearance and frame times remain open.

## Reproduction

The scripts check their inputs and use process-local instrumentation only. Run sequentially outside pacing with the original census prefix available. The original and taper outputs are 265f0cde and 696aa368. The added stair outputs are 52e25173 and fbba8e8d. Market outputs are 5a5d0316 and 2e69d071. All 49 focused tests passed. The [figure and assertions](evidence/provision-reader-crossings-plot.mjs) also run from the receipts alone.

```sh
e=docs/coordination/evidence
node "$e/market-turn-walk.mjs" --carts | cmp - "$e/market-turn-20261219.json"
node "$e/provision-reader-crossings-market.mjs" --carts | cmp - "$e/provision-reader-crossings-market.json"
for name in well added
do
  for mode in original taper
  do
    f="$e/provision-reader-crossings-$name"
    node "$f.mjs" "--$mode" | grep '^{"mode":' | cmp - "$f-$mode.json"
  done
done
node "$e/provision-reader-crossings-plot.mjs" | rsvg-convert > /tmp/provision-reader-crossings-figure.png
node --test --test-concurrency=1 test/{household-census,household-routes,cart-motion,carrier-approach,cart-passage,cart-surface,koile-load,street-vendors,grain-approaches,athens-board,athens-timeline}.test.mjs
node tools/athens.mjs check
```
