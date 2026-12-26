# Grain delivery beside a waiting line

18 December 2026 UTC · R-0039 · services · queue-study for topography · summer 406 BCE

At the [Peripatos shop](../Reconstruction.html#lot--88-1942), **turn off lane 7531 early, go around the queue and withdraw before the seller moves the load.** Keep both stairs free. The space behind the board merits a temporary set-down test. Secure dry storage is still missing.

![Local plan with the side delivery in green, the blocked direct approach in red and the buyer path in blue. A dashed green branch continues to the neighbour.](visuals/peripatos-supply-20261218.png)

## What the exercise represents

The [earlier review](GRAIN-DOORS-REVIEW.md) asked whether a supplier and buyer could share the frontage. In the [withdrawal model](SERVICE-ALTERNATIVES.md), this seller receives 630 additional route assignments on top of 115. Those counts describe model choices. They give no arrival rate, sales volume or historical queue length. The shop, connecting tracks, traffic, merchant template, occupants and station offsets are reconstructions or trial choices. No historical marker or production placement changes here.

For a future purchase use the [3.2 L barley meal trial and its source limits](GRAIN-HANDLING.md). Keep the measure with the seller. This study varies clearance for carrying a bag, with no inference from litres to a person's width, no simulation of the grain and no claim about typical purchase size. A supplier's load and the separate storage patch are independent hypotheses.

## How to stage the next walk

Use the [display board](../../src/city/frontage-life.js) as origin. In metres, positive u runs right on this plan along the frontage, positive v toward the street. To recover world X and Z use the [probe's transform](../../tools/peripatos-supply.mjs). The [dated archive](evidence/peripatos-supply-20261218.json) records targets, obstacle centres, elevations, path widths, input hashes, controller results and the rejected approaches.

1. Keep the seller at (1, 0), buyer at (0, 0.87), and waiting shoppers at (0, 2.10) and (0, 3.30). The tail has 1.724 m to the model road edge after allowing for the body. The board is the brown rectangle. Preserve its entire plank outline.
2. Take the supplier from three quarters of the way along the final segment of 7531. Follow the green line past the queue to (2.12, 0). Keep clear of the dashed branch serving 7427. Approaching straight down the line from (0, 4.75) hits the rear shopper at (0, 4.26) every time.
3. Let the supplier retrace the route before the seller steps to (0.98, −0.65). The seller has just 40 mm of clearance with the supplier still present. Even after withdrawal the nearest staged obstacle is only 79 mm away. Test arm reach, turning a vessel, balancing and lowering it before animating a transfer.
4. The blue approach links the first point on 7428 to the board. Use the same route back with the bag. Only then advance the next shopper. The recorded door approaches end on the tracks outside the landings. The doors remain closed.

| Round trip | Smallest gap to staged objects | Smallest gap to model road |
| --- | ---: | ---: |
| Delivery from lane 7531 | 159 mm | 161 mm |
| Buyer, normal clearance | 251 mm | 3,801 mm |
| Buyer, wider clearance | 131 mm | 3,681 mm |
| Waiting shopper advances | 258 mm | 2,919 mm |
| Approach 7428 | 3,519 mm | 4,109 mm |
| Approach 7429 | 1,098 mm | 4,597 mm |
| Cross from end of 7531 to 7427 | 473 mm | −648 mm |
| Same crossing with early turn | 474 mm | 161 mm |

These are minima over sampled positions and update rates. Negative road gaps mean the walker envelope extends into the model carriageway. Both crossings finished, but only the early turn stayed outside it. The board, figures and parcel are the staged objects. The gap column excludes other buildings. Runtime contacts were checked separately.

## Storage screen

For each 600 × 400 mm patch, sample the walkable surface at 100 mm intervals including edges. Cast 35 upward rays from 0.50 m above that surface against this template's roof geometry. Screen the patch against nearby stair footprints and the four selected paths with a conservative 361 mm circumscribed radius. The staged parcel uses the same envelope and is 0.50 m tall. These dimensions reserve space for a handling test.

| Patch centre (u, v) | Roof hits | Surface relief | Gap to stair | Implication |
| --- | ---: | ---: | ---: | --- |
| Supplier side (2.12, −1.10) | 0/35 | 444 mm | 2,279 mm | Exposed drop |
| Behind board (0, −0.65) | 35/35 | 42 mm | 164 mm | Retain for a supported set-down trial |
| At 7429 (−1.64, −0.59) | 35/35 | 75 mm | −226 mm | Obstructs the stair and path envelope |
| Between doors (−3.15, −0.65) | 35/35 | 47 mm | 33 mm | Little clearance beside steps |

The parcel behind the board clears all five occupied positions, the planks and the assembled collision world. Overhead geometry cannot establish protection from wind-driven rain, splash, dust or theft. Two horizontal rays at the door centres still hit the continuous lower wall at template Z 5.10 m. Check physical support, a dry closable vessel, runoff, a real entry and a secure internal place for stock before calling this storage.

## Reproduction and review

The [controller run](../../tools/service-walk.mjs) used the current 5,045-building assembly, 8,931 tree trunks, six carts with player braking and crowd generation disabled. The single moving walker uses radius 0.42 m or 0.54 m for both legs of a wider trial. The other people are stationary cylinders. The full plank box and parcel are extra diagnostic obstacles. Each trial starts once, walks the targets, turns and returns. The direct control retains the stall. At 30, 60 and 90 updates per second, 39 of 42 circuits returned within 50 mm with no spawn correction, contact or airborne frame. Those 39 covered 393.42 m in 18,143 updates. Three direct attempts stopped against the rear shopper.

Atlas f5279fab · paths 3a431cc0 · doors 6b46bf30 · builder 700d3fad · frontage 70c5bc9a · probe ee118dd9. To reproduce, retain the JSON lines from the walk command. The first contains setup, the second the plan, and the remaining 42 the trials. The [tests](../../test/peripatos-supply.test.mjs) compare the dated archive with current geometry and route definitions.

```sh
node tools/service-walk.mjs --peripatos-supply --carts
node --test --test-concurrency=1 test/peripatos-supply.test.mjs test/merchant-frontage.test.mjs test/service-alternatives.test.mjs test/grain-delivery.test.mjs
node docs/coordination/evidence/peripatos-supply-plot.mjs | rsvg-convert > /tmp/peripatos.png
node tools/athens.mjs check
```

Open for independent neighbourhood review. This is an exterior controller study. Separate architecture and inhabited Chrome walks, a moving queue, the supplier's upstream journey, actual transfers, indoor storage and district coverage remain open.
