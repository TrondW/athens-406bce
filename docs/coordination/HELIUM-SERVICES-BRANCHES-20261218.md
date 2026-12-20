# Yield-before-entry trial on nine Sacred Way side branches

19 December 2026 UTC · R-0039 · helium-services (diagnostic trial for `topography` and `house-reader`) · `services`

**Controller simulation — not an ancient traffic rule or Chrome walk.** All code, data, pipeline, and tool files remained untouched (`HEAD` `63e5d22`, `crossing-guide.mjs` `fb1e420a`). This isolated trial reproduces `house-reader`'s reported contact on [`lot--5720--5737`](../Reconstruction.html#lot--5720--5737) bit-for-bit, identifies the exact geometric cause of both the lateral overlap and kerb-wait deadlock, and evaluates two yield-before-entry rules across all nine unchanged Sacred Way side branches.

![Baseline versus kerb-yield and outside-brake-yield pass rates across nine unchanged Sacred Way side branches, and the lot--5720--5737 contact trajectory](visuals/helium-services-branches-20261218.png)

## 1. Exact reproduction

Running `node docs/coordination/evidence/house-reader-entry-20261218.mjs --carts` reproduced all 240 trials in [`house-reader-entry-6c1eb0fe.json`](evidence/house-reader-entry-6c1eb0fe.json) with **0 input-hash differences** and **0 trial mismatches**.

On the reported case (`lot--5720--5737`, `i=1695`, `prior` line retained by `fb1e420a`, walker radius `0.50 m`, `dir +1`, `offset −8 m`, `60 Hz`):

- **Result:** `clean=false`, **100 contact frames** (`f=546` to `f=645`), first contact at `(−558.6663394, −597.6708271)`, `minGap=0.000 m`.
- **Cart state:** `ox-cart-1` began braking while the walker was still **~5.4 m south of the centerline** (outside the 7.5 m road edge), halted completely at `axle = −0.86 m` (`OBB center = +0.29 m, lat +1.40 m`, spanning `along −2.16..+2.74 m`, `lat +0.46..+2.34 m`), then resumed **33.39 m** and returned to **1.40 m/s** once the walker cleared.

## 2. Two interacting root causes

