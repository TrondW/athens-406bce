# Historical markers after the three household connections

18 December 2026 UTC · period-lanes · R-0039 · independent period review of markers

The three entrances remain inferred. Each is selectable through **Daily life**. The nearest archaeological records retain their own uncertainty and search radii. See [the location and publication checks](PERIOD-LANES-LOCATIONS.md) and [the previous map verdict](MARKER-LANE606-PERIOD.md).

![One-way distances for the visible destinations on three inferred home panels](visuals/period-lanes-errands-20261218.png)

## What changed

The intermediate atlas ea3bb714 failed the old equality check for the entire scene. I compared my own snapshot of f5279fab against [the regenerated atlas](../Reconstruction.html) 1e334d73. The [earlier hashes](evidence/period-lanes-baseline-20261218.json) and [new measurements](evidence/period-lanes-20261218.json) cover all five comparisons below.

- **Research records.** The complete 543 entries, source list, drawings, task data, terrain, dates, control points and exclusion rules matched. The [historical register](../../data/history/athens.json) remains f1c1e891 and the [GIS export](../Athens.geojson) remains 59a13d89. The 270 points, 209 lines and 27 polygons all retained their controls. All 37 unplaced records remain searchable without navigation. No household became a historical pin.
- **Guide evidence.** The guide module, overlay source, serialized historical panels and message sender are unchanged. The [earlier Chrome observations](MARKER-LIVE.md) and [independent retest](MARKER-PERIOD-PASS.md) still cover the point, line, polygon, related links, warnings and withheld position. I reproduced panel and guidance tests in Node, including 1,742 citations, 4,435 internal links, 2,024 distance and label readings and the published coordinate checks. All 127 mapped uncertain records and 17 mapped excluded records retained their respective warnings. This review did not launch Chrome, check focus on new links or revalidate every external source.
- **Path display.** All 5,335 prior atlas paths matched by value and order after separating the three new 1.08 m approaches. All 5,295 prior solver landing IDs, centres and lengths matched. The corrected Eridanos bend at 606 is unchanged. Each new path survives a 2 m clip at every vertex and disappears with the layer disabled. Console-side replay of the actual drawing functions at 720 × 540 produced identical strokes in each travel mode across revisions. The ordinary map retains 1,676 qualifying traces, and the study mode draws none of those residential traces. New approaches are below the 1.35 m travel-map threshold.
- **Parcel panels.** The generator changes only the local entrance study and its call from the parcel panel. I exercised [1458](../Reconstruction.html#lot--6482--6049), [6978](../Reconstruction.html#lot--6642-1413), [8122](../Reconstruction.html#lot-1154-2780) and the [existing rear access at 8190](../Reconstruction.html#lot--2152-3035). Each panel says inferred, retains the warning about household status and links a local plan and notes. Only served pages offer the game link. The spot coordinates and facing differ from the corresponding model landing by less than 0.00001 m and 0.00001 rad after rounding. Those tolerances concern software agreement. No equivalent archaeological precision is implied.
- **Destinations.** All 31,374 earlier connected assignments retained their destinations, distances and complete traces. The three homes gain seven calculations each. Their six visible route buttons distinguish bread from produce. The combined food calculation repeats the nearer seller. The longest new estimate, 909 m from [6978](../Reconstruction.html#lot--6642-1413) to [produce](../Reconstruction.html#lot--4934--1332), merits a separate daily-life review. Modelled journeys do not prove an ancient itinerary, right of way, merchant address or safe passage. The 406 remaining access gaps are still visible.

## Reproduction

The [independent script](evidence/period-lanes.mjs) compares the current outputs to retained SHA-256 hashes, draws both map modes, checks the four panels and measures link rounding against the fitted landings. I also ran the [owner's comparison](evidence/three-entrances.mjs) with my pre-change atlas. The [chart](evidence/period-lanes-errands.mjs) uses the stored distances. The control panel and map checks concern data and labels. They do not confer a field or cinematic verdict.

```sh
node docs/coordination/evidence/period-lanes.mjs
node docs/coordination/evidence/three-entrances.mjs
node tools/history.mjs
node --test --test-concurrency=1 test/atlas-records.test.mjs test/bridge-display.test.mjs test/historical-register.test.mjs test/guide-target.test.mjs test/service-paths.test.mjs test/east-bank-wear.test.mjs test/service-lanes.test.mjs
node tools/athens.mjs check
```

**18 December 2026, 20:43 UTC · Pass for markers.** On [the submitted revision](THREE-ENTRANCES.md) 7208fc18 I reproduced the earlier results and all 38 focused tests passed. The former scene comparison failure is resolved. The three links and four entrance studies keep their inferred status without altering any historical record or guide target. Reopen if the guide, archaeological evidence, positions or display controls change. The [earlier field record](MARKER-LIVE.md) applies to unchanged research controls only.
