# Athena’s olive and the groves of Attica

18 December 2026 · `olive-model` · working tree based on `63e5d22` · Node 25.1.0  
Olea built the sanctuary model and reviewed the live scene. Olea-sources researched the planting, olea-field ran the court studies and olea-groves built the repeated trees. Olea-critic is the independent botany reviewer. The [board](Board.html) records the live decision.

![Pandroseion at 15:00 in the game, architecture pass](visuals/olea-court-1500.jpg)

## The tree at the west door

Start at `?spot=-42.9,-64.2,-1.7428,.1408&hour=15&people=0`. Follow the pale grain from the roots into the fork. Look up under the boughs for silvery leaf backs, then down for four new shoots growing from older wood. At the gate the open fork frames the masonry beyond. The brief [history and botanical sources](../OLIVE_EVIDENCE.md) distinguish the sanctuary tradition from our choices about age, form, fruit and exact position. The new growth suggests renewal. The trunk has old wounds and no fresh fire damage.

The installed [tree](../../src/world/sacred_olive.js) uses the court’s 0.4825 m soil level, nine roots and six main limbs. [Wound rims](../../src/world/olive-bark.js) follow the triangles of the twisted trunk. There are 48 outer branches and 30 shorter inner ones. The [shoot generator](../../src/world/olive-sprays.js) puts leaves in opposing pairs and rotates successive pairs by about a quarter turn. Green fruit hang on short stems partway along the older growth. Basal shoots bear none. Wind moves the wood and bends each leaf more near its tip. The WebGL shadow pass follows the same motion.

| Installed sanctuary mesh | Count |
| --- | ---: |
| Shoots | 1,546 |
| Individual leaves | 50,968 |
| Of those, blades with a raised midrib and rolled edges | 8,392 |
| Green olives with their own stalks | 155 |
| Triangles before branch culling | 208,425 |

This is a single shadow-casting mesh, about 8.25 m across and 4.79 m above the soil in model coordinates. The [matched original](visuals/olea-original-grade-west.jpg) and [new crown](visuals/olea-second-west.jpg) isolate the shape in Blender. Both use the same ground callback. The game also maps bark onto the small side branches. The [field notes](OLIVE-FIELD.md) explain the earlier two-argument comparison and why its detached tip cannot be attributed to the original installed tree. The separate Tripods tree keeps its street-specific form and uses the shared material treatment.

## From an individual to a grove

The [repeated trees](../../src/world/olive-stand.js) use two growth habits with three stages each. Megaritiki and Amigdalolia are modern Attic visual comparisons. Ancient cultivar names, a census for 406 BCE and exact grove boundaries remain unknown. We retained the existing planting, including cultivated gaps and mixed trees. No new stands were inserted beside monuments. Stages describe appearance at the existing planting scale. They do not date individual trees.

| Growth habit | Young | Bearing | Veteran | Model total |
| --- | ---: | ---: | ---: | ---: |
| Drooping, narrow leaves | 568 | 1,449 | 1,693 | 3,710 |
| Spreading, broader leaves | 229 | 945 | 1,099 | 2,273 |
| All planted olives | 797 | 2,394 | 2,792 | 5,983 |

The two individual landmark trees are outside these totals. Legacy group names remain spatial identifiers. Each repeated form uses 1,064 folded sprays, generated colour, cutouts and normals. Distant crowns project those same sprays from three sides and above. The [first masks](visuals/olive-stand-sprays-20261218.png) merged into feather shapes at the tips. The [revised masks](visuals/olive-shoot-spacing-20261218.png) show more of each branching stem. Production workers and the local fallback generate identical pixels. The [worker study](visuals/olive-stand-worker-20261218.png) measures preparation time under load. It cannot predict frame pacing.

The [clearance pass](../../src/world/olive-stand-access.js) tests wood and leaf space before instancing. It can turn, narrow or raise the tree around its original foot. See the [path study](visuals/olive-stand-clearance-20261218.png). On the 5,292 route traces and 71 direct entrances in this run, the broad test selected 1,213 trees. It recorded 116 turns, 227 reductions in width and 57 lifts, which can overlap. There were no unresolved candidates. The [planting record](../URBAN_FLORA.md) identifies the route and trunk hashes. These tests sample space and cannot rule out every contact under wind.

## Walks in the live game

The builder used the in-app browser on the local game server. Times are scene hours. Observations refer to the views reached during play. The studio frame above is the retained live image. No continuous recording or full Chrome route certification is claimed.

