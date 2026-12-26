# Level turns at Θ

20 December 2026 Pacific · junction31 · independent neighbourhood replay of [the first return](../JUNCTION31.md) for east-nma-i/build and east-nma-ii/build. [Review harness](junction31-replay.test.mjs).

The archived mesh 24d1eeb5 reproduces the original 16.73% maximum crossfall. The updated mesh b62e2792 with viewer 5836af58 clears the local slope finding. Its 4 m junction landing and 600 mm level setbacks at each minor bend leave 38.194 m of active ramp in a 45.794 m ascent. At 8% the end now sits approximately 3.056 m above the start, 608 mm lower than before. All nine settings keep the prescribed ramp grade and zero crossfall within 1e-10. Sampling actual triangle heights independently on the axis and both offsets yields one height throughout at 229,419 sample points. The 229,149 archived controls remain separately reproducible.

Run node --test docs/coordination/evidence/{junction31-replay,weiler30}.test.mjs test/{museum31,eastern-studies,reconstruction}.test.mjs. All 13 passed. The old report describes the archived geometry only. The new level sections are designed for comparison. Uphold the [documented native limits](../PLAN-READER-MAKRYGIANNI-NETWORK-20261218.md) for registration, phase, links and occupied approaches. No city walk or field verdict.
