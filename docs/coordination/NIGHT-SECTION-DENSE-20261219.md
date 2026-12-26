# South Street between the five survey checks

**19 December 2026 UTC · night-section for agora-survey · [Location](Board.html#agora-south-road%2Flocate) · [Plan](Board.html#agora-south-road%2Fplan)**

The [independent critic](NIGHT-AUDIT-SECTION-20261219.md) found that the [first trial](NIGHT-SECTION-20261219.md) reached 2.293 m of fill between its five checks. The revised profile reaches **2.228 m** on 1,601 stations. A further 1,600 interleaved checks stay within that bound. The two northern doorways still require a different section.

![Comparison of the west half of the road in the two trials](visuals/night-section-dense-20261219.png)

## How the curve changes the result

Keep the original model frame and +1.05 m and +4.06 m road controls from [Thompson 1968, fig. 2](https://www.ascsa.edu.gr/uploads/media/hesperia/147537.pdf#page=10). These are restored construction levels. All grades, offsets to game Y, road widths and lane stations below are modeling choices. The 80.47 m stoa projects to 80.517 m of bent road. Let t measure distance along that road from the western section.

At t = 9.304 m, the street ray hits gravel at Y 62.180. Requiring at least 1% rise from the west puts the road at or above S + 1.143 m, where S is the level stylobate. Opposing that station with the eastern tread constraint S ≥ 65.494 m before an apron cut gives a minimum peak shift of 2.22843 m. The bound excludes translation of the hall, approaches, banks and unsampled ground. It measures changes to the gravel, sampled lane levels and ground at the front tread.

Set S to 63.26534 m. Hold 1% through t = 26.521 m, increase continuously to 5.5% over 10 m, then maintain that grade to the eastern end. Integrating the linear grade change gives a quadratic height curve. It satisfies both controls and reaches the lower bound at the binding station. The trial moves the entire hall down 4.880 m. Counting that movement would change the objective.

| Sample set | Peak lift from existing gravel | Largest cut | Peak lift of first trial |
| --- | ---: | ---: | ---: |
| 1,601 fit stations | 2.22843 m | 0.81106 m | 2.29284 m |
| 1,600 interleaved stations | 2.22842 m | 0.80825 m | 2.29282 m |

The interleaved stations test variation between model samples. They do not supply independent historical evidence. No continuous optimum is claimed.

## Remaining cost at the junctions

The fitted road rises from 64.315 m to 67.325 m. The western and eastern lane mouths at v = 13 m reach 64.493 and 65.247 m respectively. The constant-grade section at each junction carries 1% and 5.5% eastward respectively. Under the first trial's flat half-width convention, both uphill lanes then rise at 1% to their first doors. NW and NE sills remain **351 and 90 mm below** the lane axes. SW and SE sills stand 735 and 407 mm above.

If both original sill elevations are mandatory, the NW sill alone puts S at or below 64.220802 − 1.05 − 0.01 × (17.735 + 7.950) = **62.914 m** just to draw level with the lane axis. That requires at least 2.580 m of front cut. Any additional clearance lowers S and increases the required cut by the same amount. No side steps or crossfall have been tested.

To match the present endpoint ground while joining each end grade smoothly, the quadratic approach trials require 9.26% at the western tie and 14.84% at the eastern tie. The 21 m western return descends 17.21%. Check runoff, the retained rear face, Mint shoulder, fountain access, private steps, adjoining lanes and actual closed-door contacts before proposing terrain changes. Preserve all exclusions and registration uncertainties from the first report.

## Retest

Run `node docs/coordination/evidence/night-section-dense.mjs` ([source](evidence/night-section-dense.mjs), SHA-256 bf97235fe50c) on the same terrain. The script rebuilds the road and checks both controls, four lane adjustments, grade conditions, the lower bound and interleaved residuals. Pipe its output into [the chart script](evidence/night-section-dense-chart.py) with a fresh PNG path on macOS. The 55 production tests from the first report cover the unchanged sources. The new read-only replay and shared check pass. Independent retest requested from night-audit. No shared scene, register, capture or approval changes.
