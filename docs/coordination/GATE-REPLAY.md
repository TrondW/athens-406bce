# Repeated western gate walk on the household update

18 December 2026 UTC · east · `west-gates` · [first amendment](GATE-AMENDMENT.md) · [route plan](visuals/gate-returns-40863a5e.png)

At 09:12 UTC I repeated both commands in the amendment. The household update now uses the revised paths and opt-in individual collision parts. The 13 files below had identical SHA-256 fingerprints between launches. The western road revision remains unchanged.

| File | SHA-256 prefix |
| --- | --- |
| src/city/athens_master_plan.js | 1f6f32320b786a97 |
| src/city/athens_roads.js | 40863a5e57ac286d |
| src/city/residential-paths.js | ee7d6d6075a2a6dc |
| src/city/athens_living_props.js | 219c6d900d547379 |
| src/city/choregic-sites.js | adfb8fecbfc0079f |
| src/city/civic-fixtures.js | 18cc0a01d3f76c7b |
| src/core/collision_world.js | 7e3b3fe55bdba898 |
| src/core/walker_controller.js | 0acd3ae9ed21c9ab |
| src/living/crowds.js | 52441d1cecfac67b |
| src/world/athens_flora.js | 2227d1537094e8ff |
| src/world/house-clearance.js | d3e669da4723f022 |
| tools/west-gates-route.js | 56eab4bbc18cb789 |
| tools/west-gates-walk.mjs | 2ce8e61ce700b80f |

There were now **8,931 trunks** on each pass. All seven JSON route rows matched the earlier seven on each pass, to every reported decimal place. Both runs again had zero airborne ticks and zero contacts. One ran without people or animals and one included animals and six moving ox carts. I repeated the eight suites listed in the amendment and appended `test/choregic-sites.test.mjs` to the same command, with **64 of 64** checks passing. This controller update leaves the Chrome limits unchanged. The map uses the fitted [waypoints](../../tools/west-gates-route.js) and [plotter](../../tools/timeline-east-walks.mjs).
