# Thresholds and local wall lighting

**18 December 2026 UTC · materials · R-0039 · Awaiting independent construction review.** Working tree based on `63e5d223b9a88793bef6533e6e7d8aeba3b118cd`, including the shared edits present during the run.

The [construction reader](MASONRY-REVIEW.md) found 30 street thresholds with overlapping tops at both detail levels. Each recessed door now has one bearing under both timber posts. The [section study](visuals/single-sill-0848.png) shows why retaining the existing step edge and inside bearing requires 0.50 m in this model. That dimension and the 5 mm rise above the floor are reconstruction decisions. The [evidence from Houses B and C](../DOMESTIC_MATERIALS.md) describes wall bases and changes of level. It does not establish this sill profile. The [opening schedule](../DOMESTIC_MATERIALS.md#thresholds-in-the-repeated-plans) keeps the gateway and side openings separate.

## Local visibility

Compare the [rebuilt field](visuals/masonry-contact-27a8488-20261218.png) with the [earlier field](visuals/masonry-contact-52dc4cc-20261218.png). Both plots use the same scale. The effect is small. The largest change on the street wall of template 0 was 11/255 across a chart with 122 changed samples. The raised rear wall on template 12 had 99 changed samples and a maximum change of 5/255. These counts cover each full chart. The plots show just the lower 48 rows and 81 columns centred on the opening. In [houseCharts](../../src/city/house-light.js) use the chart starting at vertex 66 and doorway centre X −2.12 m for template 0, then vertex 294 and X 1.80 m for template 12. Take 40 neighbours on each side of column `round((X - a[0]) / u[0] * (nx - 1))`.

The [local bake](../../pipeline/house-light.mjs) traced 24 rays per sample with a 2.4 m range for 2,277,452 wall samples on 366 charts. Comparing red-channel values within the chart bounds gives 4,008 changed samples across the 16 domestic templates. Civic templates 10 and 11 were unchanged. Including the four-pixel gutters, 8,680 of 4,194,304 pixels changed. The largest absolute difference was 25/255 on template 14. This concerns local obstruction only. Regional illumination and the separate Choragos facade have their own inputs.

| Input or output | SHA-256 |
| --- | --- |
| [Template source](../../src/city/athens_neighborhoods.js) before and after this bake | `1962cb9ca1021e77a8ba825035b03f0aa07c2fefec07e812f9303b95a5157de7` |
| Exported geometry and chart payload | `83422e4e2abf0fcbc394c05877998b92b5e4a3eae92b97bb4fb7a8e117936906` |
| Reviewed earlier field | `52dc4cc6e58651a76017111c3314054f9994cc4a124477455a072eaed1afe4d4` |
| [Rebuilt field](../../src/data/house-light.png) | `27a8488ff78b381cd05668d67b757cf611c92fb0ffda35882da5867227db41f3` |

## Reproduction and results

Run from the repository root with Node 25.1.0 and Blender 5.3.0. The first command replaces the shared texture and needs the local lighting slot. The four subsequent commands are the focused tests.

```sh
env OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 node pipeline/house-light.mjs
node --test --test-name-pattern='one continuous sill' test/house-socle.test.mjs
node --test --test-name-pattern='wall visibility charts|the villa bake' test/house-light.test.mjs
node --test --test-name-pattern='every entry flight|the player keeps footing|all streets and bends' test/house-margins.test.mjs
node --test --test-name-pattern='secondary service doors|every routed centreline' test/residential-paths.test.mjs
```

All eight tests passed in sequence. Probes check a single bearing across 48 openings at both detail levels and the timber seats where present. The chart and villa checks passed. The fixture contained 5,045 buildings, 9,165 entrance flights and 29 contour stairs. The tallest riser measured 0.214 m and the largest first step 0.211 m. No missing, buried, hanging or over-height step was reported. The static collision check swept 5,292 route centrelines in both directions at intervals up to 0.14 m with a capsule of radius 0.38 m and height 1.72 m. It excludes tree trunks and moving traffic.

**Still open.** The independent reader should repeat the sill probes and compare ordinary fronts with the separate Choragos light fields in grazing light, through detail changes and against a precision monument. Follow roof and court runoff to an outlet. Check repeated stone cuts, gravel seams and plaster and soil grids. Walk both ways from the street over the steps and through accessible thresholds in Chrome. Record architecture and inhabited trials separately, with trees and traffic included where appropriate. Neither the plots nor the collision sweep establish the appearance or footing in motion.
