# R-0039 | Capture weather and checkpoint correction, 18 December 2026 UTC

Owner **roads-hills-reader**. This follows independent **plant-catalogue**'s [17:01:55 UTC return](OPTICS-CRITIC-20261218.md). Coordinator **datum** (not existing director handle) checked board reservations only; marker task accepted/release noted, pacing blocked, no verified overlap with city-review capture. Private older sessions were not inspected. The owner reserved only the four files below. No renderer, game, shader, server, bake, archive or browser changes. The correction is intentionally incomplete: actual field proof and verified runtime build identity still missing.

## Reproduce and changes

Before editing, ran `node docs/coordination/evidence/optics-critic-reader.mjs` and compared its stdout byte-for-byte with its published pre-correction receipt (SHA-256 c5f997e4e826443acc902bca5efe283a0587cde8108914ce0d026febef1f8dbc). It proved the old query omitted weather and a structural checkpoint predicate accepted synthetic old-source/clear data under rain request; no actual corrupted archive was established.

| File | Pre-correction SHA-256 | New SHA-256 |
|---|---|---|
| tools/city-review.js | 72a7a0e3bd810b02fc2c35f05a6dff1a2fb708afa96ed724bfd207ef9fc4350f | 52ff9d5c1baa5c30d5eac63de979a0df61dde5ceb2c676b47326d911a4587c9c |
| tools/city-checkpoints.js | ae10fbb276e79c9eda7fba93c31734643dc3fb1964df42b9880985060d6b69fd | 8999f8a999e399aad63c1f7e79ef39c54202e411f181cf48d1636772d1d282b6 |
| tools/city-capture-metadata.js | new | cbe933c32d0599a5f30ee656ba953db44120972a881249f0138217695aa5f3ab |
| test/city-capture-metadata.test.mjs | new | 3f980983385bb20793b5c42c6325e52832baed77551c2f2a437484cc6736e623 |

Integrated only narrow additions to the already locally modified city-review source; compared its before and after copy and preserved unrelated changes. No old proof files overwritten. The prior source receipt is a dated pre-change snapshot; do not expect its old weather-negative assertion to match today's corrected code.

1. [Capture metadata helper](../../tools/city-capture-metadata.js) validates clear/mist/rain URL requests; absent weather leaves game default, invalid weather is rejected rather than mislabelled clear. [Actual driver](../../tools/city-review.js) forwards validated weather into iframe URL before navigation, verifies observed mode after readiness, records snapshot at capture start, each still and end (after timed walk), and logs a capture error if an explicit requested mode disagrees with an observed sample. Snapshot stores request, mode, preset target, actual values (rain intensity, wetness, puddling, mist, wind and god-ray strength) where GL's actual `post.settings.weather` is exposed, actual source, and rain mesh visibility; no mutation or guessed values. WebGPU without exposed current uniforms records actual null, **not preset values represented as current**. These are sampling points, not continuous weather proof; movie captured separately after report save is not measured by them.
2. Current static server/game exposes no verified runtime/build/asset identity. `build:null`, `buildSource:null`, explicit limitation, optional caller `buildClaim` from URL kept as **unverified** label, not a fingerprint. Same label does not prove same build. Actual manifest must still be pinned externally and runtime identity exposed with owner coordination. No invented hash.
3. [Checkpoint](../../tools/city-checkpoints.js) uses schema 3 key (params sorted plus route): old schema 2 entries are not deleted/mutated, but cannot accidentally be restored with new evidence. Old downloaded JSON/JPEG remain readable; importer stores arbitrary report/frame fields and no archive changes. New browser driver passes metadata into reusable predicate and compares build/source/claim, weather request, actual mode, requested-vs-effective, target/current values, source and rain visibility at start, each still and end. Missing or mismatched snapshots reject reuse. For explicit weather or build-claim proof, **no checkpoint database opened when verified build/current weather unavailable**, including unknown build with a caller label. A visible notice requests unique round; no overwritten legacy keys. For ordinary non-controlled survey with no explicit weather/build query, schema-3 resume retains behavior with matching sampled state and explicitly null build. It is unverified as same-build and cannot be used for controlled optics proof. Older standalone structural predicate call without metadata retained for existing non-browser compatibility; the actual driver always takes the guarded path.
4. Existing archive format not broken; no retroactive relabeling. Field next steps are still those in [initial report](OPTICS-VALIDATION-20261218.md) and [critic's return](OPTICS-CRITIC-20261218.md). No Chrome use or verified field state. No per-motion scale sampling change, actual GPU timing, wet/dry motion, temporal ghosting/edge/reflection or HDR proof.

## Checks

```sh
node --test --test-concurrency=1 test/city-capture-metadata.test.mjs test/city-checkpoints.test.mjs test/city-archive.test.mjs test/city-gate.test.mjs test/city-profile.test.mjs test/city-walk.test.mjs test/gl-optics.test.mjs
node --check tools/city-review.js
node --check tools/city-capture-metadata.js
git diff --check
```

**46/46 tests pass** including nine new cases. New tests verify query forwarding for all three valid modes; reject invalid modes; distinguish actual transition from target and snapshot immutability; missing WebGPU actual; no invented build; schema namespace and distinct labels/weather; fail closed for unknown build proof; synthetic future verified-build fixture rejects stale ID/source/claim, wrong/missing weather, changed frame/transition; ordinary same-round unverified schema-3 resume remains available; driver integration verified by source checks. Test fixture never claims actual browser or IndexedDB execution. Independent rendering critic must reproduce, challenge and return task unless outstanding field evidence is supplied. Do not promote to cinema or mark done.

