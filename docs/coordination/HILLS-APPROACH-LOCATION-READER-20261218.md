# Independent Pnyx and Nymphs approach location review

18 December 2026 UTC · datum-audit-reader · survey charter · R-0039. No authorship or changes to survey, period, geometry or scene.

**Pass three location stages only**: hills-pnyx-east-road/locate, hills-nymphs-road/locate, hills-nymphs-platform/locate. Native rows remain fitted, hypothetical corridor and relative-shrine controls, not measured doorways or an established phase-specific road network. The existing road-critic decisions for the same lines in roads-f044 and roads-f048 are consistent with this narrow conclusion, but I separately examined the sources and live coordinates. Earlier Koile returns stay unresolved.

![Measured modeled paths, terrace and relative shrine controls](visuals/hills-approach-reader-20261218.png)

## Sources, frame and measurement boundary

[Ficuciello §2.30.1 pp. 110–111 and fig. 18](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=111) identifies an eastern Pnyx approach southwest from the Pan area, rocky steps, drainage and neighboring rock-cut houses. Its proposed southeast access spans successive assembly phases, with narrow places and flights. The [Pan Cave ToposText record](https://topostext.org/place/380237CPan) is a multi-period locality pinned 37.972000 N, 23.720640 E. It cannot identify the early entrance or the alignment beneath modern streets. The cited Kourouniotes and Thompson 1932 PDF failed direct loading in this session. The source review and existing current Phase I model preserve the earlier natural assembly context; no later ramp or phase-specific entrance is credited.

[Ficuciello §2.32 pp. 117–118](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=118) treats the Nymphs route as a continuation in the valley with rock cuts, wheel marks and Zeus access from its northern edge. No excavated stratigraphic stretch of this road is established in that account; forks, later wall gate, votive platforms and neighbouring uses remain phase and evidence questions. In [Lalonde 2006 pp. 84–86 figs. 1–3](https://www.ascsa.edu.gr/uploads/media/hesperia/25067976.pdf#page=4), the shrine access consists of stair C, westward treaded path D and two rock-cut markers north of it; their relation to a deme boundary remains interpretive. I inspected figure 3 and the published stated distances. [Zeus ToposText](https://topostext.org/place/380237SZeu) pins the broad sanctuary 37.973550 N, 23.719390 E, not the marker's exact corner.

The regional plan comparison from my [previous review](WESTERN-HILLS-LOCATION-READER-20261218.md) uses a four-point similarity at 3.11831 m/pixel (3.10078 bar), +3.09288° clockwise, 13.42 m fitted and 37.28 m independently held-out RMS. This sets district limits; its shrine residual 15.07 m and Pnyx residual 46.79 m cannot establish exact ancient coordinates. I independently projected Pan and Zeus latitude/longitude into the declared WGS84 frame at 37.9715 N, 23.7267 E (X east, Z south, local metres) and compared actual [hillApproaches](../../src/city/hill-sites.js) with survey geometry. Distances use nearest line segments. Actual runtime routes are inferred constructions, not originals.

## Pnyx East Road — broad 35 m corridor only

Ten vertices match the model path exactly. Pan pin separation 5.428 m; the starting point is on modeled Koile Road and 5.193 m from Areopagus Street. Authored grade samples rise from Y 81.139 to 105.197 m. The modeled end (−584,44) remains 49.201 m outside the modeled speaking terrace outline. This is **not** the measured distance to an ancient entrance: the first assembly uses the natural slope and the source and owner leave the final connection hypothetical. The explicit 35 m corridor controls the registered path interpretation only, with no approval of an endpoint connection to a built terrace. Preserve its pedestrian use, verify actual entrance, both flights and any narrowing in plan/build/field gates, and do not anchor to a later ramp.

## Nymphs route — broad 50 m corridor only

Seven study and live vertices agree to within 0.025 m; endpoint gaps to the current Melite Street and Marble Workers route are 0.507 and 0.100 m. The modern Zeus pin lies 12.352 m from the main route, on the north side; the modeled horos B lies 11.924 m from the main route. The modeled grade rises then dips between 78.894 and 100.131 m. This is a schematic saddle connection separated from the alternative lower Koile route, not proof of a through road or exact relation to the Melite/Kollytos boundary. Stage passes only for this corridor interpretation with no fixed western fork or phase-specific surface. Keep the unresolved later gate outside the historical default. Verify through routing and local access separately.

## Zeus precinct — relative fit, nominal 20 m search

All five registered access path vertices match the scene. The main route and shrine path share an eastern entrance point exactly. The two actual modeled fixture positions match horoi A and B; B lies 2.000 m north of the D reference at the same X (1.846 m perpendicular to the slanted path). A lies 1.390 m north of B. Stair C head to B is 12.369 m, compatible with the source's approximate 12 m westward separation. B is 0.542 m from the modern broad shrine pin; the actual path is 2.348 m from it. These are modeled relative controls, not millimetric geodetic registration. Neither marker's inscription, absolute level nor a downstream drainage connection is established here. Recheck stair, drainage, identity and on-foot movement in their own stages.

All three modeled routes remain inside the walking circuit, with nearest sampled wall separations of 309.00, 177.48, 289.22 m respectively. Minimum sampled distance to modeled named Ilissos/Eridanos axes is 363.18 m. The heightfield is modern interpreted relief, never an ancient benchmark. This probe does not inspect the actual moving-camera route or collision under foot.

## Reproduction

[Independent script](evidence/hills-approach-reader-20261218.mjs), [recorded JSON](evidence/hills-approach-reader-20261218.json) with 10 SHA-256 input fingerprints, and a plot using current measured coordinates (not a game capture).

```sh
node docs/coordination/evidence/hills-approach-reader-20261218.mjs > /tmp/hills-approach-reader.json
cmp docs/coordination/evidence/hills-approach-reader-20261218.json /tmp/hills-approach-reader.json
node --test --test-concurrency=1 test/hill-sites.test.mjs test/pnyx.test.mjs test/southern-roads.test.mjs test/reconstruction.test.mjs
node tools/athens.mjs check
node tools/reconstruct.mjs check
```

Keep all period, plan, build, neighborhood and field requirements independent. No claim about cinematic quality, ancient vertical datum or precise surviving masonry. AGENTS, guide, historical principles and survey charter complied with. No subworkers.

**Result:** all 37 affected tests passed, no skips or failures. Shared register/journal and native excavation checks passed. Scoped diff whitespace check passed. The plotted evidence was inspected at full size and links checked.
