# Junction olive · 21 December 2026

The owner authorized a separate crown pass alongside the auditor. The auditor retains slice-ground and D11. This is a conjectural late-summer habit based on [the olive study](../OLIVE_EVIDENCE.md). No cultivar, placement or new historical claim is implied.

The [junction](walk76.md) tree is a young drooping olive at (−193.17, −334.54). Overlapping wide sprays hid the left branch forks. Uniform folds gave the right tips a serrated edge and the lower crown a dark band. The existing texture uses 16× anisotropy. [The revised scaffold](../../src/world/olive-stand.js) varies shoot reach, width and fold. Each limb carries 68 sprays instead of 76. The drooping model now uses 3,808 near crown triangles instead of 4,256. The spreading model, texture and placement rules stay intact. The left fork now shows through and the right limb reads from wood to tip. Some fine tips still look soft, especially against the light.

## Native Chrome pairs

| View | Architecture control | Architecture revised | Inhabited control | Inhabited revised |
| --- | --- | --- | --- | --- |
| Junction 09:00 | [Original](evidence/ground78-control-p0-junction.png) | [New](evidence/ground78-after-p0-junction.png) | [Original](evidence/ground78-control-p1-junction.png) | [New](evidence/ground78-after-p1-junction.png) |
| Close 09:00 | [Original](visuals/ground78-control.png) | [New](visuals/ground78-after.png) | [Original](evidence/ground78-control-p1-close.png) | [New](evidence/ground78-after-p1-close.png) |
| Reverse 17:45 | [Original](evidence/ground78-control-p0-reverse.png) | [New](evidence/ground78-after-p0-reverse.png) | [Original](evidence/ground78-control-p1-reverse.png) | [New](evidence/ground78-after-p1-reverse.png) |

The [first snapshot](evidence/ground78-before.json) predates seven other changes. The [control](evidence/ground78-control.json) was therefore rebuilt from the [after snapshot](evidence/ground78-after.json) with only olive-stand.js restored. The source hash changed from 67d4a166628e to 557987b1da21. The [walk harness](evidence/ground78.mjs) starts three fixed poses at 1024 × 576. Each segment holds forward and turns over 42 animation frames. Compare starting frames only. End positions depend on pacing.

[Architecture control](evidence/ground78-control-p0-report.json) and [revised](evidence/ground78-after-p0-report.json) plus [inhabited control](evidence/ground78-control-p1-report.json) and [revised](evidence/ground78-after-p1-report.json) report no errors or missing resources. Revised middle frame intervals ranged from 50 to 117 ms. Inhabited reverse rose from 67 to 84 ms. This shared-host diagnostic does not establish a performance improvement or complete route acceptance.

The [new regression](../../test/olive-crown-profile.test.mjs) fails on [the original](evidence/ground78-control-tests.txt). All 54 [targeted checks](evidence/ground78-tests.txt) pass. Trunk digest 431d8d7f346d46b5 is unchanged. Clearance adjusts some poses differently, with zero blocked paths among 1,213 nearby olives. The [isolated tests](evidence/ground78-isolated.txt) also pass. [Git bundle](evidence/ground78.bundle) fe5be94 contains just the source and test. Shared Git index writes were denied. Both files are already in the working tree.

The parent route still needs its ground, plants, small objects, full walks and cinema verdict. Shared check reports stale tasks and a changed slice-people milestone. All three review tabs, servers and temporary copies were closed or removed.
