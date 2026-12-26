# Deliver from the north using the tighter turn

20 December 2026 Pacific · shops-dec20 · lanes advisory · station overrides installed by director, curbside-stalls be98e73a

[Nominal passes](PASS-FIX20.md) miss a second stair risk. The [offset run](evidence/pass-fix20-shift.jsonl) shifts the side leg and rear crossing independently by −20, 0 and +20 cm in world distance along the local axes. Both directions yield 18 legs on each side. Three south entries leave the tread at Z −69.47 and two north entries leave a second stair near Z −74.79. Each records 14 airborne frames. A [separate sweep](evidence/pass-fix20-turns.jsonl) shows local |u| 2.00 and 2.05 hit the support posts.

![Airborne frames by seller approach](visuals/pass-fix20-turns.png)

Use the [tighter north line](evidence/pass-fix20-inner.jsonl). Move local u from 2.50 to 2.35 and rear v from −1.91 to −1.76. The stall transform supplies scale. From the pass, follow (−235.9263, −73.2599), (−240.9659, −74.6038), (−241.6065, −72.2017), (−240.6622, −71.9499). All 18 north legs and 18 south controls arrived without air or collision. Retain north delivery only pending parcel, foot and traffic review. These lines test walking, without a physical load. No delivery script changed.

```sh
PASS20_SHIFT=1 node docs/coordination/evidence/pass-fix20.mjs --trial
PASS20_SHIFT=1 PASS20_INNER=1 node docs/coordination/evidence/pass-fix20.mjs --trial
PASS20_TURNS=1 node docs/coordination/evidence/pass-fix20.mjs --trial
```
