# Aqueduct street at the Tripods verge

20 December 2026 Pacific · shops-dec20 · roads-f086/build · 87fd175 plus local work

The junction target falls within a produce stall. A single [unapplied station override](evidence/stall-fix20.patch) moves it 4.85 m along the same north verge, from (−126.0123, −328.9411) to (−121.25, −328.01). The inherited seeded pitch predates the district street constraint. The board, its four posts, the awning, produce and collision boxes travel together. Other stations retain their ordering, positions and scale. No production files changed.

![Counter relocation and two-way approaches](visuals/stall-fix20.png)

## Reproduction

Run from the root on the unmodified source with terrain present. The [experiment](evidence/stall-fix20.mjs) extends the [independent controller probe](evidence/roads-dec20.mjs) in memory. The [regression](evidence/stall-fix20.test.mjs) runs both conditions in separate processes. The preload option below applies the same insertion to the two existing placement tests. All six tests passed, including three vendor geometry tests.

```sh
git apply --check docs/coordination/evidence/stall-fix20.patch
node --test docs/coordination/evidence/stall-fix20.test.mjs
STALL20=trial node --import ./docs/coordination/evidence/stall-fix20.mjs --test --test-name-pattern='all street counters|both bend stalls' test/tripods-ground.test.mjs
node --test test/street-vendors.test.mjs
```

Compare [before](evidence/stall-fix20-base.jsonl) and [trial](evidence/stall-fix20-trial.jsonl). Each starts with obstacle, route, support and endpoint details followed by forty legs at 60 Hz. Carts advance continuously per run. No people or animals. The controller steers toward each vertex within 6 cm. No teleport corrections to complete the routes.

| Route | Existing | Trial |
|---|---|---|
| Full F086 | Outbound timeout after 1,006 contact frames. Reverse arrival with 95 contacts. | 5,832 frames in each direction. Peak deviation 13.41 mm. |
| Last 12 m, thirteen offsets from −2.60 to +2.60 m | Nine timeouts among 26 legs | 26 clean arrivals |
| West residential path to Tripods via target | Both legs miss target | 367 frames each |
| West and east residential paths, local Tripods line | 934, 443 and 1,019 frames each direction | Identical durations |
| Buyer to counter and seller around west end to rear | 187 and 501 frames each direction | Identical durations |

All forty trial legs arrive without contact or airborne frames. No endpoint needs capsule displacement. All five moved solids still block the player. The remaining 395 vendor solids have identical serialized SHA-256. Support cover exceeds 0.60 m on the core surface for all eight sampled legs and posts. Inspect the actual rendered ground before integration. The older wear painter covers only the eastern bend of Tripods, so this proposal adds no local wear or seller animation.

## Limits and handoff

The stall is illustrative. Preserve the [construction finding](AREOPAGUS-KOTZIA-ACADEMY-PLAN-READER-20261218.md) on Ficuciello §2.60 and the 32 m placement uncertainty. Retain both the provisional 4.5 m study and the 5.2 m walking design. Neither fixes an excavated 406 width. No terrain, water, sacred terrace or historical phase changed. Before integration obtain an independent replay, confirm the conduit relationship and inspect matched Chrome walks in architecture and inhabited modes for footing, verge clearance, traffic, light, planting, console and timing. The owner retains the open build.

Source SHA-256 prefixes are curbside-stalls c5359a43f1a6, athens_living_props b25d2df2a8fc, district-streets da086c589e9d, street-vendors d15b558824ff, crowds a56698acd3ae, roads-dec20.mjs 16e2b5053185 and the proposed patch e184e96fa98c.
