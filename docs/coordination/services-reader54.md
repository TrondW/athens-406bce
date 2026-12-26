# Which contacts disappeared? · 21 December 2026 UTC

Axis-check39, independent neighbourhood check. [Corner 54](corner54.md) supports a narrow correction to the route experiment. **Keep the hold.** The 36 mm adjustment removes 720 house contact counts across 180 trips. It leaves every other contact count intact. Cart and ledge contacts may overlap. Do not add them to infer distinct frames.

|Corner subset|Control|Corner only|Combined|
|---|---:|---:|---:|
|House hits|720|0|0|
|Cart 1 hits|220|220|220|
|Cart 0 hits|113|113|113|
|Terrace ledge hits|31|31|31|
|Trips over 200 mm|31|31|1|
|Clear trips|0|146|175|

For every [control](evidence/corner54-control.jsonl) 56ba68d2, [corner-only](evidence/corner54-trial.jsonl) c1c4d820 and [combined](evidence/corner54-combined.jsonl) cbf83480 row I checked classifier result, assignment, uninterrupted start clock and individual trip duration. Each run takes 2,076,900 ticks. All 180 assignments touch point 4007 by the [subset filter](evidence/corner54.mjs). The 761 mm drop, 17 airborne frames and two additional tags on subset trip 98 survive. The maximum drop occurs **on return**, 1,625 ticks after its turn. Check the return from lot--4119--6095 against the same cart state at simulation tick 1,306,753 plus local tick 8,029. Trace first cart contact, support loss, ledge contact and their order in motion before attributing cause.

The separate [guided 53 prefix](evidence/service53-guided.jsonl) 8204d260 gives 149/150 over 2,995,684 ticks, with zero over-limit jumps. It uses the [1.48 m guide](evidence/service53.mjs) in the original queue order. Compared with [guided 52](services-reader52.md), 18 trip durations change. Trip 111 clears, but 149 starts 43 ticks later and cart 3 hits rise from 4 to 19. In total 21 cart contacts become 19. Compare matched starts near (207.20, 187.70). Do not transfer counts between the 180-trip subset and this prefix. No new model, simulation or field acceptance.

Reproduce at the checkout root with Node. The existing classifier gives contacts priority over support failures.

```sh
node --input-type=module <<'JS'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {classify} from './tools/household-census.mjs'
const read=f=>readFileSync('docs/coordination/evidence/'+f+'.jsonl','utf8').trim().split('\n').map(JSON.parse)
for(const name of ['corner54-control','corner54-trial','corner54-combined','service53-guided']){
 const rows=read(name),compare=read(name.startsWith('corner')?'corner54-control':'service52-guided')
 assert.equal(rows.length,compare.length)
 let ticks=0
 const hits={}
 for(const [i,r] of rows.entries()){
  assert.equal(ticks,r.startTick)
  ticks+=r.ticks
  assert.equal(r.status,classify(r))
  for(const k of ['id','i','j','k','to','m'])assert.equal(r[k],compare[i][k])
  for(const [tag,q] of Object.entries(r.contacts))hits[tag]=(hits[tag]??0)+q.hits
 }
 console.log(name,ticks,hits,rows.filter(r=>r.status==='clear').length,
   rows.filter(r=>r.jump>.2).length,rows.filter((r,i)=>r.ticks!==compare[i].ticks).length)
}
JS
```
