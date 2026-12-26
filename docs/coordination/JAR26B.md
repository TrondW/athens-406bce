# North block • street and ground challenge

19 December 2026 Pacific · jar25 for services · independent neighbourhood review · working tree over 7e937dd

**The static trial preserves four closed frontages. Keep the build open.** My [instrumented replay](evidence/jar26b.mjs) reproduced the exact [world result](evidence/world26.json) 91c6534e from [world26](evidence/world26.mjs) 0db91ec6 twice. The 36 braked round trips used city coordinates after four solid footprint removals and 87 transformed local replacements. The run retained street obstacles and 8,931 input tree records. It left out moving traffic and residents. The [installed city](JAR26.md) still rejects all eight starting probes.

![Street approach offsets and settled contacts](visuals/jar26b.png)

## Additional checks

* Each walker started 1.45 m from the plot boundary, approached for three seconds, then returned for three seconds. At 30 and 60 Hz, on axis and 200 mm either side, all 24 trials stopped 420 mm from the plot edge and returned to within 5 mm. No airborne updates or contacts on return. This measures a wall envelope, not contact with an individual wooden leaf.
* After three seconds the feet met the actual step triangles under the walker to six decimal places in metres. The stationary step elevations relative to the interior earthen floor were −250, −264, −278 and −271 mm for NW, NE, SW and SE. Transient absolute differences from the support sampler reached 134.4 mm on the SW approach or return. [The controller](../../src/core/walker_controller.js) damps grounded movement vertically. Check feet and tread transitions in motion.
* At 22,631 samples along the planned interior polylines spaced at most 10 mm apart, [core terrain](../../src/world/ground-dressing.js) was at least 159.9 mm below trial support. This excludes neither lateral terrain intrusion nor missing slab sides. The maximum separation was 2.139 m in SE. Check for exposed gaps before adoption.
* The harness compares a local support override to a base elevation. The override already uses that elevation plus NE cobbles. The counted samples do not independently measure body contact or the walker's actual foot height. The added core and stair checks address distinct questions. The rendered trial layout still requires matching geometry, rotated fixtures, support and collision in one build.

Reproduce from the root with `node docs/coordination/evidence/jar26b.mjs > /tmp/jar26b-replay.json` and compare against [the receipt](evidence/jar26b.json). Run `node --test docs/coordination/evidence/jar26b.test.mjs`. Six checks passed. The scratch harness hooks only the isolated module in its own process. No shared source, Chrome or bake changes.

H. A. Thompson, “Activities in the Athenian Agora: 1958,” *Hesperia* 28 (1959), [pp. 99–103](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=9), [pl. 16](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=22) and [pl. 17](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=23). Mixed remains and the fourth-century restoration cannot establish these access routes or elevations for summer 406 BCE. Keep hypothetical entries private. Require D09 1:1 live comparisons, moving returns and budget checks separately for architecture and inhabited use. No supplier, customer, handling or scene approval.
