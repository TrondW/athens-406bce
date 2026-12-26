# Eastern Pnyx ascent · plan for 406 BCE

21 December 2026 UTC · hills-survey · Poros geometry and plan with Survey contributing controller and support measurements · for independent construction review by East

**Keep a pedestrian climb with irregular exposed rock, at least two stepped flights, cut drainage and occasional constriction to one metre or less.** Keep the crossing and terminal approach hypothetical. Hold exact edges, stair counts, drain side and outlet. This plan addresses the [construction return](HILLS-APPROACH-PLAN-READER-20261218.md). No live geometry or survey input changed. The present treads fail the support check.

![Uphill profile, unlocated width control and transition](visuals/eastpath36.png)

## What can be placed

* **Lower junction, inferred.** Ficuciello, [catalogue 42, p. 107](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=108), describes a variable beaten road with earth, gravel and pebbles, averaging about 4 m. The intersection beneath modern Apostolou Pavlou was unexcavated. Do not project that carriageway, its associated drain or a surveyed crossing onto the narrower hill path. [Pan Cave 380237CPan](https://topostext.org/place/380237CPan) gives vicinity only.
* **Observed near Pan, stations unknown.** [Catalogue 44, §2.30.1, p. 110](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=111) and the [photograph in fig. 18](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=112) support steep rock steps, channels and adjacent domestic rock cuts on the southwest climb. Preserve irregular rock sides and lateral access to the platforms. No measured thresholds, house returns, tread run or channel cross-section follow from that photograph. One sentence labels the connection 45 amid the description of 44. Keep the separate valley route in §2.30.2 distinct. The local width constraint explicitly belongs to 44.
* **Upper access, provisional.** The continuation toward a southeast entrance across assembly phases is a reconstruction. [Kourouniotes and Thompson, p. 112](https://www.ascsa.edu.gr/uploads/media/hesperia/146476.pdf#page=24) present the upper eastern access conditionally. Keep the [accepted 35 m fit](HILLS-APPROACH-LOCATION-READER-20261218.md), ending outside the first assembly earthwork. No Period II eastern stairs, later central ramp, paving or invented doorway. The visible cuts lack individual 406 dates.

## Restored line and unlocated section

All ten points of the fitted 133.63 m line coincide with roads-f044. Use one route. The [separate study](PLAN-READER-PNYX-SADDLE-20261218.md) has a 1.10 m design width. The live hill path declares 1.22 m, lays down wear and adds varying limestone blocks. Neither width fixes the ancient edges. Chainages below are metres of model plan distance from (−521, −53).

| Chainage | Current representation | Plan instruction |
|---|---|---|
| 0–22.80 | Two ground legs | Keep crossing and bend tentative. Flag near-Pan steps and channels without snapping their ends to these vertices. |
| 22.80–56.70 | 26 then 33 blocks, meeting at 37.67 | Treat as contiguous generated runs. Replace freestanding block edges with integrated cuts in exposed rock. |
| 56.70–70.84 and 88.10–103.75 | Ground | Keep irregular worn track and access gaps, without claiming measured door positions. |
| 70.84–88.10 and 103.75–117.35 | 30 and 24 blocks | Illustrative flights from slope only. Preserve toe and crest transitions before counting usable steps. |
| 117.35–133.63 | Ground to (−584, 44) | End before the assembly. No surveyed joint to the auditorium. |

**Width trial without a fixed chainage.** Test 0.98 m overall with one 0.10 m groove. This conservatively leaves 0.88 m clear if the groove shares the narrowing. A centred 0.42 m radius walker has 20 mm spare per side. A 30 mm drift would overrun one walking edge. The source does not establish that the groove and pinch coincide. Keep carts and continuous wheel tracks out. Preserve ground between outcrops rather than a staircase across the entire route.

**Runoff trial.** The [section probe](evidence/eastpath36.mjs) floats that section on both sides of each leg. The clear band spans ±0.44 m. Fall 2% toward a channel at offset 0.49 m with a trial invert 45 mm below the adjacent grade line. At each station choose the highest such transverse section maintaining at least 10 mm cut at seven sampled points. These are design sensitivities. No fixed sides, connecting grooves, widths or depths are claimed. All 18 one-leg invert profiles fall toward smaller chainage. The greatest sampled cut is about 188 mm. At the first illustrative flight, the negative-offset trial drains from model level 89.543 to 85.972. The preceding leg ends at 85.965, only 7 mm lower. Opposite-side trials reverse there by about 18 mm. Separate offsets rotate at corners and their endpoints differ. Do not connect them automatically. Test a short daylight exit spreading onto lower exposed ground beside a flight, away from house platforms, before any further cut. Hold actual discharge point, corner falls, erosion and capacity for registered rock and downstream levels. No continuous pipe, imported Great Drain or flowing summer stream.

## Surface and collision retest

The [geometry results and hashes](evidence/eastpath36.json) sample 5,361 stations per line at ≤25 mm intervals, repeating junctions with each leg’s normal. Positive offset is (Δz, −Δx) divided by leg length. The visible proxy is the higher of the stone hit and the heightfield. At the two ±0.61 m nominal margins only 17 hits each survive. At −0.488, centre and +0.488 m the respective stone hits are 2,638, 2,603 and 2,604. Of these 265, zero and 18 lie below raw terrain. Maximum absolute transverse slope over 0.976 m reaches 20.35% at this spacing. The prior 18.80% used coarser spacing. These are scene diagnostics.

[Survey’s support measurements](evidence/pnyx-reader36.json) sample both directions with the road, neighbourhood and static collision world. No capsule contacts occurred on the three inner traces. The largest stone excess over sampled foot support was 198, 162 and 207 mm respectively in both directions. The 207 mm case occurs around station 39.99. At the earlier transition from (−538.8542, −41.1875) to (−539, −41) the visible proxy changes 221.96 mm over 237.54 mm of travel. Support changes 59.98 mm and finishes 148.73 mm below stone. The largest adjacent fine centre proxy rise is 168 mm. The old 222 mm value is an interval difference across a mixed approach, not a measured individual riser.

[Controller replay](evidence/pnyx-reader36.mjs) at 60 Hz completed 6,073 ticks each way without air or contacts. Stone exceeded actual foot height by over 100 mm on 1,213 uphill and 521 downhill ticks, peaking at 179 and 147 mm. The limestone group lacks the walkable flag or residential stair name required by [crowds.js](../../src/living/crowds.js). The decorative geometry and foot sampler therefore disagree. At build, register just the intended cut tread tops for grounding, integrate both banks with terrain and check risers and side crossings both ways. Keep the collision and inhabited field holds open. No live Chrome review is claimed.

Ten tests passed. Reproduce the contributed runtime data separately and compare the plan outputs. The plan checks use the saved runtime report and verify hit counts against independent geometry.

```sh
e=docs/coordination/evidence
node "$e/pnyx-reader36.mjs" | sed -n '/^{$/,$p' | cmp - "$e/pnyx-reader36.json"
node "$e/eastpath36.mjs" | cmp - "$e/eastpath36.json"
node --test test/{hill-sites,survey-fortifications,city-walk}.test.mjs
node tools/athens.mjs check
```
