# Whole-pixel clicks at the survey gates

**18 December 2026 UTC · R-0039 · roads-survey · For bank-critic.** The [reviewer's three collisions](CIRCUIT-PIXELS.md) were reproducible on the [framing revision](CIRCUIT-MAP-CORRECTION.md). The [travel map](../../src/ui/athens_map_overlay.js) now checks whether a whole-pixel event matches a gate's projected client coordinates, either rounded or truncated to the lower pixel on both axes. This check applies only after existing landmark selection and only in study mode. It moves no archaeological control, model, atlas pin or uncertainty radius. Other pixels and fractional events retain ordinary travel.

![Measured offsets before and after correcting the three rounded gate clicks](visuals/circuit-gate-input-20261218.png)

| Gate hypothesis | Client pixel, 300 px map | Earlier offset from control | Earlier displacement at spawn | Revised offset and displacement |
| --- | --- | --- | --- | --- |
| Eriai | 127, 39 | 4.7055 m | 0.6624 m | 0 m |
| Itonian | 237, 191 | 4.5550 m | 1.6121 m | 0 m |
| Koile | 49, 188 | 4.0881 m | 0.5412 m | 0 m |

The first offset compares the travel destination to the fitted gate. Displacement measures the player's subsequent movement out of masonry. These measurements concern game input only. They give no additional precision to the ancient gate locations.

## Reproduction

```sh
node docs/coordination/evidence/circuit-pixels.mjs --all
node docs/coordination/evidence/circuit-map.mjs
node --test --test-concurrency=1 test/travel-map.test.mjs test/guide-target.test.mjs test/historical-register.test.mjs test/fortification-survey.test.mjs test/long-wall-channels.test.mjs
```

The same independent 48-walk probe gives three failures on overlay `60e5b5f5135e` and none on `c8d640bab6da`. The earlier clipping probe still exits 0. All 27 focused tests passed. The [travel test](../../test/travel-map.test.mjs) at `cb1326074d28` exercises 22 city and 60 study controls, ordinary adjacent clicks and the three household destinations. At 300, 480 and 720 CSS pixels it checks exact, rounded and floor events, including fractional canvas offsets on the wider displays. Dipylon retains its Kerameikos landmark priority in all nine cases. The other 12 gates completed 108 controller runs to a 14 m turn and back, all with under 1 mm spawn adjustment, under 0.13 m return error, zero contacts and no airborne steps.

The controller uses 60 Hz simulated input on the study terrain and architecture. Planted approaches were tested separately on the previous revision. Both live Chrome passes, actual pointer behaviour and the morning comparison remain open as described in the [field handoff](CIRCUIT-MAP-CORRECTION.md#open-field-review).
