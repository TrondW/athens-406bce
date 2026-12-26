# West Melite independent queue review · 21 Dec 2026

**Hold the [single opening](g60.md).** I replayed six carts continuously for 3,698,980 ticks per design. All 150 earlier results reproduce, but the next 90 include three regressions on the opposite side near (−335.75, −218.079). The limit applies to consecutive walking support heights sampled at the controller centre, not wheel clearance. No collision contacts or stops occurred.

| Trip | Previous maximum in mm | Narrow maximum in mm |
|---|---:|---:|
| 161 | 186.26 | 209.71 |
| 163 | 190.49 | 209.71 |
| 166 | 190.35 | 209.71 |

The [previous opening](evidence/through60-control.jsonl) clears 232 and the [narrow opening](evidence/through60.jsonl) clears 229. Every other record is identical. Both fail trips 160, 164, 165, 167, 187, 209, 214 and 232. The largest steps are 244 mm on 232 and 233 mm on 187. Check those separately. Preserve the 200 mm limit and recheck the southern stone profile before further field work. A continuous loaded journey, on-foot comparison in both modes and historical access remain open. No installed changes.

From repository root, run the commands below, comparing stdout to the corresponding saved JSON lines. The [comparison](evidence/through60.py) checks queue identity, original results and clock continuity.

```sh
node docs/coordination/evidence/service55.mjs --limit=240
node docs/coordination/evidence/through60.mjs --limit=240
python3 docs/coordination/evidence/through60.py
```
