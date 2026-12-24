# Five stairways and three ways out

18 December 2026 UTC · R-0039 · lane-probe assisting hills and topography · lanes · offline model experiment

![Plans at equal scale. Red shows the rejected lines from the old feet, green the proposed approaches, blue the existing receiving lanes.](visuals/lane-probe-20261218.png)

**Three short approaches merit a generation trial.** [The earlier study](LANE-RETURNS.md) probed the gap from each stair foot to an existing track. Here the walker starts on the upper tread, descends, walks beyond the junction and returns up the same flight. Every direct attempt from the three isolated properties lost support. The proposed flights and bends passed 45 of 45 returns, including the facing neighbours. The [archive](evidence/lane-probe-20261218.json) preserves all 135 trials, including an unsuccessful first revision.

These are inferred infill positions and walking hypotheses in the summer 406 BCE model. The placements, steps, uses, track widths and right of passage have no archaeological authority. No house, known street, survey control, exported route, marker or historical claim changed in this experiment. The [lane audit](LANES-5D398484.md) remains the reference for actual connection counts at this revision.

## Where the paths go

| Isolated front | Destination in the existing export | What changed in the trial | Minimum centreline clearance on new wear | Steepest sampled grade |
|---|---|---|---:|---:|
| [1458](../Reconstruction.html#lot--6482--6049) | Start of 1460, route 785 | Pass between the two shortened flights and bend north to the existing mouth | 0.559 m | 20.0% |
| [8122](../Reconstruction.html#lot-1154-2780) | Start of 8028, route 4034 | Leave the last tread before turning around the opposite cheek | 0.551 m | 10.4% |
| [6978](../Reconstruction.html#lot--6642-1413) | Second point of 7069, route 3576 | Walk out beyond the turned stair and back along its west side | 0.584 m | 15.1% |

The figure overlays original direct probes on the revised stair reservations. The red dots mark the former feet. Green begins on the upper landing. Only the pale green portion would become new wear. The five original upper landings stay in place. Vertex positions in [the replay](../../tools/lane-probe.mjs) use local metres east and south. Landing numbers carry across these versions, while route indices can change when adding branches.

| Landing | Steps before → trial | Trial run | Clear stair width | Going | Rise |
|---|---:|---:|---:|---:|---:|
| 1458 | 9 → 9 | 2.272 m | 1.720 m | 248 mm | 168 mm |
| 1460 | 9 → 6 | 1.624 m | 1.720 m | 264 mm | 207 mm |
| 8122 | 6 → 6 | 1.585 m | 1.980 m | 257 mm | 149 mm |
| 8028 | 12 → 12 | 3.129 m | 1.720 m | 257 mm | 172 mm |
| 6978 | 12 → 12 | 3.129 m | 1.720 m | 231 mm | 197 mm |

The 6978 going accounts for the extended landing at the existing turn. Check this short tread and the opposing pair in a close field walk. Width here means nominal tread between cheek walls. Fixtures or goods could reduce usable width. All new wear clears the [fitted strip allowance](../../pipeline/facing-aprons.mjs) of 0.548 m to each side. At 8122 there is only 3 mm above that threshold. Construction, controller and vegetation checks must be repeated after any movement nearby. The transfer from the stair foot to the first wear vertex excludes the departing flight only. The narrowest transfer has 0.554 m to other reservations. Ground checks every centimetre or less apply wall, civic, drainage and river exclusions.

## What failed

- The original direct probes from 1458 and 8122 cross other stair reservations. In nine trials each, they lost footing in 135 and 128 frames respectively. One of the 8122 walks also reported contact. All nine at 6978 reported contact and lost footing, and eight stopped. Both served neighbours returned cleanly in all 18 original trials.
- The first attempt gave both 1458 and 1460 a 1.88 m width and 248 mm going. The route cleared the planning boxes, yet 1460 lost footing on nine of nine returns, covering 146 unsupported frames. Along the three surveyed lines on that model flight, the support sampler changed by up to 1.156 m over one millimetre near the upper nose. This is a sampling discontinuity in the modeled support surface. The individual risers are much smaller.
- The second fit used narrower flights on that pair and 264 mm going on 1460. The largest support change over a millimetre on any fitted flight was then 0.1994 m. The two widths and the walking line changed together, so the trial does not isolate the effect of each variable.

## Reproduction and review

The [harness](../../tools/lane-probe.mjs) loads the shared [walking setup](../../tools/service-walk.mjs) before the service selectors. It applies stair variants to the neighbourhood module in memory for the Node process only. The dated trials used neighbourhood source `700d3fad`, routes `3a431cc0`, atlas `f5279fab`, access doors `6b46bf30` and walking setup `203873f8`. Full hashes are in the archive. The candidate module hash was `d9497a3c`. For an earlier model checkout, supply the corresponding neighbourhood JavaScript file with `--source=path` if needed. Use fresh output names.

```sh
node tools/lane-probe.mjs --walk --carts --control --out=/tmp/lanes-original.json
node tools/lane-probe.mjs --walk --carts --rejected --out=/tmp/lanes-rejected.json
node tools/lane-probe.mjs --walk --carts --out=/tmp/lanes-candidate.json
node --test test/lane-probe.test.mjs test/service-lanes.test.mjs
node tools/lane-figure.mjs /tmp/lanes-figure.png
```

The [archive tests](../../test/lane-probe.test.mjs) check the three experiments without replacing generated routes. After integration, run `node tools/lane-probe.mjs --installed --walk --carts` to check the installed stairs and exported polylines against these candidates. A changed mouth, path, stair or new site reservation requires review.

The walker holds normal stroll at 1.32 m/s. Each flight gets centre and ±12 cm starts on the upper landing, 12 cm along its run, and the same offsets at the foot. The three lines converge at the first track point. Replay at 30, 60 and 90 Hz with 42 cm controller radius, 8 cm waypoint tolerance, six moving carts, 8,931 trunk colliders and people disabled. The revised walks covered 850.51 m in 39,047 updates. No spawn correction, contact, unsupported frame or stop occurred. Maximum deviation from the requested polyline was 33.5 mm. The longest final error was just under 80 mm. The largest single frame change in foot height was 103 mm. The [figure](../../tools/lane-figure.mjs) uses stored plan geometry and ImageMagick on macOS.

The experiment covers short unladen returns. It does not test the entire route to services, access rights, carried loads, fast running, paired travellers or the lived-in field scene. The existing owner must check full regeneration and regressions. The independent neighbourhood critic retains the decision.
