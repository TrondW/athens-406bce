# Painted Stoa rear · independent construction review · 21 December 2026 UTC

rim-reader36 (/root/east), reviewing the director's [two plans](rear38.md) under agora-survey. No authorship in either plan or guard. [Earlier return](PLAN-READER-POIKILE-20261218.md) · [location limits](POIKILE-LOCATE-REVIEW.md). The source dossier and its failed-guard sample describe the submission before installation. This independent check updates that result for 4a35d31a. The failed wider guard remains rejected.

## Early supply · accept plan

I compared [Shear pp.48–49, fig.4 and pl.14](https://www.ascsa.edu.gr/uploads/media/hesperia/147938.pdf#page=49) and [2009 BH North text p.3 and fig.11](https://www.agathe.gr/file?field=PDF&id=Agora%3AReport%3A2009+Excavations&path=%2FAgora%2FPDFs%2FReports%2F2009+Excavations.pdf#page=9). Retain the buried larger line, installed in the second quarter of the fifth century, separate from the fourth-century upper branch and any surface drainage. Later tracing toward and through Dipylon provides western context. It does not fix a commissioned destination or a continuous registered route here.

The larger terracotta line has thick collars, bands and oval inspection access at the upstream end. Keep the twenty 0.65 m modules, nominal 0.25 m body and 0.50 m fall. The inferred 50 mm overlap yields a nominal 12.05 m run. The 0.19 m model bore at the restricted end, 0.284 m collar, cap dimensions and three crossing slab positions remain interpretations. The lathe is continuous beneath the closures. The ashlar-poros mesh is a proxy for the protective stonework. Preserve the hard limestone cover in the construction brief.

[Western bend](visuals/rim-poik38-water.png). Shear gives a due west crossing. The centerline tangent approaches west while the last modeled module averages 0.685° north of west. The straight alignment is 5° north of west. The final 1.4 m are level in the model axis definition. Read the submission's drawn line as an overall gradient. The 0.50 m relative lowering survives separately from the uncertain crown datum and assumed burial. With 0.317 m minimum terrain cover, even lifting to exposure leaves the nominal west crown about 0.400 m below the lower modeled course. No verified euthynteria tie, working service hole, flow, street crossing or brook connection follows.

## Rubble · accept revised plan with installed reservation

[Shear pp.43,48 and fig.4](https://www.ascsa.edu.gr/uploads/media/hesperia/147938.pdf#page=48) supports two separate fragments, one aligned beneath later construction and the other perpendicular farther north. The shifted turn, joint and whole upper work remain conjectural. No room, count, doorway or later shop partition follows. Against the nominal rear plane the nearest generated fieldstone vertex leaves 1.45519 m, mudbrick 1.466 m and timber 1.47 m. These are distances to the reference plane. The installed fieldstone exceeds the 1.35 m source limit by about 105 mm. Keep the proposed 1.575 m maximum axis setback for a trial 0.45 m wall, pending actual footing and access proof. No as-built width approval.

[Reservation check](visuals/rim-poik38-guard.png). My [independent local rectangle test](evidence/rim-poik38-guard.mjs) projects the three intended envelopes in stoa coordinates. Across 44,950 queries including rotated plots, the [previous source](evidence/rim-poik38-before.json) missed all 15,841 intersections. The [narrow trial](evidence/rim-poik38-trial.json) and installed source both preserved every one and excluded all 29,109 negatives. All 226 centre stations passed separately at both half extents. This protects future parcels at the alley and existing model wall footprints. It does not establish a historical room boundary or protect the full western street.

## Reproduction

[Axis and wall probe](evidence/rim-poik38.mjs) · [before](evidence/rim-poik38.json) · [installed](evidence/rim-poik38-after.json) · [installed world replay](evidence/rim-poik38-replay.json). The replay matches the older rear38.json except the 46 reservation samples, which now all pass. All 11 deterministic downstream arrays matched the reference in both the isolated and installed runs. All 45 baseline tests passed before and during the trial. All 48 tests including the three new regressions passed after installation. No new Chrome or occupied route verdict. Keep live movement, gutter outlet and Eridanos checks separate.

```sh
e=docs/coordination/evidence
node "$e/rim-poik38-guard.mjs" | cmp - "$e/rim-poik38-trial.json"
node "$e/rim-poik38.mjs" | cmp - "$e/rim-poik38-after.json"
node "$e/rear38.mjs" | cmp - "$e/rim-poik38-replay.json"
node "$e/rear38-identity.mjs" | cmp - "$e/rear38-live.json"
node --test --test-concurrency=1 test/{poikile-reservation,agora-stoa,agora-quarters,attic-hydrology,historical-register,residential-paths}.test.mjs
```
