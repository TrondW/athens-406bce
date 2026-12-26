# F049, F065, F076, F083 · independent construction plan review

18 December 2026 UTC · roads-hills-reader · [construction charter](CRITICS.md#construction) · owner roads-survey · R-0039.

**Return all four construction plans for further evidence and specific local corrections.** Their earlier location approvals remain bounded research hypotheses. This review does not change the author's record or any model.

[Model grade and width plot](visuals/north-east-road-plan-reader-20261218.png) · [numeric output and source hashes](evidence/road-plan-reader-20261218.json) · [probe](evidence/road-plan-reader.mjs) · [west location evidence](NORTH-ROAD-LOCATION-READER.md) · [east location evidence](EAST-ROAD-LOCATION-READER.md).

## Review method

The submitted plan notes state valuable phase and width constraints but do not trace surviving edges and no proof file for the stage was submitted. I independently checked those constraints against the original cited synthesis, then created the actual geographic-study ribbon meshes with `drapeRoad`, using the local DEM and runtime `atticaGround` sampler. The study ribbon and the ordinary walking-route definitions are separate. Centreline profiles sample each segment at ≤0.5 m; crossfall samples the opposite nominal margins on that model surface. Full ribbon spans include buried skirts, not effective cart clearance; dimensions below are X/Z spans, not elevation-dependent slope lengths. Peaks apply only to modeled terrain and are not ancient grades. Discrete local minima are preliminary runoff clues, not proof of an outlet. No field capture or collision approval is claimed. In accordance with the charter, the missing edge, grade, drainage and threshold evidence must be resolved or explicitly recorded as unknowns, and walking-height checks supplied when the work claims usable construction.

| Find | Geographic envelope in vicinity | Registered trace peak grade / crossfall | Model low samples | Default where matched |
|---|---:|---:|---:|---|
| F049 | 5.75–6.25 m | 11.25 / 8.92% | 1 | 6 m, 11.33 / 11.93%, 4 lows |
| F065 | 3.85–4.35 m | 18.65 / 11.60% | 6 | not a dedicated matched road |
| F076 | 2.95–3.45 m | 10.18 / 8.43% | 2 | geographic fragment |
| F083 | 4.95–5.45 m | 17.67 / 3.04% | 1 | geographic fragment |

All meshes are named packed earth. This is a reasonable renderer treatment and not identification of excavated surface stratigraphy. No newly proven ancient vertical datum, curb, or drain is implied by this probe.

## F049 Piraeus Street — return

[Ficuciello §§2.33.1–2.33.2, pp.119–120](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=120) distinguishes the original approach via the marble workers from the later direct connection when Great Drain work added a bridge and junction. [Young 1951, pp.150–151, 164](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=16) distinguishes the later 8.60 m bridge. Retain the proposed approximate 6 m opening, not a uniform measured road. The default six-metre road and study both end 43.23 m from the modeled open drain and preserve the workshop stop; [prior industrial review](PIRAEUS-LOCATE-REVIEW.md) documents the separated wear. The current gate starts still differ by 122.10 m (accepted location note). Measured model low points and terrain grade differ too, so one version's grade cannot certify the other. The focused peiraic tests check wheel lines against the default DEM and plot reserves, not ancient road surface or the distinct research approach. 

**Retest:** map the dated junction edges, identify the first open passage and sketch the proposed extent of the 6 m opening against the adjacent early buildings. Separate inferred shoulder, gate, and wear, compute terrain grades and runoff for both approaches, then link to the field walk showing gate and workshop access. Retain the unproven crossing and unlocated outfall rather than add a later bridge or drainage junction. Hold plan pending those deliverables, not solely because the two location hypotheses differ.

## F065 Kolonos Hippios — return local widening

[Ficuciello §§2.40.1–2.40.2, pp.156–159, fig.40](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=158) describes shop fronts by the Poikile and a roughly five-metre road approaching the gate of the circuit. The early shop corridor is about 3.5–4 m; Byzantine constriction must not be backdated. The submitted note recognizes the two widths, but the mesh remains 3.85–4.35 m over the local 661 sections, never widening to the 5 m segment; all deviations are verge jitter around 4.1 m nominal. Neither shop thresholds nor the widening station are registered in that plan. The 504.34 m research profile has six sampled low points and 18.65% peak model longitudinal grade. There is no grade/drainage handoff at the narrow shop front nor gate entrance.

**Retest:** trace the measured early shop edges and 5 m gate-side exposure with identifiable phase and stationing; distinguish both spans in the plan and separate intervening conjecture. Keep gate name provisional, no later 2.6 m bottleneck. Supply local model sections, low point/outlet assumptions, and a shop/gate access field check or explicit field hold. Coordinate the F062 junction return; no new Dromos fit assumed.

## F076 Karytsi — return broken study corridor and unlabelled section assumption

[Ficuciello §2.51, p.168](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=169) reports seven superposed levels, earliest early fifth century, latest Roman and late Roman. The 3.35–3.40 m width is established only for the last two layers with associated curb stones. The note excludes this value as 406 measurement, but the rendered 3.2 m nominal (2.95–3.45 m skirts) requires an explicit design-only designation; it is no independently measured early edge or width. The generated study mesh removes road triangles for a **modeled Eridanos cut**, station 75.729–84.248 m (8.518 m) at (398,−634.107). This is a model discontinuity, not a securely dated historical ford or bridge. The source only proposes network connections farther north and south; it does not establish a crossing at this point.

**Retest:** trace the early surface exposure and separately date the Roman curbs, list unknowns for early width and grade, and distinguish the 3.2 m visualization assumption from the archaeological road plan. Resolve the 8.52 m modeled interruption with the water owner as an explicitly uncertain connection, not by inventing a bridge. Supply section/route access evidence and runoff or explicit unknown; retain bounded location, no complete cart route claimed.

## F083 Commercial street — return shop-contact plan

[Ficuciello §2.57.1, p.180, figs.50–52](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=181) distinguishes the fifth-century 5–6 m road fronted by shops on the south from later Ionic porticoes that widened its architectural space. The study uses 5.2 m nominal (4.95–5.45 m full spans); its declared width broadly fits, but registered southern shop corners lie 3.82–13.22 m from the axis rather than demonstrating door contacts or edge frontage. Those polygon corners are model-local estimates, not measured door stones. The joint eastern shop registration has a separate unresolved survey verdict. Terrain profile rises from 56.04 to 70.75 m with a modeled low point at 56.01 m and peak grade 17.67%; no shop approach grade or runoff provision is recorded. 

**Retest:** join to the eastern shop owner to trace the earlier dated south-side frontages and openings rather than use later stoa lines; compare proposed road edges with surviving shop walls, threshold levels, local runoff and material evidence, and show conditional practical access both sides where supported. Leave eastward continuation and later porticoes out, keep exact section and frontages uncertain where evidence is absent. No build or walking claim accepted.

## Reproduction

```sh
node docs/coordination/evidence/road-plan-reader.mjs >/tmp/road-plan-reader.json
python3 docs/coordination/evidence/road-plan-reader-plot.py /tmp/road-plan-reader.json /tmp/north-east-road-plan-reader.png f049 f065 f076 f083
node --test --test-concurrency=1 test/survey-fortifications.test.mjs test/peiraic-street.test.mjs test/survey-corridors.test.mjs test/southern-roads.test.mjs test/historical-register.test.mjs
node tools/athens.mjs check
node tools/reconstruct.mjs check
git diff --check
```

Targeted tests passed. The probe is an offline static geometry run, not proof at walking height. No heavy bake or shared Chrome capture was run. All returned tasks require owner revision, new submission and independent re-review.
