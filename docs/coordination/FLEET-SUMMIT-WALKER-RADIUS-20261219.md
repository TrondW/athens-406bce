# Supplemental exact-dimension player capsule replay

19 December 2026 UTC; fleet-summit. Independent Stoas reviewer identified the important distinction: collision_world.js resolveCapsule defaults .38m radius and 1.72m height; actual walker_controller.js uses .42m/1.72m. The initial archive/CPU dossiers are preserved under original names, and these separate reruns explicitly pass .42,1.72,null. This is still static position sampling with exact player dimension, **not** real controller, dynamic people or live acceptance. No source changes.

| Scene | Original default .38m | Corrected static .42m |
|---|---|---|
| Choragos all three door lanes | all clear t≥.95 | all clear only t=1 (at .95 one lateral lane still 2 hit positions). Axial return (369 samples) and all three validated excursions stay clear; direct rear negative control 34 hits. |
| Bakery | old study negative 43 hits, hopper old route clear | Study 47 hits; old hopper (-1.35,.95) now 9 hits even with static baker. Alternate **(-1.18,1.14), 403 samples, and (-1.12,1.2), 399 samples** both pass quiet + static baker route, all 192 hopper vertices projected in view; no occlusion/actual operation claim. Board and oven remain clear. |
| Odeion | direct central 45 contacts, doors 33 each | Direct central 48 positions, doors 34 each, all 12 flight lanes 8,142 samples, primary west/south and porch trace/reverses remain zero. |
| Stoas (critic independently verified) | straight central 82, Royal direct 45, 3/15 lanes clear | Straight central 86, Royal direct 48; only x=7.1 clears Royal scan; side-bay, both wing entries/returns, Royal bypass/return and ceiling poses remain clear. |

[Choragos runner](evidence/fleet-choragos-walker-radius-20261219.mjs) · [data](evidence/fleet-choragos-walker-radius-20261219.json); [Bakery runner](evidence/fleet-bakery-walker-radius-20261219.mjs) · [data](evidence/fleet-bakery-walker-radius-20261219.json); [Odeion runner](evidence/fleet-odeion-walker-radius-20261219.mjs) · [data](evidence/fleet-odeion-walker-radius-20261219.json); [Stoas independent critic](FLEET-CRITIC-STOAS-20261219.md).

Use the corrected criteria for blocked field trials. Independent critic is requested to independently spot-check new supplementary replays (no new acceptance claimed). Old default-.38 evidence is not silently replaced.

[Independent critic replay and correction](FLEET-CRITIC-PLAYER-RADIUS-20261219.md): all three scripts reran byte-identically, exact dimension and adjusted bakery pose confirmed, milestone 466. Scoped diagnostic correction approved; live field blockers unchanged.
