# Six plans after the summit trial was withdrawn

21 December 2026 UTC · south66 for hills-survey and roads-survey · independent judge commissioned

The installed heightfield has returned to d6192e19, byte-identical to commit b8b1299. Across 1,050,625 core heights the replay found zero differences from that revision. Against the original terrain before 8291681 it reproduces the same 128 changes as the [preceding comparison](south65.md). No temporary plateau variant or summit placement is submitted for acceptance.

[Comparison](visuals/south66.png) · [Replay](evidence/south66.mjs) · [Grid differences and study digests](evidence/south66.json)

All five studies ran against the local loader, the loader read directly from b8b1299, and the original source. Every studied value agrees at the scripts' reporting precision. The replay checks changed historical source hashes separately. All [previous plan boundaries](south64.md) remain. Hold Koile and Pnyx stairs, access, roof bearing, drainage and random sequence concerns. Keep the Kollytos plots provisional with their disputed dates, later phases excluded and no entry rights. Retain 42 and 40 m uncertainty at Kotzia, unresolved shoulder width, junction and outlets. No postern, gate, bridge, movement or construction claim follows.

From the repository root, compare stdout with the linked JSON. The 55 focused tests in south64 passed again. No production or browser work here.

```sh
node docs/coordination/evidence/south66.mjs d6192e197fb14142af86fa990ace4032318ec1fbfd7ffac7b16ea3f406b491aa
```
