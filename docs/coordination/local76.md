# Round 19 landing audit

21 December 2026 · Athena · local76 · land-local-work · No production edits

![Two independent grade tests](visuals/local76.png)

The heightfield is already tracked at afc50f0, including a fresh PAR2 file. The worktree heightfield matches HEAD at SHA-256 4b146734fc28. The five-failure description on the desk predates that commit. The four-file current run passed 46 of 48. A separate offering-table test also fails at summit-dedications.test.mjs line 92.

## What needs an owner

The [per-file register](evidence/local76-files.json) names a steward, purpose, evidence basis, status and SHA-256 for 42 modified and 35 untracked files. The stage list names the 20 changed native archaeology records individually. Regenerate to stdout with [local76-inventory.py](evidence/local76-inventory.py) from the checkout root. These are historical steward assignments for this snapshot. A matching task does not prove who wrote a line. The [independent check](localreader76.md) verified the hashes and identified two mixed changes.

- Auditor should confirm the author of the distant-column test. Its 11,968-triangle reduction matches 34 plain Hephaisteion capitals, each 352 triangles cheaper. This also matters to the [lighting comparison](lightcritic76.md).
- Separate Round 20 statue loading from the auditor's historical planter gate. The [Round 20 review](HELIUM-FIXLOOP-CRITIC-20261218.md) accepts the loader, returns the hero visual and does not name the merge author. Preserve the auditor reservation.
- Separate fire and vine changes in gl-finish.js by hunk. Only the three previously owned, single-purpose August worker and test files were offered to Git. Creation of .git/index.lock was denied. Nothing staged or committed. The previous [botany work](botanical75.md) and [field findings](botanical75-reader-field.md) carry forward to vegetation after slice-ground. D12 keeps the other merged and paused IDs closed to new work.

## Graded court

The rendered core samples every 4.6875 m. The loaded field samples every 2.34375 m. At (34, 40.5) the loaded height is 154.903 m, while the visible triangle is at 154.545 m. The south slabs follow the former. Of [1,998 samples](evidence/local76-south.json), 297 on 36 slabs exceed the 75 mm limit. The high point is 352 mm. The pedestrian and wheel tests at centres miss that discrepancy. [88 of 462 drainage sections](evidence/local76-drain.json) fail, with a low point 331 mm below the rock.

All trials ran in memory without altering game files or tests. Use the repository root. The checksums in the drain outputs describe the installed file on disk. Reproduce the variants with the indicated loaders.

- [Installed south](evidence/local76-south.mjs) and [drain](evidence/gutter67.mjs) run directly with Node. [Gutter74](evidence/gutter74.mjs) alone [passes all sections](evidence/local76-trial.json). With ATHENS_GUTTER_TEST=1 preload it via Node --import and run [judge69](evidence/judge69.mjs). All [150 joint centres](evidence/local76-joints.json) hit bedding. The shortened underside still needs edge views.
- Moving the [plateau edge](evidence/local76-grade.mjs) inward from 32 to 29.5 m [moves 20 failures](evidence/local76-grade.json) to the temple side. Reject this change.
- Keeping the edge and [ending the south transition at 37.5 m](evidence/local76-blend.mjs) [clears the south samples](evidence/local76-blend.json) with only 0.75 mm minimum margin. Preloading it with gutter74 [clears the drainage samples](evidence/local76-combined.json). The [combined tests](evidence/local76-trial-tests.txt) fail at offering table 5 with 228.3 mm exposed against 220 mm maximum. Do not round this into a pass.

Keep PAR2 and the installed grade together until the owner can verify fixture contacts, both walking modes, the resulting light bake and the independent section review. No alteration to test tolerances or collision dimensions is justified.

## Follow-up at a1c8ea0

