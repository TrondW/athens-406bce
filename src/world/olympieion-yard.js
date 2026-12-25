// Builds the yard of olympieion-yard-plan.js.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {declareFinish} from '../materials/finish.js';
import {drape,painted} from './farm-kit.js';
import {blockStone,look,shade,strip} from './great-grove.js';
import {kit} from './small-kit.js';
import {altar,yardPaths,yardSites} from './olympieion-yard-plan.js';

const poros=[.47,.39,.28],path=[.34,.26,.175],chalk=[.52,.46,.36],ash=[.20,.19,.18];
// A drum as it came from the quarry: 2.4 m across, a collar cut true at each end, the
// rest left rough, and a square socket in the middle of the bed.
function drum(rng,{r=1.2,h=.92}={}){
  const g=new T.CylinderGeometry(r,r,h,40,6,false),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),l=Math.hypot(x,z),a=Math.atan2(z,x);
    if(l<r*.98)continue;
    const collar=Math.abs(y)>h*.4,m=collar?.975:1+.022*Math.sin(9*a+3*y)+.018*Math.sin(17*a-5*y+1)+rng.range(-.006,.006);
    // One lip has been knocked off since.
    const chip=y>h*.2?Math.max(0,.10-.16*Math.abs(((a+9.42)%6.283)-3.1)):0;
    p.setXYZ(i,x*m*(1-chip),y-chip*.5,z*m*(1-chip));
  }
  g.computeVertexNormals();return g;
}
const squared=(rng,w,h,d)=>{const g=new T.BoxGeometry(w,h,d,5,3,3),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const q=[p.getX(i)/w,p.getY(i)/h,p.getZ(i)/d],edge=q.filter(v=>Math.abs(v)>.49).length,n=edge>1?.965+.02*Math.sin(9*q[0]+7*q[1]+5*q[2]):1;p.setXYZ(i,p.getX(i)*n,p.getY(i)*n,p.getZ(i)*n)}
  g.computeVertexNormals();return g};
const weather=(rng,tone)=>{const s=rng.range(0,9);return (x,y,z)=>{const v=.86+.12*Math.sin(3*x+s)*Math.sin(2.6*z+s)+.10*Math.min(1,Math.max(-1,y));return shade(poros,tone*v)}};

