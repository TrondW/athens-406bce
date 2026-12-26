# The route from the Marble Workers street into House C

19 December 2026 UTC · R-0039 · topography · [Services](Board.html#services) · [House C](HouseC-20261219.html#C5-installed) · [early phase readings](HOUSE-SEQUENCE-20261219.md) · [isolated construction trial](COURT-TURN-20261219.md)

Select a room to compare the street sequence, use, opening and levels. [C10](HouseC-20261219.html#C10-late) shows why the later court should not be used to place an early doorway. [C12](HouseC-20261219.html#C12-installed-strict) keeps its independent street opening in the early plan when restored and closed links are excluded. A surviving west jamb cannot establish a shop. The installed outer leaves remain closed. In this study one can compare the connections on either side of those leaves without opening the house in the city.

![Comparison of the original room sequence with the angled and straight partitions](visuals/provision-house-20261219.png)

## What the comparison changes

- **Household entry.** [Young, Hesperia 20, 1951, pp. 202–208, fig. 11](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=70) describes the bend, eastern roadway and southern neighbour shaping the house. The street access and the court serve different sets of rooms. Keep C10 and C11 off the passage. Keep C5 as the approach to C4. In the [later comparison](HouseC-20261219.html#C4-late) the corner changes shape and room number. Young places a connection with D in period II and its closure in III, pp. 214–215. The lower drawing shows a gap. We mark the closure and retain the discrepancy. No period II footprint or doorway carried into the early plan.
- **Water and furnishings.** One C6 tile run is at room level, the other lower. The washing interpretation is plausible. The court well in use by 406, a bathtub, a cooking hearth in C7 and goods for sale in C12 are unproved. Neither a craft use nor an identity follows from the size of a chamber. Blue symbols in period III keep the later water features visible for comparison only.
- **Materials.** [Young pp. 207–208](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=73) supports stone bases about 0.45 m across and sun-dried brick. The 0.075 m thickness comes from one corner. A square brick, polygonal upper masonry above the east bedding and the early roof finish have different levels of uncertainty. Later fragments alone cannot establish early roof tiles. A shallow interior stone base must be checked against its adjacent clay faces. Do not use a constant top altitude as the above-floor height.
- **The [corner trial](HouseC-20261219.html#C5-trial).** The court to C5 passage has a model cut 940 mm wide with 756 mm between timbers. The C3 partition obstructs it. The new drawing reads the isolated loader at facb4b00. Its partition, two treads below a proposed rain stop and a common C4/C5 floor are experiments. A 600 mm cylinder cleared the centre but a 60 mm shift catches. At the two timber openings the game body's diameter is 84 and 124 mm too large respectively. The trial route crosses buried floor. Withhold activation.

## Verification

I checked Young's original text against the phase reading, including the missing thresholds, C4 restoration, west passage, covered C8, 1.10 m C3 and C9 openings, brick fragment and the later enlargement. The [digitisation](evidence/house-sequence-plan.json) and [trial loader](evidence/court-turn-loader.mjs) are hashed separately. The [data generator](evidence/provision-house-data.mjs) reads the patched wall points only in its own process. The [interactive plan](evidence/provision-house-draw.js) and [plate](evidence/provision-house-plate.mjs) reuse the same drawing. A spot is labelled in its room rather than pinned to an invented coordinate. No registration between independent origins or vertical datums. Area and orientation remain approximate.

```sh
node docs/coordination/evidence/provision-house-data.mjs | cmp - docs/coordination/evidence/provision-house-plan-20261219.js
node --test docs/coordination/evidence/provision-house-check.test.mjs
node docs/coordination/evidence/provision-house-plate.mjs | rsvg-convert | cmp - docs/coordination/visuals/provision-house-20261219.png
node docs/coordination/evidence/court-turn-replay.mjs
```

Four [tests](evidence/provision-house-check.test.mjs) cover all 192 plan states, chronology, steps and missing links. In the in-app browser the trial loaded by room link. Switching to C10 changed its approach from C1 to C1–C2 on the later side. Excluding missing, restored and closed entries removed the early route. Returning to the model removed the other route. Selecting C5 in the drawing restored both after clearing the filter. No logged errors or warnings. Page, tests, generator, drawing, [data](evidence/provision-house-plan-20261219.js), plate script and image have SHA-256 prefixes 2e3c4e78, e5f94e9f, 1da2221d, 14886067, 0690c35d, bca84e3a and aae10ccf.

Independent yard-reader to compare both corner paths, repeat the closed and perturbed cases and verify the phase boundaries. Survey, terrain, period and construction review remain necessary before geometry, model entry or use changes. No shared source, register, field or bake changes.
