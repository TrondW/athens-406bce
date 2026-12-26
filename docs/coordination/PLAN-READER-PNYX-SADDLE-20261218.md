# Pnyx eastern ascent and Nymphs saddle — road construction plans

18 December 2026 UTC · independent construction critic `plan-reader` reviewing roads-survey's F044/F048 plan stages. Separate hill model plan stages reviewed by `datum-audit-reader`; I coordinated ownership and independently tested the comparison road meshes, not the same native geometry tests. No authoring changes, new worker or Chrome reservation. Both current plan submissions returned. All builds remain subject to separate independent review.

![Current study mesh widths and the model detail of the upper route and two horoi](visuals/plan-reader-pnyx-saddle-20261218.png)

## F044 · eastern approach

[Ficuciello §2.30.1 p.110, fig.18](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=111) describes steep visible rock-cut access near Pan with stone steps, carved drainage channels, rock-cut houses and local narrow parts no wider than one metre. At least two flights are reported; that number is not a claim exactly two physical runs existed in 406. The ancient southeast entry appears to have served several Pnyx phases. Distinguish the early assembly slope from later retaining and entrance forms. [Location review](PNYX-APPROACHES.md) holds 35 m search radius and reports a 49.2 m setback between route end and modeled terrace's nearest corner. Actual route remains a local interpretation, not a survey of the entrance.

I independently reproduced the ten road plan vertices exactly matching [hillApproaches](../../src/city/hill-sites.js) and compared the actual [comparison](../../src/city/survey-fortifications.js) `drapeRoad` mesh: 174 sections, nominal 1.1 m, rough outer widths 0.96167–1.23789 m, raised interior rows 0.91173–1.13389 m. Those procedural fluctuations are not specific surviving pinches. The default hill's width is 1.22 m; four illustrative tread runs, not traced to the actual observed stairs. Current road route length 133.633 m, model ground gain 24.032 m from 81.151 to 105.183 m, peak longitudinal raw grade 25.69%. No road cart offsets (sentinel 12) and no study channel cuts. The native independent [hill plan review](HILLS-APPROACH-PLAN-READER-20261218.md) tested real stone proxies, including only 281/569 center stone hits and 29 buried edge hits. It also returned native plan; preserved separately. Neither raw ground nor proxy establishes actual walk grade; no moving trial here.

**Retest:** mark actual surviving rock cuts and stair flights independently of the restored routes, explicit local ≤1 m pinch evidence, boundary of the observed road, adjoining rock-cut dwelling edges and carved drain channels. Detail inferred tread and landing dimensions, graded runoff and outlet or unknowns, without claiming modern surface or exact terrain as early. Preserve walking access improvement and separate Pnyx phase and enclosed entrance; keep carts away. No build approval before fit, support and walking checks.

## F048 · saddle approach to the Zeus spur

[Ficuciello §2.32 pp.117–119](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=118) distinguishes rock-cut route below the north-side Zeus access, sanctuary/drain evidence and later Diateichisma entrance which cannot locate a 406 gate. [Lalonde, Hesperia 75, pp.83–86 figs.1–3](https://www.ascsa.edu.gr/uploads/media/hesperia/25067976.pdf#page=3) treats IG I³ 1055 A and B as distinct bedrock inscriptions rather than one text. A pertains to Zeus, B may mark a territorial distinction; Lalonde's interpretation is a hypothesis. The inscriptions were carved in rock surfaces, not two securely reconstructed freestanding posts on the road centreline. Ficuciello reports a rock-cut drainage channel near the Archaic access ramp which plausibly connects to a larger valley drain toward the Eridanos. The downstream route is inferred, not a fitted ancient outfall; no dated surface section fixes width.

Study and default hill route vertices coincide except 0.025 m rounding at last. Actual comparison mesh is a 2.45 m nominal continuous walkable medium-confidence strip, 189 sections, 2.19891–2.70089 m outer skirt width and 2.07650–2.48034 m raised interior width. Ground rises from 78.897 to 99.381 m over 146.960 m, peak raw grade 23.91%; no cart offset or channel cut. The default 2.45 m hill trail is a conjectural width. Compute from [actual model points](../../src/city/hill-sites.js): A(−642.3,−228.39), B(−642.3,−227) lie 13.01694 m and 11.92396 m from main comparison route, 3.12923 and 1.84615 m from distinct upper access polyline. Thus the marker relation must not be projected onto the main road center line. The [native independent review](HILLS-APPROACH-PLAN-READER-20261218.md) also returns the road and separate platform: no center stone hits out of 622 samples, 63 buried edge hits; upper drain absent. Preserve their ownership and separate evidence. The current model's two horos fixtures are approximate block proxies; do not assert an exact shape or original location from those blocks.

**Retest:** annotate surviving rock-cut route and any source-supported wheel marks as undated unless their 406 phase is demonstrated; mark restored shoulders, unknown widths and surface, separate the two inscriptions and upper access (rock-surface identity, not a continuous legal boundary), observe the local sanctuary drain and distinguish hypothesized downstream path. Keep later gate out of the historical plan; distinguish possible continuation past saddle from dated surviving approach. Mark the current 2.45 m as illustrative only, not an archaeologically measured section. Withhold build and field verdicts until independently examined grade, access and actual drainage.

## Reproduce

The [read-only probe](evidence/plan-reader-pnyx-saddle.mjs) imports the current study road models, computes actual `drapeRoad` mesh widths, samples load-adjusted model terrain ≤0.25 m intervals, compares the model vertex and marker relations, and records input hashes in [dated JSON](evidence/plan-reader-pnyx-saddle-20261218.json). Widths from outside skirts are not walkable widths; inner rows only a comparative raised surface metric. No ancient benchmark, measured archaeological profile or field result. The original visual is a measured current geometry detail and findings diagram, not a gameplay capture or reproduction of published art.

```sh
node docs/coordination/evidence/plan-reader-pnyx-saddle.mjs
node --test --test-concurrency=1 --test-reporter=dot test/hill-sites.test.mjs test/pnyx.test.mjs test/survey-fortifications.test.mjs test/historical-register.test.mjs test/reconstruction.test.mjs
node tools/athens.mjs check
node tools/reconstruct.mjs check
git diff --check
```

41 affected tests passed with exit 0. Historical and in-motion evidence remain independent. R-0039 observed; no authorship conflict.
