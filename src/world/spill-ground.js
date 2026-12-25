// What use leaves on the ground: wet earth where jars are filled and carried
// away, and straw trodden out from the stable yards. Conjectural, like every
// stain. Water: one merged blended sheet. Straw: a few instanced tufts of
// loose stalks near the walker.
import {BufferAttribute,BufferGeometry,Color,DoubleSide,Group,InstancedMesh,Mesh,MeshStandardMaterial,Object3D} from 'three';
import {RNG} from '../core/rng.js';
import {fountainHouses,publicWells} from '../city/civic-fixtures.js';
import {cityPlan} from '../city/city-plan.js';
import {publicPlaces} from '../city/public-places.js';
import {declareFinish} from '../materials/finish.js';
import {declareRole} from '../core/roles.js';

export function wetPlaces(){
  const out=[
    ...fountainHouses.map(o=>({x:o.x,z:o.z,yaw:o.rotY,front:3.1,wide:2.7,long:2.5})),
    ...publicWells.map(o=>({x:o.x,z:o.z,yaw:o.rotY,front:.5,wide:2.0,long:1.9})),
    ...cityPlan().lots.filter(l=>l.id?.endsWith?.('-fountain')).map(l=>({x:l.x,z:l.z,yaw:l.yaw,front:5.6,wide:2.4,long:2.2})),
  ];
  return out.map((o,i)=>({...o,x:o.x+Math.sin(o.yaw)*o.front,z:o.z+Math.cos(o.yaw)*o.front,seed:i}));
}
// A sheet that follows the ground, darkest in the middle, with a ragged edge
// and one tongue where the water runs off downhill.
function puddles(places,ground,floor){
  const pos=[],col=[],index=[],R=7,A=30;
  for(const o of places){
    const s=.8,gx=ground(o.x+s,o.z)-ground(o.x-s,o.z),gz=ground(o.x,o.z+s)-ground(o.x,o.z-s),fall=Math.atan2(-gz,-gx),start=pos.length/3;
    // Laid floors of squares lie a little above the soil.
    const top=(x,z)=>{const g=ground(x,z);return g+Math.min(.35,Math.max(0,floor(x,z)-g))};
    for(let k=0;k<=R;k++)for(let i=0;i<A;i++){
      const t=i/A*2*Math.PI,down=Math.max(0,Math.cos(t-fall))**6;
      const wave=1+.16*Math.sin(3*t+o.seed)+.10*Math.sin(7*t+2.3*o.seed)+.07*Math.sin(13*t+o.seed*5)+1.15*down;
      const f=k/R*wave,u=Math.cos(t)*o.wide*f,v=Math.sin(t)*o.long*f,c=Math.cos(o.yaw),q=Math.sin(o.yaw);
      const x=o.x+u*c+v*q,z=o.z-u*q+v*c;
      pos.push(x,top(x,z)+.050+.006*(1-k/R),z);
      const e=1-k/R,patch=.82+.18*Math.sin(5*t+k*1.7+o.seed);
      col.push(.060,.041,.026,.74*patch*e*e*(3-2*e));
      if(k<R){const a=start+k*A+i,b=start+k*A+(i+1)%A;index.push(a,b,a+A,b,b+A,a+A)}
    }
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new BufferAttribute(new Float32Array(pos),3));
  g.setAttribute('color',new BufferAttribute(new Float32Array(col),4));
  g.setAttribute('normal',new BufferAttribute(new Float32Array(pos.length).map((_,i)=>i%3===1?1:0),3));
  g.setIndex(index);g.computeBoundingSphere();
  return g;
}
// Nine stalks lying across each other, bent a little, none above two centimetres.
function stalks(){
  const rng=new RNG('straw'),pos=[],col=[],index=[],tint=new Color();
  for(let i=0;i<9;i++){
    const a=rng.range(0,Math.PI),l=rng.range(.09,.24),w=.0045,x=rng.range(-.36,.36),z=rng.range(-.36,.36),y=.006+.0016*i,c=Math.cos(a),s=Math.sin(a),n=pos.length/3;
    tint.setRGB(.60,.45,.21).multiplyScalar(rng.range(.62,1.12));
    for(const [d,h] of [[-1,0],[0,rng.range(.004,.013)],[1,0]])for(const e of [-1,1]){pos.push(x+c*l*d*.5-s*w*e,y+h,z+s*l*d*.5+c*w*e);col.push(tint.r,tint.g,tint.b)}
    for(const k of [0,2])index.push(n+k,n+k+2,n+k+1,n+k+1,n+k+2,n+k+3);
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new BufferAttribute(new Float32Array(pos),3));
  g.setAttribute('color',new BufferAttribute(new Float32Array(col),3));
  g.setAttribute('normal',new BufferAttribute(new Float32Array(pos.length).map((_,i)=>i%3===1?1:0),3));
  g.setIndex(index);return g;
}
export const STRAW=220,REACH=34;
export function strawAt({x,z,rotY},ground,seed){
  const rng=new RNG('stable straw/'+seed),out=[];
  for(let i=0;i<STRAW;i++){
    // Thick at the open front, thinning toward the way out.
    const v=1.1+Math.abs(rng.random()+rng.random()-1)*7.5,u=(rng.random()-.5)*(3.6+v*.7);
    const px=x+Math.cos(rotY)*u+Math.sin(rotY)*v,pz=z-Math.sin(rotY)*u+Math.cos(rotY)*v;
    out.push({x:px,y:ground(px,pz),z:pz,yaw:rng.range(0,6.28),size:rng.range(.7,1.35)*(1.12-v*.05)});
  }
  return out;
}
/** Wet earth. Everybody who spills something uses this one program. */
export function wetEarth(){
  const wet=new MeshStandardMaterial({vertexColors:true,transparent:true,depthWrite:false,roughness:.72,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8});
  wet.name='wet-earth';declareFinish(wet,{kind:'earth'});wet.userData.keepShader=true;return wet;
}
export function createSpillGround({root,ground,floor=ground,stables=publicPlaces().stables}){
  const group=new Group();group.name='spill-ground';root.add(group);
  const wet=wetEarth(),places=wetPlaces(),water=new Mesh(puddles(places,ground,floor),wet);
  water.name='fountain-spill';water.receiveShadow=true;water.userData.castShadow=false;water.renderOrder=1;group.add(water);
  const dry=new MeshStandardMaterial({vertexColors:true,roughness:.95,side:DoubleSide});dry.name='trodden-straw';dry.userData.keepShader=true;
  const straw=new InstancedMesh(stalks(),dry,STRAW*2);straw.name='stable-straw';declareRole(straw,{front:'none'});straw.receiveShadow=true;straw.userData.castShadow=false;straw.frustumCulled=false;straw.count=0;straw.visible=false;group.add(straw);
  const pose=new Object3D();let shown='';
  return {group,update(camera){
    const x=camera.position.x-root.position.x,z=camera.position.z-root.position.z;
    water.visible=places.some(p=>Math.hypot(p.x-x,p.z-z)<90);
    const near=stables.map((s,i)=>[Math.hypot(s.x-x,s.z-z),i]).filter(([d])=>d<REACH).sort((a,b)=>a[0]-b[0]).slice(0,2).map(([,i])=>i),key=near.sort((a,b)=>a-b).join();
    if(key===shown)return;shown=key;let n=0;
    for(const i of near)for(const p of strawAt(stables[i],floor,i)){
      pose.position.set(p.x,p.y,p.z);pose.rotation.y=p.yaw;pose.scale.setScalar(p.size);pose.updateMatrix();straw.setMatrixAt(n++,pose.matrix)}
    straw.count=n;straw.visible=n>0;straw.instanceMatrix.needsUpdate=true;
  }};
}
