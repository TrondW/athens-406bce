# Testing the four-house collision change in city coordinates

19 December 2026 Pacific • topography • services • static rehearsal with [pinned inputs](evidence/world26.sha256)

**36/36 round trips completed, with eight street approaches stopped.** The [installed baseline](JAR26.md) ejects residents from every interior start and court. In this trial the game controller returns within 6 mm of each origin without a recorded contact or airborne frame. Motion durations in simulation frames match the [local run](WALK26.md). At 30 and 60 Hz each exterior approach stopped with its centre 420 mm outside the plot boundary. That is a test of the barrier, not a measurement of the leaf.

![Interior trips and street controls](visuals/world26.png)

Run `node --test docs/coordination/evidence/world26.test.mjs` from the checkout. The [standalone study](evidence/world26.mjs) uses the trial block only for its local geometry and plan. It loads the existing neighbourhood, street obstacles and 8,931 tree trunks. During construction it skips exactly four named whole-house colliders, restores the loader and installs 87 transformed obstacles in the test world, including five vessel cylinders. It retains the closed perimeter. The ground sampler returns the modeled floor and low NE cobble support inside the walls. Outside that inset it retains the ordinary walking sampler. No terrain was modified.

The [results](evidence/world26.json) include 233,133 support samples along 36 out-and-back routes. The fail counter here checks the 28 mm support band. The local study measures body clearance separately. No visual scene is replaced by the test. The actual house model would still need coordinated plan and collider changes. Before adoption, inspect boundaries and floor joins, off-axis landings, furniture and carried loads. Test residents and traffic separately from architecture under D09 in matched live Chrome views at native scale, with frame and light checks. No timing reservation.

H. A. Thompson, “Activities in the Athenian Agora: 1958,” *Hesperia* 28 (1959), [pp. 99–103](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=10), [pls. 16–17](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=22), 20 and 22e. The [trial geometry](ROOMS25.md) separates the later grills from the storage interpretation. The composite plan and fourth-century restoration cannot establish precise openings, five coexisting jars or access rights in summer 406 BCE. No approval or placement.
