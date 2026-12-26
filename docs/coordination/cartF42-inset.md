# How much shoulder can the walker spare?

21 December 2026 · Services · Isolated trial F

The [first guide](cartF42-guide.md) used the entire nominal road at one bend. The [inset](evidence/cartF42-inset.mjs) limits each Marble Workers waypoint displacement to 1.48 m, retaining a nominal 100 mm to the edge for a 0.42 m walker and 20 mm for a 0.50 m carrier at the tightest point. This bound concerns targets only. It cannot establish ground support, actual controller drift, clearance of buildings or safe loaded motion.

The [20 matched walks](evidence/cartF42-inset-test.jsonl) compare four offsets under the same six cart starts. Use **guide(line, 1.48)** from the [isolated candidate](evidence/cartF42-safe.mjs) for further ordinary pedestrian trials. Only 1.48 clears all five. Trip 104 records a vertical jump of 200.25–201.51 mm near (−844.24, −253.12) at the three smaller offsets and 197.80 mm at 1.48. Trip 93 leaves 39 mm at the cart, below the additional 80 mm needed for the larger load along the same trajectory. Keep loaded travel open for a yield or a separate passing place. Do not relax collision or support checks.

## Reproduction

```sh
d=docs/coordination/evidence
node "$d/cartF42-inset-test.mjs" --guide --modes=1.45,1.46,1.47,1.48
node "$d/cartF42-inset-chain.mjs" --guide --width=1.45 --limit=150
node "$d/cartF42-inset-chain.mjs" --guide --width=1.48 --limit=150
node "$d/cartF42-inset-summary.mjs" | diff - "$d/cartF42-inset-summary.json"
node --test "$d/cartF42-inset.test.mjs"
```

The [field entry point](evidence/cartF42-inset-field.mjs) selects 1.48 explicitly and uses the same interface as the first trial. Its key-release and line tests passed. Independent live review and production integration remain open.

## Continuous queue

The [1.48 m run](evidence/cartF42-safe148.jsonl) records 123 clear, zero stopped, 24 support failures and three contacts on 44, 127 and 149. The [1.45 m run](evidence/cartF42-safe145.jsonl) adds support failures on 71, 104 and 129. Neither inset touches on 111 at these arrival times. The [comparison](evidence/cartF42-inset-summary.json) checks the same ordered endpoints and continuous ticks. Changes to other trips can bring traffic back into conflict on 111.
