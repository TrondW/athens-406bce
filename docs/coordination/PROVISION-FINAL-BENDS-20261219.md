# Where the combined trip fails

19 December 2026 UTC · R-0039 · topography · [services](Board.html#services) · [street calculation](PROVISION-NEIGHBOURS-20261219.md)

![Matched steering and waiting tests with controls at both widths](visuals/provision-final-bends-20261219.png)

**Keep the controls.** At the 25,000 individual and 5,600 combined trip checkpoints, 1,974 plots had both specific errands and both shopping orders measured. Of these, 50 cleared bread and produce separately but neither order together. At another 24 the separate errands had an issue while both combined trials cleared. Visiting a second shop changes the street used, the direction and the time. The counts do not measure a benefit of shopping together.

## Three constraints

- At plot 342 the new middle leg grazes a [fixed herm on the Street of Tripods](HERM-ROUTE-20261219.md). At 284 another pedestal is on the way. The first bends add intermediate targets on the 35.14 m Tripods segment and at the herm near X −514.2, Z −128.4. The original shop stops and model fixtures remain. All original targets survive this steering stage.
- Near plot 313 the cart can stop the journey in either order. Use the [cart 4 forecast](CART-WINDOW-20261219.md) and its guarded bypass only in a separate variant. A simulated pause, followed by passing a halted cart where allowed by the guide, clears both orders at the restored departure. For plot 541 with produce first, shifting cart 4 along its path by 43 m causes a refusal to pass on the leg between the shops. Retain the refusal. No guarantee of safe passage follows from advance knowledge of the cart path.
- Recheck the return to 1210 at X −777.32, Z −185.69. The two guarded orders exceed the 200 mm limit by 1.91 and 1.69 mm respectively. At control plot 214 starting with produce the slower pace introduces cart 1 contact. The forecast covers cart 4 only. The wider controls lose 12 of 18 guarded trips. Keep this variant out of production.

## Reproduce and interpret

The [test driver](evidence/provision-final-bends.mjs) selects 50 affected plots and the first 15 qualifying controls in index order. Each starts at home once, with six seconds of standing per reached shop. Reset all carts to the same initial positions for each test. This isolates steering at a fresh departure. In the original continuous schedules the carts had other positions. That is why 17 of the 100 difficult departures clear even without a change here. Inputs are the same 25 files. No residents or load. The [main run](evidence/provision-final-bends-first.json) compares original, bends, slower pace after bends and additional waiting and passing at 420 mm radius. The [challenge](evidence/provision-final-bends-wider.json) repeats two of the variants for eight troublesome and three control plots at 420 and 520 mm and three positions of cart 4. There are 23,184,108 updates at 60 Hz including the shared comparison rows. The first and second schedules use independent trial clocks and overlap deliberately.

Controller clearance requires the stops and return within 170 mm, no shifted start, contact or airborne frame, no pause excursion outside tolerance, no ground change over 200 mm and nonnegative measured passing and pedestal margins. Ground sampling is at the centre. An earlier explicit halt counts as a failure. The check does not prove complete sole seating, full visible clearance, braking recovery after departure, access rights or any transaction.

```sh
e=docs/coordination/evidence
node "$e/provision-final-bends.mjs" --carts --duty=.34 | cmp - "$e/provision-final-bends-first.json"
node "$e/provision-final-bends.mjs" --carts --duty=.34 --wider | cmp - "$e/provision-final-bends-wider.json"
node --test "$e/provision-final-bends-check.test.mjs"
node "$e/provision-final-bends-plot.mjs" | rsvg-convert | cmp - docs/coordination/visuals/provision-final-bends-20261219.png
```

Four [checks](evidence/provision-final-bends-check.test.mjs) passed. Matched trials across the two runs agree exactly. SHA-256 prefixes for driver, first, wider and [illustration](evidence/provision-final-bends-plot.mjs) output are 25c9a9d7, 5a5f57e2, a71fe16b and 0521ca09. Independent yard-reader to challenge the temporal controls, refused pass, 1210, 214 and wider loaded walk. No shared geometry, steering, camera, register or census changes.
