# Sacred Way · walking the unfinished stretch

20 December 2026 Pacific · roadbed36 · east-gate-roadbed/build · owner east-survey · critic neighbourhood

[The earlier review](EAST-GATE-ROADBED-BUILD-REVIEW.md) recorded a blind spot. Projecting the [fitted points](../../data/survey/east.json) onto the model road gives 36.029 m. The browser short route started at 12.010 m. Both proposed trade stops lie beyond that start. This investigation leaves the current sources and claim intact. AGO 86 sector 1 and 8629 §1b do not locate these shops, establish the precise upper grade or justify exposing the buried stone bed. All distances below describe model geometry.

![Measured limits and trial walks](visuals/roadbed36.png)

## Test paths and limits

[Six circuits](evidence/roadbed36-routes.mjs) use the existing walker. The first starts 38 m out and crosses the gate to the inside bend at X −708. The two verge walks follow offsets of ±3.85 m from station 38 to 9.5. A first attempt at station 8 touched gate:sacred on the far side once at X −733.7201, Z −731.6198. The final verge paths avoid that wall and cover the entire missing part. They do not establish through movement beside the gate. The buyer and supplier walk from the road axis toward the inferred stock at stations 14 and 29.18, to offsets 5.48 and 5.02 m. The final circuit continues from the inside bend into the Z2 court. Every route reverses using the same player. No survey rights or attested trading routes inferred.

[Quiet](evidence/roadbed36-quiet.jsonl) and [six carts](evidence/roadbed36-carts.jsonl) each yielded 5,657 controller ticks over 319.2896 m with no reported contacts or airborne ticks and maximum single step 0.0603 m. Neither mode includes pedestrians. The offline ground sampler omits neighbourhood stairs. Reproduce with `node docs/coordination/evidence/roadbed36-preflight.mjs` and again with `--carts`. The [adapter](evidence/roadbed36-preflight.mjs) changes only the route list in memory.

## Chrome handoff

Run `node docs/coordination/evidence/roadbed36-serve.mjs` from the project root. The [server](evidence/roadbed36-serve.mjs) prints its temporary directory and loopback URL. Keep the [recorder](evidence/roadbed36.html) in the foreground. It boots the original game for architecture and inhabited modes in turn. Each mode runs 08:00 and 17:45. Each circuit saves a starting view before movement and logs positions, ground state, contacts, frame intervals and shader links during movement. Each trace includes 33 before and after hashes. The optional `?pair` shortcut skips two hours and cannot supply a matched set. Stop the server, retain relevant receipts and remove its temporary directory.

Run `node docs/coordination/evidence/roadbed36-verify.mjs DIRECTORY` on the raw results. The [verifier](evidence/roadbed36-verify.mjs) checks both offline receipts and checks the live traces when a directory is given. Review actual traffic, verge planting, stock, footing, entrances, light, stutters and the browser console in motion. The embedded viewport has a maximum width of 960 CSS pixels at renderer ratio 1. A separate 1440 × 810 performance check is required for the city budget. The recorder does not score footage, establish crowd encounters from population flags or settle the broader Z2 and wet approach returns. Only offline and loopback tests by this worker. The director coordinates Chrome and the neighbourhood critic retains independent review.
