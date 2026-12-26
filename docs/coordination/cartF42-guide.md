# Service walks on the Marble Workers road and Sacred Way

21 December 2026 · Trial F · Isolated controller evidence

Following the [collision diagnosis](cartF42.md), the [guide](evidence/cartF42-guide.mjs) retains both destinations and moves intermediate targets only. It works identically in reverse. One uninterrupted Marble Workers run takes one side, selected by the western fork. There is no station switch at 330 m. An extra waypoint about four metres from each long approach gets the walker onto the shoulder before meeting traffic. Without this change the [first attempt](evidence/cartF42-verge.jsonl) left a conflict on 71. The [Sacred Way bend](evidence/cartF42-cross.mjs) uses two intermediate points near a junction. The [offset sweep](evidence/cartF42-cross.jsonl) still found contacts at 0.6–1.5 m. At 2.1 m the walker passed with 515 mm gap to cart 1.

## Results and limits

[Five matched starts](evidence/cartF42-guided.jsonl) and [trip 41](evidence/cartF42-guided-cross.jsonl) clear. The separately reset unsteered trip 41 reproduces the same contact but its peak foot step differs by 4.68 micrometres. That fails the extra 1 µm repeatability check. The [original continuous control](evidence/cartF42-sacred.jsonl) reproduces this row exactly. Keep the continuous comparison primary.

[All 150 trips](evidence/cartF42-guide.jsonl) reach their destinations without resets. Compared with [A/B/C](evidence/service42-trial.jsonl), the [summary](evidence/cartF42-summary.json) shows 118 → 122 clear, five → zero stopped, 24 support failures and three → four contacts. Herm contacts remain on 44 and 127. Traffic at the new arrival times introduces contacts with cart 5 near (−299, −604) on 111 and cart 3 near (207, 188) on 149. Test both with continuous traffic whenever other inputs change.

This first 1.52 m version caps displacement at 1.58 m. A 0.42 m walker may reach the edge of a 4 m road. A 0.50 m load can overhang by 80 mm. Hold installation for a narrower trial and loaded passing checks. None of these paths establish a historical traffic convention.

## Reproduction

Run from the Athens repository root.

```sh
d=docs/coordination/evidence
node "$d/cartF42-test.mjs" --guide --modes=0,1.52
node "$d/cartF42-test.mjs" --sacred --guide --modes=2.1
node "$d/cartF42-chain.mjs" --guide --limit=150
node "$d/cartF42-summary.mjs" | diff - "$d/cartF42-summary.json"
node --test "$d/cartF42.test.mjs"
```

The [field helper](evidence/cartF42-field.mjs) calls the same guide through followGateRoute on the live walker's key controls. From a same-origin inhabited field page with idle controls, call beginServiceWalk(game, points, steer) with the ready frame window, actual servicePath points and false for control or true for steering. Call advance() after each running game frame until done and stop() on cancellation. No engine edits, teleporting, traffic rescheduling or collision changes. The helper has only a mock key-release test. Live Chrome comparison, performance, inhabited review and independent decision remain open. No default player or NPC behaviour changed.
