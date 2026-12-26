# Water and port route diagnostics · 21 December 2026 UTC

Water38 under Flora on Athena, for an independent [survey](CRITICS.md#survey) challenge. This is route evidence against the [prior return](WATER-RETEST.md). It does not certify scene quality, geometry between separate spawns or the performance budget.

## Field method

Dedicated Google Chrome tab, Apple M4 Max via ANGLE Metal, 1692 × 1225 output, 15:15 and clear sky. [Original recorder](evidence/water36.mjs), [routes](evidence/water36-routes.mjs), [reducer](evidence/water38-summary.mjs). From the repository root use a fresh archive per run and open the first local URL. The live archive on Athena is `out/water38-live`. Each leg contains every sampled moving frame, ground flag, position, collision, scale and visibility. A mark records the first arrival and the location after nine settling frames. The turn captures are original game JPEGs. Captures and simultaneous work load the host, so these are diagnostic frame times.

```sh
node docs/coordination/evidence/water36.mjs --serve --short --missing --out=out/water38-repeat
node docs/coordination/evidence/water38-summary.mjs out/water38-repeat
```

All three sequential loads in one tab used the same pre-fix river module 291599ad54be and field-stubble bbd251d004be before the repair was installed. The original driver omits these two files from its digest. The updated retest includes both. HEAD 872c9b7 and working changes. Each report contains the initial source hashes, user agent, query, ordered trunk digest and geometry controls. The two city passes used 5,045 houses and 8,931 tree trunks with identical order, with zero and 2,493 citizens respectively. The empty study had 9,025 trunks and zero houses. The city passes enable the optional Phaleron path. The study ends at its own trace before separately visiting the beach.

## Observed routes

* **Eleonas.** At the approach and gravel crossing, the modeled field tread ends before the crossing. The two bare strip segments made the same triangular opening even in the study without streaming stubble. [First diagnosis](water38-baseline.md) and [stubble diagnosis](water38-treads.md). These are synthetic dry-bed and walking tests. [Eleonas](../HYDROLOGY.md) locates the excavation. The bridge form and phase in 406 remain uncertain.
* **Sacred Gate.** The road and channel are laterally separate. In the populated city the approach put pedestrians on the road and across the sill. No blocked target there. The empty study's separate wet track exposed reflected sky and a regular, pale sloping bank beside the shifted gate. That track is a diagnostic, never proof of a ford. The two city wet legs per population were omitted in reliance on [the earlier matched gate record and its limits](west36.md). Those observations predate this run.
* **Covered reach.** Turning from the south offsets shows tall masonry directly across both sightlines. The tested approaches do not expose the channel interior. The alternate survey clips the water ends at a straight edge against the bare terrain, because [surveyStreams](../../src/city/survey-fortifications.js) uses [openChannel](../../src/world/eridanos-bed.js) without the city buildings. No inference about the actual covering in 406 follows from this presentation. Test on the other bank too.
* **Agrai.** Both approaches showed a narrow gravel margin between grass and rippling shallows with scattered rounded boulders. On the north approach a bridge end breaks the right-hand bank. These are views toward the crossing from offsets, not a surveyed stage or demonstration of a public crossing.
* **Piraeus.** The Asty and Middle gate passes each had a visible hard transition at the edge of the tread, with peak per-frame changes in foot elevation above 5 cm. Both separate quay views looked past cargo, a mast and bollards into the water. The port model db24f5b39726 matches [the Helium Round 7 correction and Round 10 seaward check](HELIUM-FIXLOOP-CRITIC-20261218.md). At Zea the return looks along parallel shed columns directly beside the shallows. Short mode tests gate and quay separately. The [full dry controller legs](water36.md) do not establish uninterrupted rendered travel.
* **Phaleron.** At the landing, the water was visible past the raised working floor on the left, with bare beach on the right and boats offshore. Stubble penetrated the clay floor in the city. Keep the separate study route endpoint distinct from the optional city approach.

## Baseline movement

[Leg summaries and digests](evidence/water38-live.jsonl) include 82 finished legs and 26,537 movement frames. All 192 marks registered GPU zero. No recorded hidden or airborne frames, controller hits, blocked targets, page warnings, HTTP failures or renderer errors. Frame scale varied from two thirds to one. The largest return gap after key release was 0.369 m at the east cover in the populated run. The target threshold is measured before the subsequent nine frames. [Survey east cutoff](visuals/water38-study.jpg) shows the blunt water edge under an absent building.

| Mode | Legs | Frames | Median ms | p95 ms | Peak ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Empty city | 26 | 8,073 | 16.8 | 66.7 | 349.7 |
| Inhabited city | 26 | 7,286 | 16.7 | 100 | 766.6 |
| Empty survey | 30 | 11,178 | 16.7 | 34.8 | 233.4 |

The worst inhabited frame was on the east covered return near (−325.61, −534.45), followed by 750 ms on the west return near (−417.87, −545.98). Camera and CPU competition make this unsuitable as a performance baseline. The holds are visible enough to warrant a separate uncaptured retest.

## Repair and trial

[Before](visuals/water38-before.jpg) and [after](visuals/water38-after.jpg) in Chrome at actual size. The [outer river builder](../../src/world/attic-rivers.js) 10516077958c now bisects the turn at a shared control of the same river. One section uses the mean of the two modeled widths and identical sampled heights and tint on both sides. No water, terrain incision, flora collision, map alignment or bridge assumptions changed. [Both seam regressions](../../test/eleonas-gravel.test.mjs) compare the entire section and face winding on the real basin and a level sampler. The original 38 checks and the two additional regressions passed. The empty return post-release locations are 39 mm apart. The exposed green triangle on the left is gone. The bed still looks too uniform.

The matched city image includes an isolated [stubble patch](evidence/water38-stubble.patch), SHA-256 of the trial module 1e52db1802c35d1aa7ea1d071e3ccf3d0c7274cfb7ab3e23f7ad847802e53eea. No shared planting edit in this trial. The [trial launcher](evidence/water38-trial.mjs) serves the patched field module for this single browser run and adds its digest to the URL. Open the first URL from `node docs/coordination/evidence/water38-trial.mjs --serve --short --out=out/water38-test`. The [retest](evidence/water38-opposite.mjs) retains the Eleonas and Phaleron routes and switches the two covered probes to the opposite bank. The candidate excludes all 230 platform and 244 road roots found by the [probe](evidence/water38-plants.mjs). 6,801 and 14,959 samples remain outside the footprints respectively. 21 field, ground and basin tests passed with the candidate. The distant tufts on the tread remain visible in the retest and require a separate check of other placement sources.
