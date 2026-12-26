# Carrying water through the north opening of K

19 December 2026 UTC · water-rights for topography · [services](../Board.html#services) · collision and visibility diagnostic WR-K-02 · [source limits](water-rights-locations.md) · independent review pending

![Turns at two possible well positions and sensitivity to 40 mm lateral changes](../visuals/water-rights-walk-20261219.png)

## How the comparison works

The [read-only probe](water-rights-trial.mjs) loads the local terrain, builds unmounted [quarters](../../../src/city/agora-quarters.js) and uses **only** the quarter and [C/D](../../../src/city/industrial-houses.js) bases in an isolated AthensCollisionWorld. The [sampler](../../../src/living/crowds.js) receives the unmounted quarters alone. The northeast area has no modeled clay bed. Check feet against [industrialSurface](../../../src/world/attica-ground.js) at the centre of each sample. This reconstructs the two core triangles from Float32 vertices including the terrace cut. Feet are −5 to +32 mm from that surface. The largest change in sampled support is 10.11 mm. These differences can also reflect slope, controller smoothing and cache reuse. Omitted roads, surface dressings, other colliders, trees and population still require live review.

Use the [normal controller](../../../src/core/walker_controller.js) with W and Alt, automated heading, 1.72 m height, one spawn per circuit, 75 mm target tolerance and a two-second stall test. Keep each radius constant in both directions. The 0.52 m radius represents extra room for a burden, the 0.30 m radius is a narrower control. No user, load, weight or right of entry is inferred. [Recorded results](water-rights-trial.json) include exact waypoints, first contact, first turn position, every thirtieth inbound and return frame, and final position. A turn is a waypoint reached in motion. No pickup halt. A clear return needs a turn and finish, zero contacts, no spawn shift or airborne frame and no support step above 0.20 m.

- **Baseline.** From local (−1.35, −1.74) via (7.65, −1.74) to (7.65, −0.33), follow [quarterApproaches 4](../../../src/city/agora-layout.js) before extending into the opening. The first 10.41 m are planned wear. Continue to Z 1.42 and aim at the work position, or turn early at Z 0.74. At 0.42 m radius and 60 Hz, the installed well permits both turns. At 30 Hz it does too. The object has a 1.26 m square collision footprint. The ring and soil still prevent a draw.
- **Transfer.** Move just that square in private collision worlds to each [plan trial](water-rights-plan.json). Keep all other colliders, axes, heights and the outside path fixed. Stop west of each transferred square. At both rates the 0.42 m body stops on the deep approach at Z 0.946 (room fraction) or 1.159 (printed scale). Turning at 0.74 instead clears both. The original visual ring remains irrelevant to these calculations. Neither a physically rebuilt room nor a shifted shaft is demonstrated. In particular the scale transfer would intersect the east wall.
- **Wider body.** All six early trials at 0.52 m touch. For a separate test move the first inside waypoint to X 7.56, turn west along Z 0.79, then move south toward a wider standing setback. All six clear. Use 0.75 instead and all touch. At 0.83 only the fraction transfer at 30 Hz touches. In the fraction case the geometric centre band between the north wall guard and the well guard is just Z 0.745–0.846 m at 0.52 radius. Targets alone cannot determine moving clearance.
- **J side and possible screen.** Fit interrupted 0.20 m obstructions along the fig. 7 inner-face readings, accounting for the installed north wall collider. Leave a guessed 1.20 m doorway on the J side. Its position, survival and concurrence with the screen are unknown. With that line present the old wear trace contacts the obstruction and stalls. On an inside line at 60 Hz the 0.30 m control returns clear, 0.42 m returns with 40 contact frames toward the screen and 0.52 m stalls at the west. Pull the barriers 0.24 m away and the middle case clears. Push them 0.24 m closer and all three stall. This brackets ink selection only. It does not decide whether the approach was open.
- **Counts.** Across 52 trials, 22 return clear, 17 return with contacts and 13 stall. In four separate waiting tests repeat the early 0.42 m run with and without a stationary cylinder of radius 0.30 m at (4.10, −1.04). Without barriers the waiting proxy introduces contacts but the walk returns. With barriers and the proxy it stops after 5.32 m. This single static obstruction supplies no evidence for dynamic queues, courtesy or typical traffic.

## Passing the outside edge does not open the house

The entrance measures 1.246 m between plaster faces, using rays at local Z 0 and one metre over grade. At the centre and 40 mm aside, all 66 rays across the opening clear. The 1.50 m dimension in [Young p. 240](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=106) is to the scarp. The modeled east wall is conjectural. There is no fitted sill there.

In contrast the SE and NW doors have timber across them and solid wing collision. A centre ray can slip between planks. Of 33 centred crossings per door at 0.35–1.63 m above starting ground only 3 and 2 hit. Offset by 40 mm and all hit. A second pair of rays 160 mm off each leaf, one metre above local starting grade, measures 0.816 m SE and 0.736 m NW between the timbers. Even an opened leaf would leave a deficit of 24 and 104 mm for the standard 840 mm body. The stone sills are about 95 and 96 mm above the core centre sample. Keep the interior exclusion.

From the last two metres of the eastbound approach, test the installed mesh at nine eye points of height 1.58 m, 0.25 m apart. Plaster blocks both the 1.22 m chest point over (6.49, 1.42) and a hypothetical lift point 0.76 m above well grade. Turning at X 7.65 and moving south in six increments of 235 mm, the chest appears at all six and the lift only at the last. No leaf or screen stands at this outside opening in the model. These two points do not measure full privacy.

Reproduce from repository root after the [plan check](water-rights-locations.md).

~~~sh
e=docs/coordination/evidence
node "$e/water-rights-trial.mjs" | cmp - "$e/water-rights-trial.json"
node "$e/water-rights-walks.mjs" | rsvg-convert | cmp - docs/coordination/visuals/water-rights-walk-20261219.png
~~~
