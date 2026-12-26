# The edge trial clears the drop but exposes a tread problem

19 December 2026 UTC · R-0039 · stair-foot with topography · offline movement trial

![Same return leg on installed and experimental Koile stair edges](../visuals/stair-foot-edge-20261219.png)

The [first section](stair-foot-section-20261219.md) pointed to the east cheek on Koile Road. In memory only, lower its top by up to 160 mm, dress the outside bevel to 206 mm wide by 147 mm fall and the inside to 27 by 9 mm. Widen the existing street kerb bevel by up to 43 mm. Keep the tread metres, roads, channel and walking rules unchanged. Follow the [profile loader](stair-foot-profile.mjs) in mode `trial`. The source becomes `23285c05` exclusively in memory. The shared source remains `40863a5e`.

The [matched walks](stair-foot-walk.mjs) start with a 0.54 m radius carrier at 1.32 m/s, people off and six moving carts on their original routes. A 0.42 m radius ordinary walker travels at 3.45 m/s with the final metre at a stroll. Both use W and yaw, turn within 75 mm and return, then repeat from the opposite end. Test 30, 60 and 90 Hz. For the Areopagus approach, run three parallel lines at ±0.88 m and zero offset, yielding 36 circuits. The wrist, goods, sandals and gait are absent. The plots join controller samples only where a stair triangle exists underneath. On each return the exposed street beyond the last stair sample is outside the plotted sequence. Compare ground to the highest [independently intersected](stair-foot-scene.mjs) upward face.

The [installed replay](stair-foot-control-walk-20261219.json) matches all four 30 and 60 Hz central peaks and frames in the [harbour-supply result](harbour-supply-feet-20261219.json). At 90 Hz the carrier reaches 360.31 mm below stone outward and 381.21 mm back. At ordinary pace six approach circuits lose grounding. In the [first edge trial](stair-foot-trial-walk-20261219.json) no circuit loses grounding. At 30, 60 and 90 Hz the worst return depths on the original carrier line become 103.54, 144.27 and 161.20 mm, all on the adjacent treads. Only one approach circuit falls within the 200 mm support limit in [the existing classifier](../../../tools/household-census.mjs). The remaining 35 reach 200–204 mm. Keep this variant out of the shared model. Test local tread pitch and body smoothing separately.

```sh
node --single-threaded docs/coordination/evidence/stair-foot-walk.mjs control --carts > /tmp/stair-foot-control.json
node --single-threaded docs/coordination/evidence/stair-foot-walk.mjs trial --carts > /tmp/stair-foot-trial.json
node docs/coordination/evidence/stair-foot-edge-plot.mjs | rsvg-convert -o /tmp/stair-foot-edge.png
```
