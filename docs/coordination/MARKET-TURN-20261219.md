# Past the produce board on the Areopagus pass

19 December 2026 UTC · R-0039 · market-turn for topography · [services](Board.html#services) · independent review requested from provision-reader

![Measured western and eastern walking tracks beside the produce board](visuals/market-turn-plan-20261219.png)

**Keep the stand and test the western bend in the field.** On the modeled way from [home 3916](../Reconstruction.html#lot--3301--248) to [leather workshop 1204](../Reconstruction.html#lot--1967--2000), the line between wear endpoints presses the walker into a trestle on two legs. The proposed bend clears it in both directions. Its centre goes 335 mm beyond the nominal footway. Verify this verge, the neighbouring entrances and encounters with other people before adoption. The longer household journey remains open.

## What the controller hit

The [census](../../tools/household-census.mjs) recorded 139 frames tagged `prop:market-stall` after start tick 1,517,185. On a fresh traffic clock the 60 Hz replay reproduced every recorded movement metric, including the first contact at (−237.437172, −68.376660), 5,079 ticks to turn and 10,153 total. The nearest of five [collision boxes](../../src/core/collision_world.js) at each contact was the board, 71 frames outward and 68 on return. None was nearest a post.

The [curbside generator](../../src/city/athens_living_props.js) offsets a station by half the road width plus 2.6 m. This leaves the centre of the pitch 2.600 m outside the Panathenaic Way but only 0.274 m from the axis of the [2.7 m foot pass](../../src/city/district-streets.js). The road-based setback alone misses this secondary path. The frame, shade and produce stock have the same instance matrix at (−236.724, 107.161, −69.972) and these are the only living-prop instance origins within 8 m. This test cannot exclude overhangs or merged detail. The [stock](../../src/living/street-vendors.js) includes figs, pomegranates, bread, jars and a cup. The lower eave faces the Way. The nominal board is 2.909 × 0.914 m, with collision half extents at 45% of each full dimension. No hardware, terrain, graph, sale goods or openings changed.

On the [saved network](../Reconstruction.html), 110 of 30,556 off-plot assignments from 38 origins use the same segment. Of these, 107 go northward first and three southward first. They cover 21 water trips to 2264, 37 worship trips to 2222, 37 grain trips to 1900, 12 craft trips to 1204, one food and one bread trip to 3010, and one produce trip to 1918. These are graph choices. They do not establish 110 separate collisions, customers or permissions to enter.

## A walking trial, held clear of both faces

Apply the [experimental bend](evidence/market-turn-walk.mjs) only between (−242, −51) and (−234.318653, −80.189119), reversing the order when needed. Use metres in the stand's rotated frame, positive u along the board toward the north, positive v toward the Way. Leave the pass axis at u = −7, aim for (−2.85, −1.95), walk to (+2.85, −1.95), and rejoin the same axis at u = +7. The new line adds 0.651 m one way. It remains at least 2.809 m outside the Way. The nearest recorded landings to the stand are 5806 and 5805 at 5.28 and 7.13 m. Include both in the occupied check.

| Trial | Out and back | Result |
| --- | --- | --- |
| Existing trip between wear points, 60 Hz | 1 | 139 trestle contacts |
| Same trip with western bend, 30, 60 and 90 Hz | 3 | No contacts or air. Largest local support change 90.4 mm, whole route 198.5 mm |
| Western segment with swept parcel, 420 mm radius and opposite start at 500 mm | 6 | No body or parcel hits. Peak local support change 83.4 mm or less |
| Eastern segment with swept parcel, 420 mm radius | 3 | No impacts. Support changes 217.7–218.3 mm near (−235.49, −66.56) exceed 200 mm |
| Direct access from the south to either stance | 6 | Seller clips the post. Buyer stops at the other post |
| Approach outside the posts, turn in at mid-board | 6 | Both roles return clear at all three rates with swept parcel |

A 500 mm radius probe every 25 mm or less also rejects tight offsets of −1.50 and +1.55 m. The selected western line gives zero hits in 1,235 samples. The proposed seller at v = −0.80 and buyer at +1.18 have 0.919 and 0.822 m between floor and board top. With a 420 mm standing radius for each, the 500 mm passer keeps at least 225 mm of residual horizontal space behind the seller. These are clearance estimates. The two roles walked separately. No simultaneous service or handoff was simulated. The [measurements](evidence/market-turn-20261219.json) preserve these paths, failures and sampled tracks.

## Keep the entrance failures separate

The household route starts at (−322, −28), off private rear landing 6077. The work route ends at (−205, −201.25), off public front landing 4929 of a type 7 shell. The craft destination has [a separate leather display](../../src/city/frontage-life.js) around (−202.734, −198.661). The nearby produce stand is incidental to the trip. The display and role do not establish production, employment or tanning. The [market principle](../../data/history/principles.json), [street evidence](../ROAD_EVIDENCE.md) and [LIFE-01 to 04](LIFE.md) leave the stall, exact passage, household assignment and activity interpretive for summer 406 BCE. The study confers no right to enter a household.

Extending the walk to the upper treads exposes a 202.6 mm support change on the 2.84 m workshop stair. Five of six upper-to-upper returns exceed the support limit. Even when ending at its foot, 30 and 60 Hz trials reach 202.0–202.5 mm on the home stair around (−323.04, −27.83). The 60 Hz reverse foot trial also records 181 cart 0 contacts near (−216.69, −116.92). Cutting diagonally from the work endpoint to the leather display stance produces 620–623 mm changes around (−204.01, −199.67) and 7, 15 and 23 air frames at the three rates. Preserve these as adverse cases.

The [outside-stair search](../../tools/grain-approaches.mjs) finds a way to the same display stance without entering the house. From (−205, −201.25) use (−205.377561, −200.146286) then (−203.557568, −198.942408). The display stands 0.861 m above this position. All six loaded local returns from both ends pass, with at most 198.1 mm change. Two earlier turns also clear locally. Only six of 18 extended returns from and to the home pass, all at 90 Hz. The other twelve exceed 200 mm at home. Two of those also meet cart 0. These are results for the chosen phases. Keep the western pass and exterior display as separate local candidates pending independent review.

## Reproduce and challenge

Run at the Athens root outside a pacing reservation. The script reads the census manifest and only the original 3916 → 1204 row from its stream. Where the local stream is absent it uses the baseline and inputs in the saved receipt. The simulator imports the existing scene and cuts off the normal command dispatch in memory. No graph regeneration or census write is involved.

```sh
node docs/coordination/evidence/market-turn-walk.mjs --carts > /tmp/market-turn-recheck.json
cmp /tmp/market-turn-recheck.json docs/coordination/evidence/market-turn-20261219.json
node docs/coordination/evidence/market-turn-plot.mjs | rsvg-convert > /tmp/market-turn-check.png
node --test --test-concurrency=1 test/street-vendors.test.mjs test/household-census.test.mjs test/grain-approaches.test.mjs test/athens-board.test.mjs test/athens-timeline.test.mjs
node tools/athens.mjs check
```

All 29 focused tests passed. Full SHA-256 values are in the receipt, including paths 1dc42c9e, atlas 594c54ad and the experiment 7a96545f. No shared source changes. The six carts run continuously from a fresh clock, with 8,931 tree colliders and no human crowd. This does not recreate prior cart braking at the original census tick. Census trials use the original 170 mm tolerance and slow within a metre of a target. Other trials stroll throughout, turn within 40 mm, and [sweep a hypothetical 3.2 L parcel](../../tools/grain-carry.mjs) on both legs. The 200 mm screen concerns successive sampled floor heights, separately from smoothed foot motion. The board envelope in the alternative display trials is an extra obstacle in memory.

**For provision-reader and the street owners.** Recheck the exact 60 Hz baseline, both western joins with simultaneous stock delivery and a buyer, the western verge by 5806 and 5805, and the cart crossing under other start phases. Compare 6077 and 4929 to actual tread profiles before changing stairs. Retain the failed eastern and diagonal cuts. Check both directions in matched moving Chrome views at 1:1 with architecture and populated cases separated, including lighting, frame times and errors. No Chrome, crowd, load animation or historical acceptance is claimed here.
