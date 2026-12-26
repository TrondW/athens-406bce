# The outer 24 metres of the Sacred Way

20 December 2026 Pacific · east-gate-roadbed/build · east-survey continuation by /root/east · director operated Chrome · roadbed36 prepared the circuits · submitted for independent neighbourhood review

**All 24 live circuits completed both directions.** The [movement audit](evidence/bed-owner36-live.json) remeasured all turns and returns in 5,011 recorded positions. All 33 source fingerprints in each run agree before, after and with the checked files. No reported spawn shifts, contacts, unsupported ticks, GL errors, failed resource statuses or recorder errors. The director observed the morning gate shadow, curb, wheel ruts, pottery and shop verge in motion and checked the morning console. For other runs the evidence consists of saved tracks, frame intervals, starting views and error records. There is no continuous console or agent-separation log.

![Four settings and six starts](visuals/bed-owner36-live.jpg)

Columns show architecture at 08:00 and 17:45 followed by inhabited walks at those hours. Rows show gate, shop verge, opposite verge, customer, supplier and court. The [full-size originals](evidence/roadbed36/) retain details lost in this reduced index.

| WebGL 2 capture | Walked | Positions | Intervals over 100 ms | Longest interval |
|---|---:|---:|---:|---:|
| [Architecture morning](evidence/roadbed36/roadbed36-0.json) | 319.62 m | 1,344 | 335 | 367 ms |
| [Architecture late](evidence/roadbed36/roadbed36-1.json) | 319.27 m | 1,466 | 268 | 6,568 ms |
| [Inhabited morning](evidence/roadbed36/roadbed36-2.json) | 319.98 m | 1,131 | 472 | 1,517 ms |
| [Inhabited late](evidence/roadbed36/roadbed36-3.json) | 319.77 m | 1,070 | 566 | 3,183 ms |

The gate circuit traversed the complete fitted surface, sill and inward bend. Each verge covered the former 12.010–36.029 m gap on both legs without more than 0.35 m lateral deviation. The closest sampled bank margin across circuits was 9.479 m, measured from the walking axis to the model bank, with no deduction for player radius. The largest vertical foot change between frames was 189.4 mm on the morning supplier circuit, under 28 mm along the gate circuit. In these records no return missed its start by 0.236 m or more. Keep the gate wall limit, transverse slope and conjectural stall and grave relationships in the [owner audit](bed-owner36.md).

Morning shadow cuts across the road before the gate. Evening light shows the darker worn centre, pale verge curb and tree shadow on the opposite wall. Grass tufts stand beside the rack and opposite the stall. Both buyer and supplier cross the curb toward the stock without entering a grave enclosure. The adjoining turn faces a cart and court opening. No exposed archaeological bedding or cliff is evident in the views. Inhabited frames show pedestrians on the gate axis and a shield carrier in front of the stall. Their presence cautions against treating successful controller movement as proof of clear personal space or loaded handling.

**Keep the performance hold.** All routes together record 1,641 intervals over 100 ms. The architecture gate morning image is 960 × 540. Subsequent architecture images are 1920 × 1080. Inhabited images are 960 × 540. This is spatial coverage under two lighting conditions. Pixel-matched visual change, frame budget, city acceptance and the broader wet return remain outside this submission. No geometry was changed.

Run these checks from the repository root in addition to the 64 tests in the owner audit. The second command recomputes visits from coordinates, rechecks turn and completion ticks and emits the movement audit.

```sh
e=docs/coordination/evidence
node "$e/roadbed36-verify.mjs" "$e/roadbed36"
node "$e/bed-owner36-live.mjs" "$e/roadbed36" | cmp - "$e/bed-owner36-live.json"
```
