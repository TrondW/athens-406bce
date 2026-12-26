# Feet pass below the stair beside the Koile fork

19 December 2026 UTC · R-0039 · services · harbour-supply for topography · city motion study · return to the roads and surface owners for diagnosis

**Keep the model's approach to South Road via the Areopagus out of a clean walking or freight claim.** Both outward and return travel cross a stair where the recorded foot height drops more than 350 mm below an upward-facing road triangle. The full-route collision report alone misses this. The separate Koile grain branch turns away before this fork.

![60 Hz feet, stair surface and support near the Koile fork, plus 30 Hz comparison](../visuals/harbour-supply-feet-20261219.png)

## Reproduce the mismatch

Use the [measured route](harbour-supply-lines-20261219.md) from (−525, −35) toward (−509, −64), metres X east and Z south. The fork is at 7783.472 m from the central commercial quay. A first pass at intervals ≤0.25 m saw the single-point support drop 423.245 mm in 249.030 mm at route distance 7791.441 m. That reading alone could be a steep grade. Follow the **first 12 m** in 10 mm increments, with independent lines displaced by ±0.88 m, the [model cart half-track](../../../src/city/cart-routes.js). At each point observe the winning face from the [production sampler](../../../src/living/crowds.js) using its uncached wheel option. At the largest change on each line and at the two original positions, cast vertically into the actual road meshes. The transit test below uses separate projected triangles and checks the highest stair face against all eight vertical rays.

| Line, facing the Agora | Interval from fork | Single-point change | Change in uppermost stair face |
| --- | ---: | ---: | ---: |
| Left | 10.18–10.19 m | +324 mm | −2 mm |
| Centre | 7.18–7.19 m | +390 mm | −1 mm |
| Right | 4.82–4.83 m | −422 mm | −5 mm |

At 7.18 m, stair face 16503 is at Y = 83.220 m. Its upward normal component 0.70291 falls below the ordinary threshold √0.6084 = 0.78. The sampler selects the curb at Y = 82.828 m. Ten millimetres farther, the neighbouring face 16500 at Y = 83.219 m clears the filter. The curb there is 82.827 m. The roadway, curb and stair all overlap in plan. These apparent cliffs in the support function would be poor evidence for physical steps. They also preclude treating a walking result as a wheel test. No cart is assigned to the Areopagus road.

## Verify in motion

Hold the standard stroll control with a 0.54 m carrier radius over the entire measured segment, turn at the next vertex and return. Six carts and 8,931 tree colliders are present, people off. Sample the [controller's feet](../../../src/core/walker_controller.js) every tick in the first 12 m, retaining only positions vertically under an upward-facing triangle of [athens-steep-road-stairs-mesh](../../../src/city/athens_roads.js). The separate geometric calculation uses barycentric interpolation of the transformed vertices. The sole comparison in the chart uses the wheel option for an uncached centre reference. The pedestrian path also uses offsets and caching, then smooths the accepted height.

| Rate | Outward maximum depth | Return maximum depth | Samples more than 0.10 m below, out / back | Contact / airborne ticks |
| --- | ---: | ---: | ---: | ---: |
| 30 Hz | 362.9 mm | 374.6 mm | 9 of 182 / 13 of 181 | 0 / 0 |
| 60 Hz | 354.5 mm | 383.1 mm | 17 of 365 / 30 of 361 | 0 / 0 |

Outward maxima occurred at (−521.5375, −41.2758) on face 16503. The 60 Hz return maximum was at (−521.2208, −41.8498) on face 16488. At both rates the walker reached both targets within 58 mm of the final point. These comparisons are geometric, before shaders, bob, sandals and avatar rig. The computation does not measure the visible character pose. Matching live views in both directions and modes remain necessary.

For the responsible owners, inspect the stair cheeks and curb overlap at the junction and the normal filter for these faces. Local support treatment must still exclude full risers, undersides and adjacent walls. Avoid globally accepting steep faces. Check both tracks, moving feet, neighbours, approaches and matched live renders after any change. This evidence changes no model or traffic behaviour.

## Receipts

[Cross sections and impact geometry](harbour-supply-support-20261219.json) · [instrumented test](harbour-supply-support.mjs) · [motion traces](harbour-supply-feet-20261219.json) · [motion probe](harbour-supply-feet.mjs) · [drawing](harbour-supply-feet-plot.mjs). The section file also records the [traffic control](harbour-supply-pause-20261219.json) baseline and four river gaps. Input hashes are embedded for the current revision. After a model change, retain the old evidence and compare using a new revision of the guard.

```sh
node --v8-pool-size=1 docs/coordination/evidence/harbour-supply-support.mjs --carts > /tmp/harbour-supply-support.log
tail -1 /tmp/harbour-supply-support.log | cmp - docs/coordination/evidence/harbour-supply-support-20261219.json
node --v8-pool-size=1 docs/coordination/evidence/harbour-supply-feet.mjs --carts > /tmp/harbour-supply-feet.log
tail -1 /tmp/harbour-supply-feet.log | cmp - docs/coordination/evidence/harbour-supply-feet-20261219.json
node docs/coordination/evidence/harbour-supply-feet-plot.mjs | rsvg-convert -o /tmp/harbour-supply-feet.png
```
