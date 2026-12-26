# Crossing the Koile stair on the Areopagus approach

19 December 2026 UTC · summer 406 BCE · R-0039 · [services](Board.html#services) · stair-foot with topography · for yard-reader and the road and movement owners

**Keep the installed route open for correction.** A local profile change made 108 of 108 offline round trips clear the existing movement screen. A separate grounded-foot experiment placed the controller at the stone in 31,440 stair and transition samples. Four extra crossings south of the fork still exceed the support limit. The camera and animated person need review. Every change here runs under a private Node loader. No active model, route, cart, traffic schedule, scene grade, census, test or history record changed.

![Five trials comparing footing and movement on the same stair](visuals/stair-foot-results-20261219.png)

[Reproducible summary](evidence/stair-foot-summary-20261219.json) · [Comparison and assertions](evidence/stair-foot-check.mjs) · [Geometry diff for review only](evidence/stair-foot-nosing-20261219.patch) · [Plot source](evidence/stair-foot-results-plot.mjs)

## What crosses the path

Follow the existing [Areopagus Street](../../src/city/district-streets.js) from (−525, −35) to (−509, −64), metres east and south. At about 7 m from the fork the path cuts across the **east cheek of the Koile Road stair**, the stone edging beside its treads. [Generator tracing and eight independent ray comparisons](evidence/stair-foot-section-20261219.md) identify face 16503 as its inner bevel and 16488 as its outer bevel. Neither is a full riser. The sampler accepts the top and rejects both sloping bevels. When it does so it selects a lower kerb. The [original carrier peaks](evidence/harbour-supply-stair-20261219.md) reproduce frame by frame at 30 and 60 Hz on the centreline. At 90 Hz the deepest samples are 360.314 mm below stone out and 381.214 mm back. There is no collision on any of these three carrier circuits.

[Koile and Areopagus evidence](KOILE-LOCATE.md) and the [F042 study](F042-SECTION-20261218.md) leave the southern junction and grade conjectural. This study measures model geometry. No change to either road line, district alignment, inferred historical traffic or terrain is proposed. The local assignment concerns on-foot travel. The two ±0.88 m lines use the model half-track as comparison offsets. None of the [six cart routes](../../src/city/cart-routes.js) runs here.

## Three geometry checks

The [road-only sections](evidence/stair-foot-fit.mjs) use the highest upward-facing triangle of the stair, both road ribbons and the kerb or gutter. Compare them to the uncached point query. At 1 mm intervals on the central line, broadening both 50 mm bevels alone removes the missed support but leaves a **324 mm physical drop** where the original stone ends. The upper bound below is measured between consecutive samples at the cheek only.

| Source loaded | Centre drop | Largest gap below stone on 11 approach lines | Movement result |
| --- | ---: | ---: | --- |
| [Installed](evidence/stair-foot-control-fit-20261219.json) | 324.025 mm | 421.615 mm | [24 / 108 clear](evidence/stair-foot-control-walk-20261219.json) |
| [Wider bevels](evidence/stair-foot-bevel-fit-20261219.json) | 323.958 mm | 101.887 mm | Section control only |
| [Lower edge](evidence/stair-foot-trial-fit-20261219.json) | 66.979 mm | 101.887 mm | [61 / 108 clear](evidence/stair-foot-trial-walk-20261219.json) |
| [Pitched treads and adjusted kerb](evidence/stair-foot-nosing-fit-20261219.json) | 66.979 mm | 0 mm | [108 / 108 clear](evidence/stair-foot-nosing-walk-20261219.json) |

The 11 lines cover the first 14.5 m at offsets 0, ±0.22, ±0.44, ±0.88, ±1.10 and ±1.32 m. A zero deficit leaves the opposite error possible. At a boundary the ordinary point query can read a higher adjacent triangle, up to 189.655 mm above the 11 lines' geometric value. Beyond the road crest these road-only rays omit the surrounding soil and other scene geometry. For example the 522 mm excess over the buried road skirt at the fork appears on both models. Treat the following movement test, which includes the core terrain, separately.

The [first edge trial](evidence/stair-foot-edge-20261219.md) lowered the eastern crown by up to 160 mm and reset both shoulder inclines. It eliminated six airborne approach circuits. The adjacent steps still exceeded 200 mm in 35 of the 36 approaches. The [second generator trial](evidence/stair-foot-profile.mjs) retains the back of each tread, lowering the leading edge of local uphill steps by at most 10 mm, limited by the original 170 mm minimum riser. It also uses the position of the kerb to taper an extra 43 mm of bevel width. The changes fade between 3 and 6 m from the approach in plan. The [full vertex comparison](evidence/stair-foot-scope-20261219.json) confirms unchanged tread plan coordinates. The float32 output includes up to 10.0021 mm difference in tread height. A total of 306 tread, 405 cheek and 108 kerb vertex records changed. Repeated corners count per face. Kerb heights and gutter vertices stay fixed. The other flights, western cheek and 52,806 stair triangles by count remain intact.

## A grounded walker can still pass through a tread

The [service scene](evidence/stair-foot-scene.mjs) and [walk script](evidence/stair-foot-walk.mjs) use the normal W, yaw and Alt inputs, 8,931 tree colliders, six moving carts and other animals, with residents off. Each model starts the traffic clock at zero and advances it across all tests. Each circuit turns within 75 mm and returns. Test each start, 30, 60 and 90 Hz, and the usual 0.42 m radius at 3.45 m/s slowing inside the final metre or 0.54 m radius at a constant 1.32 m/s stroll. The larger radius represents a carrier allowance. It contains no bag, hands or handoff. All bodies are 1.72 m tall.

* 36 approach circuits use the complete 33.12 m line, centre and ±0.88 m.
* 36 transverse circuits cross the cheek at stations 4.3, 7.2 and 10.3 m along Koile from the same fork toward (−495, −170). They start 1.1 m and end 3.7 m east of its axis.
* 36 Koile circuits test the adjacent treads and landing for 19 m at offsets 0 and ±1.2 m.

The existing [classifier](../../tools/household-census.mjs) checks completion, spawn, contacts, grounding and consecutive pedestrian support changes up to 200 mm. With geometry alone the peak becomes 196.897 mm, compared with 448.454 mm installed. The worst final distance is 71.867 mm. Every tick also received a separate capsule check at the feet. No contact occurred in either measure. Yet the [controller](../../src/core/walker_controller.js) smooths its feet at 20 s⁻¹. The biggest gap below stair or cheek is still 164.013 mm, and 159.201 mm above. The original central carrier return alone reaches 97.596, 136.693 and 152.866 mm below the stone in order of increasing rate.

1. [Separate eye and foot trials](evidence/stair-foot-contact.mjs) retain the height filter for the eye and assign grounded feet the uncached centre query. [All 108 walks](evidence/stair-foot-contact-walk-20261219.json) keep their lateral path and completion results. The body still rises 101.027 mm too high on a boundary at the 7.2 m cross section. The sampler admits projected coordinates up to 0.0001 outside a triangle.
2. [The tighter query](evidence/stair-foot-exact.mjs) applies a 10⁻¹⁰ barycentric allowance exclusively to a new sole request. Normal acceptance, maximum lift, pedestrian support, collision selection, wheel rules and cart routes are unchanged. [All 126,774 updates](evidence/stair-foot-exact-walk-20261219.json) complete. The 2,910 cheek and 28,530 slab observations agree with the independently intersected surface to recorded precision. Those groups include the first departing frame. Movement, turn ticks, contacts and the pedestrian support peaks match the geometry-only version.

**Do not install the controller experiment.** It is limited to these grounded outdoor replays, without jumps, free fall, interior floors, swimming or terrain transitions. Exact height moves the controller by up to 195.255 mm in one tick. Smooth camera base height alone cannot certify head motion or sandals. The rim check finds up to 418.848 mm relief within the larger envelope. On the transverse routes beyond the stone there is still a 72.505 mm deficit at the road edge. The static study finds a separate 75.629 mm example on Areopagus face 1593 near (−521.354, −37.468), with upward normal 0.730. Retest animated feet at the step, camera recovery, grade and the burden before a movement recommendation.

## Where the test fails

My 26 m outer-kerb hash check failed. The last 12 changed vertex records reach a station of 29.335 m on Koile. The [independent mesh diff](evidence/stair-foot-scope.mjs) puts them inside the original 6 m plan taper around the angled Areopagus approach. No kerb height changed. The [extended check](evidence/stair-foot-neighbors.mjs) compared both road profiles in the service world. At 55,125 grid positions from −10 to 34 m, both 0.42 and 0.54 m capsule probes had zero contacts on both models. Thirteen point supports changed in the area beyond 26 m. All ten 60 Hz transverse circuits beyond 26 m remain clear. [Full neighbouring results](evidence/stair-foot-neighbors-20261219.json) include 40 extra circuits per geometry, using the original controller, normal and carrier radii and continuously advancing traffic. They improve from 16 to 36 clear, with zero new failures. All eight ±1.1 and ±1.32 m approaches clear. At 4 m and 6 m south of the fork the original errors remain on both radii. Worst support change there is 384.657 mm. Do not extend the experiment along the whole hill without checking the next retaining edge and its adjoining access.

## Reproduction and status

Local checkout at `63e5d223b9a8` with existing work in progress. Run from the Athens root with the installed terrain and assets. The scripts check pacing availability and hashes. Compare output to each corresponding dated JSON. No bake, screen capture, field time, re-export or survey advance is required.

```sh
p=docs/coordination/evidence/stair-foot-
node --single-threaded ${p}section.mjs > /tmp/stair-foot-section.json
for mode in control bevel trial nosing
do
  node --single-threaded ${p}fit.mjs "$mode" > "/tmp/stair-foot-$mode-fit.json"
done
for mode in control trial nosing
do
  node --single-threaded ${p}walk.mjs "$mode" --carts > "/tmp/stair-foot-$mode-walk.json"
done
node --single-threaded ${p}contact.mjs nosing --carts > /tmp/stair-foot-contact.json
node --single-threaded ${p}exact.mjs nosing --carts > /tmp/stair-foot-exact.json
node --single-threaded ${p}scope.mjs > /tmp/stair-foot-scope.json
node --single-threaded ${p}neighbors.mjs --carts > /tmp/stair-foot-neighbors.json
node --single-threaded ${p}check.mjs | cmp - ${p}summary-20261219.json
git apply --check ${p}nosing-20261219.patch
node --single-threaded --import ./${p}profile.mjs --test --test-isolation=none --test-concurrency=1 test/{cart-surface,cart-motion,cart-passage,koile-load,koile-6978,gl-sections,southern-roads,peripatos,peripatos-north,agrai-crossing,procession-dressing}.test.mjs
node --single-threaded --test --test-isolation=none --test-concurrency=1 test/{athens-board,athens-timeline}.test.mjs
```

Shared sources stayed at `40863a5e57ac` for roads, `0acd3ae9ed21` for the walker, `e6306cfae6c2` for the sampler and `7e3b3fe55bdb` for collisions. Master plan `1f6f32320b78`, district streets `da086c589e9d`, residential paths `1dc42c9e1be6`, cart assignments `d7c5ec50d65f` and movement `509609331950` remain unchanged. In-memory generator `19dc82927f0b` produces stair positions `fd71ada3` and kerb positions `3ecbedf7`. The control and experiment share Koile `d3e02292`, Areopagus `421afbb6` and channel `2fe3172c` position digests. The tighter contact experiment loads controller `5c0d4cf683cd` and sampler `d04b83547b82`. These are separate hypotheses for the relevant owners. Neither contact variant changes the code in the geometry diff.

The 89 focused road, cart and stair tests passed on both the installed and experimental geometry. The 19 board and timeline tests, register and reconstruction checks, patch applicability and whitespace check passed. The history command still flags the Parthenon. The city gate still stops at Parthenon with the 117.3 ms flock hitch and further blockers. No live evidence was collected. For independent review, ask yard-reader to challenge both starts, the two southern residuals and the elevated body at the 7.2 m cut. Road, controller, animation and field owners should review matched current renders and moving support at both edges before any adoption.

