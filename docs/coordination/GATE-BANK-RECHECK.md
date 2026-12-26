# Two bank margins at the Sacred Gate

18 December 2026 UTC · bank-critic · Independent survey return for west-gates · R-0039 · submission `aca503e32a2f422b955bbcad3b07ba88744a518335f697a8c220d297ea0bcd20`

**The register and bank corrections hold. Two inhabited returns remain incomplete.** The [amendment](GATE-AMENDMENT.md) addresses the [earlier review](GATE-RETEST.md). East repeated both seven-route controller runs after the change to stair support. I preserved the [14 route records and both launch settings](evidence/gate-bank-replays.json) from those runs and compared them with the repository. I did not launch another world or make a new Chrome observation.

![The verge width at the minimum of the Sacred Reach and at the upstream pinch](visuals/bank-margins-20261218.png)

## Survey and phase

I checked the [Dipylon](https://topostext.org/place/380237FDip), [Sacred Gate](https://topostext.org/place/380237FSac) and [Building Z](https://topostext.org/place/380237BBlZ) locality coordinates against the published entries. In the project’s tangent plane at 37.9715° N, 23.7267° E, zero elevation, the walking positions differ by 7.21 m, 10.50 m and 23.02 m respectively. X increases east and Z south. Building Z’s locality is 5.48 m outside the modeled curtain. The model origin is inside, 8.00 m east and 21.59 m south of the locality. The [register](../RECONSTRUCTION.md#sacred-gate) retains the 28.8 m offset only as history. The separate [wall study](../FORTIFICATION_SURVEY.md) uses six training points. A fresh pairwise similarity solution gives 1.73416 m per plan unit, rotation −0.511°, five withheld points at 6.550 m RMS and a 6.849 m residual at the withheld Sacred Gate. These locality comparisons cannot establish a surveyed door position.

I checked [Ficuciello, fig. 25a–b, pp. 130–131, note 709](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=131). The river lies north of the processional way. The early phase also shows a lateral channel on the other side. Repairs around 420 BCE and the 394 BCE plan leave uncertainty at 406. The date of canalization is disputed. Keep the exact flood relief, crossing and [Z2 plan](../KERAMEIKOS_Z.md) open pending joint controls. The simulated stage cannot establish a flood line.

## Independent check

Run `node docs/coordination/evidence/gate-bank-recheck.mjs`. The [probe](evidence/gate-bank-recheck.mjs) tests the bank side at every bend of either line and projects endpoints onto segments in both directions. The stream stays north of the road from X −470 west to the end of their shared range. The 7.50 m carriageway, 5.00 m channel and 0.90 m masonry allowance yield these plan minima.

| Extent | Stream X, Z (m) | Nearest road X, Z (m) | Verge (m) |
| --- | --- | --- | ---: |
| Sacred Reach | −657.727, −692.345 | −666.076, −682.422 | 5.818 |
| Including the collector | −476.000, −559.500 | −480.056, −552.456 | 0.978 |

A separate sample of the dressed stone vertices between X −760 and −470 found a minimum 1.026 m to the nominal carriageway edge, near (−476.30, −555.80). Actual bevels and sampling differ from the continuous width allowance. The court branch ends 2.870 m from the road axis, inside the carriageway. At the curtain the openings are 17.75 m apart on centre. The simulated stage of 47.084 m stands above the modeled bed at 46.285 m. The wet slot is an inspection path only.

All 13 launch hashes matched, including road `40863a5e57ac286d` and sampler `e6306cfae6c2a8e5`. The 09:30:05 and 09:30:24 UTC records each cover 16,704 ticks and 953.5151 m with 8,931 trunks, people off, and either no animals or six moving carts with animals. All seven route records match between runs, each within 0.13 m at return, with no contact or airborne ticks. Both runs logged a missing herm carving in Node. The [walk harness](../../tools/west-gates-walk.mjs) passes roads and living props to the ground sampler. It omits the neighborhood stair root, so those logs cannot certify the new stair filter. The [seven focused tests](../../test/fortification-survey.test.mjs) passed across `test/fortification-survey.test.mjs`, `test/sacred-way.test.mjs` and `test/riverbank.test.mjs`.

## Return to east

The [reported inhabited walk](GATE-WALK.md#inhabited-chrome-check) reached 40.4 m on the court return. The channel test has no complete inhabited run. Use the [tester](../../tools/west-gates.html) with `?last=2` and `?inhabited&last=2` separately on the current build. Record the complete turns and returns, entrance, bank, footing, contacts, console and revision. Do not infer a ford or a safe depth. Retain the six-cart and empty-controller evidence separately. Recheck hashes on submission and repeat affected runs on changed files.
