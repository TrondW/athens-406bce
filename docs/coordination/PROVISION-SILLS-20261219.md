# South Street and the four lowest treads

19 December 2026 UTC · R-0039 · topography on services · for agora-survey, east, night-section and independent review

**Hold both profiles.** The [3,201-station trial](NIGHT-SECTION-DENSE-20261219.md) leaves two sills above the road. Extending its level half-width to the foot of the steps submerges the lowest tread at all four houses. Keeping the built risers would require a much larger change to the stoa approach under the assumptions below. None of the computed elevations ties an excavated threshold to sea level.

![Four threshold cross sections, current gravel and earlier profile](visuals/provision-sills-20261219.png)

## Read the installed geometry first

The [probe](evidence/provision-sills.mjs) builds the [block](../../src/city/areopagus-block.js) on its current terrain. For each of four stairs, five longitudinal stations run from −720 to +720 mm along its width. Each has 1,121 vertical rays, 1 mm apart across the tread run. All 22,420 probes use the untransformed local mesh. A separate world ray tests lane gravel 1.057 m from the wall, 5 mm beyond the last 1.052 m tread sample. The ray at the centre of the lane matches the earlier trial's unmodified surface to 0.01 mm. Such numerical agreement checks code only.

| House | Riser | Lowest tread minus gravel across 5 points | Trial sill above lane | Trial lowest tread above lane |
| --- | ---: | ---: | ---: | ---: |
| Northwest | 157 mm | −108 to +93 mm | −351 mm | −981 mm |
| Northeast | 164 mm | −148 to +99 mm | −90 mm | −583 mm |
| Southwest | 171 mm | −132 to +105 mm | +735 mm | −121 mm |
| Southeast | 168 mm | −207 to +100 mm | +407 mm | −97 mm |

The present slope already runs into the uphill end of each stair. That is intentional in the builder. The earlier trial is a counterfactual flat cross section at the lane axis. Its negative results describe burial, unrelated to the 200 mm jump test for a walking controller. The treads cannot substitute for entry through a shut door.

## A fixed-riser stress test

Retain the positions, floor heights and step meshes. Keep the two restored street-to-stylobate offsets in [Thompson 1968, fig. 2](https://www.ascsa.edu.gr/uploads/media/hesperia/147537.pdf#page=10). Keep the earlier piecewise road curve and minimum 1% uphill lane grade. Carry each junction's road grade across its lane as a constant transverse tilt, 1% on the west and 5.5% on the east. This shifts the lane surface at the tread edge by +4.48 and −24.64 mm respectively. The side lanes in this test still have the model's 3 m width. None of these choices establishes the original camber, drainage or position of an opening.

Let L be the height of the lowest tread, R the repeated riser, b the transverse shift and d the distance from the edge of the road to the doorway centre. Aim for lane height L − R − b at that centre. To approach it at a minimum of 1%, the junction must be no higher than L − R − b − 0.01d. The northwest doorway governs all three sensitivity cases. Keep the entire 1.51 m landing at 1% in the last two cases.

| Constraint at the doorway | Highest stylobate Y in this family | Cut at the controlling front sample |
| --- | ---: | ---: |
| Earlier road fit, sills unconstrained | 63.265 m | 2.228 m |
| Merely touch the sill centre | 62.909 m | 2.584 m |
| Preserve at least 80 mm first rise across the landing | 62.192 m | 3.302 m |
| Match the installed riser at each centre | 62.122 m | 3.372 m |

In the last case the road and hall move down a further 1.143 m relative to the trial. The hall moves 6.024 m below its live position. With 0.5 m linear grade transitions into and out of each connecting slope, the two southern climbs peak at 21.70% and 22.21%. Their 1,074 combined samples with the northern climbs remain monotonic. The main street's eastern tie steepens to 19.48%. The 80 mm test is an illustrative sensitivity, not an ancient standard. This trial allows cuts at the current doors and does not minimize whole-site change.

## Decision and replay

Retain the original geometry while a dated section for the court, crossfall, thresholds, runoff and street tie is checked. Distinguish later levels from the 406 phase. Compare the west lane's actual width and eastern drain evidence before specifying an entrance, then test the resulting ground and tread mesh together with a carried load and an active controller. No street, shared scene, terrain, atlas or lighting edits. No field acceptance.

[Saved rays, inputs, constraints and results](evidence/provision-sills-20261219.json) · SHA-256 b52ef877d7959ae40c1ab0afa80ea66647f14a251d66df71da63a17467f91fe7. The cached and freshly generated dense inputs gave identical results.

```sh
e=docs/coordination/evidence
node "$e/provision-sills.mjs" | cmp - "$e/provision-sills-20261219.json"
node "$e/provision-sills-plot.mjs" | rsvg-convert > /tmp/provision-sills-review.png
node --test test/agora-quarters.test.mjs test/household-routes.test.mjs
node tools/athens.mjs check
```
