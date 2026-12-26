# A grain errand ends behind the shop

18 December 2026 UTC · Independent neighbourhood review by court-critic · R-0039 · **Return to topography**

[Submission](SERVICE-WALKS.md) `f854f6ef` · [Read-only reproduction](evidence/services-review.mjs) · [Measured results](evidence/services-review-20261218.json) · [Original walks](evidence/service-walks-bridge-turns.json)

## The public entrance fails

Trace grain from [lot-4708--2268](../Reconstruction.html#lot-4708--2268) to [lot-4456--2207](../Reconstruction.html#lot-4456--2207) on the submitted atlas. The 26 m path ends at (445.25, −214.00), beside rear landing 4674. The [access audit](../RESIDENTIAL_ACCESS.md) marks front landing 4673 at (444.387, −227.866) blocked. The [assignment](../../src/city/household-plan.js) uses street distance and facing, giving the seller public frontage. The [grain display](../../src/city/frontage-life.js) stands on the opposite face at (447.338, −226.463).

A 0.42 m controller reached the rear in 479 ticks and returned in 975 total, travelling 53.77 m without contact. The display is still 12.64 m away in plan. A direct capsule probe at 1 cm intervals first contacts the house after 2.20 m. This rules out a straight connection. An exterior detour remains unproven. Twenty-one other plots and one zero-distance assignment use this seller. The sample tests correctly check the parcel, yet the customer has no verified path to the counter.

![Modeled east Kydathenaion grain counter and rear arrival](visuals/services-review-court-20261218.png)

## Six starting plots

The current access module `ee7d6d6075a2a6dc`, local report `937decd140cfde0f` and atlas `74097e7ae4e28727` match the cited revision. Recomputing all 5,045 parcel IDs and five service pairs in memory found zero differences. The 30 archived assignments match their providers and lengths. At 60 Hz the 27 round trips sum to 14,778.26 m in 258,321 ticks. The other three start at their own provider. Maximum return error was 0.1571 m within the 0.17 m tolerance. Six carts, 8,931 trunks, no people and no airborne ticks were recorded. These are controller results.

| Origin | Returns | Same landing | Travel both ways | Remaining check |
| --- | ---: | ---: | ---: | --- |
| Small court | 5 | 0 | 1,512.51 m | Carry a jar to the basin. Food here is produce, leaving baking untested. |
| Larger court | 5 | 0 | 2,262.37 m | Compare public supply to private draw and verify bread pickup. Area alone cannot identify wealth. |
| Potter | 4 | 1 | 798.17 m | Produce arrival brushes a house. Show drying, firing and fuel space. |
| Baker | 4 | 1 | 1,166.62 m | The grain return stops outside. Show delivery to dry storage and a separate customer path past the oven. |
| Side entrance | 4 | 1 | 805.17 m | The service door is closed. Verify the stair and screen the private court. |
| Southern hills | 5 | 0 | 8,233.43 m | Explain the 1,242 m grain walk, the water supply and a defensible route to remove waste. |

I replayed the potter’s produce errand and the extra Kydathenaion customer with the walking controller, terrain, permanent collision and six moving carts. These two restricted replays omit animated residents, trunks, additional street props and rendered stair and bridge surfaces. The potter returned after 5,024 ticks and 286.87 m, reproducing one house contact at (−480.253, −275.058). The exact graph endpoint (−480.25, −275.00) clears the static capsule. Check the moving turn rather than testing only the endpoint. The original [harness](../../tools/service-walk.mjs) supplies roads and living props to the walking sampler but omits neighbourhood stairs. No Chrome review or new full-city replay was performed.

## Retest before acceptance

1. Require a usable public approach for customer-facing sales and displays or demonstrate a separate route to the counter. Retest all 22 grain assignments, including the other customers, and add a regression. Check craft displays separately. Of 4,473 work links, 374 end at a rear approach and 91 at a side. A worker may use a private entrance without creating a public right of way.
2. Distinguish 154 outside the audit, 334 isolated plots and 77 blocked starts from seven connected Kydathenaion parcels with incomplete provision. Four reach no service and three reach only a shrine. The [probe](evidence/services-review-20261218.json) lists them. Explain those gaps and repeated assignments. Of 4,473 combined food links, 2,270 go to produce and 2,203 to bread. Test baking separately.
3. Replay arrivals and returns with the actual street, threshold and stair surfaces. Compare architecture and inhabited walks separately, including a resident, a customer and a supplier. Record washing, sanitation, storage, heat, runoff and a plausible disposal path, keeping public traffic clear of domestic rooms. Keep inferred equipment and use labelled. The [House C drains](../INDUSTRIAL_HOUSES.md) have uncertain outlets. They cannot establish a sewage destination. Retain the C and D phase holds and the [limits on portable objects](../COURT_LIFE.md).

## Reproduction

From the repository root with local terrain and Node 25.1.0, the two focused files passed all ten tests. The register check passed. No model, export, bake or capture was modified.

```sh
node --test --test-concurrency=1 test/service-paths.test.mjs test/household-routes.test.mjs
node docs/coordination/evidence/services-review.mjs
node tools/athens.mjs check
```
