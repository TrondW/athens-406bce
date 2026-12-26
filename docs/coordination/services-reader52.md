# Independent service review · 21 December 2026 UTC

Axis-check39. **Ready for targeted field diagnosis. Hold installation.** The integrated walk clears 144 trips without guidance and 148 with it. Guidance clears six traffic conflicts and introduces two. Both new contacts occur on routes whose guide points did not change. The cart clocks did change. Recover matched states before blaming either frontage.

|Trip|New contact|World X, Z in metres|Hits|Start tick without → with guide|
|---|---|---|---:|---|
|111 · Skambonidai food|ox cart 5|−299.244, −603.919|17|2,011,595 → 2,048,309|
|149 · Kydathenaion bread|ox cart 3|206.867, 188.232|4|2,903,424 → 2,946,750|

The [runner](evidence/service52.mjs) 6d651fec keeps six carts, original classifier, turn and continuous clock. I read the [current control](evidence/service42-baseline.jsonl) fc4d4606, [trial](evidence/service52-trial.jsonl) f3151179 and [guided trial](evidence/service52-guided.jsonl) 3e00fb93. Both comparisons retain all 150 assignments and consecutive start ticks. The control clears 108 trips. Unguided rows 41, 67, 93, 104, 107 and 131 fail from carts. Guided travel adds 43,329 ticks overall and changes 26 trip durations. Simulated time can change on later unaffected routes. Retest cart approaches at several phases, including complete stops. The 34 destinations without a public frontage flag need separate service and final access evidence.

## Field priorities

1. Check both new contacts, then the six original conflicts, restoring position, speed, brake state and directions with matched solar time. Verify each in both directions with residents and architecture separately. Do not narrow traffic colliders or waive touches.
2. Inspect the bend near (−603.463, −97.812) on row 44. Across 283 distinct modified Marble Workers segments, a 0.42 m capsule just fits the nominal way at the worst bend. A 0.50 m load overhangs the local road-width estimate somewhere on 267 segments by up to 80 mm. These are road-envelope tests only. Inspect shoulder support, nearby doors, carts and actual carried geometry.
3. Rows 28 and 32 from lot--5747--6965 reach 199.980 mm in both trials. The 200 mm gate passes by 0.020 mm. Repeat with lateral offsets and different approach directions. The [way52 check](evidence/way52-check.json) 05264e88 reports 652 added faces, 387 transverse and 215 longitudinal step reductions with zero new over-limit pairs. It samples wheel heights in the isolated way52 trial. It cannot establish integrated foot, loaded or resident clearance.

## Reproduction

The [guide](evidence/cartF42-guide.mjs) changes 1,616 of 30,556 queued polylines, including 24 of the first 150. I found no changed termini or reversal discrepancy above a micrometre. Keep the assignment distance distinct from the guided polyline length. In 1,008 changed paths the latter differs from the integer atlas distance by over 0.501 m. The assignment check in the harness precedes steering. Maximum added length is 3.67 m.

From the checkout root run these two read-only Node blocks. For the width experiment, the comparison value is centre offset plus 2 m minus the local half-width. The limits 1.58 and 1.50 therefore correspond to capsule radii of 0.42 and 0.50 m respectively. Sampling at most every 5 cm covers altered segments, excluding the separate Sacred Way excursion. No observed regressions in trip status beyond those above. The jump comparison shows six increases over 10 mm, all under the original limit. Tests passed 31/31 across herm41, herm46, cartF42, contour-e41, koile43, service-paths and household-census. No runtime files or live channels used for edits.

```sh
node --input-type=module <<'JS'
import {readFileSync} from 'node:fs'
import {classify} from './tools/household-census.mjs'
import assert from 'node:assert/strict'
const [a,b,c]=['service42-baseline','service52-trial','service52-guided'].map(s=>readFileSync('docs/coordination/evidence/'+s+'.jsonl','utf8').trim().split('\n').map(JSON.parse))
for(const rows of [a,b,c]){
 assert.equal(rows.length,150)
 let t=0;
 for(const [i,r] of rows.entries()){
 assert.equal(classify(r),r.status);assert.equal(t,r.startTick);t+=r.ticks
 for(const k of ['i','j','k','m','id','district','role','access','to','publicFront'])assert.equal(a[i][k],r[k]);
 }
 const max=k=>[...rows.entries()].sort((u,v)=>v[1][k]-u[1][k]).slice(0,3).map(([i,r])=>[i+1,r[k]])
 console.log({t,clear:rows.filter(r=>r.status==='clear').length,jump:max('jump'),finish:max('finish'),step:max('step')})
}
for(const [orig,trial] of [[a,b],[b,c],[a,c]]){
 const at=f=>orig.flatMap((r,i)=>f(r,trial[i])?[i+1]:[])
 console.log({regress:at((r,s)=>r.status==='clear'&&s.status!=='clear'),worse:at((r,s)=>s.jump>r.jump+.01),drift:at((r,s)=>s.ticks!==r.ticks).length,first:at((r,s)=>s.ticks!==r.ticks)[0]})
}
JS
```

