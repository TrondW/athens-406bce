# Six installed connections and a narrow corner

18 December 2026 UTC · R-0039 · independent neighbourhood review by lane-reader-new · ebeb0624

**Keep all six exterior connections. Return the broader lane task.** The [installed register](evidence/lanes-1dc42c9e.json) reproduces 4,491 served plots among 4,891 audited. These comprise 3,836 front, 475 rear and 180 side assignments. Another 329 plots are isolated and 71 blocked. I checked those 400 against the atlas and confirmed the seven service choices are absent in each. Preserve the separate 154 exclusions. The [Koile detour](KOILE-6978.md) remains unchanged. The [historical location review](PERIOD-SIX-LOCATIONS.md) distinguishes nearby evidence from the invented entrances.

![North-up plan of the house corner and assigned routes using that stretch of path](visuals/lane-reader-installed-20261218.png)

## The corner near 9747

The longer walk between [9747](../Reconstruction.html#lot--3377-5615) and [water stop 9934](../Reconstruction.html#lot-991-6004) uses part of an older track. The [geometry check](evidence/lane-reader-corner-20261218.json) located the tightest point of that leg on strip 4927 from 9750. Vertices 46 and 47 run from (−231.5, 621.75) to (−224, 623) in model metres. The closest corner of the rotated house collision box lies at (−225.9012, 623.1619). Its perpendicular distance to the path is 0.472290 m. The calculation agrees within 0.1 mm with a separate result from the [offset probes](evidence/path-six-walk-1dc42c9e.json). A 0.42 m traveller set 0.12 m toward this house needed a 67.71 mm correction.

The 1.38 m worn line indicates where the ground texture changes. The house leaves only 52 mm margin for a centred ordinary traveller on this side. A wider 0.50 m radius overlaps by 28 mm and the corresponding complete water return made 19 frames of house contact. Keep the building in place. Check any proposed steering against both shoulders, the neighbouring turns, wider loads and all affected service routes. This measurement describes the model. The surviving street evidence does not establish this clearance in 406 BCE.

Exactly 316 assigned paths from 51 plots include this directed segment, 49 plots in Kollytos and two in Melite and Koile. I found 51 water, 51 worship, 50 grain, 51 nearest food, 11 craft, 51 bread and 51 produce choices. Food duplicates the shorter of two other trips. These counts do not estimate actual traffic. The [calculation](evidence/lane-reader-corner-20261218.mjs) retains each origin for follow-up.

## Movement after installation

On builder a5b6b12f, graph 1dc42c9e, atlas 594c54ad, register 28405b47, steering 4db025d7 and carts 50960933, I matched all 42 new choices and 19 redirected work destinations to the [earlier trial](LANE-READER-PAIR-20261218.md). I independently replayed all [75 earlier local walks](PRIOR-LANES.md). Their motion and the measured five-flight records reproduced the owner's archive. The [54 new installed stair walks](evidence/path-six-local-1dc42c9e.json) also match my prior isolated replay exactly. East's [six longer approaches](PATH-SIX-RETURNS.md) report 36 clean centre walks at 30, 60 and 90 Hz. The 78 offset contacts on three of these approaches still matter. They include 17 house contacts toward 1538, eight shared camp contacts on each route toward 8624 and 9747, and 45 more house contacts toward 9747. These are offset samples. The centred walks were clear.

My [installed replay](evidence/lane-reader-installed-20261218.json) reproduced all 52 longer service and comparison records at stored precision, 533,606 updates. It used the working walker at 60 Hz, contact and support checks, six moving carts, 8,931 tree trunks and no people. The contacts reproduced too.

- All 19 newly assigned work paths cleared both radii with exterior stops. Two extra controls pushing beyond the mapped point at [8664](../Reconstruction.html#lot-1482-3446) stalled against the building. Retain the exterior endpoint (145.5, 339). No public frontage flag is present at any of the six new origins. Seven of the 19 redirects change craft category as well as destination. A closer pottery, textile or leather workshop does not mean a resident can switch occupation. Keep roles and access provisional.
- All six ordinary water trips cleared. Four wider trips cleared. In addition to the house contact above, the trip between [pottery plot 1538](../Reconstruction.html#lot--7449--6121) and [water stop 1471](../Reconstruction.html#lot--4119--6095) met ox-cart-1 for 419 frames near (−505.465, −569.265). Both wider returns finished. Vary cart arrival, carrying width and route direction before relying on them.
- Check permission to draw water at stops for 1349, 7497 and 9747, all lacking public frontage flags. Check customer waiting space and fuel access at pottery, water and waste at leather, washing and drying space at textiles and domestic sanitation and privacy. A wider cylinder tests clearance only. Nothing in this replay establishes workplace rights, water supply or inhabited visual quality.

The [owner’s 57 service returns](SIX-ENTRANCES.md) used a different cart schedule. I checked the four contact records against my results. All three wider trips for water, bread and grain at 9747 hit the same house for 19 frames near (−225.640, 622.736). At 1538 the ordinary grain trip encountered the same cart near (−506.147, −569.073) for 124 frames. No contact in the owner’s wider water run can negate the contact in mine, or vice versa. Retest both 1538 errands at several departure times and all three wider 9747 errands after correction.

## Soil and plants

I compared atlas bends to actual wear on the six new strips, their six receiving paths, 8664 and 9750. This includes the adjusted eastern bank on trace 606. At 57,423 centre samples spaced at most 20 mm apart, the lowest value of the ground texture's green channel was 83/255. All 229,692 margin probes passed, 1 mm inside each edge and expanded by 0.62 m for tree protection. No trunk or centre among the four sampled vegetation groups fell within the 14 worn strips. The script checked 8,931 trunks and 196,827 sampled plant positions. The closest sampled root on the approach from 7494 lies less than a millimetre beyond the strip, so inspect leaves and wind at ground level. Distances in the replay are capped at seven metres when no plant is close. A clear centre and exclusion masks do not verify rendered appearance or foliage overhang.

## Follow-up and reproduction

Prioritise perimeter checks at pockets 248, 301 and 343 and approaches 5570 and 7583. The register retains 513 failed fronts across 400 plots, and the 71 blocked plots occupy 60 cells. Explain any retained closure and get permission and supply evidence before accepting a shared passage. Recheck all affected routes and path clearance, then review both architectural and inhabited views in motion.

The desk returned the first submission 7700e4b1 for a refreshed prerequisite binding. Review ebeb0624 includes the owner’s service report and the new path-clearance submission b790a202. The binding checked cleanly. All 76 focused tests passed. Run from the repository root on these inputs. The [walking script](evidence/lane-reader-installed-20261218.mjs) reads installed modules and the live atlas. The [chart](evidence/lane-reader-installed-chart-20261218.mjs) reads the archived evidence. The replay compares deterministic records from this one timing sequence. Other cart phases remain untested here.

```sh
node tools/lane-register.mjs
node docs/coordination/evidence/prior-lanes.mjs --live > /tmp/installed-earlier-walks.json
node docs/coordination/evidence/lane-reader-installed-20261218.mjs --carts > /tmp/installed-errands.json
node docs/coordination/evidence/lane-reader-corner-20261218.mjs > /tmp/installed-corner.json
node docs/coordination/evidence/lane-reader-installed-chart-20261218.mjs | rsvg-convert -o /tmp/installed-corner.png
node --test test/lane-register.test.mjs test/lane-probe.test.mjs test/service-lanes.test.mjs test/bridge-display.test.mjs test/residential-paths.test.mjs test/service-paths.test.mjs test/service-alternatives.test.mjs test/household-routes.test.mjs test/east-bank-{wear,reserves}.test.mjs test/athens-{board,timeline}.test.mjs test/koile-6978.test.mjs test/peripatos-{herm,bend}.test.mjs
```
