# The first temple of Dionysos Eleuthereus

18 December 2026 UTC · east · historical model for summer 406 BCE · [civic review](coordination/CIVIC-EVIDENCE.md)

## Evidence and phase

The Greek Ministry of Culture describes [the Archaic temple](https://parthenonalive.culture.gov.gr/exhibit/sanctuary-dionysus-eleuthereus-archaic-temple) immediately south of the theatre. Its dating ranges from the second half of the sixth century to the end of the Archaic period, by 480 BCE. The model retains this building in 406. Its approximate plan measures 8 × 13.5 m. Two Doric columns stand between the projecting ends of the side walls at the east. The temple had a porch and enclosed inner room. The foundation and column-bearing platform were limestone. The upper structure used poros stone.

The [Ministry's account of the sanctuary](https://parthenonalive.culture.gov.gr/exhibit/sanctuary-dionysus) puts a larger temple about six metres farther south in the fourth century. Its 21.95 × 9.30 m plan and a four-column porch associated with a still later alteration cannot supply the 406 façade. The change removes the previous four-column model. The monumental replacement gateway and fourth-century altar foundations provide no template for furnishing the earlier court.

The Ministry locates a wooden cult image inside the earlier temple. The leaves of the door stand open for the festival and a low slatted gate keeps visitors on the porch. The bearded wooden image, the painted walls and the gifts inside are conjectural. The unrelated [reclining figure near the theatre](scene-reviews/theatre.json) is an interpretive outdoor dedication using a copy of a Parthenon sculpture. Its placement, scale, inscription and association with this sanctuary remain unverified.

## Fit and construction

The [model anchor](../src/data/monuments_406bce.js) is X 107.02, Z 160.77 in metres east and south of the project origin. The former later-temple marker was six metres farther south. Applying this offset between model centres assumes parallel axes and comparable reference points. The published separation does not specify the points measured. The 90° bearing represents an eastward aspect. Refit both footprints against a measured plan before treating the entrance, steps or courtyard limits as archaeologically located.

The [shared plan](../src/arch/dionysos-temple-plan.js) determines the [rendered temple](../src/arch/dionysos-temple.js) and [collision geometry](../src/core/collision_world.js). Below the platform the foundation courses overlap their joints at successive levels and sink into the slope. The visible limestone bed is 0.23 m thick over a supporting skin. Poros walls use staggered courses and squared projecting ends. A lintel spans the timber door. The porch has a boarded soffit and an unsculpted Doric entablature. The ridged tile roof has a 15° pitch.

These are restoration choices. In particular the model assigns 0.36 m foundation courses, 0.66 m walls, 4.25 m columns with a lower diameter of 0.84 m, a 1.94 m rough door opening and a 3.02 m approach flight. The local terrain requires eight intermediate treads at 0.345 m and rises of about 0.179 m to the landing. The exact order proportions, stone jointing, fastenings, pitch, tile system, finish, floor height, stair geometry and material colours are unknown here. The court wear and store jars follow the fitted entrance. No street or household moved for this change.

## Checks and limits

Run `node --test test/dionysos-temple.test.mjs test/dionysos-court.test.mjs test/tripods-ground.test.mjs test/grape-trellis.test.mjs`. The [temple checks](../test/dionysos-temple.test.mjs) interrogate the built materials, instance matrices, ray intersections and solid walls, probe three lines both ways along the flight, and move the actual player from the court onto the porch and back at 60 Hz. The centre of the enclosed room remains blocked. This local architecture test leaves out inhabitants and moving carts. It cannot verify ancient elevations, the source of individual blocks or a complete peribolos. The scene and illumination reviews remain separate.
