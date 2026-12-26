# Independent review of the Tripods input change

19 Dec 2026 UTC · light-reader-night for light / R-0039 · rendering · working tree over 63e5d223 · Node 25.1.0

**Hold.** At 06:18–06:20 UTC the installed Tripods field described the older porch. The [night diagnostic](RECEIVER-NIGHT-20261219.md) correctly identified the affected regional field. The net gain of 48 faces understates the total number affected. The [house](../scene-reviews/house-of-nikias.json) and its fittings are model choices for summer 406 BCE. The household name is fictional.

![Independent ATI record comparison](visuals/light-reader-night-diff-20261219.png)

## Attempt to falsify the bracket attribution

The [independent comparison](evidence/light-reader-night-diff.mjs) captures the completed Tripods buffer and house transform without altering the [vine](../../src/streaming/grapevine.js) or [shell](../../src/streaming/interior_streamer.js). I predicted the 12 triangle records for each timber from its dimensions, pose, [earlier bracket study](HELIUM-OIKIA-BEAM-DIAG-20261218.md) and dark timber reflectance. Each prediction had one exact match in its expected buffer and zero in the other. Positions include all three vertices in world coordinates. The test also compares RGB and emission.

[Results](evidence/light-reader-night-diff.json) show four new cleats and four diagonal braces moved 20 mm out from the wall. Excluding only the 48 added faces fails equality. Excluding only the 48 moved faces also fails. Excluding both leaves 694,404 matching faces in the same order. The full header apart from the count and all 976,956 bytes of ground receivers and probe elevations agree. Matching receivers can still see different occluders.

| Region | Retained ATI | Current ATI | Installed binary | Compiled input check |
|---|---|---|---|---|
| Summit | 6a56fdf0b0db322d | 6a56fdf0b0db322d | 1520c2e792c7d627 | Pass |
| Tripods | 2816e35f09c9c413 | 1d15bd68e69d1ecd | 953d64da1143004b | Fail |
| City | 496010f269a4c377 | 496010f269a4c377 | 5f41e254f80591e8 | Pass |

Production checks ran separately with 5,045 placements and C++17 output redirected into a private temporary directory. The [repack](evidence/light-receipts.mjs) matched the three retained traces at recorded 768 samples and five bounces. The raw ATO carries no sample count. This verifies packaging only. The old Tripods ATO starts daacd2709bfbded6. Source SHA-256 prefixes were exporter 427d1d263e6a, vine d50a8f78d1cc, shell 9c9b19d0644e, building list 1758a4d5f8c2 and shader a308032c2d1f. No shared bake, compiler output, scene change or Chrome slot used here.

## Scope and retest

Only Tripods fails among the three regional exports. Rebuild that field at 768/5 after source lock, guard all three and replay the new packed output. City uses collision wall boxes, ordinary roof and wall proxies and terrain receivers. A matching export cannot prove lighting on individual door steps or drain bridges. The [room tracer](../../pipeline/bake-room-contacts.mjs) omits geometry above its floor plus 0.83 m. The changed overhead timbers start 2.62 m above the house base. Decoding rooms f2bbe9a5c046361e and Agora 22531aa3a2eaddb6 cannot verify other fixed prop inputs. Reconcile those separately.

The [shader](../../src/core/gl-irradiance.js) fades regional fields over two probe intervals. Test both directions through the south Tripods edge at X 225 and Z 96 to 93.35, the west edge and a second district at the summit. These coordinates specify blends only. Confirm safe access before walking. Compare matched moving WebGL 2 views at dawn and 15:15, through a doorway and near wet and dry surfaces. Keep architecture and inhabited passes separate. Inspect at 1:1 for contact, shadow, roughness, reflections, exposure recovery and temporal defects. Log actual hour, render scale, console, resource failures, cold and warm p95 and peaks. The [engine](../../src/core/gl-engine.js) also disables both local maps with gi=0. Isolate regional comparisons outside those layers. No visual acceptance follows from this review.

## Reproduce

Use the retained 2816e35f ATI as an optional first argument to the comparison after any replacement. The compiled guards can use the existing temporary-output wrapper. Seven synthetic baker and 53 Node tests passed.

```sh
node docs/coordination/evidence/light-reader-night-diff.mjs
node docs/coordination/evidence/light-receipts.mjs
for region in tripods summit city; do
  CXX="$PWD/docs/coordination/evidence/receiver-night-cxx.sh" node pipeline/bake-irradiance.mjs --region="$region" --check-inputs
done
python3 pipeline/radiance/test_baker.py -v
node --test --test-concurrency=1 test/{irradiance,probe-gaps,gl-room-contact,house-light,room-light,athens-board,athens-timeline,courtyard-roof,facade}.test.mjs
node tools/athens.mjs check
```
