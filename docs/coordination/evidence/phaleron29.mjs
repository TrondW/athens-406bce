import {prepareWorld} from '../../../tools/city-geometry.mjs';
import {heightAt} from '../../../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry} from '../../../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../../../src/world/ground-dressing.js';
import {AthensCollisionWorld} from '../../../src/core/collision_world.js';
import {PerspectiveCamera,Vector3,Raycaster} from 'three';
import {StreetWalkerController} from '../../../src/core/walker_controller.js';
import {followGateRoute} from '../../../tools/west-gates-route.js';
import {phaleronAxis as pts,buildPhaleronStudy} from '../../../src/city/phaleron-study.js';
const {world}=await prepareWorld();
const surface=terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt);
const road=buildPhaleronStudy(heightAt).children[0];
const rows=[],runs=[];
let station=0,peak=0,cross=0;
for(let i=1;i<pts.length;i++){
 const [x,z]=pts[i-1],[a,b]=pts[i],l=Math.hypot(a-x,b-z),n=Math.ceil(l/.2);
 for(let j=0;j<n;j++){
  const k=(j+.5)/n,X=x+(a-x)*k,Z=z+(b-z)*k,Y=surface(X,Z);
  const y=new Raycaster(new Vector3(X,150,Z),new Vector3(0,-1,0)).intersectObject(road)[0]?.point.y;
  if(!Number.isFinite(y)||Math.abs(y-Y-.012)>.0001)throw Error('surface disagreement');
  const last=rows.at(-1),s=station+k*l;
  if(last)peak=Math.max(peak,Math.abs((Y-last.Y)/(s-last.s)));
  const edge=d=>surface(X+d*(z-b)/l,Z+d*(a-x)/l);
  cross=Math.max(cross,Math.abs(edge(.79)-edge(-.79))/1.58);
  const hit=world.resolveCapsule(X,Z,y,.42,1.72).hitCount>0;
  rows.push({s,X,Z,Y,hit});
  if(!last||hit!==last.hit)runs.push({hit,from:s,to:s});
  runs.at(-1).to=s;
 }
 station+=l;
}
class Walker extends StreetWalkerController{_bindEvents(){}}
const engine={camera:new PerspectiveCamera(),floatingOrigin:{worldToLocalXZ:(x,z)=>[x,z]},setViewMode(){}};
function exercise(collisionWorld,hz,path){
 const walker=new Walker(engine,{target:new Vector3()},{collisionWorld,getWalkableY:(x,z)=>surface(x,z)+.012,showAvatar:false});
 const {advance,record}=followGateRoute(walker,path);
 for(let i=0;i<400*hz;i++){walker.update(1/hz);if(advance())break}
 return record;
}
const longest=runs.filter(r=>!r.hit).sort((a,b)=>b.to-b.from-(a.to-a.from))[0];
const segment=rows.filter(r=>r.s>longest.from+1&&r.s<longest.to-1);
const path=segment.filter((r,i)=>i%6===0||i===segment.length-1).map(r=>[r.X,r.Z]);
const trials=[30,60].map(hz=>({hz,study:exercise(new AthensCollisionWorld(),hz,pts),city:exercise(world,hz,path)}));
console.log(JSON.stringify({station,peak,cross,n:rows.length,contacts:rows.filter(r=>r.hit).length,runs,trials,rows},null,2));
