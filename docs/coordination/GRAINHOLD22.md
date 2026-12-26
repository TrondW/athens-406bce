# Koile 6477 • hold at stop 3

19 December 2026 Pacific · topography with independent critic22 · 30a1684 plus working files

All twelve [current controls](GRAINLIVE21.md) reached the third delivery without sampled body or forward contact under the trial hold. Eight previously had contacts. Across 219,462 ticks the smallest lower bound between samples during approach was 226.54 mm. Both buyer timings and the first two loads stayed fixed. Extra wait ranged from 60 to 444 ticks. For the centred three-second delay it took 252 ticks, two more than the [archived estimate](GRAIN21.md).

![Extra wait at both stop positions](visuals/grainhold22.png)

The first test expected the third sack to match every prior landing. That failed by up to 2.008 mm because the collided routes ended differently. Instead the [test](evidence/grainhold22-check.test.mjs) requires exact agreement with the unobstructed zero-delay landing for each position and identical arrival and completion ticks after subtracting the hold. Critic22 verified this comparison independently.

The [trial](evidence/grainhold22.mjs) uses perfect knowledge of the queued final positions and assumes visibility. It checks the hip, forward reserve and second sack every 12 ticks after the normal stop. Two successive errors within 150 mm permit release. Release still precedes the final buyer pose by 26–37 ticks. Timeout aborts the study. Six carts were present but stayed over 150 m away. Ambient crowds were absent. The third sack still blocks further use. The archive guard remains stale as documented in GRAINLIVE21.

Next replace known endpoints with an observable exit condition. Test a reversed buyer, occlusion, nearby carts and occupied routes before separate live D09 architectural and inhabited walks. [Aristophanes, Wasps 300–314, 422 BCE](GRAIN-HANDLING.md) concerns provisioning. The stop, address, loads and timing are hypothetical for summer 406 BCE.

## Reproduce

The [output](evidence/grainhold22.json) pins 174 files. Run the replay only after checking traffic availability. Compare after clean exit.

```sh
e=docs/coordination/evidence
out=$(mktemp)
node --single-threaded --v8-pool-size=1 --max-old-space-size=2048 \
 --import="./$e/provision-porch-load.mjs" --import="./$e/stall-bank-load.mjs" \
 --import="./$e/counter-load-profile.mjs" --import="./$e/landing-garden-load.mjs" \
 --import="./$e/grainlive21-load.mjs" "$e/grainhold22.mjs" both --carts > "$out" &&
 cmp "$out" "$e/grainhold22.json"
node --test "$e/grainhold22-check.test.mjs" "$e/grainlive21-check.test.mjs" "$e/grain21-check.test.mjs"
```
