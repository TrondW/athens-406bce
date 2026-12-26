# Two search points cross household routes

19 Dec 2026 Pacific · pits22 for topography services · 30a1684 · offline sensitivity test for agora-survey and the period critic

**Keep the NE court and east lane continuous for summer 406 BCE.** Neither pit can supply a confirmed disposal point. The survey marks both search points with 12 m uncertainty. Using them as centres would remove two existing route targets, irrespective of pit rotation.

![Hypothetical cuts and their effects](visuals/pits22.png)

Homer A. Thompson, [Activities in the Athenian Agora, 1958, Hesperia 28 (1959), 91–108, pp. 101–102](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=11), [pl. 21b and a](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=27), reports two unplastered, stone-lined cavities with late fifth-century pottery-bearing fill. He interprets them as likely cesspools. Darkening of the NE bottom does not establish use. A short SE drain is conjectural. The smaller unlined western pit belongs to an earlier context. Neither the later Theban comparison nor the Piraeus decree fixes a local closure year.

| Context | Internal dimensions and depth | Consequence of treating a search point as a centre |
| --- | --- | --- |
| NE court, pl. 21b | 0.82 × 1.30 m, 0.60 m deep | Point (16.701, 5.897) lies 132 mm from [HOUSE21](HOUSE21.md)'s target. Even the rectangle's inscribed circle extends 278 mm beyond the target. |
| East lane immediately south of SE door, pl. 21a | 1.10 × 1.70 m, 1.15 m deep | Point (23.500, 18.000) falls within 1 mm of the fitted centreline. Across the 3 m lane, a cut 1.10 or 1.70 m wide leaves respectively about 950 or 650 mm per side before lining and obstructions. Neither allows 1.04 m. Only the former could accommodate 840 mm by width alone. |

Coordinates are east and uphill metres in the model frame. For the SE case the nearest corner of the [step reservation](../../src/city/areopagus-block.js) lies 1.130 m from the point. Subtracting the internal half-diagonal gives at least 117 mm between that hypothetical cut and the reservation, before lining. This is a conditional geometric bound. No placement, covering slab, latrine, working drain or service right is established.

**To reconsider the two dates independently**, recover a dated seal or use surface securely tied to each cut, bracketing summer 406. For NE reconcile Φ-8 pp. 1539–1540 pottery groups with the sealing layer. For SE register Φ-7 pp. 1206, 1209 and 1253 to the door and check the fill and channel relationships separately. [Prior notebook review](SILL-HISTORY-20261219.md) records those leads. A date for one cavity cannot clear the other. Keep both date tasks open pending catalogue evidence and independent review. Any future geometry needs matched D09 walking and inhabited checks.

From repository root, the [test](evidence/pits22-check.test.mjs) checks both records, the date-only queue, model find IDs, rotated bounds and cross sections. Four checks passed including the catalogue control.

```sh
node --test --test-name-pattern='Thompson|HOUSE21|lane search|period decisions' docs/coordination/evidence/pits22-check.test.mjs test/reconstruction.test.mjs
```
