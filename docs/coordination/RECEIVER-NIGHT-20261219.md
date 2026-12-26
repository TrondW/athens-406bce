# Tripods porch changed after the installed trace

19 Dec 2026, 06:12–06:18 UTC · receiver-night for topography · R-0039 · light · uncommitted tree over 63e5d223, Node 25.1.0

**Keep light open.** The production input guard passed summit, then exited 1 on Tripods. Running city separately returned 0. All runs reported 5,045 placements. [Retained-input replay](evidence/light-receipts.mjs) still repacks all three old ATO files exactly at recorded settings 768 samples and five bounces. That establishes packaging only.

| Region | Retained input | Working input | Installed binary | Current triangles |
|---|---|---|---|---:|
| Summit | 6a56fdf0b0db322d | 6a56fdf0b0db322d | 1520c2e792c7d627 | 1,873,891 |
| Tripods | 2816e35f09c9c413 | 1d15bd68e69d1ecd | 953d64da1143004b | 694,500 |
| City | 496010f269a4c377 | 496010f269a4c377 | 5f41e254f80591e8 | 5,268,362 |

![Bracket section](visuals/receiver-night-nikias-20261219.png)

The [diagnostic](evidence/receiver-night-delta.mjs) compared the actual exporter buffer to out/cinema/tripods.ati. The 97,286-triangle prefix and 596,926-triangle suffix matched. The intervening 240 records became 288, including unchanged records between edits. All ground receiver and probe elevation bytes matched. Current input SHA-256 is `1d15bd68e69d1ecd619abe01577d0ec92895f07d43f9de7dd8a194bf4e0a663d`.

[Helium's earlier bracket](HELIUM-OIKIA-BEAM-DIAG-20261218.md) and [REF-13 repair](HELIUM-FIXLOOP-CRITIC-20261218.md) account for the full difference. In memory only, omitting four new 100 × 800 × 75 mm timber cleats and reversing the 20 mm shift on four diagonal braces restored every retained input byte. The shell mounts these pieces as dark timber on Nikias. The changes are above the floor-contact tracer's 0.83 m cutoff. No evidence here establishes freshness of the other room or market props. Their decoded maps retain f2bbe9a5c046361e and 22531aa3a2eaddb6. 

Notify Helium, scene-house-of-nikias and rendering before a coordinated Tripods-only rebuild. The [vine](../../src/streaming/grapevine.js) changed 156dfcd993c9 → d50a8f78d1cc and [shell](../../src/streaming/interior_streamer.js) c1c2b0644f06 → 9c9b19d0644e. Other sampled SHA-256 prefixes were exporter 427d1d263e6a, shader a308032c2d1f, neighbourhood a5b6b12f15f5, paths 1dc42c9e1be6, access doors 6b46bf30b7c7, court 95d2446b200d, wall 6d65340853d7 and drain a5a056562170. No shared source, installed asset, baker or retained trace changed during this diagnostic.

## Receiver checks

![Ground blend weights](visuals/receiver-night-weights-20261219.png)

[CPU model](evidence/receiver-night-samples.mjs) and [measurements](evidence/receiver-night-samples.json) use decoded half-float heights and the shader's four-texel height test with horizontal upward surfaces. Court 8190 uses the private model floor, stairs use nominal upper and lower tread centres, gates and bridges use road support. The city export uses ordinary house boxes, collision wall proxies and terrain receivers. The offset opening, tread tops and bridge decks do not acquire their own city lightmaps. All 22 samples are fully inside city and outside the fine fields.

- Court 8190 receives 0–13.2% ground blend. Four upper stairs and both Great Drain bridge centres receive 0%, leaving only probes in this blend. Prioritise 7497, with 0% at the top and 72.1% below, plus the two bridges about a metre above terrain and outside the Agora map's Z range of −516 to −420 m. No visual defect follows from the weights alone.
- The three decoded fades pass through 0, 0.15625, 0.5, 0.84375 and 1 at quarter intervals. Tripods south runs Z 96.00 → 93.35 at X 225, west X 189 → 191.67 at Z 27 and summit west X −61.24 → −58.24 at Z 0. These are numerical cross sections, without clearance or image claims.
- [Six stair returns](evidence/receiver-night-six.json) passed 54/54 with six carts over 75,388 frames. [Gate replay](evidence/receiver-night-gates.jsonl) completed seven headless architecture routes with zero collisions or air frames. The intentional channel probe had 0.8162 m maximum immersion. Node initially warned on the relative herm URL. The [local loader](evidence/receiver-night-local.mjs) supplies the installed file for replay. No live console was tested.

## Reproduction

The exporter unconditionally compiles before checking. Preliminary checks skipped compilation with CXX=/usr/bin/true. The definitive runs below used [real C++17 compilation](evidence/receiver-night-cxx.sh) into separate temporary directories. Shared out/cinema/baker remained 80ea922651365724. No production tracing. The counterfactual flag is diagnostic only. Keep the original ATI and ATO files available when replaying this dated comparison.

```sh
export CXX="$PWD/docs/coordination/evidence/receiver-night-cxx.sh"
npm run bake:gi -- --check-inputs                 # exit 1, Tripods
npm run bake:gi -- --check-inputs --region=city   # exit 0
unset CXX
node docs/coordination/evidence/light-receipts.mjs
node docs/coordination/evidence/receiver-night-delta.mjs                  # exit 1
node docs/coordination/evidence/receiver-night-delta.mjs --prior-brackets # exit 0
node docs/coordination/evidence/receiver-night-samples.mjs
node --import=./docs/coordination/evidence/receiver-night-local.mjs docs/coordination/evidence/path-six-local.mjs
node --import=./docs/coordination/evidence/receiver-night-local.mjs tools/west-gates-walk.mjs
python3 pipeline/radiance/test_baker.py -v
node --test --test-concurrency=1 test/{irradiance,probe-gaps,gl-room-contact,house-light,room-light,kollytos-court,agora-drain,agora-drain-approaches,fortification-survey,house-approaches,athens-board,athens-timeline}.test.mjs
node tools/athens.mjs check
```

Seven synthetic baker and 64 Node tests passed. Keep the [rendering return](LIGHT-REVIEW.md) open for a fresh three-region check and matched 1:1 WebGL 2 motion at dawn and 15:15, both directions through the edges and doorway, dry and wet, architecture and inhabited separately. Record actual hour, frame scale, console, p95 and peak times, highlights and adaptation. The GI switch also disables local contacts. Chrome remains reserved elsewhere. No visual acceptance, submission or independent verdict here.
