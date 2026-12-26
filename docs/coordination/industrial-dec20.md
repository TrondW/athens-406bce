# Eighteen Agora build reviews • 20 December 2026 Pacific

Independent neighbourhood critic **industrial-dec20**, checkout 87fd175 plus local changes. All eighteen go back to agora-survey. None had an accepted plan or attached field proof at intake. During review the desk also flagged changed evidence on the thirteen rows other than the two initial streets and K, K well and L. The survey and quarter source hashes below held through the probe. Refresh the dependency chain before resubmission.

[Replay](evidence/industrial-dec20.mjs) • [Workshop and well measurements](visuals/industrial-dec20.png) • [Fitted plots](../AGORA_QUARTERS.md) • [Industrial plans](../INDUSTRIAL_HOUSES.md) • [Earlier valley survey objections](INDUSTRIAL-VALLEY-TIES-CRITIC.md) • [Junction objections](ROUTES34MARBLE.md)

Run from the root.

```sh
node docs/coordination/evidence/industrial-dec20.mjs
node --test --test-concurrency=1 test/agora-quarters.test.mjs test/industrial-location.test.mjs test/industrial-houses.test.mjs test/industrial-access.test.mjs test/poros-building.test.mjs test/reconstruction.test.mjs
node tools/athens.mjs check
```

23 tests passed. SHA-256 prefixes for survey/agora.json abd9f3f4, agora-layout 8f68f14a, agora-quarters 6654f7fb, district-streets da086c58, collision_world 7e3b3fe5, poros-building 033c1191 and athens_monuments ec5a0860.

I integrated planar increments of at most 5 cm from the previous resolved capsule point on the terrain mesh with a 42 cm radius. All eighteen named centre traces replayed both ways with peak drift below 0.1 mm. A and the dead end share one trace. Four roads use survey polylines, Poros uses its local north opening through to the court, K well uses the east side and the others use the listed production approaches. Independent point samples at ±25 cm on each segment found pushes over 2 cm only on the two K traces. Offsets describe available margin. They impose no requirement to widen a historic opening.

The static tests cannot show what happens during a turn, traffic conflict, step, closed-door delivery or change in light. Repeat the named route and adjoining street in motion both ways in separate architecture and inhabited runs, including blocked starts, contact tags, lighting and planting. Document who may enter, where customers or suppliers stop and how residents reach daily services, including water, washing, sanitation, food, grain, baking and worship. Preserve private chambers and explicitly justify inapplicable roles. Clear the corresponding plan first. Each row names an additional check. Revisions are the intake task prefixes.

| Agora build | Revision | Observation and required replay |
|---|---|---|
| west-lane | 267aba73 | Clear surveyed descent to −346.5,−220. Check steps, both west doors and inferred southern continuation on foot without a through cart. |
| south-road | abfde797 | Clear axis from −388,−284 to −221.8,−258. Check variable margins behind the stoa and turning at both lanes without projecting later strips or drains. |
| ne-east | 0559676a | Approach 11 ends 0.910 m short of the door. Show the northern road stays free during a delivery without routing through the court. |
| ne-west | 9a1d8ed9 | Approach 10 stops 0.913 m short. Separate west handoff from private well access and avoid presuming dining use. |
| industrial-a | fe0ca42a | Approach 0 stops 0.900 m before A. Check a loaded turn at the closed north end and the early cut beside the east wall. |
| industrial-b | 039b0fdc | Approach 5 ends 0.900 m from B. Test yard-side delivery against C and retain the uncertain floor offset. |
| industrial-e | c716440b | Approach 2 ends 0.910 m short. Prove access over the D gap and check F against the common edge. |
| industrial-f | 1077d0f4 | Approach 3 stops 0.900 m short. Correct the trough section and orientation below, then retest western access and material handling. |
| industrial-k | 9d862a3e | Approach 4 ends 0.330 m short. Two of 212 left-offset samples push, peak 55 mm at −446.007,−194.143. Replay the north turn with traffic and preserve southern separation. |
| industrial-k-well | 2010a279 | From K door to local (7.65,1.42) then (6.55,1.42), 30 of 54 left samples push up to 145 mm at −446.208,−193.765. Show a private water carry and return past the east screen without assuming a lifting rig. |
| industrial-l | cbfe4761 | Approach 6 ends 0.900 m short. Test loaded passage past C and the west threshold against revised lane breadth. |
| poros | 14b036a6 | Local Z +21 to −13 clears. Prove the external northern link across the disputed street fit, preserving uncertain function and secondary access. |
| corner-house | 97c27002 | Approach 8 stops 0.929 m short. Resolve the east frontage separation at the crossing before testing a handoff on the rise. |
| piraeus | 0669a526 | Survey stops at −403,−291.6. Check the break, both banks and a safe turnaround without a later bridge. |
| marble-workers | da34bb15 | Survey bends past the Poros west side. Retest fork, E/F frontage and crossing together on the revised alignment. |
| industrial-square | 69616ac8 | Approach 1 clears the fork. Verify level change between D and E while passing another walker, retaining an uncertain edge. |
| industrial-lane | 607302e5 | Approach 0 ends by A. Check full width between C and L and turning access from the square without a through cart. |
| mikion | bec98058 | Approach 9 stops 0.941 m short. Walk both ways around the west end and check the room 4 projection and drain edge. |

## Workshop F

The plan critic flagged [Young p. 232](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=98), identifying the east, south and west runs. The local register also requires a distinct 2.55 m central floor at the south. Six independent downward mesh rays in F show north, east and south plaster at 71.5946 m and west, centre and channel earth at 71.1946 m. These are game elevations. In agora-quarters.js, trough() builds one flat slab, two crosswise pairs and an eastern pair. Even the 40 cm height difference leaves the centre at the bottom. Resolve the floor, side order and doorway together. Recheck all six rays plus the new channel and usable width against the early phase, excluding the later vats and any inferred trade.
