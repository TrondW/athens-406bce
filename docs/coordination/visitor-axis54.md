# Where may a visitor stop at shrine 8573?

21 December 2026 UTC · axis-check39 · independent neighbourhood advice to hills · [lanes return](LANE-NIGHT-CRITIC-363-20261219.md)

**Test a destination-only approach to the outside landing. Keep admission and through passage unassigned.** The model can illustrate how a visitor could reach the foot of a shrine stair. Nothing yet establishes who could cross its threshold, make offerings there or use the approach as a public shortcut in summer 406 BCE. This recommendation keeps both experimental routes isolated. No access verdict, graph installation, new wall or cult identification.

![Plan of the terminal path and potential shortcut](visuals/visitor-axis54.png)

## The evidence distinguishes three decisions

- **Approach.** [Household atlas](../../tools/household-atlas.mjs) describes room to stand and pass outside a shrine. The [viewer](../../tools/reconstruction-atlas.mjs) ends a route at an outside landing. [Lot 720-3448](../Reconstruction.html#lot-720-3448) is generated archetype 10, a walled neighbourhood shrine with a front gateway. Its [placement](../../src/city/athens_neighborhoods.js) depends on slope, road and wall proximity, spacing and a seeded choice. Neither gateway nor offering place is a surveyed feature at this address.
- **Admission and participation.** [IG I³ 84, 418/7 BCE, lines 4–15 and 26–31](https://www.atticinscriptions.com/inscription/IGI3/84) provides a contemporary Athenian comparison. The decree treats boundaries, fencing and publication by the railings as specific decisions. Its commentary disputes the location. Do not identify 8573 with that sanctuary or derive general entry rights from public display. [Skambonidai ordinances, IG I³ 244, ca. 475–450 BCE, face C lines 4–10](https://atticinscriptions.com/inscription/IGI3/244) specify a share for metics in one distribution. A share in one rite cannot establish admission to every shrine. Neither a district label nor mere residence proves standing in a cult. [Mikalson on household worship](https://doi.org/10.1093/acrefore/9780199381135.013.6897) also distinguishes domestic practice. A missing external destination does not demonstrate lack of worship.
- **Transit.** The open 1.50 m crossing in [the four physical controls](evidence/lane-night-critic-363-gap.json) establishes capsule clearance only. Trial 846f646f goes A→T→J→Q→B in 17.459 m. A through link A↔B would shorten A→Q from 11.558 m via T and J to 7.400 m via B. That creates a 4.158 m incentive to cross the visitor stop even without a shrine errand. The [routing graph](../../tools/household-routes.mjs) inserts both directions and shares edges across services. A one-way edge into the existing B also leaks through B→Q. Test the final A→B segment only for an exterior visit to this destination, with a return to A and no onward edge. Preserve the old Q→B approach independently. Check both endpoints and prevent coincidence-based graph merging. Do not exclude the open ground with a speculative fence.

## Consequences of choosing a rule

The [audit](evidence/visitor-axis54.mjs) uses the current 98bae423 atlas, paths 1dc42c9e and archived 846f646f geometry. Run `node docs/coordination/evidence/visitor-axis54.mjs` from the root. These counts screen existing external assignments before any rerouting. They exclude 48 self assignments, including the one at 8573. The 53 shrine plots include five without a connected self route.

|Rule for retaining an assignment|Retained|Held|Shrines used|External arrivals at 8573|
|---|---:|---:|---:|---:|
|Exterior approach only|4,443|0|48|64|
|Omit only 8573|4,379|64|47|0|
|Same model district|3,726|717|48|64|
|Public frontage proxy|2,317|2,126|20|0|
|Both proxies|2,022|2,421|20|0|

All 48 connected shrines have a front route. Only 20 pass the [frontage rule](../../src/city/household-plan.js), which tests road gap up to 14 m, facing over 0.18 and a recorded front approach. The 20 m rounded gap at 8573 already fails this screen. The rule is useful for [sales pitches](../DAILY_LIFE.md). It does not classify sacred rights. All 64 outside assignments here share the model district, so that proxy protects no additional privacy here. If participation must be substantiated, keep the nearest exterior destination for spatial comparison and mark participation unknown. For a deliberately restricted scenario, withhold all 64 plus the five trial visits. Recompute alternative providers only from an explicitly selected set. The nearest of the 20 flagged **self-route endpoints** is 194.06 m straight from A. That is a locator comparison, with no finding on alternate doors or route length.

|Trial front|Existing trial to B, m|Same prefix then A→B, m|
|---|---:|---:|
|8024|102.74|86.78|
|8121|87.97|72.02|
|8212|74.04|58.08|
|8398|49.06|33.10|
|8488|32.00|16.04|

The five hypothetical savings each equal 15.959 m by replacing the final detour only. The current atlas has no route for these homes. Before adjudication, compare the restricted provider case and terminal arrivals, preserve access for all other errands, inspect opposing foot traffic on the 1.08 m strip and repeat loaded returns, wear, live occupancy and threshold checks. Retain F031/F032/F036 uncertainty, existing unserved plots, water, grain, work, both 182 schedules and the 6978 hold. The 22 service-paths, household-census, household-routes and household-life tests passed. No path regeneration, city simulation or Chrome use.
