# Choragos light fields after the east coping change

21 December 2026 · frontcheck77 · independent construction review · return

The [v2 report](MASONRY-FRONTS-20261221.md) supplies all eight local frames. Each is 1440 × 810 and matches its recorded SHA-256 prefix. Camera distances are within range. Horizontal distance to the target is 2.865–2.866 m and to the centre of the front footprint edge is 2.953 m rounded, using the building centre plus half-depth along (sin rotY, cos rotY). The report alone is tracked at 8536752. The eight files are untracked locally. The owner disclosed the lost first pass and still owes motion evidence around the lamp and coping.

**Blocking defect.** Run `node --test test/{house-socle,rafter-stock,doorway-herm,facade}.test.mjs`. Twenty of 21 passed. The [doorway test](../../test/doorway-herm.test.mjs) at line 101 found three meshes with frontLight and expected five. Both binary hashes agree with the submission. The live interior_streamer.js prefix c07ab1ac3f5a includes further shutter and plaque edits. The failure also occurs with the exact submitted 8d0b4084c5d1.

| Only shell module varied | Matched Choragos charts | Result |
|---|---|---|
| 30a1684 | 5/5 | Pass |
| dcdef6c | 5/5 | Pass |
| 6e5ebd6 | 3/5 | Stale limestone and one marbleTrim |
| Live at review | 3/5 | Same two absent |

To reproduce without touching the checkout, use this read-only substitution from the repository root. The same fixture and local data apply to every run.

```sh
for rev in 30a1684 dcdef6c 6e5ebd6 current; do
  REV=$rev node --input-type=module <<'JS'
import {registerHooks} from 'node:module'
import {execFileSync} from 'node:child_process'
registerHooks({load(url,ctx,next) {
  if(url.endsWith('/streaming/interior_streamer.js') && process.env.REV !== 'current')
    return {format:'module',shortCircuit:true,source:execFileSync('git',['show',process.env.REV+':src/streaming/interior_streamer.js'])}
  return next(url,ctx)
}})
await import('./test/doorway-herm.test.mjs')
JS
done
```

The first failing change moves east coping between material groups. The [light lookup](../../src/streaming/facade-light.js) hashes vertex positions per group. Restore compatible grouping on the charted frontage or regenerate and verify the affected fields. Keep the five-field assertion intact. Recheck with all four suites and file a new uniquely named Choragos comparison in motion at the recorded hour. No runtime edits or new Chrome sessions by the critic.

The desk checker also reports a changed slice-people milestone image and five other tasks needing recheck. These are independent of the chart failure.