The [updated inventory](evidence/local76-current.json) adds two auditor sky files to the 77 rows, gl-sky.js (563aae1e2c26) and webgpu_sky.js (d239bc9d0692). The newer lighting work changes irradiance.test.mjs 5ea5b1774223 → c4dfbec3165b, bake-agora-light.mjs 275c8d1ed66a → 8850771b0d59, agora-bounce.bin da03ffca5b0f → e2ac047a482c and agora-bounce.json 51f1a0ee2fb7 → d3ebc933c6db. Review the submitted set independently when frozen. Round 20's Hestia work belongs to the auditor per D13.

A [second shortening trial](evidence/local76-edge.mjs) ends the southern transition on the 35.15625 m fine grid row. It causes [14 failed paving samples](evidence/local76-edge.json) and [two failed tests](evidence/local76-edge-tests.txt), including a 256 mm table reveal. Keep it out. The 73-check suite used summit-votives, summit-contact, summit-court, south-forecourt, parthenon, summit-dedications, terrain-provenance, relief-audit and monument-geometry, with ATHENS_GUTTER_TEST=1 and both loaders. Table 5 is at (−32.6, 37.2). The auditor owns both the table and its collision proxy. Reconcile these with the rendered terrain without relaxing either test.

### Terrain controls

The [built replay](evidence/local76-audit.json) from `node tools/relief-audit.mjs --built` checks all 31 monument origins. Thirty are within 1 mm of the registered horizontal positions. The previously documented Asclepieion displacement is 15.802 m. All 17 [locality ties](RELIEF-TIES.md) meet their drift limits, yet Asclepieion remains 40.755 m from its gazetteer point. Neither figure gives survey accuracy. Independent plan checks on Shear and Gadbery give 5.53 and 5.15 m held-out RMS respectively, and the western plan gives 37.28 m. The Parthenon origin is at 152.35 m, 1.55 m above model ground at the centre.

The [source audit](RELIEF-SOURCES.md), [edit catalogue](RELIEF-EDITS.md) and [terrain evidence](../TERRAIN_EVIDENCE.md) govern interpretation. Copernicus GLO-30 is an edited modern surface, principally 2011–15, WGS84-G1150 geographic, EGM2008 heights in metres, one arcsecond sampling. Retain the modified WorldDEM attribution and Copernicus DEM licence. OSM plan geometry carries separate ODbL attribution. The basin and centre resample to 29.296875 m and 2.34375 m. Summit cuts, river carving, wall and house pads, cliff displacement, paving, podiums and the PAR2 bake are model operations. No new phase-matched ancient levels or controlled LiDAR have been supplied. Ancient vertical residuals remain unknown. A useful replacement needs registered survey control, licence, epoch, fill mask, vertical transformation and independent checks at the gates, water, monument corners and the unresolved South Road grade.

### Handing off the completed planting pass

[local76-botany.patch](evidence/local76-botany.patch) isolates the five previously edited files, including only the hanging-leaf changes from the mixed material classifier. The forward check against the index and the reverse check against the checkout pass. The patch is already present in the working files. Do not apply it again here. A disposable export of afc50f0 with the patch alone, repository dependencies and local assets passed [89 tests](evidence/local76-botany-tests.txt) across the street, garden, meadow, tree, ground, ivy, olive and finish suites. The disposable export was removed. The patch contains no new planting work.

The [route record](walk76.md) identifies the dense canopy near (−184.7, −334.9) for the auditor's slice-ground comparison. Carry the existing [six-district coverage check](evidence/botanical75-check.mjs), [field review](botanical75-reader-field.md) and [asset limits](BOTANICAL-LIBRARY.md) forward only after that dependency clears. The [summit vessel research](sources76.md) provides no support for reinstating decorative planted pots in the default city.

## Ownership handoff

The [22:08 UTC snapshot](evidence/local76-final.json) records 81 paths including two further untracked files, pipeline/build_people.py and pipeline/people-study.html. These form a conversion and playback study. No authorship was established for them in the task journal. Confirm ownership with the auditor and verify licence, source attribution and period treatment before inclusion. No people assets were downloaded or modified by this audit. In the material classifier the botany patch excludes all fire changes. Its SHA-256 is b4bb703817c73bd43eee402c1e2a0dea0fd50b3ee9b49bf36841647c7221359f.
