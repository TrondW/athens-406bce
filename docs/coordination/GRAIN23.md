# Koile • current regression evidence

19 December 2026 Pacific · topography with critic22 · 30a1684 and working tree

The original regression stopped on a changed atlas. The [current reader](evidence/grain23-read.mjs) verifies complete archived and replayed bytes against a [dated receipt](evidence/grain23.json). Only the three named digests differ. All recorded movements, failures, forces and foot positions are identical. No rebasing of thresholds or overwriting old evidence.

![Five replay comparisons](visuals/grain23.png)

The [replay verifier](evidence/grain23-receipt.mjs) checks the 175-file union, including the five paths outside the meeting loader. Critic22 checked each input list and identified those five. The walk and rejected kerb use 168 inputs each, balance 168, shoe contacts 169 and meeting 170. The meeting uses the completed [round 21 replay](GRAINLIVE21.md). Balance and shoe contacts retain the prescribed historic walk references. The line table and review totals remain archived. The original negative controls deliberately preserve collisions and the load limit.

[Aristophanes, Wasps 300–314](GRAIN-HANDLING.md) concerns provisioning. These timings and addresses remain model choices for summer 406 BCE. No approval, fourth delivery, live D09 field evidence or change to the shipped scene.

## Reproduction

Use Node 25.1.0 from root, with the traffic window free. Never use partial output from a timing reservation stop. Require a clean exit from each process. Verify the meeting separately per GRAINLIVE21.

```sh
set -e
e=docs/coordination/evidence
out=$(mktemp -d)
for k in walk kerb balance feet
do
 j=$k
 set --
 if [ "$k" = kerb ]; then j=walk; set -- --kerb; fi
 node --single-threaded --v8-pool-size=1 --max-old-space-size=2048 \
  --import="./$e/provision-porch-load.mjs" --import="./$e/stall-bank-load.mjs" \
  --import="./$e/counter-load-profile.mjs" --import="./$e/landing-garden-load.mjs" \
  --import="./$e/grainlive21-load.mjs" "$e/grain-shift-$j.mjs" "$@" both --carts > "$out/$k.json"
done
node "$e/grain23-receipt.mjs" "$out" | cmp - "$e/grain23.json"
node --test "$e/grain23.test.mjs" "$e/grain-shift-check.test.mjs"
```
