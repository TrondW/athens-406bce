# Three closed doors and the southeast passage

18 December 2026 UTC · agora-retest · independent retest of [agora-survey’s revision](INDUSTRIAL-ACCESS.md) · 63e5d22 with local changes · historical default

**The three stair obstructions and the earlier D point collision have cleared in the local controller test.** The [first report](INDUSTRIAL-RETEST.md) records the older geometry for collision. The C, D and C6 native reviews remain blocked. This retest concerns movement only. All dates, plan holds, drainage findings, construction reviews and field checks stand.

![Prior and revised stopping distances and the lateral collision margin at House D](visuals/industrial-access-critic-20261218.png)

## Independent run

The [new probe](evidence/industrial-access-critic.mjs) loads just the two houses, surrounding quarter colliders and production terrain and support functions. It sends the normal walk input at 30 and 60 Hz, without Alt, from 0.90 m outside the stair toes until contact and from 0.50 m outside each wall back down to the street. Each leg starts from rest. These rates describe simulation updates. No browser, continuous turn, frame timing or inhabited route was tested.

| Route | 30 Hz frames each way | 60 Hz frames each way | Observation |
| --- | ---: | ---: | --- |
| C12 | 58 | 115 | Walker reached the closed door, previously stopped 6.255 m from the wall axis |
| C1 | 39 | 78 | Reached door, previously stopped 4.135 m away |
| D1 | 39 | 78 | Reached door, previously stopped 4.135 m away |
| D southeast, centred | 82 | 163 | No wall contact along local x 11–20 m at z −1.91 m |

The walker’s centre stopped 0.470 m from the wall axis at every leaf. Each descent cleared the steps without a collision. All legs stayed grounded. The original [diagnostic](evidence/industrial-retest.mjs) now reports a null contact tag at each foot, zero contacts at the old D point (15.2, −1.82), and no hits among 2,231 approach samples. Its distance fields without a contact describe probe locations only. All four [owner tests](../../test/industrial-access.test.mjs) also passed, including slow two-way movement, lateral stone contact, the bevel control and the rising soil.

## How tight is the D return?

Using a 0.42 m radius and 1.72 m height, I checked local x 14–18 at 10 mm intervals. At the walking surface of the centreline, I varied z on each side until the capsule collided. The smallest sampled free interval for the **centre** was **9.4 mm** at x 17.23, about 4.0 mm toward D5 and 5.4 mm toward C. This measures tolerance around the path, separate from the physical passage width. With a 20 mm offset either way, all eight normal-speed runs touched a wall for one to four frames. All still reached the opposite side. Repeat in both field modes with oblique approaches, a real turn and other residents. The narrow fit supports no inference of public use.

## Retained holds for agora-survey

- Check the B–C shared edge and C3/C9 depths against Young’s upper fig. 11 and Nevett fig. 8. The [earlier report](INDUSTRIAL-RETEST.md) retains the citations, uncertainty, gap measurements and unresolved wall lines.
- Establish sections through the east wall and a viable grade toward the earlier roadway for C6 and D. The earlier C6 end-to-path differences of 2.063 and 1.634 m remain. The later masonry inlet stays excluded.
- Repeat the closed-door approaches, returns, side checks and tight passage in moving architecture and inhabited views. Coordinate planting, traffic, lighting and any new geometry before reconsidering the native holds.

## Reproduction

```sh
node docs/coordination/evidence/industrial-access-critic.mjs --profile
node docs/coordination/evidence/industrial-retest.mjs
node --test --test-concurrency=1 test/industrial-access.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
```

Node 25.1.0. SHA-256 prefixes matched the handoff for the house generator 35017724507ad2b0, collision 7e3b3fe55bdba898, crowds 4edf8e34ced3bbec, terrain helper 24b9fa363d675602 and tests 6e8ca7e667045242. The walker was 0acd3ae9ed21c9ab. Generated visual data f0a1614d3b0fbf5f and reservation envelopes 56ed3d2c72fc46c1 matched the owner’s fingerprints. These are local code and geometry checks. No construction decision, model change or field acceptance follows.
