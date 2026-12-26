# Which door serves a customer?

18 December 2026 UTC · [Initial walks](SERVICE-WALKS.md) · [Independent return](SERVICES-REVIEW.md) · [Household evidence](../DAILY_LIFE.md) · [Graph and limits](../HOUSEHOLD_ROUTES.md)

![The workshop, revised grain walk and former pitch in the model of Kydathenaion](visuals/grain-access-20261218.png)

An earlier walk from a [leather workshop](../Reconstruction.html#lot-4708--2268) crossed 26 m and ended behind a proposed shop. The [reviewer](SERVICES-REVIEW.md) found the counter 12.64 m away on the other side of the house. A usable front approach now joins street distance and facing as a condition of public sale. A rear or side entrance can still serve private work. [That plot](../Reconstruction.html#lot-4456--2207) now represents textile work. A rear smith's display also came out of the street. No excavated building changed position.

The workshop's revised walk ends after 27 m at the [seller's front landing](../Reconstruction.html#lot-4597--2452). The former seller's own trip now runs 41 m. Reintroducing only that former seller in a [comparison calculation](../../tools/grain-customers.mjs) identifies [22 affected plots](evidence/grain-customers.json) including the former seller. Eighteen go to that same front and four to a [second seller](../Reconstruction.html#lot-4343--1110). One-way walks range from 27 to 118 m. All [22 return trips](evidence/service-walks-grain.json) finished without contacts or lost support, covering 3,493.76 m over 61,720 updates. The workshop also appears in the sample below.

## Six separate errands from seven plots

The [replay](evidence/service-walks-fronts.json) covers atlas `6e184fba81008e65` and paths `ee7d6d6075a2a6dc`. Its street obstacles, 8,931 tree trunks, neighbourhood terraces, stairs, road surfaces and six moving carts are active. People are off. The normal 0.42 m walking controller takes forward input and turns at 60 Hz. Each run starts at an audited landing, turns at the provider and returns to that same start. The maximum final offset was 0.1679 m within the 0.17 m arrival tolerance. Graph lengths below are rounded one-way metres. Four zeros indicate that the service was already at the starting landing.

| Start | Water | Worship | Grain | Bread | Produce | Craft |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Small court](../Reconstruction.html#lot--8027--4949) | 136 | 222 | 211 | 306 | 183 | 2 |
| [Larger court](../Reconstruction.html#lot-2568--5653) | 201 | 101 | 582 | 136 | 370 | 109 |
| [Potter](../Reconstruction.html#lot--4967--3578) | 107 | 92 | 55 | 325 | 143 | 0 |
| [Baker](../Reconstruction.html#lot--6294--7630) | 54 | 370 | 121 | 0 | 63 | 36 |
| [Side approach](../Reconstruction.html#lot--4906--6334) | 71 | 177 | 66 | 147 | 87 | 0 |
| [Southern hills](../Reconstruction.html#lot--4942-5740) | 757 | 844 | 1,242 | 1,121 | 1,208 | 147 |
| [Leather workshop](../Reconstruction.html#lot-4708--2268) | 45 | 36 | 27 | 368 | 229 | 0 |

All 38 round trips finished in 367,750 updates over 21,042.12 m with zero airborne frames. Two produce walks need more clearance. The potter brushed a house once at (−480.253, −275.058). The baker brushed an oven twice at (−669.536, −755.681) and a house once at (−681.628, −763.238). These returns establish passage by a single walker. They leave the room required for carrying grain, access to storage, a safe oven apron and two-way customer traffic open.

## Interpreting the pattern

All 97 modeled displays, including 18 grain displays, have a front approach. Of 4,473 work links, 376 reach the rear and 91 the side. These are possible work destinations, with no implied customer access. Nearest-provider assignment sends as many as 699 starting plots to one grain seller. That count represents a shortest-path catchment. It cannot establish stock, demand, market share or capacity. No extra grain stand is inferred from a long distance alone.

The 4,891 audited plots include 334 isolated and 77 blocked. Another 154 plots lie outside the audit. Of the 4,480 with a modeled connection, four have no reachable service in the more restrictive graph and three reach only the [local shrine](../Reconstruction.html#lot-2436-634). These seven are in Kydathenaion. The nearest-service calculation tests junctions and static obstacles beyond the first street. Local wear is insufficient evidence of an onward route. Keep the gaps visible until the relevant junctions pass inspection.

Do not infer potable water, waste discharge, private permission, household income or historical occupation from an endpoint. A basin and a chamber pot are portable equipment. Neither locates a laundry or a latrine. The [industrial houses](../INDUSTRIAL_HOUSES.md) retain their phasing and drain uncertainties. Customer contact at the counter, goods delivery, privacy, carrying water and removing waste still need individual tests. Chrome walks in architecture and inhabited modes remain outstanding.

## Repeat the measurements

Run `node tools/grain-customers.mjs` to compare the former role on the same graph with the current atlas. Compare its final JSON line to the saved list. Use `node tools/service-walk.mjs --carts --grain-customers` for that cohort and `node tools/service-walk.mjs --carts` for the seven plots. Verify the metadata and totals, compare provider IDs and inspect every contact and drop. The harness loads the local doorway carving before mounting the street fixtures. The [tests](../../test/service-paths.test.mjs) check the saved traces against the installed paths and both ends against the audited landings. A rerun after changes needs its own dated evidence.
