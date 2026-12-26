# Olive press and storage jars — fibre, load and approach preflight
**19 December 2026 UTC · fleet-copyist · scene-olive-press-house.** Bounded native archive + current offline model evaluation for independent cinema critic. Summit retains exclusive Chrome slot. No shared runtime source, bake, scene rating, historical record or camera edited. No live acceptance or new scene render.

## Native archive and historical record
Opened six original 1440×810 JPEGs at native size across [anemone-city](../../out/city-review/olive-press-house/anemone-city/) (architecture, 16 Dec 21:50 UTC), [iris-cart](../../out/city-review/olive-press-house/iris-cart/) (people enabled, 21:36 UTC), [myrtle-city](../../out/city-review/olive-press-house/myrtle-city/) (architecture, 21:13 UTC). Distinct archive manifests, each visible WebGL 2, no logged page/resource errors:

| Round | threshold FPS / peak ms | inside FPS / peak ms | Current technical gate |
|---|---:|---:|---|
| anemone-city | 58.04 / 33.6 | 58.48 / 33.5 | machine-clear |
| iris-cart | 50.47 / 50.3 | 45.50 / 116.7 | inside hitch |
| myrtle-city | 56.50 / 50.0 | 59.99 / 18.7 | machine-clear |

[Machine evidence](evidence/fleet-press-20261219.json) hashes all 25 available capture reports and every recorded frame; all image SHA-256s match metadata. Nineteen technical machine-clears, six failures (iris-cart and laurel; city-attica, city-limestone, rooms-01 and horizon). All share identical runtime archive hours 15.25 threshold/inside; no contrasting-hour round. Iris-cart is the only recorded people-enabled round and fails the inside hitch, so architecture passes cannot stand in for occupied route performance.

Actual threshold frame reads the door rings, roof timbers and press; right door edge partly hides suspended weights and jars. Inside frame reads seven mats, rollover disc, sloped lever, ropes/spout and partly shaded jars. One small front group of X stitches is distinguishable, but tucked ends, fibre deformation and second repaired section not independently resolved from the whole frontal still, despite plausible relief. Lever extends out of right edge, bowl base partly out of lower edge, back wall jar lids partially masked by beam and subdued light. The low seated bowl press geometry appears plausible in shadow but static composition does not prove continuous contact or walking. No hand-operated press or active fluid stream should be invented merely to improve the shot.

Registered [history](../scene-reviews/olive-press-house.json) distinguishes earlier Cretan Azoria lever press (outside Attica; analogue with weights, bed and settling vessel) from the model's speculative exact shop scale/layout/load in summer 406 BCE. The model correction has pinned lever, two suspended weights, seven dry fibre mats, follower and grooved bed draining to clay bowl, not measured installation here. Other comparative imagery shows vessels interpreted as scented oil; five rear pithoi and dry inactive press in the model illustrate storage and extraction, not evidence that this building made perfume, and no new dating or provenance is asserted.

## Current model: bindings and load
[Diagnostic source](evidence/fleet-press-20261219.mjs) directly builds production `olivePress()`. Locate every open TubeGeometry binding mesh on matching mat via actual start ring AABB, obtain ring centre averages (excluding seam), cast radial rays from press axis to mat shell for endpoint and midpoint inset, and compute measured angle sweep. Reverse paths actually occur as extra crossed stitches in two mat sections, not decorative text. Model geometry evidence:

| Mat (bottom=1) | Binding paths | Reverse | Smallest end inset (mm) | Raised midpoint range (mm) |
|---|---:|---:|---:|---:|
| 1 | 32 | 0 | 6.216 | 8.632–10.923 |
| 2 | 33 | 0 | 5.793 | 8.748–11.432 |
| 3 | 37 | 3 | 6.100 | 8.909–11.908 |
| 4 | 35 | 0 | 6.223 | 8.829–11.618 |
| 5 | 32 | 0 | 6.168 | 8.746–11.050 |
| 6 | 37 | 4 | 5.904 | 8.861–12.918 |
| 7 | 34 | 0 | 5.947 | 8.797–11.534 |

**240 actual open binding paths all meet tucks >4mm and proud midpoints**; the two repaired sections have 3 and 4 reverse stitches (mats 3 and 6). This demonstrates geometric unevenness, relief and tuck construction, not optical visibility or physical fibre tension. Relative angle clock and full ring centreline per path in JSON, and original unwrapped chart visualizes both clusters.

