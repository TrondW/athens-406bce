# Independent relief survey recheck — Hephaisteion label

**18 December 2026 UTC · datum-audit-reader · P0 relief · survey charter**

**Pass the revised evidence receipt, not the ancient terrain or a walking scene.** I did not author the relief or label changes, source reports, builders or tests. The [prior audit](RELIEF-AUDIT.md) and [prior independent review](RELIEF-REVIEW.md) remain dated records. [Survey-check's reopening](SURVEY-LABEL-RECHECK.md) identified a change in the registry fingerprint, not a changed plan fit. This review addresses the [16:14 UTC submission](RELIEF-RECHECK-20261218.md).

## Independent reproduction

I reran the current production offline monument and terrain builders and compared the file byte for byte against the newly submitted [JSON receipt](evidence/relief-audit-20261218T1614Z.json). SHA-256 on both files:
`84b38f621f49844a1d424724faa90e0cf84bf3ded8aa727c867fd669f96827a8`.
The original [JSON](evidence/relief-audit.json) remains intact. All thirteen fingerprints agree with the live inputs. Twelve agree with the old receipt; only `src/data/monuments_406bce.js` differs. Every other JSON field, including all model positions, heights, bearings, scene and tie offsets, control projections and plan residuals, agrees exactly.

The production builder's offline texture/GLTF placeholders are intentional. This proves measured group transforms and local sampled surface heights, not appearance, collision, complete mesh silhouette or ancient benchmark control.

The [independent arithmetic script](evidence/relief-label-independent-20261218.py) reads the original coordinate datasets and current receipt, computes WGS84 radii and geocentric tangent projection independently using Python arithmetic, then recomputes each tie offset and each control discrepancy. It also independently performs complex least squares on the fixed training and held-out plan marks. It checks every residual vector, not just reported RMS. The test deliberately challenges the input fingerprint, axis convention, bearing sign and a stale receipt. I did not independently redigitize plan raster marks: the comparison retains their recorded manually read coordinates and limitations.

| Check | Result |
|---|---:|
| Production groups independently replayed | 31/31 |
| Registry locality ties recomputed | 17/17 |
| Locked control projections recomputed | 34/34 |
| Inner tangent versus local linear discrepancy | max 0.029168 m |
| Wider controls tangent discrepancy | max 4.873824 m at Eetioneia |
| Shear fitted / held out RMS | 2.102646 / 5.527559 m |
| Gadbery fitted / held out RMS | 1.598816 / 5.145771 m |
| Western hills fitted / held out RMS | 13.424865 / 37.278204 m |
| Hephaisteion centre, bearing | −464.66, −455.53 m; 100.62° |
| Hephaisteion local tie offset | 1.124642 m |
| Hephaisteion centre change | 0 m |

![Offsets compared with existing drift limits and unchanged plan fits](visuals/relief-label-independent-20261218.png)

All 17 centre separations meet their existing drift guards; four exceed 20 m. The guards are stability checks and not geodetic survey accuracies. The Asklepieion precinct point is not the western hall corner. The greater residual on the western hills plan cannot certify a precisely sited building. Projection differences are computational and do not bound the accuracy of a modern surface or the ancient city.

Independent raw-versus-loaded sample comparison against the installed Float32 core and basin files found the same 28,175 altered core nodes among 1,050,625, ranging from −40.396118 m to +8.495338 m, with greatest drop at X −23.4375, Z 65.625. Basin changes: zero of 1,050,625. The unchanged [terrain source report](RELIEF-SOURCES.md) distinguishes acquisition date, licence, modern radar DSM, WGS84/EGM2008 and missing independent ancient vertical or LiDAR ties; the [intervention audit](RELIEF-EDITS.md) documents the loader and mesh steps. The earlier exact grid-conditioning replay remains a separate documented test rather than a new claim in this review.

## Check the change and its date

I reopened the [Miles and Lynch 2024, pp. 191–250 abstract](https://www.ascsa.edu.gr/publications/hesperia/article/93/2/191-250). It proposes an earlier construction sequence and places the image installation in 416/415 BCE. This supports the corrected distinction in the walking label instead of insisting upon a single superstructure completion date. Replayed the [controlled walker lookup](evidence/civic-period-lookup.mjs) from each flank. Both return the new fifth-century date with the image installation identified, at 8.572121 m from the landmark. The register returns the same period string. This verifies controlled targeting and label consistency only; there is no moving-camera capture in this review. The earlier 17 ToposText source page comparisons remain in [locality's report](RELIEF-TIES.md) and the prior independent review; its input fingerprint is unchanged. I did not recrawl the 17 pages for this label-only recheck.

## Commands and result

```sh
node tools/relief-audit.mjs --built > /tmp/datum-audit-reader-built.json
pipeline/.venv/bin/python docs/coordination/evidence/relief-label-independent-20261218.py /tmp/datum-audit-reader-built.json
node --test --test-concurrency=1 test/relief-audit.test.mjs test/terrain-provenance.test.mjs test/historical-register.test.mjs test/hephaisteion.test.mjs
node --test --test-concurrency=1 test/agora-drain-approaches.test.mjs
node docs/coordination/evidence/civic-period-lookup.mjs
node tools/athens.mjs check
node tools/reconstruct.mjs check
```

31 + 3 = **34 focused tests passed**, no failures or skips. Terrain asset fingerprints and grid metadata passed. The board validated all 638 tasks and 10 critic charters; the excavation check read 296 records and 579 stages. Scoped diff whitespace check passed. The diagnostic image was visually inspected at full size; it uses only current model and registered data. No source edits, browser capture, unrelated staging or release were performed.

**Keep open:** ancient shared vertical benchmark, source LiDAR, archaeological sections and phase controls, Asklepieion and South Road grade reconciliation, playable contact/route and light-receiver correspondence. The previous reconstruction limitations cannot be erased by a corrected date label. The separate traffic, construction, phase, rendering and scene gates remain. On another input change, repeat evidence fingerprint/replay and request a fresh independent decision.

R-0039 acknowledged; AGENTS, coordination workflow, survey charter and history principles read. This is independent critic evidence only.
