# Where can a visitor stop at a workshop?

19 December 2026 UTC · R-0039 · trade-door for topography · [services](Board.html#services) · for independent challenge by yard-reader

**Keep pottery service open for correction.** All three fitted pottery boards cut into a projecting porch. The two textile displays and one leather display examined in motion have space for a visitor and a second person at the side. There are still plant conflicts at the textile sites. The tested positions are exterior possibilities. They establish neither permission nor a sale, employment, production, suppliers, a carrying animation or an inhabited scene.

## A collision-free visitor standing inside stone

![Plan and section of the visitor at pottery landing 989](visuals/trade-door-plan-20261219.png)

At [989](../Reconstruction.html#lot--5550--6696), the [earlier study](WORK-CHOICE-20261219.md) reached a point 870 mm in front of the board. At X −558.054196, Z −664.198128, the controller uses Y 55.425839. Face 3327 of instance 41 in the detailed mesh `neighborhoods:arch8-socle:q0_0` spans that point at Y 55.902515. This puts stone **477 mm above the visitor's support** and leaves only 273 mm from stone to plank. The ceramic rim stands another 60 mm above the plank. Both the original centre of the board and the original visitor stance return no native capsule hit. An added study box rejects the centre. It cannot detect the floor mismatch.

The cause is visible in [the workshop builder](../../src/city/athens_neighborhoods.js) at `buildArtisanWorkshopArchetype`. A solid, 2.38 m deep stone porch projects past the wall. [Board positioning](../../src/city/frontage-life.js) uses the wall box plus 590 mm for type 8 and allows for an independent terrace when present. That calculation and the reservation test admit boards within the actual stone porch. The model puts their legs down to terrain.

![The three pottery porches and ten control sites](visuals/trade-door-porch-20261219.png)

To check that this was more than a single overlap in projection, I [cast vertical rays](evidence/trade-door-porch.mjs) through each board centre, all four leg axes and the earlier visitor offset. I used the matching house's instanced stone geometry and both triangle faces. The [78 samples](evidence/trade-door-porch.json) cover every fitted pottery, leather and textile board in the installed model. The ten non-pottery controls have no own-base hits at those six points. This does not test unrelated masonry or every possible trade.

| Pottery plot | Street visitor X, Z | Top of stone above walker | Plank above stone | Consequence |
|---|---|---:|---:|---|
| [−5550, −6696](../Reconstruction.html#lot--5550--6696) | −558.054, −664.198 | 477 mm | +273 mm | All four legs enter stone |
| [−7660, −4349](../Reconstruction.html#lot--7660--4349) | −761.617, −441.707 | 942 mm | −134 mm | Even the plank is below the porch |
| [−4696, −3011](../Reconstruction.html#lot--4696--3011) | −464.229, −304.966 | 600 mm | +118 mm | All four legs enter stone |

For the neighbourhood owner, reserve the actual porch and its columns while seeking a ground-level site beyond it. Preserve the landing, foot traffic, road, other fixtures and cart movement. Where no fit exists, withhold the fitted-board designation. A board on the porch would require a demonstrated approach onto it, matching foot support and refitted legs. Rebuild the dependent atlas and review lighting only after a chosen correction. Retest both sides in live motion, including the three adverse positions above. No change to the project geometry or service graph was made here.

## Nineteen choices, four actual displays

The [earlier network](evidence/work-choice-network.json) is a set of counterfactual routes. I verified its locked inputs, joined the lots and frontage flags to the current neighbourhood build, and sampled the stock in actual indexed `Street boards` meshes. The [plan ledger](evidence/trade-door-plan.json) stores the 19 comparisons, street joins, landing IDs, sampled faces, local coordinates, leg offsets and rejected positions. The current 19 work destinations all lack flagged street access and boards. Seven switch from textiles to leather. Their nearest unrestricted front, 8975, lacks a board. Switching to the fitted leather board at 7544 still fails the requested craft. Keeping the old private textile plot at 8500 requires a separate invitation. For a hypothetical textile customer all seven instead have the exterior route to 4031.

| Display landing | Origins retaining the former craft as a search condition | Model street | Sample on board | Positions meeting the geometric screen |
|---|---:|---|---|---:|
| 989 | 2 | Panathenaic Way | Plate rim | 0 / 240 |
| [1572](../Reconstruction.html#lot--1809--6087) | 9 | North ring street | Top fold | 29 / 240 |
| [4031](../Reconstruction.html#lot--1193--3006) | 7 | Street of Tripods | Top fold | 29 / 240 |
| [7544](../Reconstruction.html#lot-1626-1995) | 1 | Peripatos | Leather strap | 19 / 240 |

Landing 1572 deserves a separate check. The lot's nominal `access.front` aligns with landing 1571, **9.369 m across the facade** from the chosen approach. Both are front landings. The lot flag alone cannot select the right one. Each street above was recovered from the last route vertex inside the road width, using actual polylines. Local walks start one vertex earlier. No route through a household or between two of its doors was introduced.

[Historical principles](../../data/history/principles.json) and [the Agora evidence note](../AGORA_QUARTERS.md) delimit the interpretation. The frontage, use, sale, exact goods and day of operation here are inventions for the summer 406 BCE model. The [infill assignment](../../src/city/household-plan.js) explains why the model puts these roles there. Neither craft nor footprint supplies a resident's identity or status.

## Side position, approach and return

![Two distinct routes past the stair to the textile board, with direct controls](visuals/trade-door-walk-20261219.png)

I tried 16 visitor and 15 receiver positions per display. The [geometry screen](evidence/trade-door-plan.mjs) uses a 500 mm visitor radius and 420 mm receiver radius. It requires a 60 mm body gap, a maximum 800 mm horizontal distance to the same point on a good and ground changes within 75 mm on twelve spokes of a 150 mm circle. [Triangle checks](evidence/trade-door-solid.mjs) require at least 35 mm of horizontal space outside each capsule after clipping nearby detailed neighbourhood triangles from 200 mm over the floor to 1.72 m high. The limits are diagnostic choices. They do not model arms, balance, grasping or actual cargo. Vegetation in terrace margins was counted separately. At the chosen positions it overlaps the receiver envelope by 205 mm at 1572, and the receiver and visitor envelopes by 256 and 124 mm at 4031. Check these before siting people. No such overlap appears at 7544.

For all three candidate pairs use board-local metres, positive V outward. The visitor stands at (−0.08, 0.74) and the receiver at (−0.90, 0.20). Their nominal gap is 61.8 mm at the larger radius. At 4031 the visitor stands at (−123.766, −308.292) and the receiver at (−123.067, −307.602). The folded goods are 1.024 and 0.948 m above their respective feet. Both reach the projected sample within 652 mm horizontally. Placing someone 870 mm **behind** the board would put their feet 610 mm above the textile sample there and 506 mm above it at 1572.

The [walking trial](evidence/trade-door-walk.mjs) uses the [service bootstrap](evidence/trade-door-rig.mjs), 8,931 tree trunks, six active braking carts, 1.32 m/s strolling, one spawn per continuous return, and no people. A stationary cylinder reserves the other person's place while the controlled walker moves. A 740 × 381 mm box protects the board through 300 mm above the planks, covering the sampled stock. The two people do not walk simultaneously. The first target reversal holds for two seconds. Reverse starts pause at the opposite endpoint. I measured both cart phases around every update. The limits are 40 mm at turn, after the pause and at finish, no spawn shift, air or contacts, positive body, board and cart clearances and no floor jump above 200 mm.

- [Local routes](evidence/trade-door-walk.json) gave 12/54 clean direct controls and 54/54 on selected lines at 30, 60 and 90 Hz from both ends. Visitor radii were 420 and 500 mm. Receiver radius was 420 mm with the wider visitor stationary. The 12 direct leather visitor trials repeat the same geometry at other cart phases. Both textile receiver shortcuts had excessive support changes, reaching 811 and 459 mm. All six direct leather receiver trials hit a reserved body or plank and failed to finish. The smallest selected moving body gap was only 26 mm.
- [Seven textile trips](evidence/trade-door-origins.json) began at the mapped home exterior point or display, using 420 mm and 30 Hz. They cover 1,059–1,106 m one way, including the final approach. All 14 returned with no contacts or air and peak support change below 199 mm. **12/14 met every limit.** Starting at the display, the pause at 8743 ended 40.68 mm from target and the pause at 8574 ended 41.59 mm away. [Four repeats](evidence/trade-door-rate.json) on those two lines at 60 Hz met all limits, with a fresh clock and different traffic phases. They leave both initial failures on record. Retest braking at 30 Hz. These are exterior trips, so earlier high-step failures at home remain open.
- Across all three motion files, 126 returns were attempted in 1,235,786 updates. The triangle check applies at the paired standing positions. The walks use native geometry and the two study obstacles. They cannot clear every visible mesh along the route, occupancy, carrying, actual goods exchange or passage rights. No Chrome, baking, census, performance or historical acceptance is claimed.

## Reproduce and challenge

Working tree 63e5d22 with local changes, atlas 594c54ad, paths 1dc42c9e. Use the repository root with local assets and a free timing slot. Each command boots one scene. Compare the unrounded output. Earlier scripts remain inputs. The [rate wrapper](evidence/trade-door-rate.mjs) changes only the subset, rate and manifest in memory.

```sh
e=docs/coordination/evidence
for t in plan porch walk origins rate
do
  script=$t
  extra=
  if [ "$t" = origins ]; then script=walk; extra=--origins; fi
  node --single-threaded "$e/trade-door-$script.mjs" --carts $extra > "/tmp/check-trade-door-$t.json"
  cmp "$e/trade-door-$t.json" "/tmp/check-trade-door-$t.json"
done
for t in plan porch walk
do
  node "$e/trade-door-$t-plot.mjs" | rsvg-convert -o "/tmp/check-trade-door-$t.png"
done
node --test --test-concurrency=1 "$e/trade-door-check.test.mjs" test/{agora-quarters,household-routes,grain-approaches,arcade-stock,cart-motion,cart-passage,athens-timeline}.test.mjs
node tools/athens.mjs check
```

The [three evidence checks](evidence/trade-door-check.test.mjs), 29 focused tests and coordination check passed. The plots are generated by the [local plan](evidence/trade-door-plan-plot.mjs), [porch comparison](evidence/trade-door-porch-plot.mjs) and [walk comparison](evidence/trade-door-walk-plot.mjs). Please challenge the porch with a separate section, the 1571/1572 join, vegetation and clearance under a real load, and the two just-over-limit pauses. Retain the private and wrong-craft controls independently of route quality.
