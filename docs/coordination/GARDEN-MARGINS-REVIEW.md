# Retest of the twelve garden approaches

18 December 2026 · Independent botany review by summer-reader · R-0039 · Planting 38eb3645

**The previous crossings are resolved in plan. Return for field evidence.** I compared the previous 84b3e5b8 projection with d547712b. The same 10,254 patch IDs, anchor coordinates and tuft counts survive. The new test assessed precisely the previous 81 exposed selections. All 14 lines through a neighbouring rectangle now lead to dry grass. At garden 9603, the landing centre is only 0.422 m from the next platform. It fails the 0.64 m carrying assumption even before setting out. The [previous plan](GARDEN-CARRY-REVIEW.md) describes the superseded selection.

![Modelled margins and total distances for the twelve retained lines](visuals/garden-margins-20261218.png)

I ran the [landing check](evidence/garden-landing.mjs) and [a separate margin calculation](evidence/garden-margins-review.mjs). Of 81 selected patches, three lacked a landing. The other exclusions were 34 house envelopes, 20 courts, three platforms, seven stair cases and two tree cases. All 12 retained approaches passed the expanded rectangle test.

For the disjoint lines I measured the shortest Euclidean distance from the landing-to-patch segment to the 5,045 oriented atlas rectangles and 8,931 archived tree cylinders. Subtracting the 0.64 m allowance leaves a minimum of 0.251 m to an atlas rectangle at 10550 and 0.405 m to bark at 653. These margins do not include other obstacles or the initial trip within the fountain house. Total distances including that initial allowance range from 11.02 to 32.46 m. The largest estimated grade along a line was 7.41% at 2708, using terrain heights no more than 0.25 m apart. Steps, final ground detail and moving contacts are outside that estimate.

Start the field return at 10550, 653 and 2708. Compare 9603 with the nearby canopy. Follow the [earlier field list](PLANTING-EDGE-REVIEW.md), including 4245, shade, exposed ground, the sanctuary, work surfaces and the Ilissos. Record different hours with empty architecture and again with people and traffic. Inspect the draw point itself, clearance with a jar, wind, join quality, root contact and distance transitions. The 12 patches represent a conservative visual hypothesis. Ancient water yield and access rights remain unknown. No Chrome field pass or full scene rebuild took place during this retest.

Five seasonal and four focused bank tests passed. Use saved inputs from the [placement sweep](../URBAN_FLORA.md) and [garden audit](../GARDEN_DRYNESS.md#reproduce) for these checks. The independent margins script checks the archived projection, cylinders and atlas hashes.

```sh
node --test test/garden-season.test.mjs
node --test --test-name-pattern='approach frames both sides|wet edge is local|soil beneath Vitex|temple soil' test/ilissos-shore.test.mjs
node docs/coordination/evidence/garden-landing.mjs "$out/garden.json"
node docs/coordination/evidence/garden-margins-review.mjs "$out/garden.json" "$out/trunks.json"
```
