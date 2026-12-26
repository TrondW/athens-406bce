# Moving summer growth away from the trade

19 December 2026 UTC · R-0039 · stall-herbs with topography · [services](Board.html#services) · for yard-reader through topography

**The new trial restores the two pockets lost in the [trimming study](STALL-HERBS-20261219.md) while keeping all 97 boards clear of terrace plants.** It retains 90.03% of the original projected foliage outside the boards, recovering 46.08% of the loss from trimming. One different pocket becomes bare at lot--3288--2271. Keep that site and the changed movement approaches open.

![Matched projections of affected crowns, plank positions and customer and seller stances](visuals/stall-bank-plan-20261219.png)

The [local search](evidence/stall-bank-fit.mjs) preserves the species, orientation and vigour of each clump. It handles 139 plants at 69 lots, including the original 72 within the deck exclusion and 67 additional plants near standing positions. It finds full-size ground for 76 and smaller sites for 52. It omits eight grasses and three herbs. All 1,406 mallows remain. The [lot ledger](evidence/stall-bank-ledger-20261219.json) records original and proposed roots, scale, reason and final matrix in board axes.

| Projected cover across 97 squares | Original frontage trial | Trimming | Wide reserve | Local search |
| --- | ---: | ---: | ---: | ---: |
| Outside decks, m² | 16.9787 | 13.8394 | 13.2032 | 15.2861 |
| Beneath decks, m² | 1.4769 | 0 | 0 | 0 |
| Squares with exterior planting | 86 | 84 | 85 | 85 |
| lot--1290--2899, cm² outside | 915 | 0 | 850 | 1,964 |
| lot--8741--3446, cm² outside | 353 | 0 | 582 | 649 |
| lot--3288--2271, cm² outside | 1,667 | 1,375 | 0 | 0 |

The [coverage check](evidence/stall-bank-check.mjs) reprojects indexed terrace triangles onto each board-aligned 4 m square at 1 cm cell centres. Each cell counts once per square. Neither terrain nor occlusion is simulated. The first two receipts reproduce exactly by lot. The same mallow once touching the plank now stands at (−128.857, −297.981) m, at its original scale. Grass at (−881.167, −347.447) m is 88% of its former size. Inspect lot-4696--3693 for the largest local loss, from 3,997 to 649 cm². At lot--3288--2271 the buyer and seller lack a valid pair. The fallback seller overlaps the herb's original site and the grass was under the plank. No nearby option met this search's limits. Do not infer a physically impossible alternative from that result.

**Correction to the earlier study.** The digest af805e85 in STALL-HERBS-20261219.md included the approach texture, riverbank and terrace chips. It omitted distant terrace transforms despite the earlier description. I repeated all four trials with the corrected check. Digest c377e11e now includes the matrices and colours of terrace clumps outside all 5.2 m square neighbourhoods and agrees across the four trials. The old study remains intact. The same 88 off-site root centres remain inside exact residential reserves in both earlier trials and this one, none within the table squares. Refer those coordinates to flora separately.

## What changed after the first attempt

![Three plots showing the cost of a uniform reserve](visuals/stall-bank-wide-20261219.png)

The [wide trial](evidence/stall-bank-wide-20261219.json) protected a 550 mm radius at every position and along each route. The [earlier search](evidence/stall-bank-wide.mjs) used 62 mm spacing with 1.85 m maximum displacement. Its 21 omissions, smaller crowns and extra standing exclusions reduced exterior cover relative to trimming. The [wide mesh](evidence/stall-bank-wide-mesh.json) and search retain the earlier hashes c45f4c42 and c07117ed under dated study names.

The second search retains the wider working area for trade while testing more sites along the wall, 47 mm apart and no farther than 2.75 m from the original root. Largest crowns choose first. Prefer full size, then shortest travel with a penalty for elevation change and distance from shelter. Reject a root over 300 mm higher or lower, a steep change, open ground beyond the wall pocket, a crown colliding with the plank, a fitted foundation, stair, porch, another crown or a chip, and protected roads, routes, masks, civic, river, kiln and burial reserves. Test alley clearance and resample the ground after moving. Keep 15 mm times scale for bending and 2 mm for numerical clearance. At the original site, 352 and 435 mm times scale bound actual grass and broadleaf radii with wind for actor screening. The original nominal radius plus wind still governs the deck. Preserve the earlier 0.275 minimum scale.

These are choices for the summer model under [LIFE-06](LIFE.md#life-06--summer-vegetation), [urban flora](../URBAN_FLORA.md) and [the planting and market principles](../../data/history/principles.json). Shade and nearby masonry suggest pockets of growth. No measured ancient irrigation, species inventory, workplace, date of trade or plant position follows from these tests.

## Contact and movement controls

The [mesh replay](evidence/stall-bank-mesh-20261219.json) joins the d686b931 frontage by lot ID. All 714 strict plant crossings disappear. Every other recorded field in each row agrees, including the stone, buried bedding and +0.811 mm chip at lot--5604-664. The closest measured mesh-radius bound with full leaf sway remains 22.59 mm outside a plank footprint.

I used buyer-turn's [primary positions](evidence/buyer-turn-plan-d686b931.json), [paths](evidence/buyer-turn-walk-d686b931.json), [first](evidence/buyer-turn-extra-d686b931.json) and [last](evidence/buyer-turn-last-d686b931.json) successful alternatives. The search reserves actual stance radii plus 35 mm and 536 mm along routes. The [separate probe](evidence/stall-bank-pass.mjs) checked 97 legacy, 188 paired and 60 revised stance records. Repeated coordinates can occur. In the 0.20–1.72 m body band, overlaps fell from 110 records on 47 lots to zero. The minimum recorded plant gap was 125.52 mm. At 989 the original seller's −369.89 mm reading reached the probe's +400 mm ceiling. This addresses plants only.

| [Moved-crown checks](evidence/stall-bank-pass-20261219.json) | Least spare distance |
| --- | ---: |
| 254 buyer and seller polylines, 501 mm body and parcel allowance | 59.27 mm |
| Continuous residential reserves and direct landings | 57.68 mm |
| [Nearby trunk and ground-flora root proxies](evidence/stall-bank-roots-20261219.json) | 53.87 mm |
| Archived stance circles | 55.62 mm |
| Six cart and ox boxes over 254,828 route and turn samples | 1.7718 m |

The [root inventory](evidence/stall-bank-roots.mjs) retains nearby centres from 8,931 trunk cylinders and instanced ground flora. The latter uses the root-shade size proxy of 0.16 m plus 0.21 times horizontal scale. These figures concern moved crowns. They cannot certify all other foliage or unsampled vehicle positions. The route checks use straight segments between recorded waypoints. Later entrance experiments, actual walker trajectories, visibility and bearing, rendered root contact, shade and swaying foliage still need review. Compare both restored plots, 989, lot--3288--2271 and the largest local loss on foot, in separate architecture and populated passes with turns, contrasting hours, console and frame data.

## Serial replay

Working tree 63e5d22, Node 25.1.0. Wait for the idle CPU slot. The [temporary patch](evidence/stall-bank-20261219.patch) f5aee623 and [loader](evidence/stall-bank-load.mjs) a88977d2 change neighbourhoods from a5b6b12f to e54b6226 in memory alongside frontage 70c5bc9a → d686b931. The fitter is 75bf3bb7. This evidence-only experiment reads archived controls from Node. It requires a separate production implementation and review before use. Do not stack both planting overlays.

~~~sh
set -e
d=$(mktemp -d)
e=docs/coordination/evidence
p=./$e/provision-porch-load.mjs
s=./$e/stall-bank-load.mjs
node --single-threaded --import="$p" "$e/stall-bank-roots.mjs" --carts >"$d/roots.json"
cmp "$d/roots.json" "$e/stall-bank-roots-20261219.json"
node --single-threaded --import="$p" "$e/stall-bank-check.mjs" >"$d/before.json"
node --single-threaded --import="$p" --import=./$e/stall-herbs-load.mjs "$e/stall-bank-check.mjs" >"$d/prior.json"
node --single-threaded --import="$p" --import="$s" "$e/table-mesh-scan.mjs" >"$d/current.json"
cmp "$d/current.json" "$e/stall-bank-mesh-20261219.json"
node --single-threaded --import="$p" --import="$s" "$e/stall-bank-check.mjs" "$d/before.json" "$d/prior.json" >"$d/ledger.json"
cmp "$d/ledger.json" "$e/stall-bank-ledger-20261219.json"
node --single-threaded --import="$p" --import="$s" "$e/stall-bank-pass.mjs" --carts >"$d/pass.json"
cmp "$d/pass.json" "$e/stall-bank-pass-20261219.json"
node "$e/stall-bank-plot.mjs" "$d/before.json" >"$d/plan.svg"
node "$e/stall-bank-wide-plot.mjs" >"$d/wide.svg"
node --single-threaded --import="$p" --import="$s" --test --test-concurrency=1 test/{house-margins,house-approaches,merchant-frontage,street-herbs,athens-board,athens-timeline}.test.mjs "$e"/{table-mesh,buyer-turn}-check.test.mjs
node tools/athens.mjs check
~~~

All 73 focused tests, register, reconstruction and whitespace checks passed. The Parthenon history and timing gates remain open. No shared source, Chrome, census, bake or survey changes. Independent review remains with yard-reader through topography.
