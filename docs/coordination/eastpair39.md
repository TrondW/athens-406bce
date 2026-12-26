# Syntagma road and Eridanos paired location register

21 December 2026 UTC · eastpair39 for east-survey · [Mesogaia](../Reconstruction.html#east-mesogaia) and [Eridanos](../Reconstruction.html#east-eridanos)

![Equal-scale comparison of both road axes and stream](visuals/eastpair39.png)

**Keep both physical alignments open.** This joint supplement to the [area records](../../data/survey/east.json) answers the [location return](EAST-CORRIDOR-LOCATE-REVIEW.md) at its incompatible-proxy scope. Neither axis pair can represent this excavation. There is no replacement course here. No change to survey radii, model, historical registry or mesh.

## Local section, north to south

Reading [Pariente, AGO 13677 §1, Syntagma and Amalias](https://chronique.efa.gr/?id=13677&r=report) again, the road lies north of the bed. Its **7 m** width refers only to the Classical exposure. The notice describes paving on a road in use over many phases. A fully paved 406 surface does not follow. South of the road, reserve an open river corridor. The gap from road to bank, channel width, grades, revetment, bed elevation, summer water stage, access and drainage connections remain unknown. No later baths or culvert. Treat Diochares and the eastward destination as context. This notice supplies no metrically tied trench corners or section sheet. No extrapolation to the gates, assumed bends or surveyed frontage.

## Placement limits

The [station locality](https://en.wikipedia.org/wiki/Syntagma_metro_station) at 37.97528° N, 23.73528° E converts to (753.894, −419.565), 0.448 m from the shared (754, −420) proxy. WGS84 origin 37.9715° N, 23.7267° E, 0 m, X east, Y up, Z south, metres. This is rounding of one modern control. No ancient Y, fit residual, trench scale or independent ancient control is available. The existing atlas, register and GIS marker agree. The built curtain is 105.64 m from the point and the survey curtain 262.18 m away. Neither supplies a gate tie.

| Compared axis | Nearest X, Z | Distance to marker | Relation to search circle |
| --- | --- | ---: | --- |
| Default lyceum_road | 773.27, −150.23 | 270.45 m | 160.45 m beyond 110 m |
| Study lyceum_road | 754, −417 | 3.00 m | Inside 110 m, incompatible with modeled river |
| Shared Eridanos | 654.60, −718.20 | 314.33 m | 189.33 m beyond 125 m |

**Joint test.** At X 754 the river runs at Z −751.33, default road −148.86 and study road −417.00. The entire common X extent of the two search circles, 644–864 m, contradicts the reported order. Evaluating each endpoint and every intervening vertex suffices because each difference is piecewise linear. Road Z minus river Z is **+574.06 to +636.89 m** in default and **+323.28 to +384.99 m** in study. These are equal-X offsets of model axes, distinct from nearest point distances. In particular, moving the test section anywhere in this band cannot recover a northern road.

**Holds.** Keep east-mesogaia/plan and east-eridanos/plan open for the paired road and water repair. Require tied exposure bounds, phase evidence for the usable road edge, channel section and elevations before any model adoption. Retest both modes with adjacent curtain, access, drainage and occupied approaches after repair. This is a survey finding only. No field acceptance or live walk.

## Reproduce

[Source](evidence/eastpair39.mjs) · [measurements and SHA-256](evidence/eastpair39.json) · [independent area check](evidence/east-area-location.mjs)

From the checkout root, run the following. Plot generation uses rsvg-convert via the optional --plot flag. The 21 focused tests include the existing separate House Θ drawing study. Its conflicting wall traces and missing metric placement remain unchanged.

```sh
node docs/coordination/evidence/eastpair39.mjs | diff - docs/coordination/evidence/eastpair39.json
node docs/coordination/evidence/east-area-location.mjs east-mesogaia east-eridanos
node docs/coordination/evidence/east-corridor-location.mjs
node --test --test-concurrency=1 test/eastern-studies.test.mjs test/reconstruction.test.mjs test/attic-waters.test.mjs test/survey-fortifications.test.mjs docs/coordination/evidence/theta25.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
```
