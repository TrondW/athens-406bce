# From six doors into the street

18 December 2026 · Summer 406 BCE · [Household context](../DAILY_LIFE.md) · [Service graph](../HOUSEHOLD_ROUTES.md) · [Access checks](PATH-WALK.md)

![Modeled baker’s route to two different sellers and facilities](visuals/baker-approaches-20261218.png)

Start at the [street bakery](../Reconstruction.html#lot--6294--7630). Follow the shared approach to the Panathenaic Way. A vendor had set up across that approach. With carts on, the walking controller stalled after 10.82 m at approximately (−644.46, −757.72) going to water, worship and grain. Its new pitch lies at (−642.85, −755.03). The frame, four posts, cloth, counter, stock and blocking volumes share the same pose. The same exercise moved 16 other conjectural street counters. One uphill pitch had no suitable site on its verge and was left vacant. The market stall near (−286.8, −316.2) moved 0.75 m south. No historical location was moved to achieve these changes. The Melite contact patches follow the revised workshop counter.

## Controller evidence

The [recorded run](evidence/service-walks-9cdc8373.json) used the 5,292-path revision 9cdc8373519c6304, 8,930 tree trunks and six moving carts. No human actors were enabled. From each selected landing the same 0.42 m radius controller used on foot followed the atlas polyline, reversed at the destination and came back. The walking harness applies forward input and turns at 60 Hz. It places the player only at the start. Each waypoint allows a 0.17 m arrival tolerance. A trip can finish while brushing a wall or briefly losing ground contact.

The first trial completed 24 of 27 trips. With the fixtures repositioned all 27 returned, covering 14,768.95 m in total. Three other assignments were already on the same landing. The following lengths are rounded one-way graph metres. A zero indicates a provider at the origin.

| Starting plot | Water | Worship | Grain | Bread or produce | Craft | Observation |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| [Small court](../Reconstruction.html#lot--8027--4949) | 136 | 222 | 211 | 183 | 2 | Short walk to work. Confirm space at the basin while carrying a jar. |
| [Large court](../Reconstruction.html#lot-2568--5653) | 201 | 101 | 582 | 136 | 109 | The public water walk does not count the private wellhead. |
| [Potter](../Reconstruction.html#lot--4967--3578) | 107 | 92 | 55 | 143 | 0 | Produce trip brushed a house once at (−480.25, −275.06). |
| [Baker](../Reconstruction.html#lot--6294--7630) | 54 | 367 | 121 | 0 | 36 | Three earlier stops cleared. Worship trip lost ground contact for 55 frames. |
| [Side door](../Reconstruction.html#lot--4906--6334) | 71 | 174 | 66 | 88 | 0 | Worship and produce trips lost contact for 55 and 15 frames respectively. |
| [Southern hills](../Reconstruction.html#lot--4942-5740) | 757 | 844 | 1,242 | 1,121 | 147 | Investigate omitted closer supplies or private provisioning before adding a seller. |

## Bridge approaches · second correction

On revision ee7d6d6075a2a6dc we [logged the drop positions](evidence/service-walks-before-turns.json). The original shortest walks went sideways across the ramp on the north ring street and across the timber bridge stairs instead of going around the foot of each structure. These are interpretive crossing designs. They do not demonstrate ancient bridges at those points.

The [steering correction](../../tools/bridge-approaches.mjs) uses the actual bearing, skew, half-width, ramp length and tread run to place transverse walks outside the lower edges. The through route on each bridge stays open. The street survey, river and landed paths are unchanged. Two of the earlier counter moves also needed small shifts to clear full architectural overhangs, as checked against the rendered [street frames](../../test/tripods-ground.test.mjs).

With **8,931 trunks, six moving carts and no human actors**, the [repeat run](evidence/service-walks-bridge-turns.json) returned on all 27 trips, covering 14,778.26 m in 258,321 frames. The baker’s shrine walk increased from 367 to 370 m, the side door’s shrine walk from 174 to 177 m and its produce walk changed from 88 to 87 m. No sampled frame lost foot support, compared with 125 before. The potter’s produce route brushed a house at the destination once without blocking arrival. This remains a tight arrival. These samples cannot certify all paths, delivery access, domestic interiors or the inhabited city.

## What the graph proves

[Regression checks](../../test/service-paths.test.mjs) compare every saved path with the installed geometry. For each of five classes they verify an actual start and end landing belonging to the two parcels, a matching destination use, the length of the whole trace, and explicit gaps for unreachable services. A single house may have several public approaches. A nearby doorway can be unreachable. The graph uses the original placement centre to match landings, since a projecting wing can displace a building's collision centre.

The graph does not model the weight of water or grain, household permission, queues, crowd congestion, pack-animal turns or the age and mobility of the walker. A seller at its own landing does not demonstrate storage or delivery. The simulation does not certify on-foot rendering. A longer route, a blocked or isolated landing, or a modeled workshop with poor supplies is a reason to revisit the plan. Wealth and occupation are hypotheses. Portable sanitation equipment cannot establish where waste was deposited. A disposal route remains unverified and no drainage channel is classified as a latrine here.

After changes run `npm run history:build`, `node --test test/service-paths.test.mjs test/household-routes.test.mjs` and `node tools/service-walk.mjs --carts`. Repeat on foot in Chrome with architecture only and with inhabitants. Check ground transitions, the turning room at the bakery, the grain seller and potable draw, heat and fuel clearance at the potter, privacy at home and separation of washing from waste.
