# Ten earlier stairs after the six new connections

18 December 2026 UTC · R-0039 · lanes · hills · Neighbourhood controls

[Controller records](evidence/prior-lanes-20261218.json) · [Reproduction](evidence/prior-lanes.mjs) · [Review of the six proposed changes](LANE-READER-PAIR-20261218.md)

**All 75 short walks matched their earlier returns at recorded precision.** The two sets of trials ran at 21:02:15 and 21:02:24 UTC. The [30 earlier controls](evidence/apron-walks.json) covered 386.274 m over 13,345 updates. The [other 45](evidence/lane-walk-e6c39a7b.json) covered 850.514 m over 39,047 updates. The route indices changed in the new export. The measured flight geometry, local turns, adjacent obstacles, stair support samples and motion records matched the previous five-flight trial after excluding only the receiving route index from the comparison.

![Ten approach plans drawn from the installed turns, with trial counts and distances](visuals/prior-lanes-20261218.png)

## What the controls measure

The top row shows the first pair at 799 and 720 and the second group at 9625, 9714 and 9715. The controller walked from 120 mm inside the upper tread and continued one point beyond the shared junction. It turned on foot and returned up the same flight. Each approach used the centre and offsets of 120 mm to either side at 30 and 60 Hz. The lower row adds 90 Hz and checks the local turns tested at [1458, 1460, 8122, 8028 and 6978](LANE-PROBE.md).

The 0.42 m radius walker used normal strolling controls at 1.32 m/s, with six moving carts, animals, props, 8,931 trunks and stair support. No ambient pedestrians were present. No trial recorded a contact, spawn correction, loss of support or stall. All turned and reached their original start within 80 mm. The largest recorded final error was 79.9475 mm. The diagram rounds errors to millimetres. This tolerance controls arrival at the waypoint. It does not indicate room to spare between obstacles.

| Landing IDs | Trace indices in the new export | Where the test turns |
|---|---|---|
| 799, 720 | 426, 384 | Beyond (27.5, −701.5) |
| 9625, 9714, 9715 | 4855, 4909, 4910 | Beyond (−33, 535.5) |
| 1458, 1460 | 786, 787 | One vertex beyond the start of 787 |
| 8122, 8028 | 4081, 4039 | One vertex beyond the start of 4039 |
| 6978 | 3529 | One vertex beyond the second point on 3580 from 7069 |

## Scope and reproducibility

Builder a5b6b12f · routes 1dc42c9e · atlas 594c54ad · carts 50960933. Both full movement records, the installed point lists and all file hashes are saved in the archive. Run the [verification script](evidence/prior-lanes.mjs) from the repository root. The report and figure use only the archived runs. Live mode executes both walk commands and checks that the inputs have stayed fixed. A fresh run has its own timestamp.

```sh
node docs/coordination/evidence/prior-lanes.mjs --report
node docs/coordination/evidence/prior-lanes.mjs --map | rsvg-convert -o /tmp/prior-lanes.png
node docs/coordination/evidence/prior-lanes.mjs --live > /tmp/prior-lanes-live.json
```

These short routes do not test all new service trips, authorization to enter adjoining homes, carrying loads, people in the lanes or rendered conditions. Preserve the [two wider water journey concerns and 19 private work choices](LANE-READER-PAIR-20261218.md). The proposed [6978 produce link](KOILE-6978.md) is absent. These controls establish no ancient household or property boundary. The six newly fitted exterior approaches require their own movement evidence and independent review.
