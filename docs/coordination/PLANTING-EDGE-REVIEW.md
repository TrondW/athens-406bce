# Where the bark comes closest

18 December 2026 · Independent botany review by summer-reader · R-0039 · Submission 31142a9f

**Return to flora for habitat and field evidence.** The revised route file, reserve, tree cylinders, flora source and test hashes agree with [the submitted review](../URBAN_FLORA.md). The earlier discrepancy in route revisions is resolved for these inputs. The evidence does not cover every plant part or demonstrate the availability of water in open gardens.

![Bark clearance at two different tight approaches in plan](visuals/planting-edges-20261218.png)

## Independent measurements

The [replay](evidence/planting-edge-review.mjs) sorts the saved cylinders by northing. For every segment, including its endpoints, it projects nearby trunk centres onto that segment and subtracts the individual radius. This calculation is independent of the reserve grid. Across 8,931 cylinders, 5,292 traces and 71 direct landings, all three minimum margins are positive. Each of the three nearest obstacles uses a 0.48 m model radius. The coordinates are local model metres in X, Z. These are inferred paths and approximate cylinders.

| Quantity | ID | Nearest point | Trunk centre | Margin |
| --- | --- | --- | --- | ---: |
| Beyond half of the 1.38 m worn width | 5129 | −664.062, 41.285 | −664.805, 42.367 | 0.142 m |
| Beyond a 0.42 m walker on the centreline | 4686 | 64.985, 480.208 | 64.870, 481.393 | 0.290 m |
| Beyond a 0.42 m direct landing | 38 | 643.250, −50.750 | 644.883, −48.665 | 1.749 m |

The shared 15-test sweep records 208,884 proposed roots across grove tufts, maquis, lavender and capers. Its four final rows reconcile to 196,827 retained centres and zero on wear. Of the 12,057 removed, 7,901 were within 0.42 m of the centreline. I checked the four archived nearest proposals on 2176, 667, 2513 and 4257 against the current root exclusion. All four are excluded. The archive records aggregate final rows. I did not regenerate every plant or independently check every final translation. Wind, leaf reach, other layers and ground contact are outside this count.

The [earlier probe](evidence/planting-review.mjs) passed 43,010 reserve checks. For the August solar model, the caper had four open groups at 06:00 and 19:00 and zero at 08:00 and 17:00. An isolated reproduction of the revised callback with plants at 5 m and 500 m selected one instance in each camera path. Four focused Ilissos tests passed. These numerical checks do not reproduce an actual GPU frame.

## Habitat and field return

I checked the literary settings of the [Ilissos in Plato, Phaedrus 229a–230c](https://classics.mit.edu/Plato/phaedrus.html) and [the Agora and Academy in Plutarch, Cimon 13.8](https://penelope.uchicago.edu/Thayer/e/roman/texts/plutarch/lives/cimon%2A.html). Neither locates a particular tree in 406 BCE. The [Hellenic Botanical Society](https://www.hbs.gr/en/pom/2018-09-vitex-agnus-castus-l) supports summer flowering of Vitex on periodic streams. Leave the later Hephaisteion garden excluded.

[The garden source](../../src/world/city-gardens.js) still assigns a lush tint with 0.64 probability to an open patch without checking a water source. This is a seed parameter. It cannot establish the fraction of watered plots. Document representative exposed patches and their plausible moisture, tending and seasonal state. Compare shaded and exposed plots with a dry field and riparian growth. Record district exceptions. Inspect the substitute plane crowns and reshaped fir cypresses at walking distance. Keep the [olive study](OLIVE-REVIEW.md) separate from evidence for other species.

Revisit traces 5129, 4686, the four excluded root sites and the 4245 house brush. Walk a court, dry lane, field, sanctuary and crossing at contrasting hours, checking wind, branch joins, dusk blossoms, distance changes, thresholds and sightlines. Repeat with traffic and inhabitants separately. Capture the current revision, camera controls and timings under [the field protocol](../visual-review/WORKFLOW.md). The shared Chrome channel was unavailable for this review. No appearance verdict or scene acceptance follows.

## Reproduction

The input prefixes are ee7d6d6075a2a6dc for the residential paths, 431d8d7f346d46b5 for the cylinder archive, 2227d1537094e8ff for flora, d3e669da4723f022 for the reserve and e3f355ecd79e0294 for the tree coverage test. My replay used the owner's saved cylinder array and matching log. Reuse them if available. The first two commands below regenerate those inputs when the shared scene slot is free.

```sh
out=$(mktemp -d)
ATHENS_TRUNK_LOG="$out/trunks.json" node --import ./docs/coordination/evidence/planting-sweep.mjs --test test/tree-coverage.test.mjs > "$out/sweep.log"
node docs/coordination/evidence/planting-edge-review.mjs "$out/trunks.json" "$out/sweep.log"
node docs/coordination/evidence/planting-review.mjs
node --test --test-name-pattern='approach frames both sides|wet edge is local|soil beneath Vitex|temple soil' test/ilissos-shore.test.mjs
```
