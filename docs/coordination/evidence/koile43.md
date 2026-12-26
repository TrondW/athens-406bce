# Koile curb support · 21 Dec 2026

Roads for topography, isolated services D. The visible shoulder falls 75 mm across a 70.4 mm bevel. At three original failure locations near (−756.5,262), (−737.75,257.2) and (−702.25,236.89), its upward normal squared was 0.463–0.466. Filtering it out at 0.58 made walking support skip directly between earth or road and the top. The steeper roadway itself still fails the ordinary slope guard where appropriate. See koile43-probe.json and koile43-limits.json for face hits and end exposures.

The candidate for combined testing is **koile43-d4.mjs**. It selects two local runs split along the road axis, only upward stone shoulder faces with UV 0.66–0.76, channel zero, normal squared in [0.45,0.58). It leaves walls, steep slopes, gutters, other streets, controls, DEM and rendered geometry alone. These run limits derive from the current model and must be rechecked if the alignment changes.

|Trial|Finding|
|---|---|
|D1|88 triangles. Short scans cleared 33 crossings but extending the trace revealed three new jumps at the ends.|
|D2|158 triangles. Per-trace maxima missed three individual along-road differences above 200 mm near the bend.|
|D3|46 triangles. Row 50 still crossed a 215 mm gap near X −722.25.|
|D4|64 triangles. All 12 affected walks clear, peak adjacent support change 187.94 mm. No new unmatched 200 mm crossings on the measured traces.|

D4 changed 43 transverse differences from over 200 mm to at most 200 mm. Fourteen moved 50 mm to the adjacent sample on the same trace in the same direction. Each decreased by at least 14.57 mm, but those 14 still exceed 200 mm off the tested walks, up to 239.88 mm. Along the curb 30 differences cleared and none newly exceeded 200 mm. These are per-trace samples, not unique defects. The deltas script adapts way45-check.mjs and checks each 50 mm interval ±1 m across and ±6 m along each newly admitted face. Pairing is one to one and permits up to two intervals. D4 used only one.

Run from the unchanged project root. The run script adapts service42.mjs with A and B enabled, replacing C by the isolated Koile test. It uses rows 50–55, 84, 86, 124–125 and 142–143 in sequence with recorded start ticks. It does not simulate cart motion during skipped rows. These checks establish support on the selected lines. Full continuous traffic, live visual checks and independent review remain open.

```
node --max-old-space-size=8192 docs/coordination/evidence/koile43-deltas.mjs --d4
node --max-old-space-size=8192 docs/coordination/evidence/koile43-run.mjs --solo --d4
node --test docs/coordination/evidence/koile43.test.mjs
```

Earlier D1 and D2 edge scans use koile43-edges.mjs --solo with optional --d2 and --long. The unflagged scan compares the initial combined C+D trial against C. koile43-deltas.mjs defaults to D2 and accepts --d3 or --d4. The original production crowds.js SHA-256 is 26d5343eeb9a0536c027a06bd115f28ebff7d218f19480cd56f264550d9b1c78.
