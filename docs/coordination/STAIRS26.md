# A passing cart on the southwest ascent

19 December 2026 Pacific · roads-f024/build · stairs25 for topography · 7e937dd plus local changes

**Walking straight across the Peripatos can trap the walker against cart 3.** At a 218 s traffic head start, the walker reached the upper control, met the cart on the return near (−201.86, 57.94) and failed to finish within 145 simulated seconds at both 30 and 60 Hz. A 245 s shift caused contact on ascent near (−204.58, 58.69) at both rates. A zero head start missed the encounter entirely.

![Controller waits and minimum cart gaps](visuals/stairs26.png)

## Trial movement

The [offline run](evidence/stairs26.mjs) loads the [corrected static fit](STAIRS25.md) with animal placements, 8,931 tree colliders and all six moving carts. Each case starts with fresh traffic, advanced without a walker in 50 ms steps. During the walk, normal player braking, dynamic collisions and normal acceleration remain enabled. The hold controls are (−212.6,70) outbound and (−192,53) returning, away from the crossing near (−203.937,58.646).

Within 0.4 m of the hold point the trial releases forward input while a cart collision centre is within 16 m of the crossing and has yet to pass it by 3.5 m along its heading. Once clear, forward movement resumes. The [12 runs](evidence/stairs26.json) include six matched pairs. Both rates completed all three adjusted round trips with zero contacts and airborne ticks. The two encounter shifts required 5.23–7.58 s of waiting. Minimum observed plan clearance from the player capsule to any cart collision box was 5.12 m after intervention. Neither zero-shift walk incurred delay.

## Constraints and next check

Laura Ficuciello, *Le strade di Atene*, SATAA 4 (2008), [p. 92, §2.14.5, nos. 24–26 and n. 539](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=92), supports a pedestrian approach under the Nike bastion. The summer 406 BCE fit remains uncertain by 35 m. Do not infer a cart service on 24, specific paving, priority rule, exact tie to 25 or measured ancient waiting area. The crossing and ox-cart movement are model hypotheses.

Keep open for independent nearby-phase and lateral tests, visible clearance including cargo, approach sightlines and live D09 walks with people. The controller has direct cart-state access. A person at the holding point may be unable to see the cart. No default code, new street, Chrome, bake or approval.

## Reproduce

Use the project root with local assets and no timing reservation. The replay checks the pacing journal and traffic pause flag throughout. Keep only a complete successful run. Each argument specifies simulation Hz, traffic head start in seconds and whether to yield.

```sh
node --single-threaded --v8-pool-size=1 --max-old-space-size=2500 \
  docs/coordination/evidence/stairs26.mjs \
  30,0,0 30,0,1 30,218,0 30,218,1 30,245,0 30,245,1 \
  60,0,0 60,0,1 60,218,0 60,218,1 60,245,0 60,245,1
node --test docs/coordination/evidence/stairs26.test.mjs test/cart-motion.test.mjs
```

Thirteen tests passed, including [input hash](evidence/stairs26.sha256) and archived result checks. The test command alone reads archived traffic results.
