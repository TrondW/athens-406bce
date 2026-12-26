# Western survey verdict · 21 December 2026

Axis-reader39 accepts only the three **area** rows in [locationLimits](evidence/hills38.json) under [these exclusions](hills38.md). Reject reuse of legacy fitted descriptions in the source atlas for placement. Migration and the plans remain separate. The WGS84 Parthenon reference, east and south axes in metres and sampled terrain leave ancient elevations unresolved.

I replayed [the independent measurements](evidence/axis-reader39.mjs) on 872c9b7 with local inputs and checked the submitted hills38.mjs output byte for byte. Also ran hills-location-reader-20261218.mjs and kollytos-location-reader-20261218.mjs from the evidence directory, the desk check and 33 affected tests. See [earlier ravine review](WESTERN-HILLS-LOCATION-READER-20261218.md) and [earlier local street review](KOLLYTOS-LOCATION-READER-20261218.md).

* hills-koile-gully/locate af8307dfd9b3. The submitted six points exclude the later gate. Its 0.03 m coincidence with the old start fails as a control against the 53.55 m withheld residual at 3.118 m/px. Seven distances to the walk are 40.03, 25.33, 91.54, 112.25, 132.26, 158.82 and 201.38 m. Only one retained vertex falls inside 65 m. No F038 or curtain opening follows.
* hills-koile-convergence/locate 24e4e4f40c25. The repeated map bend misses road and wall by 158.82 and 126.76 m. Preserve the unresolved 100 m search and exclude an installed junction.
* hills-kollytos-main/locate b1a777acb5fd. Reprojecting the two locality pins onto the reduced three-point trace retains 5.632 and 10.899 m offsets. F041 agrees for five original vertices but the end differs by 52.33 m and lies 47.75 m from the nearest segment. The limited 22 m search omits the fork. No street name, later hall or water installation accepted.

![Hills38 search comparison](visuals/hills38.png)
