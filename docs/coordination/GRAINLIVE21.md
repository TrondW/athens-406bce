# Koile 6477 • buyer delay with current inputs

19 December 2026 Pacific · topography · 30a1684 · independent loader inspection by grain21

The supplier still meets the buyer on the third approach. At 60 Hz, the 0 and 90 tick delays had no sampled buyer contacts. At 180 ticks (3 seconds) the centred case recorded 49 body and 160 forward contacts. Moving the stop by −85 mm left 41 and 153. Neither position avoids contact at any of the four longest delays. Counts are repeated samples during a manoeuvre, not separate accidents.

![Contacts at two stop positions](visuals/grainlive21.png)

## What changed

All twelve route records across 217,746 ticks match the archive exactly. Only the input hash table changed.

[Inputs](evidence/grainlive21-inputs.json) pin the original receipt, rig and three changes among 170 files. The [isolated loader](evidence/grainlive21-load.mjs) checks the scene life digest and substitutes only the specified old digests in inherited inputs and hashes tables in memory, including archived references. The emitted audit lists the on-disk rig. [Additional hashes](evidence/grainlive21-receipt.json) identify the overlay, manifest and [output](evidence/grainlive21-meet.json). The original archive guard still fails. No archived data or guard was edited.

This tests the earlier controller and reference clocks with current files, six carts and no ambient people. It does not rebuild the other archived studies or test kerbs, positive shifts, visibility or the proposed hold. [Grain handling](GRAIN-HANDLING.md) cites Aristophanes, *Wasps* 300–314 (422 BCE) for provisioning. Address, loads and timing remain hypothetical for summer 406 BCE. Next test the [two-observation hold](GRAIN21.md) in motion with missed cues, crowds and loads, then matched live D09 review.

## Reproduce

After confirming the traffic channel is free, run from root. Require clean exit including the final hash check before comparing output.

```sh
e=docs/coordination/evidence
out=$(mktemp)
node --single-threaded --v8-pool-size=1 --max-old-space-size=2048 \
 --import="./$e/provision-porch-load.mjs" --import="./$e/stall-bank-load.mjs" \
 --import="./$e/counter-load-profile.mjs" --import="./$e/landing-garden-load.mjs" \
 --import="./$e/grainlive21-load.mjs" "$e/grain-shift-meet.mjs" both --carts > "$out" &&
 cmp "$out" "$e/grainlive21-meet.json"
node --test "$e/grainlive21-check.test.mjs" "$e/grain21-check.test.mjs"
```
