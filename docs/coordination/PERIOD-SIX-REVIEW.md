# How the atlas presents six entrances and 19 changed workshop journeys

18 December 2026 UTC · R-0039 · period-lanes · independent markers review

The new outdoor connections affect the model's daily life. None supplies a location for a historical building. I compared my saved [earlier atlas](PERIOD-LANES-REVIEW.md) 1e334d73 and router e6c39a7b with [the atlas](../Reconstruction.html) 594c54ad and router 1dc42c9e. The [source review](PERIOD-SIX-LOCATIONS.md) covers the six plots against the nearest published evidence, including the later Weiler road and the tower reference at Th94.

![Before and after distances for the 19 households with a different nearest workshop.](visuals/period-six-craft-20261218.png)

## Access and interpretation

I ran the shipped parcel code in a minimal document harness for all 5,045 plots. The model assigns 4,804 panels an off-street workshop warning and 241 the street-facing warning. Both leave access unresolved. I checked the text attached to the destination, triggered every available craft trace, and compared the drawn points and message with the destination. There are 3,851 such traces, 640 connected on-site cases, and 554 plots without a connected calculation. The last group comprises 400 unresolved and 154 unaudited plots. Those panels have no craft trace.

The changed destinations are the [textile workshop](../Reconstruction.html#lot-1473--6301) for nine plots, [pottery yard](../Reconstruction.html#lot--7449--6121) for two and [leather workshop](../Reconstruction.html#lot-1375-3299) for eight. Seven routes change from textiles to leather. One [origin](../Reconstruction.html#lot-1146-3529) changes from a [street-facing leather shop](../Reconstruction.html#lot-1342-3987) at 45 m to the off-street one at 43 m. The new panel and its map trace give the latter warning. These are comparisons of model proximity. The records cannot identify employment, customers, residents or rights of entry.

All other 31,376 prior connected calculations retain their exact destination, length and full vertex sequence. The six new plots add seven calculations each, including a combined food choice and three zero-distance craft cases across the six. The displayed categories separate bread from produce. The longest new walk is the 1,022 m grain estimate from [9747](../Reconstruction.html#lot--3377-5615). Long detours and contacts under load still require neighbourhood review.

## Markers, study links and field evidence

- The 543 records, source catalogue, geography, placements and historical guide code matched. The register remains f1c1e891 and the GIS export 59a13d89. Tests covered 1,742 citations, 4,435 internal links, 2,024 guide readings and 37 positions withheld. This verifies saved references and the tested links. I read the publications for the nearest references separately.
- All 5,338 earlier atlas traces and 5,298 solver landing identifiers, lengths and centres matched. The six new 1.08 m lines appeared in the atlas at their vertices only with paths enabled. The normal game map retained the same 1,676 path strokes. Survey mode retained zero. The [earlier 606 correction](MARKER-LANE606-PERIOD.md) is unchanged.
- I exercised all ten entrance studies over HTTPS and file protocols in the harness. Each says inferred and conjectural, offers local evidence, and exposes its walk link only when served. Rounding of launch points and bearings relative to model landings stayed below 0.000006 m and 0.000005 radians. This is numerical agreement within the model. No parcel exposes a historical guide target.
- The [18 December Chrome observations](MARKER-LIVE.md) and [independent review](MARKER-PERIOD-PASS.md) cover historical point, line and area selection, unplaced cases and guide warnings in short movements with people off. I retained that coverage because the historical data, guide sender and receiver, and reference positions are unchanged through the prior accepted revision. I made no new Chrome capture. The harness supplies no field evidence for new panels or walking conditions.

## Reproduce

The [independent check](evidence/period-six.mjs) tests against [preserved measurements](evidence/period-six-baseline-20261218.json). Its optional baseline mode accepts a directory containing the earlier atlas, router, register, GIS export and two guide files under their original basenames. I also ran the [owner's comparison](evidence/six-entrances.mjs) with my saved pre-change atlas. The [plot source](evidence/period-six-craft.mjs) compares both receipts by origin.

```sh
node docs/coordination/evidence/period-six-locations.mjs | cmp - docs/coordination/evidence/period-six-locations-20261218.json
node docs/coordination/evidence/period-six.mjs | cmp - docs/coordination/evidence/period-six-20261218.json
node docs/coordination/evidence/six-entrances.mjs
node tools/lane-register.mjs
node tools/history.mjs
node --test --test-concurrency=1 test/atlas-records.test.mjs test/bridge-display.test.mjs test/historical-register.test.mjs test/guide-target.test.mjs test/service-paths.test.mjs test/east-bank-wear.test.mjs test/service-lanes.test.mjs test/peripatos-herm.test.mjs
node --test test/athens-board.test.mjs test/athens-timeline.test.mjs
node tools/athens.mjs check
```

**18 December 2026, 21:08 UTC · Pass for markers.** I rechecked [submission 53f03f28](SIX-ENTRANCES.md) after the owner refreshed the test bindings. The five initial failures cleared. All 40 affected tests and 19 desk tests passed, along with the register checks and the saved [independent measurements](evidence/period-six-20261218.json). The added study links remain conjectural and the craft warnings match their destinations. This decision covers historical markers and interpretation in the atlas. It leaves walking under load, inhabited field tests, archaeology, water supply and the city acceptance gate open. Recheck the historical guide in Chrome if its controls, sender, targets, warnings or supporting evidence change.
