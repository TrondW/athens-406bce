# Where could a household work out of the sun?

Summer 406 BCE · 19 December 2026 UTC · R-0039 · [services](Board.html#services) · court-shade for topography · evidence for independent review

**Keep the west porch available and the northeast pit buried.** A 0.90 m square beside the porch post fits in shade at noon in the installed house. An invented small tree throws more shadow into the court, yet neither placement derived from the excavation plan gives a fully shaded square of that size in the sampled open court at noon. A different assumption about the lining changes how much shaded floor remains available. The historical case for any planting here stays open.

[Excavation and dating](evidence/court-shade-sources-20261219.md) · [Plan coordinates](evidence/court-shade-sources-20261219.json) · [Doors, floor and load paths](evidence/court-shade-site-20261219.md) · [Sun, sky and mesh results](evidence/court-shade-site-20261219.json) · [Replay](evidence/court-shade-check.test.mjs)

![Direct sunlight in the fitted court and porch, with net shade under competing assumptions about the hypothetical planting](visuals/court-shade-hours-20261219.png)

## Proposed historical note

> The northeast house among the four at the north foot of the Areopagus had a courtyard with a roofed porch supported by one central column on its west side. A stone-lined pit in the court measured 0.82 × 1.30 m inside and 0.60 m deep. The excavators reported darkening at the bottom and a pottery-rich fill late in the fifth century. Field dates differ. Its condition in summer 406 is unknown. Proposals include cool storage, waste collection and planting for shade. The evidence does not identify a crop, an active drain, a toilet or an exposed opening. Keep the porch flexible for activities that shift with light, traffic and household needs.

For [Court Life](../COURT_LIFE.md) and [LIFE](LIFE.md), subject to the owners’ review. Keep the [archaeology](../../data/archaeology/agora.json) and [survey](../../data/survey/agora.json) entries for `agora-north-pit-court` unresolved. The base case represents a safe, continuous floor without deciding a date of closure. No service, planting, resident, household type, labour status, child activity or schedule follows from the experiment.

* [Thompson 1959, pp. 100–102](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=10) supports the porch more strongly than parallel restorations. [Plate 21b](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=27) is the northeast court. The pipe that [Owens 1983, p. 47 n. 33](https://doi.org/10.1017/S0009838800034261) infers from **21a** concerns the separate southeast street pit. [Notebook Φ 8, pp. 1539–40](https://www.agathe.gr/id/agora/notebookpage/%CE%A6-8-75?size=full) preserves both late fifth and 400–375 BCE fill estimates. [The field plan](https://www.agathe.gr/id/agora/notebookpage/%CE%A6-8-76?size=full) ties the sections to the opening. The [season report p. 8](https://www.agathe.gr/file?id=Agora%3AReport%3A1958%20%CE%A6&field=PDF&path=%2FAgora%2FPDFs%2FReports%2F1958%20%CE%A6.pdf#page=8) tentatively suggests cooling. Keep the court enlargement and cistern in the later sequence.
* [Foxhall 2007, ch. 7, §7.7, pp. 235 and 240–241](https://doi.org/10.1093/oso/9780198152880.003.0007) explicitly proposes trees or vines for shade at Athenian doors and courts. The argument about privacy applies most directly to exposed facilities. A covered collection pit fed from a private location remains logically possible. Her fourth-century framing cannot establish the condition of this pit in 406. The Halieis analogues on p. 235 have quoted capacities of 3–5 m³. A rectangular approximation for this opening gives only 0.64 m³. Neither capacity establishes a plant or its root volume. There is no basis here to select olive. The [1959–60 landscaping record](https://www.ascsa.edu.gr/archives/uploads/ASCSA_AR_79_1959-60.pdf#page=26) also cautions against projecting modern trees onto the ancient site.

## The installed porch already changes the day

This is a local geometry test against the current [four-house builder](../../src/city/areopagus-block.js). Its openings, roof pitches, wall heights, cobbles and herbs are fitted choices. The public route ends at the closed door. Even the internal 0.818 m clear widths fall short of the project walker’s 0.84 m diameter. The following circulation trials start inside the court. A visitor cannot walk them in the current city.

Use [the project sky](../../src/geo/ephemeris.js) for astronomical year −405, 12 August at local mean solar hours. Rotate the world sun into the block frame and cast two-sided rays through the 99,274 structural triangles and fittings that cast shadows. Test the court on a 45 × 41 grid at 0.10 m, starting at x 14.45, z 3.775. Test the west porch at x 11.45, same z, 25 × 41. Together they sample 18.45 and 10.25 m², leaving edge strips and the post between. Sample at +0.32, +0.85 and +1.55 m over the actual earth or cobble top. The counts below use +0.85 m as a hypothetical work plane.

| Solar time | Direct in court / 1,845 | Direct on porch / 1,025 | Direct in porch square / 81 | A extra shade outside reserve, m² | B extra shade outside reserve, m² |
| --- | ---: | ---: | ---: | ---: | ---: |
| 07:00 | 0 | 507 | 75 | 0 | 0 |
| 09:30 | 1,058 | 389 | 0 | 0.88 | 1.93 |
| 12:00 | 1,448 | 0 | 0 | 0.90 | 1.06 |
| 15:15 | 766 | 0 | 0 | 2.17 | 1.86 |
| 17:00 | 0 | 0 | 0 | 0 | 0 |

At 07:00 the low rays can pass through the roof opening to the porch while overshooting the lower court samples. At +1.55 m the installed court already receives sun at 273 points then, and still receives it at 355 points at 17:00. On 21 June at +0.85 m, 151 court points receive sun at 07:00. Do not hard-code a timetable from a single date. At the porch square centre only 197 of 4,096 approximately uniform upward directions see sky. A blocked sun ray says little about fine work, glare or thermal comfort.

The 0.90 m control square at (12.15, 5.775) clears both main routes. Its 81 centre samples are shaded at 09:30 despite sun on 389 points elsewhere on the porch. A plausible domestic trial could move a small sorting task farther into the porch as the morning advances. Keep a passage between porch and court and allow tasks to stop or move. The numerical plane and square are tests of space. They do not locate ancient furnishings or show how any named person used the house.

## What the hypothetical planting would cost

![The two tested bed positions force opposite paths within the same fitted house. The outlined task square is in the porch.](visuals/court-shade-site-20261219.png)

A aligns the shared wall on [plate 16](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=22), B aligns its column proxy to the fitted post. The 1.79 m shift between the two is substantial. [Plate 17](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=23) restores a fourth-century phase. Its close agreement on relative offset supplies a cross-check only. C is the survey’s 12 m uncertainty search area, used as a sensitivity point. See the [measured plot](visuals/court-shade-sources-20261219.png). No survey point has been promoted to an installation.

Every candidate uses the same invented opaque crown 1.90 × 1.70 m across, underside 2.06 m above datum, and a 0.12 m diameter stem. Each sits over a bed whose internal area is 1.066 m². The widest rectangular lining consumes another 1.974 m² if kept completely clear. Neither the rim’s exposure nor the plant’s size or age is known. A selects the south bypass, B the north. A 1.10 m load fails from the original start at either placement. Shifting the loading point farther inside restores the two respective paths. Eight of sixteen shifts at A’s plate-reading bound touch structure with the bed or crown. The fitted cobbles meet all three nominal stems. The refined terrain sits below a nominal pit bottom throughout the A sample and above it throughout B. No simple planting or cut is compatible with these surfaces.

**Count existing shade displaced as well as new shade gained.** Over 07:00–17:00 the installed court offers 93.65 square metre-hours of shade in the sampled grid. Count each cell for its shaded duration, trapezoidally at 15-minute intervals. The net change equals new shade on retained floor minus shade previously on the bed footprint. Edge herbs and traffic are handled separately in the path tests. This area measure alone cannot show that a task fits.

| Full 0.35 m lining reserved | Added shade on retained court | Existing court shade displaced | Net in court | Added porch shade, separate |
| --- | ---: | ---: | ---: | ---: |
| A · shared wall | 10.585 | 11.248 | −0.663 | 4.134 |
| B · porch post | 13.725 | 13.705 | +0.020 | 1.721 |
| C · search marker only | 13.850 | 10.975 | +2.875 | 2.038 |

The net changes at A and B are small and concern the **court only**. The porch may gain useful morning shade or lose useful light. A second run at 0.05 m spacing and 7½-minute intervals gives −0.661 and +0.040 m²h. Restrict the lining to 0.25 m and net gains rise to 3.245 and 4.895. If only the interior is unavailable they rise to 10.780 and 13.998. Keep the full lining but reduce both crown radii in plan to 60% and the changes become −6.455 and −8.345. The choice of rim and canopy matters far more than the sampling difference.

## Review and replay

[Run the study](evidence/court-shade-site.mjs) from the checkout root with existing terrain data. [The test](evidence/court-shade-check.test.mjs) replays both receipts byte for byte, checks input hashes, the post strike, positive and negative door cases, altered crown, terrain, masks and area changes. The site script compares 40 accelerated ray answers to direct triangle tests. In the mask strings each hexadecimal digit encodes one cell, running along x then z. Zero is building shade. Bit 0 means direct sun in the baseline. Bits 1, 2 and 3 flag new occlusion by A, B and C. Mask counts include the footprint until it is excluded for the retained-floor calculation.

```sh
e=docs/coordination/evidence
node --test --test-concurrency=1 "$e/court-shade-check.test.mjs" test/{agora-quarters,areopagus-trees,garden-sun,gl-sky,reconstruction,athens-bible,athens-board,athens-timeline,city-history}.test.mjs
for f in sources site hours; do
  node "$e/court-shade-$f-plot.mjs" | rsvg-convert -o "/tmp/court-shade-$f.png"
  cmp "/tmp/court-shade-$f.png" "docs/coordination/visuals/court-shade-$f-20261219.png"
done
node tools/athens.mjs check
node tools/reconstruct.mjs check
node tools/city-history.mjs
node tools/city-gate.mjs
git diff --check
```

The focused run passed 57 tests, including nine evidence tests. The city history and gate reports still flag the Parthenon. SHA-256 prefixes for the plan and site receipts are `71c38037d943` and `061d6af93692`. The unchanged house builder is `6e183f58a1c3`. The three original plots are `a3ee0d9e1ba2`, `3664ae334ee9`, `101d6edbeb41`. [Sources on the timeline](timeline.html#m-20261219T145506876Z-services) · [Approaches on the timeline](timeline.html#m-20261219T150224199Z-services)

Only the four-house casting geometry is included. Nearby buildings, landscape horizon, skies beyond directional and aperture samples, people, movable objects, leaf transmission and diffuse light are outside the trial. No browser, runtime lighting, inhabited walk, performance or service acceptance is claimed. No production file, archaeology record, census, control or bake changed. Topography retains submission to yard-reader. Preserve the existing independent objections and D09 requirements.
