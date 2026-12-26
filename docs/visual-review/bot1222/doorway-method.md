# Checking the foot of each door jar

[Map and lot list](doorways.html) · [Results](doors-site-scan.json) · [Reference geometry](doors-limits.json) · [Original field check](doors-anchor.json) · [After the stock correction](doors-final-anchor.json)

The independent botany critic supplied the test below. Each jar has a centre and a ring of twelve samples at its foot. The cast starts 1.35 m above the point. A positive result is the height of the highest face above it for that kind of structure. A negative offset is below it. An empty entry indicates no intersection along that short ray.

Use the output with the same plant dimensions and city plan. The JSON records the input hashes, seven live transform checks and lot indices. Positions are metres east, up and south. Slot numbers 0, 1 and 2 run from left to right in the maker. The list distinguishes provisional placement problems from things a walker has seen. Check both the walking surface and any overhang before treating the result as solid overlap.

The first scan used one standard terrace. The detailed one uses the two-by-two tile seeds in `athens_neighborhoods.js` and includes splayed corners. Both use the same steps. The seven browser comparisons also cover ground and paving. Small visible contacts remain important below the 20 mm inspection cutoff.

### Reproduction

Run from an Athens checkout with dependencies, terrain and the two original JSON files above. Save the JavaScript block outside the checkout and pass a fresh output name. For example on macOS, these commands use a new temporary directory and leave the checkout unchanged.

```sh
work=$(mktemp -d)
sed -n '/^```js$/,/^```$/p' docs/visual-review/bot1222/doorway-method.md | sed '1d;$d' > "$work/measure.mjs"
node "$work/measure.mjs" "$work/initial.json"
node "$work/measure.mjs" "$work/tiled.json" --tiles
```

