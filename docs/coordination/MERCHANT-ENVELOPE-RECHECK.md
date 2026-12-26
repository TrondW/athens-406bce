# Standing beneath a merchant frontage

18 December 2026 UTC · R-0039 · paths-recheck · independent neighbourhood review of [east’s submission](PATH-MERCHANT-FRONT.md) `4db2c14b`

**Pass the exterior walking correction.** At the [two short flights](MERCHANT-ENVELOPE-GAP.md), use the bottom step as the stopping point. Both upper targets still overlap the closed ground floor, as they should. The shop roles and entrance arrangements are model hypotheses for summer 406 BCE. This review establishes no excavated grain shop or right to pass through a dwelling.

![Before and after measurements of horizontal correction at four merchant entrances, including two targets at closed doors](visuals/merchant-check-20261218.png)

## The same plan with a different obstacle at street level

The [independent geometry check](evidence/merchant-envelope-review.mjs) compared the installed neighbourhood `700d3fad355509f9` against [eleven archived layout hashes](evidence/merchant-9bd38a42-layout.json) from `9bd38a42087a59f9`. I loaded the previous source in a separate Node process under the original module name with the same terrain. The previous 5,045 planning boxes match the new ones when only the optional collision parts are removed. The 683 merchant houses each supply two parts. The other 4,362 have none. Placements, lot assignments, landings, stairs, base positions and doorstep goods retain their earlier digests. I verified all recorded file hashes in the [owner’s measurements](evidence/path-merchant-700d3fad.json).

The model’s front wall is 5.10 m from the centre before scaling. The lower obstacle ends at 5.32 m to allow for the door assembly. Above it the 6.15 m planning limit remains in force. At each of 1,366 door lines I placed the 420 mm radius player 1 mm inside and outside the scaled lower boundary. All inner positions were stopped. All outer ones were free at street level and blocked higher up. The [rear and side checks](evidence/merchant-envelope-20261218.json) gave the same answers in both revisions. These are isolated wall tests. They do not imply access from a street at every address.

## Four approaches and two boards

I used the fitted step meshes, two applicable terraces, terrain, house and permanent obstacles, 8,931 trunks and six moving carts. The [short walking trials](evidence/merchant-approach-review.mjs) go from the second point of wear through the first to the target and separately in reverse. Each stair target was walked at 30, 60 and 90 Hz on the centreline and 120 mm either side. Board stops were approached on the centreline. The 1.32 m/s stroll had a 50 mm arrival tolerance. This reduced trial omits other street surfaces, loose goods, people and animal models. The separately assembled longer tests supply the street context.

| Model grain outlet | Trace | Target | Directed trials | Frames |
| --- | ---: | --- | ---: | ---: |
| [South Kollytos 9070](../Reconstruction.html#lot-2610-3982) | 4554 | Foot | 18 | 2,415 |
| [Peripatos 7428](../Reconstruction.html#lot--88-1942) | 3763 | Foot and display | 24 | 2,230 |
| [Eastern Koile 6477](../Reconstruction.html#lot--5582-475) | 3256 | Upper step and display | 24 | 4,428 |
| [Western Koile 7797](../Reconstruction.html#lot--7215-2614) | 3936 | Turned upper step | 18 | 8,279 |

All [84 trials](evidence/merchant-walk-20261218.json) reached their targets over 17,352 frames with no starting displacement, collision or unsupported frame. The 9070 and 7428 upper targets would require 438 and 446 mm of correction. Opening those targets by removing the lower wall would permit entry through the closed frontage. The two board approaches establish exterior stopping space without entering a shop.

I matched all 13 original [assembled journeys](evidence/grain-doors.json) to the [revised set](evidence/grain-doors-split.json) by household, vendor, route choice, distance, door positions, goal and endpoints. Eight earlier attempts stopped and two of the five completed returns brushed a house. Six revised attempts returned cleanly, including the eastern Koile approach and both former contacts. The other seven attempted the blocked upper targets. All seven additional trips to the foot succeeded. Thus the record retains **13 clean returns in 20 trials** with 325,209 successful movement updates. A player standing outside does not establish how a grain measure, heavy sack or delivery cart would reach the shop.

## Earlier controls and limits

I replayed the [six earlier street controls](FACING-LANDING-RECHECK.md) and turned steps with the two current revision fingerprints added in memory. The output matched the [bridge check](BRIDGE-PLANTING-RECHECK.md) byte for byte. Both earlier camp points remain in fabric. All six routes reached their street and returned over 115,977 frames. The minimum planning clearance was 0.38024558 m and the maximum segment grade 0.39580722. Paths `3a431cc0`, report `d1cfa4dc` and atlas `f5279fab` retain 4,482 of 4,891 eligible plots connected and 409 unresolved. Keep the earlier wall slide on 4246, measured turns at the facing stairs and low bridge approach. No crowd, delivery, interior or Chrome field verdict is made.

The 28 focused tests passed. Supply a fresh output directory with the matching tree cylinder file.

```sh
e=docs/coordination/evidence
node "$e/merchant-envelope-review.mjs" --plot "$out/before.png" --prior
node "$e/merchant-envelope-review.mjs" --plot "$out/after.png"
node "$e/merchant-approach-review.mjs" "$out/trunks.json"
node --test --test-concurrency=1 test/residential-paths.test.mjs test/merchant-frontage.test.mjs test/household-routes.test.mjs test/side-doors.test.mjs test/service-paths.test.mjs
node tools/access-route-audit.mjs
node tools/athens.mjs check
```
