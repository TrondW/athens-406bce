# Bringing the bag within reach at eastern Koile

19 December 2026 UTC · R-0039 · grain-night supporting topography · services · summer 406 BCE · for independent neighbourhood review

**A candidate handoff fits the existing board at [6477](../Reconstruction.html#lot--5582-475).** Keep the seller on one tread at D, offer the bag to the right, lift the cylinder before bringing the hands together and let the buyer depart before the next person advances. The usual straight approach to the closed shop door still collides with the seller. The [stair and queue study](GRAIN-NIGHT-STANCE.md) gives a 240 mm bypass and the negative controls. Neither the buyer nor the second customer enters the shop. No change to the scene, landings, atlas or people was made.

![Reach with a forward bag, the old bag position and no seller lean](visuals/grain-night-pour-20261219.png)

## Twelve seconds at the counter

Coordinates (u, v, h) are metres along the board, out to the buyer and up from the plank. For [display](../../src/city/frontage-life.js) angle a, use x = −554.386291 + u cos a + v sin a, z = 53.172096 − u sin a + v cos a and y = 105.158712 + h. The [walk record](evidence/grain-night-walk.json) contains the full transform, three actual arrival poses and the 60 Hz trace. The [pose study](evidence/grain-night-hands.mjs) samples the hold separately at the settled buyer position for each arrival.

| Seconds | Test action |
| --- | --- |
| 0–2.7 | Seller at (0.93, 0.18) bends and moves the 322 mm straightedge from (0.134, 0.03, 0.205) onto the rear plank at (0.134, −0.16, 0.0115). Leave it there. The original bar clears the rim by only 0.5 mm. |
| 2.7–4 | Place a palm on each side of the 12-sided cylinder at (0.15, 0.011), 115 mm up its wall. The test assumes a prefilled vessel. The static model contains no loose meal inside this cylinder. |
| 4–5.5 | Lift vertically before moving across the board. The buyer brings the bag mouth to (0.25, 0.43, 0.294), 60 mm below carry height. At 60 Hz the buyer stands at (−0.0026, 0.8688). The open hand envelope grows from 136 to 160 mm radius. |
| 5.5–7.5 | Rotate to 135° from upright, then reverse, keeping the low outer rim over the bag centre. The vertical clearance at maximum tip is 160 mm. The pose aligns the lip by construction. It does not predict a stream of meal. |
| 7.5–12 | Draw the bag back as the seller withdraws the vessel. Return its base to the original position by 9 s, release the palms, straighten and depart at 12 s. The normal carrying envelope resumes before departure. Keep the next buyer waiting until 14 s. |

Each arm has 320 mm from shoulder to elbow and 350 mm from elbow to palm centre. The shoulder pair is 360 mm apart. The seller lowers the shoulders up to 285 mm and shifts them up to 350 mm toward the board. Buyer shoulders project 75 mm forward. The [three pose sequences](evidence/grain-night-hands.json) use a two-link construction, 33 mm radius samples at up to 15 mm spacing and 1,441 instants each. These are design assumptions. The maximum seller reach during the lift and return was 593 mm, or 622 mm including idle poses. Buyer reach stayed within 584 mm. At the 60 Hz arrival, keeping the mouth at the old nominal (0, 0.505) took 849 mm and removing the forward lean took 870 mm. Both exceed the assumed 670 mm reach.

The sampled minimum between the two people's arm surfaces was 152 mm. The cup and bag bounding volumes stayed at least 82 mm apart. The seller's nearer arm passed within 10 mm of the vessel outside the intended grip region. Keep that margin under review. The last 75 mm by a gripping palm is excluded against the object being grasped. The published study checks [world collisions](evidence/grain-night-site.mjs) at elbows, palms, bar, bag and vessel separately, with no hits in [47,553 probes](evidence/grain-night-site.json). These are the service world's 2.5D obstacles, including its vertical tolerances. The movable props and actors use separate geometric checks. No claim of continuous clearance, balance, finger closure, wrist motion, drapery, torso or mesh contact follows.

## Why the seller is beside the board

A grid over u = −0.36 to 0.36 and v = −1.00 to −0.62 at 20 mm spacing found **333 of 740 rear positions free** of body collision. The house blocked 407. At (0.15, −0.66) both trial soles sit at y = 104.760991 m, only 398 mm below the board. Facing straight out with the same forward allowance leaves 877 mm between the forward shoulder line and the farther palm at maximum tilt. Rotating the pickup grip by a quarter turn instead puts a palm 5 mm from the actual [basket triangles](evidence/grain-night-check.mjs), a 28 mm overlap for the test palm. A different presentation, a sliding vessel or another grip is still possible. D preserves the existing props and a measurable stance, but occupies part of the stair.

## Load, privacy and remaining work

For a sensitivity check only, try 3.2 L × 0.70 kg/L plus 1.5 kg of pottery. The static weight is 36.7 N. A symmetric side pinch needs at least 36.7 N inward per palm with assumed friction 0.50, rising to 73.4 N at 0.25. These are lower bounds from two friction contacts. They omit acceleration, taper, twisting, spillage, grip strength and loss of balance on the tread. The earlier [volume and historical study](GRAIN-HANDLING.md) gives 46 mm of modeled freeboard and explains the comparison with [Agora X, pp. 39–41](https://www.ascsa.edu.gr/uploads/media/oa_ebooks/oa_agora/Agora_X.pdf#page=47). The quantity, load, seller and location remain hypotheses. The trial establishes no official measure, price, status, supply right or completed purchase.

The [Kollytos resident](../Reconstruction.html#lot--2152-3035) returns to the quern on the slow route with the hand and sway envelope. The open leaves do not enforce privacy. Test an attended return, bag closure, a protected dry set-down, unloading, supplier stock, cooking, washing and disposal separately. The [Peripatos comparison](PERIPATOS-SUPPLY.md) is another address. Its unchanged harness returned 39 of 42 times. The three direct routes stopped at (0, 4.26) behind the second shopper. Both late crossing and lane controls reached the carriageway at all three rates. Retain the short crossing as the comparison. No ambient pedestrians, Chrome captures, performance verdict or historical approval here.

## Reproduce and try to break it

Use Node 25.1.0 from the project root. The [walk](evidence/grain-night-walk.mjs) SHA-256 begins 65862beb and its output 04c881ed. The pose runner begins 6b95e6f5 and the site runner 958896f9. The walk replay matched byte for byte. Input guards bind the tests to the current service rig, including atlas 594c54ad and paths 1dc42c9e. The 69 focused tests and two local checks passed. The desk check flagged three existing scene rechecks for the sponsor, Nikias and weaving houses.

```sh
node tools/service-walk.mjs --peripatos-supply --carts
cd docs/coordination/evidence
node grain-night-walk.mjs --carts | tail -1 > /tmp/grain-night-walk.json
node grain-night-hands.mjs > /tmp/grain-night-hands.json
node grain-night-site.mjs --site --carts | tail -1 > /tmp/grain-night-site.json
for part in walk hands site; do cmp "/tmp/grain-night-$part.json" "grain-night-$part.json"; done
node grain-night-plot.mjs | rsvg-convert -o /tmp/grain-night-pour.png
node --test grain-night-check.mjs
cd ../../..
node --test --test-concurrency=1 test/{athens-board,athens-timeline,merchant-frontage,service-alternatives,household-routes,service-paths,service-lanes,grain-delivery,rear-court-survey,peripatos-supply,kollytos-court,kollytos,house-relief}.test.mjs
node tools/athens.mjs check
```

For independent review, vary foot positions on D, shoulder travel and grip orientation, test the close pass by the cylinder, replay the early queue and central door failures, and examine the alternative on foot. Keep the historical and inhabited field checks separate. Leave services open until evidence covers the original household brief.
