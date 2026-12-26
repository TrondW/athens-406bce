# Twelve rooms, four courts and two storage area stops

19 December 2026 Pacific • services • topography • detached experiment over the [room trial](ROOMS25.md) • [input hashes](evidence/walk26.sha256)

**All 36 round trips clear the trial walls and jars with earlier braking.** The [installed world](JAR26.md) still ejects the walker at every inside start and court. It uses four solid house boxes. Seven of eight support heights recover when the earth layer alone is tagged walkable. At the SW court the underlying height sampler still wins by 235 mm despite the rendered terrain lying 160 mm below the floor. Correct local support selection before altering any terrain.

![Clearance at both rates](visuals/walk26.png)

## Reproduce

Run `node --test docs/coordination/evidence/walk26.test.mjs`. The [probe](evidence/walk26.mjs) applies the patch in a temporary directory, deletes it on exit and loads the variant in memory. The [collision study](evidence/interior26.mjs) retains closed outer walls and fits internal wall parts, the porch support and five jar cylinders. It uses the game collision resolver in local coordinates. This test supplies modeled floor heights inside each plot plus downward rays onto the NE court cobbles. It omits adjacent plots outside the four, the global terrain sampler and moving actors. The outside wall is a conservative barrier across each doorway. Other furnishings and vegetation are included in the clearance check, without individual solid colliders.

The [receipt](evidence/walk26.json) contains 18 paths at 30 and 60 Hz, each out and back from a single interior spawn. The controller uses synthetic analogue stick input at a 3.45 m/s cap. Target speed proportional to distance alone leaves the conservative clearance envelope on 12 of 36 returns or approaches, all at 30 Hz. A speed cap of √(18 × remaining metres) approaching each waypoint clears 36/36, repeated with solid walls and jars for 36/36. The last set checked 233,550 locations, with no contacts or airborne frames and at most 6 mm return error. All four frontage controls hit a barrier and all four inside starts were free. These conservative envelope violations do not prove mesh penetration. Height filtering spans 1–1748 mm above the fitted floor, treating the low NE paving as support. Each 10 mm grid cell includes its half diagonal in the inflation. A 3 mm reserve on the 420 mm radius covers half a 5 mm sampling interval along each frame chord.

## Limits and next work

H. A. Thompson, “Activities in the Athenian Agora: 1958,” *Hesperia* 28 (1959), [pp. 99–103](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=10), [pls. 16–17](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=22), [20 and 22e](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=28). Mixed remains and a fourth-century restoration cannot fix these summer 406 BCE doorways or simultaneous vessel use. Keep the later grills excluded in the trial. No public access, destination or resident service is added.

Next compare transformed collision parts and floor bounds in the existing neighbourhood with street steps and nearby props retained. Check corner bearing, vessel handling, entry denial and controller motion before a shared patch. Keep source registration and D09 matched 1:1 architecture and occupied Chrome walks, timing, contacts and lighting open.
