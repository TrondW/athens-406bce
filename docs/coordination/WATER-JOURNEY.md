# A water jar on the way home

18 December 2026 UTC · R-0039 · topography · Kydathenaion · [Study records](evidence/water-journey.json) · [Reproduction](../../tools/water-journey.mjs)

The [home with a wash bowl](../Reconstruction.html#lot-2133-2102) has a modeled water source about 53 m away across the intervening plots. Following the street from the wear point to the [water court](../Reconstruction.html#lot-2311-1601) takes 102 m. The first and last steps add more. A controller starting on the lower part of the home’s stair, following the lane, ascending the six court steps, turning to the rim and walking back actually traveled 217.71 m. There was no restart at the street or the well.

![A model walk from a house to the court, with heights measured from the well geometry](visuals/services-water-20261218.png)

## What the pot can tell us

[Metropolitan Museum 25.28](https://www.metmuseum.org/art/collection/search/251790) is an Attic hydria of about 460–450 BCE, 36.8 cm tall with a 28.7 cm body diameter excluding the handles. It supplies a scale comparison. The [household jar](../../src/city/household-water.js) has plain clay, reconstructed handles and a slightly different profile. [Notes from the Tins, printed p. 173, n. 51](https://www.ascsa.edu.gr/uploads/media/hesperia/2668481.pdf#page=11) discusses rope attachments and damage to vessels recovered from Agora wells. Neither source identifies these two plots, the well mechanism, the user of the vessel or the available summer supply. Keep the [other water evidence](../ATTIC_WATERS.md) distinct from this scene study.

The [court mesh](../../src/city/athens_neighborhoods.js) gives the following checks. Each height comes from a ray against the fitted geometry. Values are world metres with the house scales applied. The portable jar keeps its own dimensions.

| Check | Result | Limit |
|---|---:|---|
| Jar height and maximum distance to a handle from its axis | 368 and 202 mm | 368 sampled vertices of the wash assembly |
| Shortest of 112 radial samples from the hanging line to the stone at one section | 358 mm | About 156 mm left beyond the jar at that section |
| Vertical distance from lip to underside of an axle stop | 571 mm | About 203 mm left after subtracting the jar height |
| Drawn water above the supporting stone box | 88 mm | The water is a visual surface over a closed base |
| Front wing along the approach to the private wash court | 4.150 m | Reverse rays meet opposite faces of a closed building volume |

The first two clearances make a useful sizing test. They do not prove that a moving rope and pot can pass, tilt, fill, swing over a lip or pour. The foundation extends through the proposed shaft. Before animating drawing, the court needs evidence for a supply and a physically open shaft or a different supported source. The closed wing measurement describes a modeling shortcut. It is not wall thickness. The wash bowl occupies the installed pad at local (2, 0.5). A return to the street side gives no path through the private wing.

## Testing the walk

Run `node tools/service-walk.mjs --water-carry --carts` and `node --test test/water-journey.test.mjs test/household-water.test.mjs`. The water routine always chooses the walking side and holds the stroll key throughout. The first archive row lists the general command flags. The water routine controls pace and steering separately. The test starts from the wash home and seven earlier Tripods starts, including one shrine. All eight share this court among 78 plot assignments including the provider. Only the wash home trial starts on its own stair, 75 cm out from the upper edge. The other seven begin at the first point of wear.

Each trial follows the same path twice in separate runs. The player collision radius is first 42 cm and then 52 cm. The second radius rounds up a hypothetical 31 cm offset plus the modeled jar radius. This tests a generous horizontal clearance throughout the trip, including turns. There is no loaded actor, weight, inertia from a vessel or moving pot collider. Six moving carts with player braking and 8,931 tree trunks were present. People were off.

All 16 trips came back within 8 cm. Total motion was 6,744.41 m across 306,906 updates at 60 Hz, without a recorded collision, forced relocation or loss of footing. Archived results apply to atlas `bce3226c` and paths `3a431cc0`. The [prior critic’s local probe](TRIPODS-ERRANDS-REVIEW.md) established the turning position. Washing, waste separation, drawing, queues and occupied play remain open.
