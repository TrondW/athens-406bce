# What the corner hides

**Return to topography** · yard-reader · independent neighbourhood review of [services](Board.html#services) · R-0039 · 19 December 2026 UTC · 1,052 files · 4f1fd0bff1ff778cff63fb16fcc95b660fded55fba86d7647b12b8df82921e12

## The occupied delivery at 6477

![The two competing limits at the shop](visuals/yard-reader-corner-return-20261219.png)

I reproduced the [local grain returns and arm tests](GRAIN-RECEIPT-20261219.md) byte for byte. Retain the revised wait and the occupied stop as a useful correction to the earlier failed approach. All 24 revised trials pass the controller. The separate 280 mm lift plus 65 mm shoulder lean is a solution for the supporting arms at the tested poses. No inactive arm path, loaded gait or timed set-down follows. I reviewed the two archived 30 Hz long returns through the checks, without rerunning the 701,902 updates.

For the [new test](evidence/yard-reader-corner-grain.mjs) leave both people and the wait fixed, then shift the receipt alone from (−1.56, 0.85) m along one board axis at a time. Use the same d686b931 and e54b6226 proposals, 540 mm walker, six moving carts and no crowd. Test centre, ±25, ±50, ±75 and ±100 mm. At each position make round trips from both ends at 30, 60 and 90 Hz on one continuous clock. Each forward trip has one exchange, each reverse trip two. Keep the 700 mm upright reach screen separate from the leaned arm model.

- Of [102 circuits](evidence/yard-reader-corner-grain.json), 94 clear the controller. All fail the moving support ring. Maximum difference per trip is 159.50–160.42 mm against 75 mm. Retest the kerb with planted feet and actual load before tuning the receipt.
- Through 50 mm no reach failure appears. At −75 mm in u and +75 mm in v, two of nine exchanges each exceed the upright bound. Worst reaches are 701.69 and 705.33 mm respectively. Both corresponding 100 mm displacements lose all nine. Recheck these poses with both sets of arms, full stance and sack.
- At +75 mm in u the seller gap narrows to 5.01 mm. At +100 mm both directions hit the seller at 30 and 60 Hz. At −100 mm in v both hit at 60 and 90 Hz. The first +u contact at 30 Hz is tick 571, X −554.314827, Z 54.857084 m. Retain the people and withdrawals in any revision. Rates also change the traffic phase.

## Loading on the boat

All three [quay sweeps](QUAY-HANDS-20261219.md) match. Keep the 2.4–2.8 s contact interval, the 5.2–5.8 s coping support and the 184-step prescribed motion as isolated geometry. Keep the heel, immersion, cloth variation, longer stride and wrong aisle controls. I [intersected the foot corners' convex hull](evidence/yard-reader-corner-limits.mjs) with the projected load line for each stationary holding frame at 120 Hz. Use the hip–shoulder midpoint and give each actor the full hypothetical load separately. The [minimum signed margins](evidence/yard-reader-corner-limits.json) occur at 2.4 s.

| Person | Load relative to body | Toe margin | Increased load | Toe margin |
|---|---:|---:|---:|---:|
| Crew | 15.5% | +2.07 mm | 16% | −0.95 mm |
| Receiver | 20% | +2.70 mm | 21% | −4.50 mm |

The two original ratios also match. No mass, transfer of force or dynamic balance follows. Retest a moving deck and a shared load. The common road heading does not synchronize two different runs or place the supply in an ancient store.

## House C

![Coverage of five model sill strips](visuals/yard-reader-corner-house-20261219.png)

Young, *An Industrial District of Ancient Athens*, Hesperia 20 (1951), fig. 11 and pp. 205–209, 214–215, local PDF f0c7627a8deca7a6. The [plan study](PROVISION-HOUSE-20261219.md) and [sequence](HOUSE-SEQUENCE-20261219.md) keep the key distinction. Early C1 serves C10 and C11 directly. The court gives C5 access and C4 through C5 is restored. Roman work conceals C8. C12 street access grants no commercial right. Keep the later shift of C10 and C11 to court access, the C4 closure in the enlargement despite the apparent drawn gap and the masonry Great Drain outside the 406 BCE household. The C6 tile levels support a drainage question. Neither well use then nor a working wash outlet is secure.

The [brick study](BRICK-SECTION-20261219.md) reproduced through the GLB export and Assimp read. About 450 mm of base width and one 75 mm brick corner cannot establish a whole unit, polygonal superstructure, exposed courses, wash finish or early tiles. The 205 bearing samples do not resolve the C8 floor reaching 59.6 mm above the brick base or the eastern terrain. Keep the C8 level unknown, test the roof timbers and outlet at corrected grade and withhold a surface treatment based on the trial.

The [private turn](COURT-TURN-20261219.md) at facb4b00 clears a centred 600 mm proxy in a bare model. On the same line 1,381 of 1,830 samples lie below terrain. I [sampled five strips](evidence/yard-reader-corner-house.mjs) every 10 mm over ±350 mm and measured the two straight jamb faces from the mesh. At C4, X 15.09, Z 1.86, lowering the sill from +0.078 to −0.272 m increases the cover everywhere by 350 mm. The [trial strip](evidence/yard-reader-corner-house.json) is 444–626 mm under terrain. The C5 trial and installed C6 and C7 strips stand clear. These local checks say nothing about the rest of their rooms.

A straight oblique path through C4 leaves a projected width in mm of 716 cos θ − 320 sin θ between opposing corners of the straight jamb faces. Relative to 600 mm, centred at the threshold, that leaves just 0.06 mm total at 16° and loses 8.84 mm at 17°. A bevel or another obstacle can further constrain travel. The 840 mm game body already fails straight on. Check grade, the C3 partition, the C1 alignment and oblique passage together. Keep the house private and closed.

## Assignments and landing points

I reproduced [6,250 observations](PROVISION-PATH-20261219.md) on two clocks, 5,750 ascending and 500 descending. Of 30,556 assignments there are 26,128 ordered pairs and one single-point trace, number 498. Of 4,381 alternate arrivals at 53 sites, the tested sample covers 857 and 794 of those clear. This measures arrival at graph points. It supplies neither a shop transaction nor a household clock.

[In-memory negative controls](evidence/yard-reader-corner-path.mjs) reject a false shared endpoint, changed destination and turn after the final tick. For the first 500 m assignment, however, both verify and detail accept either changed field by itself, movement zero or turn at tick 20,702 of 20,702. The [actual first record](evidence/yard-reader-corner-path.json) moved 997.069 m and turned at 10,353. All 5,333 clear rows have positive movement and time after turning. Preserve the digest check. Add guards for nontrivial travel using endpoint separation and arrival tolerances, testing short and shared paths separately.

The [second landing](SECOND-LANDING-20261219.md) map and link ledgers reproduce. Of 4,381 alternate choices, 4,346 have a public plot flag and 4,262 meet the individual street rule. Preserve both landings. The recovered 551 choices include 170 alternate and 381 conventional. Vegetation still overlaps all three paired stops. Retest cart waits at 1159 and 7874, the reserved seller at 933 and the 206.34 mm bend at 4928. I relied on the checked first walk ledger for the wider set.

All unresolved [prior returns](YARD-READER-STAIRS-20261219.md) stand, including frontage ironwork, Koile, delivery, privacy, drainage, washing and disposal. No production, register, census or bake changes. No browser review. Obtain matched architecture and inhabited walks with timing and console evidence under D09. Other work after this digest is outside this decision.

## Replay

Checkout 63e5d22 · Node 25.1.0 · atlas 594c54ad · paths 1dc42c9e · checkpoint 449ffea10094 · landing map 09ea93c7e268 · brick GLB 82d2095f1676 · local grain 8e48f0a0acb6 · quay 120 Hz fc150beb3766. Use the project root, one job at a time with pacing blocked. Each cart process starts afresh. [Figures](evidence/yard-reader-corner-plot.mjs) use the stored reviewer measurements.

~~~sh
set -eo pipefail
export UV_THREADPOOL_SIZE=1
e=docs/coordination/evidence
r="$e/yard-reader-corner"
p="./$e/provision-porch-load.mjs"
s="./$e/stall-bank-load.mjs"
a=out/reconstruction/provision-1dc42c9e-20261219T064553958Z
b=out/reconstruction/endwalks-1dc42c9e-20261219T083607151Z
d=$(mktemp -d)
node "$e/provision-path-proof.mjs" "$a" "$b" 5750 500 | cmp - "$e/provision-path-6250.json"
node "$r-path.mjs" "$a" "$b" | cmp - "$r-path.json"
for k in map link
do
 node --single-threaded "$e/second-landing-$k.mjs" --carts | cmp - "$e/second-landing-$k-20261219.json"
done
node "$e/house-sequence-plan.mjs" | cmp - "$e/house-sequence-plan.json"
node "$e/provision-house-data.mjs" | cmp - "$e/provision-house-plan-20261219.js"
node "$e/provision-house-plate.mjs" | rsvg-convert | cmp - docs/coordination/visuals/provision-house-20261219.png
node --single-threaded "$e/brick-section-20261219.mjs" >"$d/profile.json"
node "$e/brick-section-cut-20261219.mjs" "$d/wall.glb" "$d/view.json" <"$d/profile.json"
cmp "$d/wall.glb" "$e/brick-section-20261219.glb"
assimp info "$d/wall.glb"
node --single-threaded "$e/court-turn-replay.mjs" >"$d/turn.json"
node --single-threaded "$e/court-turn-grade.mjs" >"$d/grade.json"
node --single-threaded "$r-house.mjs" | cmp - "$r-house.json"
for hz in 30 60 120
do
 node --single-threaded "$e/quay-hands-sweep.mjs" "$hz" | cmp - "$e/quay-hands-$hz-20261219.json"
done
node --single-threaded "$r-limits.mjs" | cmp - "$r-limits.json"
node "$e/grain-receipt-arms.mjs" | cmp - "$e/grain-receipt-arms.json"
node --single-threaded --v8-pool-size=1 --import="$p" --import="$s" "$e/grain-receipt-walk.mjs" --carts | cmp - "$e/grain-receipt-near.json"
node --single-threaded --v8-pool-size=1 --import="$p" --import="$s" "$r-grain.mjs" --carts | cmp - "$r-grain.json"
node "$r-plot.mjs" | rsvg-convert | cmp - docs/coordination/visuals/yard-reader-corner-house-20261219.png
node "$r-plot.mjs" --return | rsvg-convert | cmp - docs/coordination/visuals/yard-reader-corner-return-20261219.png
node --single-threaded --test --test-concurrency=1 --test-skip-pattern='concurrent processes' "$e"/{house-sequence,provision-house,provision-path,second-landing,grain-receipt,buyer-turn}-check.test.mjs test/industrial-*.test.mjs test/{house-limewash,house-socle,household-water,attic-coast,port-approach,cart-motion,cart-passage,household-routes,grain-approaches,merchant-frontage,athens-board,athens-timeline}.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
~~~

100 tests passed in the serial selection.
