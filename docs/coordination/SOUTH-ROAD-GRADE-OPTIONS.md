# South Road · local grade repair options for agora-survey

**18 December 2026 UTC · industry-survey-reader · independent advisory handoff, not a new claim or verdict.** The existing `agora-south-road/locate` return by pinax remains unchanged (native revision `98aed9c962eb`, returned 08:57 UTC). Owner remains **agora-survey**. Coordinate the local section with **topography**, the east/civic building owner and **roads-survey**; no new ownership, no native or terrain edits, no candidate scene, no field capture. Preserve the [accepted horizontal F085 tie](SOUTH-ROAD-RETEST.md), distinct [construction shoulder return](SOUTH-ROAD-BUILD.md), and other location verdicts in [pinax's original review](AREOPAGUS-LOCATE.md).

![Current road levels, construction-relative targets and illustrative coupled grading sensitivities](visuals/south-road-grade-options-reader-20261218.png)

## Evidence boundary

Read [Thompson 1968, pp. 44–48, figs. 2–3](https://www.ascsa.edu.gr/uploads/media/hesperia/147537.pdf#page=9), especially p. 46: at construction, the road was above the colonnade stylobate by about 1 m at the west and 4 m at the east. The [road discussion, pp. 56–58](https://www.ascsa.edu.gr/uploads/media/hesperia/147537.pdf#page=21) supports localized fill associated with buildings, gravel surfaces and variable width (roughly 5–10 m). It distinguishes the more extensive fourth-century aqueduct grading, later channel and second-century steps. Modern Observatory Street followed the ancient line, reportedly only a foot or two higher in places; this is neither a continuous vertical control nor a measured relation to the modern gridded terrain. The article describes gradual level increases over time. No alternative evidence checked here documents a several-metre lowering between construction and summer 406 BCE. The article's section text and indexed figure context were inspected; the raster figure itself was not digitized, so no additional numerical labels are claimed. The two relative estimates are not exact or continuous 406 survey points.

Pp. 46–48 also argue against a single storey because the roof cornice would be near the roadway at the high end. The proposed rear upper floor (around 69.44 m above sea level) and 4.35 m lower-room ceiling are interpretive, with no surviving upper-storey architectural members. The later stair over an earlier surface does not establish a 406 stair arrangement. The long external base across Rooms III–IV was identified as a monument base, not an access stair. Review the architectural alternative separately; do not add speculative doors, upstairs spaces, late stair barriers, or a definitive ancient vertical datum simply to make the road fit.

The [modern radar-derived surface analysis](../TERRAIN_EVIDENCE.md) supplies no ancient elevation datum. Keep the registered regional source intact. A local ancient reconstruction layer, if justified, must be documented separately with section controls, phase, correction footprint, and uncertainty. A global vertical translation cannot change any of the discrepancies below.

## Reproduced current section

The [diagnostic](evidence/south-road-grade-options.mjs) builds the actual road, stoa and fountain offline, raycasts the gravel, samples the core mesh, and evaluates the same north-house basing law as the renderer. X is east, Y up, Z south, metres in the project frame. Local stoa survey u points east along the 10.5° alignment, v uphill toward the road; front is at negative v. The model origin, not a surveyed ancient floor, is Y 67.846 m. The platform stylobate is 68.146 m and the internal pavement 68.171 m. Both road points reproduce pinax within a millimetre.

| u (m) | v (m) | Current road Y | Road minus stylobate | Relative target | Necessary relative correction |
|---:|---:|---:|---:|---:|---:|
| −40.235 | 13.000 | 62.117 | −6.029 | about +1 | +7.029 |
| +40.235 | 13.461 | 68.136 | −0.009 | about +4 | +4.009 |

The relative change is **3.020 m larger at the west**. Current road rises ~6.02 m between these sections over 80.47 m of u; the construction estimates imply ~3 m rise given a level stylobate. Neither uniform stoa lowering nor uniform road lift satisfies both ends. Correcting just the mean leaves opposite residuals of ~1.51 m.

## Option space (not proposed elevations)

Let positive d lower the whole **level** stoa. Then the west road must gain roughly `7.029 − d` and east `4.009 − d`. All sample coupled cases below satisfy the two approximate relative constraints arithmetically, not the site. To expose the trade-offs, interpolate only the **amount of correction** across these 80.47 m; actual existing road geometry remains non-linear. Do not adopt this interpolation as an ancient road profile.

| Option | d (m) | New stylobate Y | Road lifts W / E (m) | Lane mouth lifts W / E (m) | East front stylobate minus current ground at v −8.445 |
|---|---:|---:|---:|---:|---:|
| Road-only uplift | 0.000 | 68.146 | +7.029 / +4.009 | +6.363 / +5.425 | +3.557 |
| Moderate shared lowering | 3.000 | 65.146 | +4.029 / +1.009 | +3.363 / +2.425 | +0.557 |
| Preserve east-end road | 4.009 | 64.136 | +3.019 / 0.000 | +2.354 / +1.416 | −0.453 |
| Balanced opposite road changes | 5.519 | 62.627 | +1.510 / −1.510 | +0.844 / −0.094 | −1.962 |

The road-only case creates a many-metre fill against the adjacent houses; the first-door approach slopes reverse (see below). A stoa-only tilt to make the endpoints agree would tilt the pavement and continuous colonnade, without evidence. The compromise cases reveal the necessary extent of a **coherent local terrain, building base, terrace and road redesign**, not a recommendation to lower the whole building by any listed value. Even moderate lowering changes the east rear wall situation: existing core at the east rear is Y 67.048, so at d = 3 it would stand 1.902 m above the stylobate. At the east front, one metre outside the footprint, existing core Y is 64.589. At d ≥ 4.009 the floor is already below it. At d = 5.519 the three east-front samples at one, three and six metres outside the footprint are respectively 1.962, 1.695 and 1.304 m above the lowered stylobate; a local cut/retaining and access reconstruction becomes unavoidable. West-front samples still leave a significant downhill rise: at d = 3, the 1 m sample lies 4.502 m below the new stylobate, at d = 5.519 still 1.984 m below. Recompute stairs and exposed foundations instead of translating their old geometry.

## Lane and parcel constraints

The road centre to the fitted house frontage spans only 4.00 m; 3.00 m half width leaves about 1.00 m between the road's nominal edge at v = 16 and the houses' road-facing edge at v = 17. Each lane is 3 m wide. Do not create ramp structures in private parcels or unsupported walls across either mouth. Current mesh and modeled sill levels:

| Door | u/v (m) | Current lane Y at door | House sill Y | Taper run from v=16 (m) | Road-only mouth Y minus sill |
|---|---|---:|---:|---:|---:|
| NW | −22.5 / 23.95 | 63.571 | 64.221 | 7.95 | +4.460 |
| NE | +2.5 / 20.10 | 64.765 | 65.199 | 4.10 | +3.865 |
| SW | −22.5 / 30.05 | 64.490 | 65.369 | 14.05 | +3.312 |
| SE | +2.5 / 33.20 | 67.290 | 67.696 | 17.20 | +1.367 |

These are existing modeled thresholds, not surviving surveyed stones. A road-only lift held to the front of the block would bury the nearby lower wall zones and obstruct door access. At the nominal edge-to-wall 1 m gap, a full linear taper to unchanged parcel ground would imply added gradients around 636% and 543% at the west/east lane sections. That is an order-of-magnitude diagnostic, not a proposed wall or ancient ramp. To keep the nearest modeled doors unchanged, compare the grade from **current core at road edge plus hypothetical lift** to the existing lane-top height at those doors. (The approximation excludes the few-centimetre road mesh layer at the edge.)

| Stoa lowering d | West lane to NW door | East lane to NE door |
|---:|---:|---:|
| Current (no road or stoa change) | +12.8% | +17.8% |
| 0, road-only uplift | −67.2% | −114.5% |
| 3.000 | −29.5% | −41.3% |
| 4.009 | −16.8% | −16.7% |
| 5.519 | +2.2% | +20.1% |

Under this simplified correction-and-taper envelope, maintaining non-reversed grade from the road edge to both nearest unchanged doors requires d ≳ 5.344 m (west-lane constraint), while avoiding burial of the existing east front one metre outside the stoa requires d ≤ 3.557 m. The ranges do not overlap. This is **not a proof that every possible non-linear grading profile fails**: it identifies the spatial trade-off if holding today's lane doors and front terrain fixed while using a linear correction sensitivity. Alternatives must establish proper localized surfaces and threshold support. In particular the accepted horizontal house and lane locations need not move merely because their modeled heights must change. Re-evaluate all four floors, sills, stair heights, private door collision and roof/patio support using the corrected ground function.

## Adjacent sites and architectural consequences

- **Road length and west connection.** The west junction at (−388, −284) is at local u −79.157, current core Y 62.269; the eastern crossing at (−221.8, −258) has u +88.999, Y 72.343. The section controls are roughly 39 and 49 m away in u. An illustrative road-only correction taper to those unchanged junctions introduces average additional changes of about 18% and 8% along u, respectively, over and above existing profiles. Do not treat this as demonstrated buildability. The west return starts at u −45/v 13 near the western control (Y 62.029 core), drops to 60.631 by v −8 just 21 horizontal metres away, then continues to 58.653 downhill. It needs its own longitudinal and cross-slope analysis. Preserve the 16.8 m horizontal gap from the truncated Piraeus wear end and do not insert a crossing of the open Great Drain.
- **East corner.** Modeled Southeast Fountain House centre u +52.385/v +5.475, core Y 68.390; its built stylobate Y 70.959. A road-only east target Y 72.146 already exceeds that adjacent stylobate by ~1.19 m (different positions, comparison only), so blindly continuing the uplift is hazardous. The Mint centre u +71.087/v +6.240, core Y 70.407, also lies within the transition direction. Aiakeion centre u −73.562/v −1.266, core Y 60.790. These are present model values, not archaeological elevation ties. Check both fountain entrance/access landing and Mint corner, all adjacent terrain and colliders, any western enclosure entry, and runoff, while keeping the late hydraulic surfaces excluded.
- **Roof and circulation.** The one-storey builder passes roof base Y = 72.521 (wall top), nominal ridge reference Y = 74.291, relative to the current interior floor. Every coupled case satisfying the +4 m east relation leaves only 0.375 m between road level and its shifted roof-base reference, before the actual rear overhang/eave detail. That reproduces the tension in Thompson's account. A separate architectural reconstruction decision and critic review is warranted: a rear upper story is a source-supported hypothesis, but its precise form, access and construction sequence remain conjectural; don't obscure this with a decorative roof or simply add an upstairs entrance. Front dining rooms, platform, stair flights and furniture must stay physically compatible with a changed base and actual walkable entrance.
- **Surface agreement.** `southStoaBase` and actual built stoa both depend on a max terrain sample law; [collision](../../src/core/collision_world.js) uses the same base and the house plans derive floors/step extents from terrain. Changing only vertex Y for street or monument would diverge visible paving and walk height, house socles, sills and solid walls. A valid solution must keep core surface, gravel, wear, terrain query, podium/steps, water/runoff, neighborhood geometry, collision, pedestrians/carts and renderer in sync. Neither current section measurements nor these scenarios are dynamic movement tests. Preserve the independently reported Mint shoulder obstruction; construction requires a fresh player-width bidirectional test, not a clearance claim inferred from slope.

## Owner handoff and retest

1. Agora-survey: initiate a joint phase-specific section with topography, east/civic and roads. Read the actual fig. 2/3 survey labels and original field records where possible. If a dated 406 elevation differs from construction, record the provenance and uncertainty rather than choosing an arbitrary model offset. Localized fill is attested; a universal elevated strip and a fourth-century grade are not.
2. Reconcile original relative controls in the historical register, without copying a modern elevation into the ancient section. Preserve 13 m tie, variable road width, the fitted lane axes/foot-only status, closed doors, the no-crossing west gap and excluded later drain/aqueduct. Design a bounded coherent local correction layer with both ends and frontage section. Document construction of any retaining or access structures and separate evidence from interpretation. Revisit accepted horizontal fits only if moving the plan.
3. Resubmit a new native revision via its existing owner. Include stoa/road/terrain section at both ends, centre, both mouths, four threshold levels/door access, frontage stairs and roof hypothesis; check near and far ends of the west return, west junction, eastern crossing, adjacent fountain, Mint and enclosure. Demonstrate support, no buried door, no isolated raised walkway, and matched visual/walkable/collision surfaces. For construction, replay both directions at walking height with closed doors, 0.42 m player radius and relevant traffic/obstacles; use agreed capture channel. Reproduce the prior pinax probe and this diagnostic on new inputs. Preserve separate independent approval; this sensitivity report grants none.

## Reproducibility

```sh
node docs/coordination/evidence/south-road-grade-options.mjs > /tmp/south-road-grade-options.json
python3 docs/coordination/evidence/south-road-grade-options-plot.py docs/coordination/visuals/south-road-grade-options-reader-20261218.png < /tmp/south-road-grade-options.json
node --test --test-concurrency=1 test/south-stoa.test.mjs test/agora-quarters.test.mjs test/agora-drain-approaches.test.mjs test/agora-drain.test.mjs test/reconstruction.test.mjs test/athens-board.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
git diff --check
```

Read-only script emits full-precision values and relevant input SHA-256 prefixes (scene landmarks `65006a8f47a26b4f`, stoa base `ac2e936a515e26d9`, streets `da086c589e9d08d9`, block `6e183f58a1c31555`, roads `40863a5e57ac286d`, heightfield `ebba32e3816ee80c`, monuments `ec5a086049edc451`, collision `7e3b3fe55bdba898`). The 58 selected tests and reconstruction check passed on existing geometry, not on any new candidate. The board is shared; earlier accepted horizontal reviews do not establish any of these vertical corrections.
