# What holds the pot?

19 December 2026 UTC · R-0039 · services · bucket-turn for topography · isolated comparison at 63e5d22 with concurrent work retained

A point grip at each end of the bail cannot by itself resist the pitch moment in the [pouring experiment](bucket-turn-pour.md). Four contacts on the belly give a conditional alternative. **Bring the vessel upright before releasing it.** At 2° on level clay only one base vertex touches in this direction, with 4.96 mm difference between the highest and lowest points. That does not mean the pot must fall over. It can rock back onto its base.

![Finger pads at the belly and gravity projections on a sloping support](../visuals/bucket-turn-support-20261219.png)

## Holding

Use the [174 emitted points](bucket-turn-shape.mjs) for the pot and bail. The empty centre lies 157.01 mm above the base if each triangle carries mass proportional to its area. The assumption counts the dark return and inner floor too. Wall thickness, bail material, actual centre of mass and ancient handling remain unknown. Assign equal weights to empty pot and starting liquid for the central sensitivity run. At each 0.25° up to 98° use the [liquid centroid](bucket-turn-liquid.mjs) and reduce water weight as it leaves.

The two most lateral bail points, indices 112 and 172 within this extract, share an axis. With only point forces through those two contacts there is no resisting moment about that axis. The horizontal offset of the combined weight is +4.33 mm upright and −22.05 mm at 90°. A real wrap or a supporting hand elsewhere could change this.

In the [four-contact calculation](bucket-turn-support.mjs) use 9 mm radius pads at vertices 37, 41, 43 and 47. The footprint has a 120 mm fore–aft split. Each pad is tangent on a supporting plane normal to the corresponding radius, at ±30° about either lateral axis. A rigid bridge outside the body tests space for two opposed contacts per hand. It makes no claim about attainable finger posture.

Assign each pad one quarter of current total weight upward. Add equal and opposite force pairs perpendicular to the line between front and rear contact midpoints. Total opposing force per pair equals weight times the signed lever divided by that 120 mm split. Add inward compression at each pad, either normal to its plane or along the pot X axis. The [residuals](bucket-turn-support.json) check all force and moment components. Project each reaction on the chosen contact plane. A nonpositive normal component loses the grip in this construction. Otherwise the ratio of tangential force to compression gives the friction required for this particular reaction set. No friction or strength value is assigned.

| Normal preload per pad, fraction of current total weight | Largest required ratio during pour | Empty return | Lateral preload instead, during pour |
| ---: | ---: | ---: | ---: |
| 0.25 | 1.797 | 1.828 | 3.773 |
| 0.50 | 0.605 | 0.641 | 1.524 |
| 0.75 | 0.365 | 0.395 | 1.132 |
| 1.00 | 0.261 | 0.287 | 0.969 |

At 0.10 normal preload the assumed reactions lose compression at 180 of 393 pour angles. At 0.50 the pour ratio ranges from 0.592 to 0.623 when the empty-to-initial-water mass ratio ranges from 0.25 to 4. Dynamic torque, acceleration, skin deformation, wet friction and wet clay remain unmeasured.

## Resting

At a level seat the weight line of the empty or charged pot falls about 68.00 mm inside the twelve-sided base. Now let the entire support slope with the pot and require no sliding. Rotate the free surface with respect to the pot, release any excess and project gravity through the combined mass onto the support. At 20° the worst of 36 headings at 10° intervals, testing full starting charge and empty, still has 2.96 mm to the edge. At 25° even the best falls outside by 1.03 mm. The required friction for a stationary slope alone is tan θ. Neither slope is a measured condition in this home. Keep this flush-slope comparison separate from landing one corner on a flat floor.

Also check the bowl on its separate pedestal. Both contact faces sit at 674 mm. The bowl seat is at least 15.00 mm inside the top support with the model axes shared. The centred liquid and separate uniform-area components project inside their bearing polygons. Move the bowl 25 mm along +X and the seat overhangs by 8.92 mm while the axis remains 119.87 mm inside. At a 150 mm shift the axis is 0.98 mm outside. These offsets are stress tests only. The floor, a walk with hands and the actual contact during release need separate checks.

~~~sh
d=docs/coordination/evidence
node "$d/bucket-turn-support.mjs" | cmp - "$d/bucket-turn-support.json"
node "$d/bucket-turn-support-plot.mjs" | rsvg-convert | cmp - docs/coordination/visuals/bucket-turn-support-20261219.png
~~~
