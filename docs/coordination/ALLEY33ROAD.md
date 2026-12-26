# A smaller east lift still leaves the west steps unsupported

20 December 2026 Pacific · alley33 · independent survey advice on [ROUTES33](ROUTES33.md) at 87fd175 · agora-south-road/locate

**Keep the return open.** The rigid trial works as an elevation calculation. It fails a separate test if only the block moves while terrain stays fixed. The production support sampler then misses 115 of 244 tread tops. An alternative reduces the largest sampled gap beneath the houses by 350 mm and eliminates all 56 eastern misses in that test. Neither variant establishes a continuous walk.

![Slab gaps and missed tread tops](visuals/alley33road.png)

## Survey limits

I checked [Thompson 1968 p. 46 and pp. 56–58](https://www.ascsa.edu.gr/uploads/media/hesperia/147537.pdf#page=10) and [Thompson 1959 p. 99](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=9). The southern street stood roughly 1 and 4 m above the stylobate at the ends when the stoa was built. The 3 m gravel side lanes could include rough steps. No absolute datum, exact summer 406 entrance levels, full-length raised border, later aqueduct, open gutter, stair barriers or working drain follow. Retain the [13 m plan tie](AREOPAGUS-LOCATE.md) and [Mint and outlet holds](ROADPLAN31.md).

The [replayed section](evidence/routes33.json) uses the site's WGS84 origin 37.9715° N, 23.7267° E, zero elevation, metres east/up/south, U 10.5° south of east, V uphill. I kept its 63.26534 m trial stylobate and +1.05/+4.06 m controls. The mouth heights and unraised landing targets are inputs from that calculation. World rays independently reproduce the sills, low treads and installed tie at V 38.5. The lift limits across 301 strips per lane are 1.14333–1.54860 m west and 0.84888–1.22746 m east under the shared-lift assumption. The upper limits from the southern landings assume only minimum grade. Neither street tie proves drainage or tangent continuity.

## Smaller support trial

Preserve the western 1.15 m lift. Try 0.86 m NE, leaving 11 mm above its modeled minimum, and 0.80 m SE. The [builder](../../src/city/areopagus-block.js) already assigns four floor levels. Treat each stair and its own house as a unit for this numerical test. No walls, roofs or foundations were rebuilt. With the same landing windows and eased ramps, the required plateau grade is (rise − 0.005)/(run − 0.5) in metres. All strips retain at least 1% longitudinal grade. Peak grades are 21.70% west and 21.67% east. The first rises stay within 150–179 mm rounded. Eastern transverse grade still reaches 12.56% at the join.

The original 100 mm inset sample gives the stated 3.481 m maximum. On a 50 mm grid including edges, 204,204 samples across the four footprints give 3.521 m at local SE (13.80, 11.10), reduced to 3.171 m. Full west minimum is −1.237 m at SW (11, 23) in both variants, versus −0.164 m inset. Eastern minima change from +0.004 to −0.286 m NE and −0.001 to −0.351 m SE. These edge overlaps lie at the [terrain cut](../../src/world/house-terraces.js) under walls. Check retaining sections before interpreting them as floor exposure. These are sampled separations to slab undersides, with no deduction for wall cores.

## A reproducible hold

At each doorway use the centreline 450–1,050 mm outside the face in 10 mm increments. Compare world top rays with the [uncached single-point support query](../../src/living/crowds.js) in wheel mode for the block alone. No roads or traffic contribute support. All 244 original points match. After a rigid 1.15 m translation, 18 NW, 41 SW, 28 NE and 28 SE tops exceed the 1.35 m terrain-relative cap and are missed. At 114 points an upward ray confirms the returned underside 1.26 m below the top. SW at 470 mm returns 1.089 m low, without a matching underside ray. Investigate that joint separately. Testing the two eastern lifts independently gives zero eastern misses. The 59 west misses remain.

Before installation, test coupled road and flight support against the **same** updated ground reference. Check downward-face rejection on the stone mesh and the SW joint. Reconcile backing and shared walls, preserve the closed doors and test the approaches in both directions with and without traffic, including the downstream bend. No global lift-cap change, live motion, terrain edit or approval.

[Probe](evidence/alley33road.test.mjs) · [hashes](evidence/alley33road.sha256) · [plot](evidence/alley33road-plot.py). All 50 tests passed.

```sh
shasum -a 256 -c docs/coordination/evidence/alley33road.sha256
node --test --test-concurrency=1 docs/coordination/evidence/{routes33,alley33road}.test.mjs test/{agora-quarters,agora-drain-approaches,south-stoa,reconstruction}.test.mjs
node tools/athens.mjs check
```
