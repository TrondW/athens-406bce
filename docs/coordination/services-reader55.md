# Peripatos through trip · independent read · 21 December 2026 UTC

Axis-check39, neighbourhood. The [55 prefix](evidence/service55-guided.jsonl) a651899a clears 150 of 150 across 2,995,716 ticks. The [53 prefix](evidence/service53-guided.jsonl) 8204d260 clears 149 across 2,995,684 ticks. I checked assignments, contiguous clocks and every classification from the logs. I also rebuilt the pedestrian lines from the atlas network with point 4007 at (−617.25, −501.286). Comparing ordinary and [arc](evidence/cartF42-arc.mjs) lines before the guide, only trip 149 changes, at zero-based vertices 29–35. The [trial wrapper](evidence/service55.mjs) applies the arc before the existing guide and leaves the classifier alone.

Trip 149 from lot-2975-806 to lot-1109-3654 starts at tick 2,946,793 in both runs. Cart 3 goes from 19 hits near (207.20, 187.70) to zero. Travel grows by 1.990 m and the turn comes 17 ticks later. The return takes 15 extra ticks. Trip 150 starts 32 ticks later with all other fields unchanged. No other trips differ.

|Closest to a limit in both runs|Measured|Limit|Remaining|
|---|---:|---:|---:|
|Trip 28 support change|199.9801 mm|200 mm|0.0199 mm|
|Trip 147 finish error|169.7397 mm|170 mm|0.2603 mm|

These small margins warrant repeat checks after terrain or timing changes. Neither run shows airborne or spawn failures. The [outside shoulder study](cartF42-arc.md) still limits this to an unloaded through walk. Keep services open for the full queue, loaded and crossing cases, varied cart timing and a live review in motion. No rerun of city physics or field approval.

## Recount from the checkout root

```sh
node --input-type=module <<'JS'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {classify} from './tools/household-census.mjs'
const read=n=>readFileSync('docs/coordination/evidence/service'+n+'-guided.jsonl','utf8').trim().split('\n').map(JSON.parse)
const a=read(53),b=read(55)
assert.equal(a.length,150)
assert.equal(b.length,150)
for(const rows of [a,b]){
 let time=0,hits=0
 for(const [i,r] of rows.entries()){
 assert.equal(r.startTick,time)
 time+=r.ticks
 assert.equal(classify(r),r.status)
 for(const k of 'i j k m id district role access to publicFront'.split(' '))assert.equal(r[k],a[i][k])
 for(const c of Object.values(r.contacts))hits+=c.hits
 }
 console.log(time,hits,rows.filter(r=>r.status==='clear').length)
 for(const k of ['step','jump','air','spawn','finish']){
 const max=Math.max(...rows.map(r=>r[k]))
 console.log(k,max,rows.findIndex(r=>r[k]===max)+1)
 }
 console.log(rows[148])
}
for(const k of Object.keys(a[0])){
 const changed=b.flatMap((r,i)=>JSON.stringify(r[k])===JSON.stringify(a[i][k])?[]:[i+1])
 if(changed.length)console.log(k,changed.length,changed.slice(0,12))
}
JS
```