| Pass | Starting spot | Observation |
| --- | --- | --- |
| Architecture, 15:00 | `-49.5,-63.41,-1.65,.075` | Walked through the gate, moved left and advanced. The first fork looked empty. The second revision added short inner branches while keeping the gate clear. |
| Inhabited, 09:00 | `-42.9,-64.2,-1.7428,.1408` | Moved around a vessel, crossed the front of the tree and approached the low sprays. Silvery undersides showed through the darker spray. A small smooth side branch prompted the last bark mapping change. |
| Architecture, 16:00 | `-565.5,-486.76073,1.52,.18` | Backed up the dry lane on trace 1225, returned and moved right. The adjusted wood cleared the eye. This was before final leaf clearance. |
| Architecture, 10:00 | `-618,-880,.14,.105` | Walked from the vineyard toward the wall and into shade. Repeated the approach with the lighter atlas. Individual tips and gaps are clearer. Close forks still show an abrupt change of bark tone where overlapping limbs meet. |
| Architecture, 17:00 | `692,386,.14,.11` | Backed from the spreading tree over the road to the reeds, across the Ilissos and up the opposite slope. The trunk stayed grounded and the silhouette remained legible against the far wall. This used the first atlas. |

The court walker also completed both directions at 60 updates per second with 1.418 m spare beyond the capsule on the tighter run. There was one masonry brush near the north passage. See [probe details](OLIVE-FIELD.md). With the revised masks I also backed through the vines for 9.6 seconds, then ran backward for 11.4 and 7.2 seconds. The crowns remained visible below the cypresses and high pines as the wall hid the lower trunks. I did not measure the exact switch distance or record every frame. Static projections check the distance change separately from the walks. Individual cutout sprays remain more conspicuous at arm’s length than the modeled leaves in the court.

## Frame times and limits

The two architecture rounds used the studio channel `olea-court` at 15:00 with the new sanctuary tree, before the final grove spacing pass. The table transcribes the studio results. The second round reused the page and reversed the order. These figures do not isolate the cost of the olive.

| Round and view | Frames | Mean fps | 95th percentile, ms | Peak, ms |
| --- | ---: | ---: | ---: | ---: |
| First, gateway | 198 | 56.3 | 17.6 | 233.3 |
| First, olive | 209 | 59.7 | 17.6 | 33.4 |
| First, Tripods | 178 | 50.6 | 33.4 | 67.6 |
| Repeat, Tripods | 161 | 46.0 | 33.4 | 449.2 |
| Repeat, gateway | 200 | 57.1 | 17.6 | 50.1 |
| Repeat, olive | 206 | 58.9 | 17.2 | 33.4 |

The close view stayed inside the 100 ms frame limit on both rounds. The gateway and Tripods each had one round over it. Keep broader scene acceptance open for the scene owners. Confirm the summit bake against the changed crown with the lighting owner. This work did not regenerate lighting or terrain. The city gate separately reports unresolved Parthenon items.

## Reproduction

The [sanctuary tests](../../test/pandroseion-olive.test.mjs) trace every secondary branch heel in four directions against its own limb. The first hit must face outward. An earlier 0.55 m range check failed on a ray that ran lengthwise inside the limb. The corrected test checks the first surface orientation even along the limb. All 78 joins passed. The [grove tests](../../test/olive-stand.test.mjs) check attachment, mip coverage and worker output, and the [route test](../../test/olive-stand-access.test.mjs) exercises the placement rules.

Use the [field workflow](../visual-review/WORKFLOW.md) with a free channel and new round names. The local studio PNG was saved as `out/chrome-review/olea-summer-406/olive.png`. The 1920 × 1080 JPEG above has SHA-256 `7319dc4abe7c96a3b294ce03b5c01e16b5471827a0f3b96df034c6e337d71d53`. The board submission fingerprints the sources, tests and evidence.

```sh
node tools/olive-walk.mjs --probe
node tools/olive-walk.mjs --probe .07
node --test --test-concurrency=3 test/pandroseion-olive.test.mjs test/olive-*.test.mjs test/street-flora.test.mjs test/erechtheion-porches.test.mjs test/gl-market.test.mjs test/gl-finish.test.mjs test/render.test.mjs test/song.test.mjs test/athens-board.test.mjs test/irradiance.test.mjs test/tree-coverage.test.mjs test/grove*.test.mjs test/attica-groves.test.mjs test/gymnasium-groves.test.mjs test/tripods-ground.test.mjs
node tools/reconstruct.mjs check
node tools/city-history.mjs
node tools/city-gate.mjs
node tools/athens.mjs check
```