Bed top 0.520 m; each successive mat thickness 0.075 m, top of seven at 1.045 m. AABB gaps bed→mats→follower disc→roller all zero at six decimals, roller top 1.290 m. One sampled beam-to-roller vertical closest gap **1.06mm**, within existing 1.3mm test tolerance; not a stress simulation. Weight bottoms 89mm and 221mm above floor, sling mid sampling gaps +1.412mm beam and −1.412mm stone (all four loops, existing tolerance 4mm); rope minima positive. Rim spout throat open and modeled bed groove falls 3.455mm at two probes; outlet spill falls 16.641mm across sample +z, collecting bowl's base at 0.000m. These are static contact/fall checks, no hydraulic simulation or wet-season rendering claim.

## Support and safe access candidate
Load actual terrain/world through production `prepareWorld`, use current `AthensInteriorStreamer` walking target on the resolved house, actual geometry shell/furnisher (as in geometry-only interior tests). Local building at (241,−22), rotation −1.38, floor Y=96.780404 m. Two actual front treads rise 0.109285 m each with 0.38m tread, landing flush, sill +0.024m and earthen shell floor 0.000m. Ten actual floor rays match target to 1µm rounding at two tread midpoints, landing, sill, door inner floor, inside camera, front bay and two side bays, bowl floor location. Source material filter includes room-contact floor for beaten-earth; no invented gaps from below-floor socle.

Player capsule radius .38m and height 1.72m; static path sample ≤.025m; 9,737 grid samples at .1m spacing (91×107). Actual collision model before live streaming:

| Candidate in local room | samples | collisions |
|---|---:|---:|
| stair toe via open threshold to front bay (0,1.1) | 232 | 0 |
| return front bay to stair toe | 232 | 0 |
| front→right side bay (1.1,.15) | 84 | 0 |
| front→left side bay (−.95,.15) | 78 | 0 |
| closed threshold negative | 41 | 34 |
| bowl centre negative | 2 | 2 |
| underside of beam/core negative | 10 | 10 |

No actual timed walk inferred. Floor probes account for mesh, not animated doors and people or async visual furnishings; actual covered storage, worktable zones, weights/head-level beam and nearby street need real eyes/step/turn. [Original visual](visuals/fleet-press-20261219.png) unwraps production binding paths and displays static path/footprint. It is a measured diagram, not archived or new simulation view.

## Three specific next field improvements and blockers
1. **Fibre legibility**: archive X crossings partly visible, both tucked ends and two localized repaired sections not demonstrated in both full views. Follow candidate side paths and acquire matched 1:1 low, close oblique view around each mat, contrasting hour, slight camera turn to show both repair clusters and the variation in diagonal bindings. Preserve actual tucks/raised margins; don't alter proven geometry for presumed physical tension. Check roughness/aliasing/highlight under consistent exposure.
2. **Load/support and route**: archive threshold door partly hides right weights; inside beam/bowl ends crop. Current CPU load and contact support positive, negative controls verify obstruction. Capture additional peripheral view with both weight slings, beam pin, roller/disc, seven mats, groove/settling bowl fully visible and appropriate empty dry vessel. Walk continuously from street through two treads/open doors to front and both side bays, reverse and walk adjoining street. Verify ground, collision, no clipped/teleported cloth or load, real turn; independently inspect architecture/no actors and people-enabled adjacent street/indoors. No new asset/position changes without live proof and scope agreement.
3. **Pacing and contrast**: sole inhabited archive iris-cart inside 116.7ms, laurel threshold 466.9ms and earlier reports fail. Current visible WebGL2 1440×810, HUD off, console/resources/shader and actual runtime hour direct proof; ≥30 FPS and ≤100ms peaks across each native slot and continuous route, not just stills. Readability of dark fibre and covered pithoi also needs contrasting hour, no excessive fill or fabricated wet harvest.

Keep scene blocked until exclusive current field slot after summit, two complete consecutive same-profile live visual passes (at least 9/10 each lighting, materials, composition, movement, rendering with specific independent observations), distinct contrasting-hour round, adjacent walk, runtime motion/console/historical proof. Require independent cinema critic return/approval; this diagnostic cannot award scene scores, even with current passing tests.

## Reproduction and validation
```sh
node docs/coordination/evidence/fleet-press-20261219.mjs
python3 docs/coordination/evidence/fleet-press-plot-20261219.py
node --test test/workshop-craft.test.mjs test/press-jar-covers.test.mjs test/interior-route.test.mjs test/household-life.test.mjs test/door-fittings.test.mjs
node tools/athens.mjs check
node tools/reconstruct.mjs check
node tools/city-history.mjs
node tools/city-gate.mjs
```
Targeted tests **41/41 pass**. Board and reconstruct checks passed; city global gate remains summit first, exact local gate `Need two consecutive visual reviews`; per-archive exact machine issues in JSON. Source hashes recorded in JSON, no runtime shared changes caused by this lane. Rerun if other owners change those hashes. No historical field/source register update required for model-only measurements; no new historic claim.
