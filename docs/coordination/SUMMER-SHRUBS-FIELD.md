# Summer shrubs on foot

19 December 2026 UTC · R-0039 · summer-shrubs · 63e5d22 with concurrent edits. Olea built the Vitex, field study and integration. Olea-caper built the caper. Olea-herb-lens audited the geometry, materials, scale and filtered textures. The independent botany critic is olea-herb-critic. See the [baseline](SUMMER-SHRUBS.md), [caper study](CAPER-FORM-406.md) and [active board](Board.html#summer-shrubs).

## What belongs here

The [flora register](../URBAN_FLORA.md) and [botanical library](BOTANICAL-LIBRARY.md) separate summer habitat from a precise ancient plant map. [Plato, Phaedrus 229a–230c](https://classics.mit.edu/Plato/phaedrus.html) associates the chaste tree with the Ilissos in a later literary scene. The [Hellenic Botanical Society](https://www.hbs.gr/en/pom/2018-09-vitex-agnus-castus-l) provides a modern Greek seasonal-stream comparison. The [Oregon State account](https://landscapeplants.oregonstate.edu/plants/vitex-agnus-castus) informs the opposite compound foliage, long narrow leaflets and short erect clusters of lilac flowers. These are low shrubs and young shoots. The height range and the four flowering leaders are design choices.

The dry caper uses the regional inference and modern Athenian flowering comparison cited in the caper study. The game approximates daily flower loss in four stages. All plants use the existing ground, water, weather, wind, distance filter, sunlight and placement. No new species, dated planting claim or change to the Agrai crossing follows from either reconstruction.

## Three live comparisons

1. [Earlier](visuals/olea-herb-20261219-early-bank.jpg) and [first pass](visuals/olea-herb-20261219-first-bank.jpg). The old broad spike floated above a thin stalk, leaflets folded sharply and caper buds had open sockets. The first rebuild joined the axes, used real ring edges under the flower sprays and seated each bud. The caper author then split the shading at the tips to maintain surface normals on stretched instances. The final caper has 1,133 vertices, 93 more than the first version recorded in the caper study, with the same triangle counts.
2. The first Vitex still had long bare gaps, uniformly aligned whorls and hard folds. Four shorter side shoots, 50 fans in opposite pairs and 250 tapered leaflets now fill in the crown. Each central leaflet bends along its midrib. The four lateral leaflets each use a single angled face with a curved silhouette. The flower sprays rotate between tiers. Small corollas on each spray share an original procedural 256 × 256 map with the leaf margins, veins and ribs. Their lobes and pollen are painted detail.
3. Thin leaf stalks vanished edge-on over bright water. Two faces now meet along the length of each stalk. The final pass also broadened the flower sprays and changed the padding around the veins and white wood swatch to limit distant edge loss. Very thin flower sprays can still flatten when viewed directly along a face. Tiny isolated alpha samples were seen at two fractional mip levels away from the sockets. The microscopic flower detail is a visual approximation.

## Geometry in the planted city

| Layer | Instances | Height range in metres | Minimum cover of buried vertices | Matrix SHA-256 prefix |
| --- | ---: | ---: | ---: | --- |
| Hand-fitted shore, three forms | 8 + 8 + 12 | 0.46–2.20 | 27.4 mm | 264810ee8614, f2040b603c85, 419a80a6aaa2 |
| Other Ilissos reaches | 105 | 0.99–2.21 | 45.5 mm | 24d14714f343 |
| Caper | 460 | 0.33–0.51 | 52.3 mm | e67946a43b0f |

Olea-herb-lens compared the Float32 instance matrices before camera filtering. All five arrays retained their original fingerprints. Locally transformed mesh vertices were checked against terrain and the stream polyline. All 14,448 below-origin samples remained buried. Vitex geometry cleared the nominal water edge by at least 1.66 m. Applying the inverse-transpose of each planted transform to both shading and face normals gave positive dot products at all 1,709,856 triangle corners at full bloom. Coincident sockets follow the same position-based sway. Both leaf and spray bases retained alpha over the 0.38 cutoff through the sampled mip chain.

Each Vitex uses 844 triangles. The hand-fitted bank uses 119,660 across all layers against its 120,000 limit, up from 119,164. Meadow Vitex dropped from 912. Capers dropped from 824 to 755 by day and rose from 964 to 995 at full bloom. The two models use their existing instanced draws. Only Vitex receives the cutout material, retaining ground-flora shading. No shared shader or lighting change is required.

## Field evidence

Open the [four comparisons](../visual-review/SummerShrubs.html) for a draggable divider and links to the planted specimens. The first three pairs use exactly the same walking eye position, solar hour, view angle and resolution on both revisions. The fourth compares times of day on the final model. The raw [measurements](visuals/olea-herb-20261219-timings.json) give poses, cut costs, intervals, sampled movement paths, first-load times, image and trace SHA-256s. The full PNGs and walk traces remain local under `out/olea-herbs-406/<round>/`. Use the unchanged city views for comparison. The optional suppressed-draw controls are diagnostic only.

The [field study](../../tools/summer-shrubs.html?round=shrub-retest&warm&only=bank,spikes,river,day,dawn,slope,closed,opening,patch,bankwide,evening) uses Chrome WebGL 2 at 1440 × 810 and pixel ratio 1. The city renders in a frame with ordinary sunlight, ground and streaming. Each view starts on foot. The study reads the rendered image, sends the actual walking controller sideways and back, then records frame intervals. The warm option repeats the pose, measures stillness for at least 2.25 seconds and repeats the walk for at least 2.35 seconds. The [inhabited series](../../tools/summer-shrubs.html?round=shrub-life-retest&living&only=bank,river,slope,shade,crossing,lane,opening) enables people and animals separately from the city-only runs. Sound was off.

- **herb-a** is the original six views. Its first timer omitted the final interval past 3.5 seconds. Two visits had just five recorded intervals. Retain those numbers as evidence of startup trouble, unsuitable for a speed comparison. From **herb-b** onward each sample includes the last interval and at least 20 intervals.
- **herb-b** covers the first rebuild. **herb-c** adds side shoots and a second caper patch. The original dry-edge pair is partly hidden by foreground scrub. The more open slope shows buds at 15:00 and four flowers at 06:36 and 18:45. A narrow white patch on the ground beyond the rightmost plant was present in the baseline. No terrain was edited.
- **herb-d** covers the final geometry. In the [wide view](visuals/olea-herb-20261219-d-bankwide.jpg) the stems stand above the scrub. In the [detail](visuals/olea-herb-20261219-d-bank.jpg), the new stalks remain visible across the water at the upper left. No broad canopy flicker was apparent in the sampled walk. The [open caper](visuals/olea-herb-20261219-d-patch.jpg) shows the axillary buds among the flowers.
- **herb-life** includes the near-lane specimen, shade beside the house and the Agrai bridge approach. The crossing steps stayed clear and the caper foliage left room for the controller. All recorded positions were grounded. There were no recorded HTTP failures or application errors in the sampled logs. Chrome control timed out under heavy host load. The original tab and traces were recovered. This does not exclude warnings during the interruption. These short legs do not certify an entire route, district, historical layout or conversation.

### Pacing remains open

The [city thresholds](../CITY_PLAN.md) require 30 fps in each measured view and a peak no higher than 100 ms. The final city load took 18.0 seconds. Each timing cell below gives fps, p95 in milliseconds and worst frame in milliseconds, rounded for reading. See the trace for unrounded decisions.

| City only, herb-d | First walk | Still repeat | Longer return |
| --- | --- | --- | --- |
| Bank 15:00 | 25.0 / 83.4 / 116.7 | 50.2 / 34.7 / 66.6 | 19.3 / 66.8 / 83.4 |
| Spikes 09:00 | 22.1 / 100.0 / 116.8 | 39.4 / 66.6 / 100.4 | 15.9 / 83.6 / 84.2 |
| Meadow river 16:00 | 13.9 / 150.0 / 199.5 | 21.2 / 116.7 / 134.0 | 7.9 / 166.8 / 183.3 |
| Slope 18:45 | 40.0 / 50.0 / 68.0 | 59.5 / 18.3 / 33.4 | 37.0 / 50.0 / 51.1 |
| Slope 06:36 | 40.9 / 34.9 / 66.7 | 60.0 / 18.4 / 18.6 | 36.6 / 50.0 / 50.6 |
| Slope 15:00 | 37.1 / 50.0 / 133.3 | 60.0 / 18.4 / 18.7 | 37.6 / 50.0 / 67.1 |

The inhabited startup took 31.2 seconds with 2,497 citizens registered. The evening slope leg stalled for 14,384.1 ms and moved only 0.28 m in 51.48 seconds. That leg fails as movement evidence. The dawn return moved 1.70 m and reached 27.7 fps. The near-lane walk moved 1.69 m at 45.7 fps with a 50.9 ms peak.

In [herb-cost](../../tools/summer-shrubs.html?round=shrub-cost-retest&compare&only=bank,river,slope) the first and fourth extra legs render normally. Only the middle two exclude the five shrub batches from camera layers. The two meadow river controls reached 9.74 and 12.80 fps, compared to 6.49 and 16.00 fps with shrubs drawn. Slope controls reached 33.88 and 27.35, compared to 27.16 and 34.69 with shrubs drawn. This test coincided with host load above 175 and a 23,566 ms stall on the initial river camera. The moving river scene still misses budget with these draws absent. The exact cost of the plants is unresolved. Render and water owners should repeat on a quiet host before diagnosing a cause. All comparison images were taken with the shrubs visible.

## Reproduction and boundaries

The diagnostic uses purpose-specific poses, separate from the numbered camera survey. No established camera, registered scene pass, terrain, bake, sun controller, olive mesh or path was changed. Source prefixes for the final shrubs are `152f06911dfa` (vitex.js), `ca9e0b865ab5` (ilissos-shore.js), `3d9a86c451cd` (summer-meadow.js) and `44d6591568a4` (field-flowers.js). The later option for measuring draw cost is in summer-shrubs.js `e9f9ce14b91d`. The six primary views retained the original poses and hours. The board fingerprints the submitted sources and tests.

### Checks before submission

Olea-herb-critic independently walked ten stops over 16.48 m with no reported loss of ground or failed resource. The independent 18:45 inhabited slope repeat reached 25.02 fps with a 116.6 ms peak on the first walk, 46.66 fps with a 66.7 ms peak standing and 23.66 fps with an 83.4 ms peak on the return. The extreme stall was absent from the repeat. Movement still missed the frame target. These are observations, with the independent decision recorded separately on the board.

```sh
node --test --test-concurrency=2 test/{tree-coverage,ilissos-shore,summer-meadow,gl-finish,caper-form,vitex-form,street-flora,athens-board,athens-timeline}.test.mjs
node tools/reconstruct.mjs check
node tools/city-history.mjs
node tools/city-gate.mjs
node tools/athens.mjs check
```

All 70 targeted tests passed. The reconstruction register checked successfully. City history retained an open flag and the wider city gate still stops at the Parthenon. The board check passed during development and intermittently requested rechecks of unrelated scene submissions, including scene-council. This submission concerns the two plant models. Neither scene acceptance nor a production release is requested. A full game suite was not run during these shared field sessions.