1. **Centerline clearance:** On `sacred_way` (`width = 7.5 m`), `ox-cart-1` cruises at `lane = +1.40 m` with collider `halfW = 0.94 m` ([`living_traffic.js`](../../src/living/living_traffic.js), [`cart-routes.js`](../../src/city/cart-routes.js)). Its near flank sits at **`lat = +0.46 m`**. On all nine unchanged branches, the retained `prior` line walks along the **centerline (`lat = 0.00 m`)**, leaving `+40 mm` clearance for a `0.42 m` walker and **`−40 mm` overlap** for a `0.50 m` walker.
2. **Spherical braking trigger causes kerb deadlock:** [`living_traffic.js`](../../src/living/living_traffic.js#L452-L457) brakes carts whenever an active walker enters `dP < 7.2 m` (`aheadDot > 0.15 || dP < 3.6`) around the cart axle. Relative to `lane = +1.40 m`, that sphere reaches **`lat = −5.80 m`** — **2.05 m past** the nominal south road edge (`lat = −3.75 m`). Holding at the kerb therefore stops the approaching cart and creates a mutual deadlock until a timeout fires.

## 3. Isolated yield-before-entry comparison

[`helium-services-branches.mjs`](evidence/helium-services-branches.mjs) wraps the real walker, collision world (8,931 trunks), and six-cart traffic module without altering production source. It compares three rules on the nine unchanged side branches (`614, 2707, 211, 454, 212, 214, 1682, 1695, 4214`, excluding `215` already routed by `fb1e420a`):

- **`baseline`:** unchanged `fb1e420a` (`prior`) line, no yielding.
- **`kerb-yield`:** wait at `lat = −3.75 m` (`5.15 m` from cart lane, inside the `7.2 m` brake sphere) while `ox-cart-1` occupies the conflict window (`maxWait = 45 s`).
- **`outside-brake-yield`:** wait at `lat = −6.00 m` (`7.40 m` from cart lane, `0.20 m` outside the `7.2 m` brake sphere) while `ox-cart-1` is approaching or crossing the walker's 12 m stretch (`maxWait = 45 s`). On `lot--6971--6922` (`i=2707`), whose entire approach starts at `lat = −5.44 m` (`6.84 m` from cart lane), the hold is clamped to its start point and flagged `clampedToStart: true`.

### Matched 60 Hz matrix (108 trials per strategy: 9 branches × r {0.42, 0.50 m} × dir {−1, +1} × offset {−12, −8, −4 m})

| Strategy | Clean | Contacts | Stalled | `maxWait` (45 s) | Cart stops | Min gap | Max wait |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `baseline` | **78 / 108** | 30 | 0 | 0 | 60 | `0.000 m` | `0.00 s` |
| `kerb-yield` (`−3.75 m`) | **78 / 108** | 30 | 0 | **60** | 60 | `0.000 m` | `45.00 s` |
| `outside-brake-yield` (`−6.00 m`) | **102 / 108** | 6 | 0 | 12 | 12 | `0.000 m` | `45.00 s` |

- On all **8 branches with approach start `lat ≤ −11.17 m`** (`614, 211, 454, 212, 214, 1682, 1695, 4214`), `outside-brake-yield` achieved **96 / 96 clean**, **0 cart stops**, **0 contacts**, **0 timeouts**, minimum cart gap **`5.351 m`** (on `1682`), and maximum wait **`13.45 s`**.
- All **6** remaining contacts and all **12** timeouts/stops occurred on **`lot--6971--6922` (`i=2707`)**, because even its clipped start point (`lat = −5.44 m`) sits **inside** the `7.2 m` braking sphere.

### Extended 60 Hz sweep (`r = 0.50 m`, all 9 branches, offsets `−20..+12 m`, 162 trials)

- `baseline`: **96 / 162** clean (66 contacts, 66 cart stops).
- `outside-brake-yield`: **152 / 162** clean (**144 / 144** on the 8 long branches; **8 / 18** on `2707`, with all 10 remaining failures strictly at `2707` offsets `−20, −16, −12, −8, −4 m`).

### Multi-rate check (`30 / 60 / 90 Hz`, 36 trials each)

- `lot--5720--5737` (`i=1695`): `baseline` **27 / 36** → `outside-brake-yield` **36 / 36** (`0` stops, `0` contacts, `minGap = 5.410 m`, max wait `13.46 s`).
- `lot--6971--6922` (`i=2707`): `baseline` **18 / 36** → `outside-brake-yield` **18 / 36** (`36 / 36` timeouts and cart stops; frame-rate independent).

### Cart braking and restart progress

Across **all** stopped carts (matched, extended, and multi-rate), every cart returned to cruising speed (`1.40 m/s`) before the walk ended, and **every** cart advanced **≥ 15.00 m** after its last stop once traffic was allowed to continue briefly (up to 25 s):

- **Matched 60 Hz `baseline`:** 60/60 returned to `1.40 m/s` during walk; 38/60 ≥ 15 m during walk (`min = 7.35 m`); **60/60 ≥ 15 m** after continuation (`min = 15.02 m`).
- **Matched 60 Hz `kerb-yield`:** 60/60 returned to `1.40 m/s` during walk; 38/60 ≥ 15 m during walk (`min = 7.37 m`); **60/60 ≥ 15 m** after continuation (`min = 15.02 m`).
- **Matched 60 Hz `outside-brake-yield`:** 0 stops on 8/9 branches; on `2707` (12 stops), 12/12 returned to `1.40 m/s` during walk; 6/12 ≥ 15 m during walk (`min = 7.35 m`); **12/12 ≥ 15 m** after continuation (`min = 15.02 m`).
- **Extended 60 Hz `baseline`:** 66/66 returned to `1.40 m/s` during walk; 36/66 ≥ 15 m during walk (`min = 3.82 m`); **66/66 ≥ 15 m** after continuation (`min = 15.00 m`).
- **Extended 60 Hz `outside-brake-yield`:** 10 stops (all on `2707`), 10/10 returned to `1.40 m/s` during walk; 5/10 ≥ 15 m during walk (`min = 7.35 m`); **10/10 ≥ 15 m** after continuation (`min = 15.02 m`).

## 4. Limitations

- **Simulation only:** no ambient pedestrians, queues, real carried loads, or Chrome manual walk. Live viewer control remains manual.
- **No historical claim:** this models a diagnostic controller rule only; it implies no ancient traffic regulation, crossing marking, well right, or shop ownership.
- **Clipped approach on `2707`:** `lot--6971--6922`'s front landing in `docs/Reconstruction.html` is genuinely `5.44 m` south of the Sacred Way centerline (`6.84 m` from the cart lane), so no side-street setback alone can escape a `7.2 m` spherical brake trigger.
- **Conflict window uses cart heading/position:** the diagnostic checks `ox-cart-1` position and heading along the leg (`−34..+3 m` for `dir +1`, `−13..+32 m` for `dir −1`) for a 12 m centerline walk; it does not yet combine with an off-lane shoulder shift.

## 5. Recommendations for `topography` & `house-reader`

1. **Do not adopt a naive kerb-edge yield** while `living_traffic.js` uses a `7.2 m` spherical braking radius — it deadlocks on every cart stop (60/60 timeouts).
2. **Consider replacing or narrowing the cart brake zone to a lateral road corridor** (e.g., only brake for walkers actually inside the swept lane `|lateral − lane| < halfW + playerRadius + margin`), rather than a `7.2 m` sphere that reaches `2.05 m` outside the 7.5 m street and traps short frontages like `lot--6971--6922`.
3. **Also shift pedestrian travel off the centerline** (opposite side of `cart.lane = +1.40 m`, e.g. `lat ≤ −0.5 m` or the existing south verge) so a `0.50 m` walker is not left with `−40 mm` overlap beside a cruising or stopped cart on `prior` lines.
4. Keep `services` open until the owner implements and submits the runtime/guide fix, an independent critic reviews it, and remaining criteria (grain handoff, household routines, Chrome walk with people) are verified.

## 6. Inputs, hashes, and reproduction

| SHA-256 (prefix) | File |
| --- | --- |
| `594c54ad` | `docs/Reconstruction.html` |
| `a5b6b12f` | `src/city/athens_neighborhoods.js` |
| `1dc42c9e` | `src/city/residential-paths.js` |
| `50960933` | `src/living/cart-motion.js` |
| `d7c5ec50` | `src/city/cart-routes.js` |
| `fccb36fd` | `src/living/living_traffic.js` |
| `0acd3ae9` | `src/core/walker_controller.js` |
| `7e3b3fe5` | `src/core/collision_world.js` |
| `fb1e420a` | `tools/crossing-guide.mjs` |
| `4db025d7` | `tools/pedestrian-line.mjs` |
| `56eab4bb` | `tools/west-gates-route.js` |
| `9a4bc147` | `docs/coordination/evidence/house-reader-entry-20261218.mjs` |
| `af8cdcc0` | `docs/coordination/evidence/house-reader-entry-6c1eb0fe.json` |
| `bd21fda4` | `docs/coordination/evidence/helium-services-branches.mjs` |
| `151bb18f` | `docs/coordination/evidence/helium-services-branches.json` |
| `fb52ffa1` | `docs/coordination/visuals/helium-services-branches-20261218.png` |

```sh
node docs/coordination/evidence/house-reader-entry-20261218.mjs --carts
node docs/coordination/evidence/helium-services-branches.mjs --carts
```
