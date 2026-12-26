# Nymphs–Pnyx road · 406 BCE construction plan

21 December 2026 UTC · hills-survey with /root/east as rim-nymphs36 · [return](HILLS-APPROACH-PLAN-READER-20261218.md) · [dated plan and section](visuals/rim-nymphs36-road.png) · [results](evidence/rim-nymphs36-road.json)

## Retain local evidence and leave the ends open

I checked [Ficuciello §2.32 pp. 117–119, n. 639](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=118) and [Lalonde pp. 83–86, figs. 1–3 and p. 106](https://www.ascsa.edu.gr/uploads/media/hesperia/25067976.pdf#page=24). Keep discontinuous trimmed rock on the Nymphs bank north of the passage. Preserve the reported wheel wear on the hill's southern face as an unlocated control. It does not date a particular groove, bed width, axle gauge or vehicle service to 406. Do not copy the Koile rut pattern. Exposed rock and worn earth between outcrops are a working restoration. No stratified section sets a crossfall, ancient finish or continuous shoulder.

Use one fitted valley route at 50 m uncertainty. Leave access north to the Zeus spur, five cut rooms and votive platforms without fixing thresholds or property limits. The suggested Marble Workers continuation and indirect evidence of adjacent workshops cannot establish a continuous Melite–Kollytos boundary. Beyond the saddle, retain the possibility of branching through settlement toward Koile. Do not build an exact western fork or use the later Diateichisma gate. The [road study](road048-36.md) remains a separate representation of this route.

## Model section and access

The [hill model](../../src/city/hill-sites.js) has six legs from (−623,−227) to (−753,−160.875) in metres east and south. Length 146.976 m, trial width 2.45 m. Only legs two through five receive scattered limestone proxies. These added blocks do not trace the cut bank. The model's net leg grades are +14.69, +17.39, +17.27, +21.74, +11.95 and −3.28 percent. Hold any widening pending local bedrock control.

I repeated the earlier paired sections at ≤25 mm spacing. Offset uses the unit normal (Δz,−Δx) along each leg. At 122.920 m the negative side is generally north. Its −0.98 m point has terrain y 100.293 and stone top 100.411. The centre is 100.071. The +0.98 m point is terrain at 99.857. The top envelope falls 0.554 m across 1.96 m, or 28.25%, slightly above the coarser 28.13%. Terrain alone falls 22.24%. Recessing that block flush would still leave a steep side slope. Keep the raised outcrop out of the walking band and seek a surveyed bench before cutting grade. No aligned drain follows from that fall.

Among 5,889 stations including repeated bends, the centre hits no model shoulder stone. The two side traces hit stone 888 and 1,048 times, including 183 and 421 below terrain. Counts are ray samples. The maximum edge stone excess over sampled foot height reaches 105 mm. All three traces checked in each direction with a 0.42 m capsule have zero static contacts. The real quiet controller on centre ran 6,681 ticks at 60 Hz each way with no hits or airborne frames. It cannot establish safe lateral footing or vehicle clearance.

Retain the upper rock-cut drain near the precinct ramp. A fall beside the [C–D access](rim-nymphs36-platform.md) toward the eastern lower junction is plausible. Direct lines from the ramp to the nearest route points finish uphill on model ground. No established crossing, downstream collector trench or Eridanos discharge. Check both margins, bearing and lateral entries on foot in motion, quiet and populated, before any build verdict.

## Reproduction

[Probe](evidence/rim-nymphs36.mjs) adapted from Survey's Pnyx controller reader. Local terrain, stationary street obstacles and cached foot queries. The neighbourhood stone rays and controller are independent. No Chrome, moving traffic, active inhabitants or streamed interior check. No scene change. The [plot script](evidence/rim-nymphs36.py) draws both hill plans. All 41 tests and both register checks passed.

```sh
e=docs/coordination/evidence
node "$e/rim-nymphs36.mjs" road | sed -n '/^{$/,$p' | cmp - "$e/rim-nymphs36-road.json"
node --test --test-concurrency=1 test/{hill-sites,pnyx,survey-fortifications,historical-register,reconstruction}.test.mjs
```
