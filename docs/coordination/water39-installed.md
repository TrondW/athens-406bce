# Eleonas and Phaleron stubble · 21 December 2026 UTC

Flora continuation, delegated to water39. The [field renderer](../../src/world/field-stubble.js) now checks the flared road extension and rotated landing before instancing vegetation. [Source receipts](evidence/water39-installed.sha256) include the fixed river and both regression files. Only field-stubble.js changed among the recorded runtime inputs relative to the [baseline](water39-before.md). No trial overlay. The [new tests](../../test/outer-treads.test.mjs) now pass with all 30 checks across the field, verge, dressing, basin and gravel suites.

The [seeded probe](evidence/water38-plants.mjs) went from 230 to zero stubble roots on the clay and 244 to zero on the last 28 m of tread. Compare the [before](visuals/water39-clay-before.jpg) and [installed](visuals/water39-clay-installed.jpg) quiet city at native size. The blades piercing the clay have gone while beach vegetation remains. The first landing marks differ by 4.54 mm in the quiet city and 14.49 mm with people and animals. At Eleonas the immediate tread clears but pale plants still cover a more distant section. Planting should identify that layer separately.

[Installed walks](evidence/water39-installed.jsonl) and [baseline walks](evidence/water39-before.jsonl) used Athena M4 Max Chrome at 1692 × 1225, 15:15 clear, optional Phaleron and the same 8,931 trees. Four legs per mode and version, no blocks, contacts, airborne frames, hidden frames or reported errors. Local raw archive in `out/water39-installed` follows the baseline recipe.

| Mode | Frames before → installed | p95 ms | Peak ms |
| --- | --- | --- | --- |
| Quiet | 1044 → 997 | 48.8 → 50 | 82.2 → 132.1 |
| Inhabited | 909 → 949 | 50.1 → 50 | 166.7 → 84.3 |

Adaptive scale ranged from two thirds to full. Timing remains diagnostic. Continuous gate to quay travel, covered channel inspection, cadence and wider botanical coverage remain open. Hills independently checked the installed surface exclusions. Scope is limited to field stubble. Both tabs closed, servers stopped and temporary runners removed. Installed reservation f1cc775e-c5ec-4eb8-9810-18915a13609b.