const makers={
  drum(k,add,rng){const tilt=rng.range(.06,.3);add(drum(rng),[0,.18,0],[tilt,0,rng.range(-.1,.1)]);k.box(.15,.10,.15,[.06,.05,.04],[0,.66,0],[tilt,0,0])},
  drums(k,add,rng){
    // One on its rim, one flat, wedged with a stone.
    add(drum(rng),[-1.15,.92,0],[Math.PI/2,0,.14]);add(drum(rng,{h:.8}),[1.3,.22,.35],[.05,0,-.08]);
    for(const [x,z] of [[-2.05,.3],[-.25,-.3]])add(blockStone(rng),[x,.05,z],[0,rng.range(0,6),0],[.24,.17,.3]);
  },
  stack(k,add,rng){
    // Wall blocks in two or three layers on bearers, the top one short.
    for(let y=0;y<3;y++)for(let i=0;i<3-y*(rng.chance(.5)?1:0)-(y===2?1:0);i++)add(squared(rng,1.95,.5,.86),[rng.range(-.06,.06),.25+.51*y,-.95+.93*i+.1*y],[0,rng.range(-.03,.03),0]);
    add(squared(rng,1.6,.5,.84),[2.0,.12,.3],[.12,.5,.10]);
  },
  block(k,add,rng){add(squared(rng,rng.range(1.2,1.9),.5,.84),[0,.08,0],[rng.range(-.16,.16),0,rng.range(-.2,.2)]);if(rng.chance(.5))add(blockStone(rng),[1.2,.04,.5],[0,1,0],[.3,.2,.24])},
  chips(k,add,rng){for(let i=0;i<70;i++){const d=Math.sqrt((i+.5)/70),a=i*2.4,s=rng.range(.04,.13);add(new T.DodecahedronGeometry(1,0),[1.9*d*Math.cos(a),.02+.16*(1-d),1.5*d*Math.sin(a)],[rng.range(-.6,.6),a,rng.range(-.6,.6)],[s*1.5,s*.6,s],1.12)}},
};
export function* growOlympieionYard({engine,ground,collisionWorld}){
  const group=new T.Group();group.name='olympieion-yard';group.userData.interpretation='An abandoned building site: conjectural.';
  const masonry=declareFinish(look('inner-poros-stone',{roughness:.94}),{kind:'stone'}),soil=declareFinish(look('inner-earth',{roughness:.97,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),{kind:'earth'});
  const clean=g=>{for(const n of Object.keys(g.attributes))if(!['position','normal','color'].includes(n))g.deleteAttribute(n);return g};
  const sheets=yardPaths.map(([w,pts])=>clean(strip(pts,w,ground,{point:(x,z)=>[x,z],across:6,step:1,color:t=>path.map(v=>v*(1-.14*Math.abs(Math.abs(t)-.42)/.58)),dip:t=>-.015*(1-t*t),soft:.6,ends:1.6})));
  const ways=new T.Mesh(mergeGeometries(sheets),soil);ways.name='olympieion-yard:paths';ways.receiveShadow=true;ways.renderOrder=1;ways.userData.streetDetailMaxDist=600;group.add(ways);yield;
  const stones=[],place=(make,x,z,yaw,scale,seed)=>{
    const k=kit('olympieion yard '+seed),{rng}=k,own=[],add=(g,at,turn=[],size=[1,1,1],tone=1)=>{
      const m=new T.Matrix4().compose(new T.Vector3(...at),new T.Quaternion().setFromEuler(new T.Euler(...[0,1,2].map(i=>turn[i]??0))),new T.Vector3(...size));
      own.push(painted(g.applyMatrix4(m),weather(rng,tone*rng.range(.85,1.12))));
    };
    make(k,add,rng);
    const g=mergeGeometries(own);own.forEach(o=>o.dispose());
    stones.push(clean(drape(g.scale(scale,scale,scale),(a,b)=>ground(a,b),[x,z],yaw).rotateY(yaw).translate(x,ground(x,z),z)));
  };
  for(const o of yardSites())if(makers[o.kind]){
    place(makers[o.kind],o.x,o.z,o.yaw,o.scale,o.kind+o.i);yield;
    if(o.kind!=='chips')collisionWorld?.addCylinder({cx:o.x,cz:o.z,radius:o.room*.62,minY:ground(o.x,o.z)-1,maxY:ground(o.x,o.z)+(o.kind==='stack'?1.5:o.kind==='drums'?1.9:.75),tag:'olympieion-yard:'+o.kind,blocksCamera:false});
  }
  // The altar before the east stair: plain blocks, a slab on top, the ash of many years.
  place((k,add,rng)=>{for(let y=0;y<2;y++)for(const s of [-1,1])add(squared(rng,1.05,.44,.98),[s*.53,.2+.44*y,0]);add(squared(rng,2.3,.16,1.14),[0,.94,0],[],[1,1,1],1.1);
    add(squared(rng,2.9,.2,1.75),[0,-.02,0]);},altar.x,altar.z,altar.yaw,1,'altar');
  {const g=new T.SphereGeometry(1,24,8,0,6.2832,0,Math.PI/2).scale(.72,.09,.36).rotateY(altar.yaw).translate(altar.x,ground(altar.x,altar.z)+1.01,altar.z);stones.push(clean(painted(g,(x,y,z)=>shade(ash,.8+.4*Math.abs(Math.sin(9*x+7*z))))))}
  collisionWorld?.addCylinder({cx:altar.x,cz:altar.z,radius:.95,minY:ground(altar.x,altar.z)-1,maxY:ground(altar.x,altar.z)+1.05,tag:'altar:olympieion',blocksCamera:false});
  yield;
  const mesh=new T.Mesh(mergeGeometries(stones),masonry);stones.forEach(g=>g.dispose());mesh.name='olympieion-yard:stones';
  mesh.castShadow=mesh.userData.castShadow=mesh.receiveShadow=true;mesh.userData.streetDetailMaxDist=380;group.add(mesh);
  engine.addWorld(group,{outsideTemple:true});return group;
}