```js
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';

const tiles = process.argv.includes('--tiles');
const destination = process.argv.slice(2).find(arg => arg !== '--tiles');
if(destination && existsSync(destination)) throw Error('Output exists, choose a new name');
const root = process.cwd();
const moduleAt = path => import(pathToFileURL(resolve(root, path)).href);
const T = createRequire(resolve(root, 'package.json'))('three');
const {heightAt, loadAthensTerrain} = await moduleAt('src/world/athens_heightfield.js');
const {buildAtticaCoreGeometry} = await moduleAt('src/world/athens_terrain_mesh.js');
const {terrainSurface} = await moduleAt('src/world/ground-dressing.js');
const {blossoms} = await moduleAt('src/city/public-places.js');
const {cityPlan} = await moduleAt('src/city/city-plan.js');
const {buildAthensNeighborhoods} = await moduleAt('src/city/athens_neighborhoods.js');
const {hewnStairReturns} = await moduleAt('src/city/hewn-house.js');
const base = 'docs/visual-review/bot1222/';
const files = [
  'src/world/athens_heightfield.js', 'src/world/athens_terrain_mesh.js',
  'src/world/ground-dressing.js', 'src/city/public-places.js', 'src/city/city-plan.js',
  'src/city/athens_neighborhoods.js', 'src/city/hewn-house.js', 'src/city/terrace-masonry.js',
  'src/city/hillside-terraces.js', base+'doors-limits.json', base+'doors-anchor.json'
];
const sha256 = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const inputs = Object.fromEntries(files.map(path => [path, sha256(path)]));
const anchors = JSON.parse(readFileSync(base+'doors-anchor.json')).pairs;
const profiles = JSON.parse(readFileSync(base+'doors-limits.json')).sets.live;
const savedFetch = globalThis.fetch;
try {
  globalThis.fetch = async url => new Response(readFileSync(root+url));
  await loadAthensTerrain();
} finally { globalThis.fetch = savedFetch; }
const surface = terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt);
const siteByPoint = new Map();
const placeKey = (x,z) => x.toFixed(5)+','+z.toFixed(5);
for(const lot of cityPlan().lots) if(!lot.civic && lot.w>3.1) {
  const u = Math.cos(lot.yaw), v = Math.sin(lot.yaw);
  for(const side of [-1,1]){
    const x = side*(lot.w-.85), z = lot.d+.34;
    const key = placeKey(lot.x+u*x+v*z,lot.z-v*x+u*z);
    siteByPoint.set(key, {lot:lot.id, side});
  }
}
const groups = [], grid = new Map(), matches = [];
const cellKey = (u,v) => u*999+v;
const sites = blossoms().filter(q => q.what==='pots');
const up = new T.Vector3(0,1,0);
const mm = value => +(value*1000).toFixed(3);
const vector = v => v.toArray().map(q => +q.toFixed(6));
for(const [i,site] of sites.entries()) {
  const {x,z,seed,yaw} = site;
  const identity = siteByPoint.get(placeKey(x,z));
  if(!identity) throw Error('Unmapped doorway at '+x+', '+z);
  const at = (u,v) => surface(x+u,z+v);
  const normal = new T.Vector3(.4*(at(-1.5,0)-at(1.5,0)),3,.4*(at(0,-1.5)-at(0,1.5))).normalize();
  const obj = new T.Object3D();
  obj.position.set(x,at(0,0),z);
  obj.quaternion.setFromUnitVectors(up,normal);
  obj.rotateY(yaw);
  obj.updateMatrix();
  const anchor = anchors.find(a => a.plot===identity.lot);
  if(anchor) matches.push({lot:identity.lot,maxMatrixDelta:Math.max(...obj.matrix.elements.map((v,j)=>Math.abs(v-anchor.transform[j])))});
  const feet = profiles[seed].jars.map(({x,w,plant},slot) => {
    const samples = Array.from({length:13}, (_,j) => {
      const angle = j*Math.PI/6, r = j ? .62*w : 0;
      return new T.Vector3(x+r*Math.sin(angle),0,r*Math.cos(angle)).applyMatrix4(obj.matrix);
    });
    return {slot,plant,samples,stairs:Array(13).fill(null),terrace:Array(13).fill(null)};
  });
  const group = {...identity,i,seed,x,z,yaw,feet};
  const key = cellKey(Math.floor(x/8),Math.floor(z/8));
  if(!grid.has(key)) grid.set(key,[]);
  grid.get(key).push(group);
  groups.push(group);
}
const {terraces,stairTiers} = buildAthensNeighborhoods({layoutOnly:true});
const mat = new T.MeshBasicMaterial({side:T.DoubleSide});
const ray = new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,1.50);
const tile = v => Math.min(1,Math.max(0,Math.floor((v+800)/720)));
let nRays = 0, skippedSplays = 0;
for(const tier of [terraces,...stairTiers]){
  const terrace = tier===terraces, cat = terrace ? 'terrace' : 'stairs';
  const meshes = new Map();
  for(const [index,S] of tier.placements.entries()){
    if(S.splay && !tiles) {skippedSplays++;continue;}
    const seed = terrace && tiles && !S.splay ? tile(S.x)+2*tile(S.z) : 0;
    const key = seed+','+Boolean(S.splay);
    if(!meshes.has(key)){
      let g = terrace ? tier.geometry({splay:S.splay,seed}) : tier.geometry();
      if(!terrace && !g.hasAttribute('color')){
        g=hewnStairReturns(tier.geometry(true),tier.nSteps>=9 ? 1.12 : 0,-.1475,tier.nSteps+tier.sideAccess,g);
      }
      g.computeBoundingBox();
      meshes.set(key,new T.Mesh(g,mat));
    }
    const mesh = meshes.get(key);
    mesh.position.set(S.x,S.y,S.z);
    mesh.rotation.set(0,S.rotY,0);
    mesh.scale.set(S.scaleX,S.scaleY,S.scaleZ);
    mesh.updateMatrixWorld();
    mesh.matrixWorld.elements=Array.from(new Float32Array(mesh.matrixWorld.elements));
    const box = mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld).expandByScalar(.65);
    for(let X=Math.floor(box.min.x/8); X<=Math.floor(box.max.x/8); X++){
      for(let Z=Math.floor(box.min.z/8); Z<=Math.floor(box.max.z/8); Z++){
        for(const group of grid.get(cellKey(X,Z)) || []){
          if(group.x<box.min.x||group.x>box.max.x||group.z<box.min.z||group.z>box.max.z)continue;
          for(const foot of group.feet) for(const [j,p] of foot.samples.entries()){
            ray.ray.origin.copy(p);
            ray.ray.origin.y+=1.35;
            const hit=ray.intersectObject(mesh,false)[0];
            nRays++;
            if(!hit)continue;
            const height=1.35-hit.distance;
            const prev=foot[cat][j];
            if(!prev || height>prev.height)foot[cat][j]={
              height, obstacle:terrace ? 'terraces/'+index : 'stairTiers/'+stairTiers.indexOf(tier)+'/placements/'+index,
              face:hit.faceIndex
            };
          }
        }
      }
    }
  }
}
const summary = {};
const above = hit => hit?.height>.02;
const categories = ['stairs','terrace'];
for(const cat of categories){
  const entries = groups.flatMap(g=>g.feet.map(f=>({lot:g.lot,slot:f.slot,h:f[cat]})));
  const hits = entries.filter(r=>r.h.some(above));
  const full = hits.filter(r=>r.h.every(above));
  const doors = rows => new Set(rows.map(r=>r.lot)).size;
  summary[cat]={
    anySampleAbove20mm:hits.length,doorsAny:doors(hits),centreAbove20mm:hits.filter(r=>above(r.h[0])).length,
    all13Above20mm:full.length,doorsAll13:doors(full),all13Above500mm:full.filter(r=>r.h.every(v=>v.height>.5)).length
  };
}
const data={
  utc:new Date().toISOString(),author:'botany-reader22',inputs,
  scope:'Screen doorway pot feet against entry stairs and terrace platforms. Prioritise follow-up in Chrome. An overhead sample does not by itself prove a solid collision.',
  method:[
    'Units are metres for positions and millimetres for height offsets. Lot IDs and group indices refer to the current plan. Slot is zero based, from left to right in local space.',
    'Reconstruct public-places.js transform with terrainSurface, lean 0.4 and yaw. Use the foot centre then 12 points at radius 0.62 times jar width parameter, every 30 degrees from +Z toward +X, starting at 30 degrees.',
    'Use the layoutOnly stair tiers and their hewn returns. Round instance matrices to float32. For each foot sample cast vertically down from 1.35 m above to 0.15 m below. Keep the highest hit on each obstacle class. Null means no surface in that span.',
    tiles ? 'Use the rendered two by two terrace tile seeds and include splayed platforms.' : 'First review approximation uses the ordinary terrace template with seed zero and excludes splayed corners.',
    'Positive values are above the foot. The 20 mm and 500 mm counts are screening cutoffs, not acceptance tolerances. Values are compared before rounding.',
    'Stone streets, soil, walls, other props, leaves and collision capsules are outside this screen. Compare the separate recorded foot rays for final surface names at the seven photographed doors.'
  ],
  groups:groups.length,feet:groups.length*3,samples:groups.length*39,nRays,skippedSplays,summary,
  recordedTransformChecks:matches,
  lots:groups.map(({feet,...group})=>({...group,feet:feet.map(({samples,slot,plant,...hits})=>{
    const row={slot,plant,centre:vector(samples[0])};
    for(const cat of categories){
      const set=hits[cat];
      if(!set.some(Boolean))continue;
      row[cat]={above20mm:set.filter(above).length,heightsMm:set.map(v=>v?mm(v.height):null),
        obstacles:[...new Set(set.filter(Boolean).map(v=>v.obstacle))]};
    }
    return row;
  })}))
};
const json=JSON.stringify(data,null,2)+'\n';
if(destination){
  writeFileSync(destination,json,{flag:'wx'});
  console.log(JSON.stringify({groups:data.groups,feet:data.feet,samples:data.samples,nRays,skippedSplays,summary,recordedTransformChecks:matches},null,2));
}else process.stdout.write(json);
```