```sh
node --input-type=module <<'JS'
import {readFileSync} from 'node:fs';
import {coverageQueue} from './tools/household-census.mjs';
import {servicePath} from './tools/household-routes.mjs';
import {pedestrianLine} from './tools/pedestrian-line.mjs';
import {guide} from './docs/coordination/evidence/cartF42-guide.mjs';
const life=JSON.parse(readFileSync('docs/Reconstruction.html','utf8').split('id="data">')[1].split('</script>')[0]).scene.life;
life.network.points[4007]=[-617.25,-501.286];
const {queue}=coverageQueue(life);
const dist=([x,z],[u,v])=>Math.hypot(x-u,z-v);
const len=l=>l.slice(1).reduce((s,p,i)=>s+dist(p,l[i]),0);
const rows=[];
import {ANCIENT_ROADS,roadWidthAt} from './src/city/athens_master_plan.js';
const road=ANCIENT_ROADS.find(v=>v.id==='street_of_marble_workers');
const secure=(p,pts)=>Math.min(...pts.slice(1).map(([x,z],i)=>{const [x0,z0]=pts[i],a=x-x0,b=z-z0,r=Math.max(0,Math.min(1,((p[0]-x0)*a+(p[1]-z0)*b)/(a*a+b*b)));return Math.hypot(p[0]-x0-r*a,p[1]-z0-r*b)}));
const added=new Map(),edges=new Map();

for(const [n,r] of queue.entries()){
 const pts=servicePath(life.network,r.i,r.k),p=pedestrianLine(pts),g=guide(p);
 if(g.length===p.length&&g.every((t,i)=>t===p[i]))continue;
 for(let k=1;k<g.length;k++){const a=g[k-1],b=g[k];if(a[1]<-430||b[1]<-430||p.includes(a)&&p.includes(b))continue;const key=[a.join(),b.join()].sort().join(";");if(!edges.has(key)){let max=0;const steps=Math.ceil(dist(a,b)*20);for(let j=0;j<=steps;j++){const pt=a.map((v,t)=>v+(b[t]-v)*j/steps);max=Math.max(max,secure(pt,road.pts)+2-roadWidthAt(road,...pt)/2);}edges.set(key,{n:n+1,a,b,max})}}for(const pt of g)if(!p.includes(pt)&&pt[1]>-430){
const k=pt.join();if(!added.has(k))added.set(k,{n:n+1,p:pt,d:secure(pt,road.pts),rows:0});added.get(k).rows++;}
 const back=guide(p.slice().reverse()).reverse();
 const move=dist(g[0],p[0])+dist(g.at(-1),p.at(-1));
 const asym=back.length===g.length?Math.max(...g.map((v,i)=>dist(v,back[i]))):Infinity;
 const diff=len(g)-len(p),mapped=len(g)-r.m;
 rows.push({n:n+1,move,asym,diff,mapped,district:r.district,i:r.i,k:r.k})
}
console.log({n:queue.length,changed:rows.length,asym:rows.filter(v=>v.asym>1e-6).length,moved:rows.filter(v=>v.move>0).length,over:rows.filter(v=>Math.abs(v.mapped)>.501).length,first:rows.filter(v=>v.n<=150).map(v=>v.n),largest:rows.sort((a,b)=>b.diff-a.diff).slice(0,2)})

const a=[...added.values()];console.log({distinct:a.length,max:a.sort((u,v)=>v.d-u.d).slice(0,3),body:a.filter(v=>v.d>1.58+1e-6).length,carrier:a.filter(v=>v.d>1.5).length})
const b=[...edges.values()];console.log(JSON.stringify({distinct:b.length,max:b.sort((u,v)=>v.max-u.max).slice(0,4),body:b.filter(v=>v.max>1.58+1e-6).length,carrier:b.filter(v=>v.max>1.5).length}))
JS
```
