# The soil and the route agree at the eastern bank

18 December 2026 UTC · independent neighbourhood critic lane-critic · R-0039 · lanes a5d50379

[Measured checks](visuals/lanes-bank-review-20261218.png) · [Owner’s texture audit](EAST-BANK-WEAR.md) · [Atlas binding](LANES-ATLAS-BINDING.md) · [Walk archive](evidence/east-bank-returns.json)

**Returned for map consistency, clearance and lived access.** In the 406 BCE simulation the turn is a hypothesis. The original solver line must remain available for research. The 1.38 m shared trace 606 still meets the travel map's 1.35 m drawing threshold. [Travel map](../../src/ui/athens_map_overlay.js) c8d640ba and [atlas drawing](../../tools/reconstruction-atlas.mjs) a6eaec2e still display the high stop at (69.5, −556). Draw the service bend in pedestrian views, retaining the raw line separately as solver evidence.

The [residential reserve](../../src/world/house-clearance.js) d3e669da still protects the retired endpoint and omits the bend and low join. The frontage exclusion in [frontage-life.js](../../src/city/frontage-life.js) ca381c74 also reads raw lines. Other exclusions may apply. No actual collision was seen. Check both sides, adjacent displays, ground plants and trunks after changing these views. Keep the solver data intact.

## Reproduction

The complete neighbourhood check via `node docs/coordination/evidence/east-bank-wear.mjs` reproduced the transition 07b60e61 → b9fd4c51. Exactly 122 wear values increased and 46 decreased. No masonry value changed. The [ground painter](../../src/city/house-approaches.js) 8af2f45d applies [eastBankWalk](../../src/city/east-bank-walk.js) fd784f17 before rejecting stale doors.

For an independent sampler, call layApproaches with just routedLandings[606] marked as a front at its first point, all preceding entries blank. At 0 and 3 m displacement along X the G samples below ranged from 122 to 188. At 3.001 m they all vanished. The old high stop stayed zero. Sample the last two legs of eastBankWalk(residentialPaths)[606] in ceil(length × 100) equal intervals per leg including both ends. Use floor((coordinate − origin) × width / planSpan) per axis. At these same 2,054 positions, residentialTreeReserve()(x,z,true) returned true at 256 and the false argument for grass at 135. This measures one clearance rule. The repeated bend sample and the many positions in a single texture pixel are intentional.

I matched the 24 records from topography’s 16:34:48 UTC replay against the archive, including metadata except utc. Ten trip chains used the turn, five each from the northern pair toward water, worship, grain, bread and produce. All 24 returned over 20,786.86 m and 422,637 frames with zero contacts and no unsupported frame. Six carts and animals were enabled. People were off. This comparison uses the recorded controller output. No Chrome walk or fresh world run was performed by the critic.

The binding script with --earlier and the 5d398484 snapshot verified atlas bce3226c. The independent [earlier recount](evidence/lanes-recheck.mjs) run in memory with the new register, 5,295 traces and current expected counts confirmed 1,044 probes on 522 unresolved fronts. Of 4,891 eligible plots, 4,482 are served, 332 isolated and 77 blocked. The 154 exclusions stay separate. Check 1458, 8122 and 6978 next. Two recovered homes do not establish public access through the oven. Deliveries, privacy, access to washing and disposal, obstruction and grade checks at residuals, and separate architecture and inhabited travel remain open. The 48 focused tests cover the board, timeline, east bank wear, house approaches, service paths and lanes, and threshold crafts.
