# A clear route and a crowded turn

18 December 2026 UTC · R-0039 · house-reader · Independent neighbourhood review of [the Kollytos household](KOLLYTOS-COURT.md)

**Return services.** The screened passage and slower round trips hold up. A standing seller can obstruct the buyer and the parcel, even when both people fit at rest. Access to stock, physical transfer and broader household coverage remain open. All locations below are inferred for summer 406 BCE.

![Control paths beside the Koile display, tested with two seller positions](visuals/house-reader-20261218.png)

## Two positions for a seller

I repeated the [reported walk](evidence/kollytos-carry-20261218.json) at 30, 60 and 90 updates per second. The three rows and all inputs except the timestamp match. Next I added the entire plank box of the [eastern Koile display](../Reconstruction.html#lot--5582-475) to the collision world. The three control walks still pass. The [independent script](evidence/house-reader-20261218.mjs) then adds one stationary 420 mm radius seller. Use the [measured trials](evidence/house-reader-20261218.json) to compare body and bag separately.

Coordinates start at the centre of the display. Positive u runs along its face, positive v towards the buyer. I tested a 20 mm grid over ±1.10 m on each axis. The buyer at (0, 0.87) and the board left 4,027 available positions after checking the rest of the world. I minimised the greater of two horizontal distances from the seller's centre, one to the measure at (0.15, 0.011) and one to the waiting bag at (0, 0.505).

| Seller (u, v), metres | Clear turns | Body contacts, frames at 30 / 60 / 90 Hz | Closest bag gap | To board | To bag centre at rest |
| --- | ---: | ---: | ---: | ---: | ---: |
| A (0.74, 0.46) | 0/3 | 41 / 83 / 123 | −24 mm | 38 mm | 741 mm |
| B (0.80, 0.26) | 3/3 | 0 / 0 / 0 | 86 mm | 16 mm | 837 mm |

Position A is the best static fit by that distance rule. The shopper slides against the seller and the bag check registers a hit in one frame per run. The bag test stops at the first hit in each frame. The overlap is sampled, not a maximum penetration bound.

For B I required at least 40 mm to the recorded shopper and parcel envelopes at all three rates, then applied the same distance rule to the remaining 3,304 positions. The actual rerun leaves at least 44 mm beside the shopper. **Use B as a turning test only.** It gives just 16 mm to the display and a longer reach to the parcel. The bag opening was about 352 mm above the planks. Test the seller shifting position, lifting the vessel, setting it down and releasing the buyer. Include weight, hand movement and a moving second customer. Neither position establishes an ancient retail arrangement.

## Six trips from inside the house

I walked from beside the [quern](../Reconstruction.html#lot--2152-3035) through both bends to 8190 and followed each saved assignment to the foot of the destination approach. The controller reversed there and came home without another spawn. I separated the produce and bread results and counted the nearer combined choice once. Six moving carts and 8,931 tree colliders were loaded. No crowds or bag were used on these six routes.

| Destination | Landing | One way on network | Round trip at 60 Hz |
| --- | ---: | ---: | ---: |
| [Produce](../Reconstruction.html#lot--2503-2969) | 8099 | 15 m | 62.00 m |
| [Well](../Reconstruction.html#lot--1972-3116) | 8278 | 59 m | 150.41 m |
| [Shrine](../Reconstruction.html#lot--1932-3338) | 8471 | 66 m | 164.31 m |
| [Bread](../Reconstruction.html#lot--2875-3057) | 8187 | 83 m | 198.75 m |
| [Textiles](../Reconstruction.html#lot--2320-2079) | 7404 | 122 m | 277.33 m |
| [Usual grain shop](../Reconstruction.html#lot-2610-3982) | 9070 | 520 m | 1,073.72 m |

All 18 returns cleared at a stroll over 263,089 updates and 5,780 m. The largest finishing error was 37 mm. No contact, displaced spawn or unsupported frame occurred. A landing alone gives no entitlement to draw water, enter a shrine or work in a house. **Textiles at 7404 has a front route but no public frontage flag.** Keep a private visit or arranged work distinct from a public sale. At 9070 stop at the foot. The [blocked upper target](GRAIN-DOORS-REVIEW.md) remains a negative control.

## What still needs proof

- **Home.** The [installed passage](REAR-COURT-TRIAL.md) replay exactly matched the saved output. Slower passage succeeds, all six regular-speed runs contact a house. Test a natural slowdown, carrying room and contact at both openings. The bent hall blocks a straight view. The two open leaves still admit a stranger. Demonstrate permission or an attended entrance and a protected set-down separate from washing, heat, dirt and disposal.
- **Peripatos.** All 42 [supplier trials](PERIPATOS-SUPPLY.md) reproduced on b020ab88. Only UTC and the earlier 700d3fad builder hash differ. Three direct attempts stop at shopper two. All 39 remaining circuits return without contact, including three carriageway intrusions on the late crossing. Keep the early turn. Test the upstream supply leg, seller relay, and actual dry store with moving customers. The covered patch has 42 mm of relief.
- **Evidence.** The [later comedy, lines 819–822](https://www.tha.de/homes/harsch/graeca/Chronologia/S_ante05/Aristophanes/ari_ekep.html) supports the bag comparison. [Thompson, pp. 99–100](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=10) distinguishes the storage chamber and nearby grills in the excavated block. Neither places these features on this plot. I reproduced the [modeled vessel calculation](GRAIN-HANDLING.md) of 4.358 L, with 46 mm of free space at 3.2 L. The official measure comparison remains secondary for this check.
- **Coverage.** Repeat the inhabited test at the other original frontage and changed grain starts. Include a modest home, a better equipped home and an industrial edge with work space, disposal, cooking and washing. Treat status and employment as uncertain. The atlas still lacks this household's new equipment in its activity count. Separate the architectural and inhabited field passes.

## Reproduction

Revision b020ab88, court 95d2446b, paths 3a431cc0 and atlas f5279fab. The independent probe extends the service harness in memory. Its last JSON line is the archived result. The [figure](evidence/house-reader-plot-20261218.mjs) subsamples the control trace for legibility. I ran 69 focused tests and the register, excavation, historical and scene checks. The Parthenon gate remains open. No Chrome acceptance claimed.

```sh
node tools/service-walk.mjs --grain-carry --carts
node tools/service-walk.mjs --peripatos-supply --carts
node tools/rear-court-survey.mjs --installed
node docs/coordination/evidence/house-reader-20261218.mjs --carts
node docs/coordination/evidence/house-reader-plot-20261218.mjs | rsvg-convert -o /tmp/house-reader.png
node --test --test-concurrency=2 test/{athens-board,athens-timeline,merchant-frontage,service-alternatives,household-routes,service-paths,service-lanes,grain-delivery,rear-court-survey,peripatos-supply,kollytos-court,kollytos,house-relief}.test.mjs
node tools/athens.mjs check
```
