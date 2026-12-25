// Builds the old fields of wayside-plan.js: walls of cleared stone, heaps with
// capers, footpaths from the road, lean-tos, and weeds in the lee of the heaps.
import * as T from 'three';
import {RNG} from '../core/rng.js';
import {dryFennel,seaSquill} from '../plants/waste-ground.js';
import {thistle} from './civic-plants.js';
import {caperBush} from './field-flowers.js';
import {drape,leanTo,willow} from './farm-kit.js';
import {blockStone,LONG,look,shade,strip,tones,stoneWall} from './great-grove.js';
import {hydria} from './kerameikos-kit.js';
import {at,scatter} from './port-kit.js';
import {innerFences} from './inner-fields-plan.js';
import {kit} from './small-kit.js';
import {fieldPoint,fields,waysideTufts} from './wayside-plan.js';

const {stone,reed}=tones;
/** A cone of field stones, one metre in radius; the far form keeps the outline. */
export function heap(seed,far){
  const k=kit('clearance heap/'+seed),{rng}=k,n=far?26:120;
  if(!far){const core=new T.SphereGeometry(1,14,6,0,6.2832,0,Math.PI/2),p=core.attributes.position;for(let i=0;i<p.count;i++)p.setXYZ(i,.9*p.getX(i),.56*(1-Math.hypot(p.getX(i),p.getZ(i)))-.11,.9*p.getZ(i));core.computeVertexNormals();k.add(core,shade(stone,.35),[0,0,0])}
  const laid=[],lay=(d,a,s)=>{const x=d*Math.cos(a),z=d*Math.sin(a),y=.58*Math.max(0,1-d)+.02;laid.push([x,z,s]);
    k.add(far?new T.IcosahedronGeometry(1,0):blockStone(rng),shade(stone,rng.range(.70,1.18)),[x,y,z],[rng.range(-.6,.6),rng.range(0,3),rng.range(-.6,.6)],far?[s,s*.7,s*.85]:[s*1.1,s*.72,s*.85],.05)};
  for(let i=0;i<n;i++){const d=Math.sqrt((i+.5)/n)*1.06;lay(d,i*2.4+rng.range(-.3,.3),(far?.24:.135)*rng.range(.7,1.45)*(d>.9?.8:1))}
  // Smaller stones went into the holes, so no core shows.
  if(!far)for(let i=0;i<420;i++){const d=Math.sqrt((i+.5)/420)*.96,a=i*2.39996,x=d*Math.cos(a),z=d*Math.sin(a);if(laid.every(([u,v,s])=>Math.hypot(x-u,z-v)>.74*s))lay(d,a,rng.range(.075,.11))}
  return k.done();
}
export function* growWayside({engine,ground,collisionWorld}){
  const group=new T.Group();group.name='wayside-fields';
  const small=look('small-kit',{roughness:.88,side:T.DoubleSide}),masonry=look('wayside-poros-stone',{roughness:.94}),soil=look('wayside-earth',{roughness:.97,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
  yield;
  const walls=[[],[],[]],tones3=[[],[],[]],heaps=[[],[]],stones=[],r=new RNG('wayside stones');let w=0;
  yield;
  for(const f of fields){
    yield;
    for(const [[a,b],[c,d]] of f.walls){
      const L=Math.hypot(c-a,d-b),n=Math.max(1,Math.round(L/LONG));
      for(let i=0;i<n;i++){
        const p=fieldPoint(f,a+(c-a)*i/n,b+(d-b)*i/n),q=fieldPoint(f,a+(c-a)*(i+1)/n,b+(d-b)*(i+1)/n),y0=ground(...p),y1=ground(...q),x=(p[0]+q[0])/2,z=(p[1]+q[1])/2,yaw=Math.atan2(p[1]-q[1],q[0]-p[0]),mu=a+(c-a)*(i+.5)/n,mv=b+(d-b)*(i+.5)/n,fall=Math.min(...f.breaches.map(e=>Math.hypot(e[0]-mu,e[1]-mv)));
        // Neglected in the war: sunk, thrown down in places, trailing off at the end.
        const stand=(fall<1.6?.36:fall<4?.62:.80+.10*Math.sin(w*1.7))*(i===n-1?.7:1),k=w++%3;
        walls[k].push(at(x,(y0+y1)/2-.03,z,yaw,{roll:Math.atan2(y1-y0,L/n),sx:L/n/LONG*1.01,sy:stand}));tones3[k].push(new T.Color().setScalar(.86+.16*Math.sin(w*2.3)));
        collisionWorld?.addOBB({cx:x,cz:z,halfW:L/n/2+.03,halfD:.33,rotY:yaw,minY:Math.min(y0,y1)-.5,maxY:Math.max(y0,y1)+stand,tag:'field-wall',blocksCamera:false});
      }
    }
    yield;
    for(const [u,v,s] of [...f.breaches.map(([u,v])=>[u,v,1.7,1]),...f.heaps])for(let i=0;i<16;i++){const [a,b]=r.disk(),[x,z]=fieldPoint(f,u+a*s*1.7,v+b*s*1.5),k=r.range(.06,.17);stones.push({m:at(x,ground(x,z)+k*.25,z,a*7,{sx:k*1.3,sy:k*.8,sz:k,pitch:b*.5}),c:new T.Color().setScalar(r.range(.75,1.1))})}
    f.heaps.forEach(([u,v,s],i)=>{const [x,z]=fieldPoint(f,u,v);heaps[i%2].push(at(x,ground(x,z)-.04,z,i*2+f.yaw,{sx:s,sy:s*.95,sz:s*.9}));collisionWorld?.addCylinder({cx:x,cz:z,radius:s*.82,minY:ground(x,z)-1,maxY:ground(x,z)+.5*s,tag:'stone-heap',blocksCamera:false})});
    yield;
    // The path is worn into the ground. It hides where nobody can see it.
    const path=new T.Mesh(strip(f.path.map(([u,v])=>fieldPoint(f,u,v)),1.25,ground,{point:(x,z)=>[x,z],across:5,step:.75,color:()=>[.33,.25,.165],dip:t=>-.02*(1-t*t),soft:.65,ends:3}),soil);
    path.name='wayside:path-'+f.id;path.receiveShadow=true;path.renderOrder=1;path.userData.streetDetailMaxDist=70;group.add(path);
    yield;
    if(f.end==='hut'){
      const k=kit('field shelter '+f.id),{rng}=k,p=fieldPoint(f,...f.goal),yaw=f.yaw+Math.PI;leanTo(k,3.4,2.0,{high:1.95,low:1.35,cover:shade(reed,.85)});hydria(k,-1.1,0,.15,.42,{glazed:false,turn:1});k.basket(.22,.22,willow,[-.6,0,.3]);
      for(let i=0;i<7;i++){const a=i/7*6.283;k.add(blockStone(rng),shade(stone,rng.range(.45,.9)),[2.6+.36*Math.cos(a),.04,.6+.36*Math.sin(a)],[0,a,0],[.10,.07,.11])}
      const m=new T.Mesh(drape(k.done(),ground,p,yaw),small);m.name='wayside:shelter-'+f.id;m.position.set(p[0],ground(...p)+.02,p[1]);m.rotation.y=yaw;m.castShadow=m.userData.castShadow=m.receiveShadow=true;m.userData.streetDetailMaxDist=170;group.add(m);
      collisionWorld?.addOBB({cx:p[0],cz:p[1],halfW:1.6,halfD:.25,rotY:yaw,minY:ground(...p)-1,maxY:ground(...p)+1.6,tag:'field-shelter',blocksCamera:false});
    }
  }
  // The walls between the plots inside the city wall are of the same three pieces.
  for(const {from:p,to:q} of innerFences().filter(f=>f.kind==='wall')){
    const L=Math.hypot(q[0]-p[0],q[1]-p[1]),y0=ground(...p),y1=ground(...q),x=(p[0]+q[0])/2,z=(p[1]+q[1])/2,yaw=Math.atan2(p[1]-q[1],q[0]-p[0]),stand=.78+.12*Math.sin(w*1.7),k=w++%3;
    walls[k].push(at(x,(y0+y1)/2-.03,z,yaw,{roll:Math.atan2(y1-y0,L),sx:L/LONG*1.01,sy:stand}));tones3[k].push(new T.Color().setScalar(.86+.16*Math.sin(w*2.3)));
    collisionWorld?.addOBB({cx:x,cz:z,halfW:L/2+.03,halfD:.33,rotY:yaw,minY:Math.min(y0,y1)-.5,maxY:Math.max(y0,y1)+stand,tag:'field-wall',blocksCamera:false});
  }
  for(const [k,list] of walls.entries()){yield;stoneWall(group,'wayside',k,list,masonry,{colors:tones3[k]})}
  yield;
  heaps.forEach((list,k)=>group.add(scatter('wayside:heap-'+k,heap(k,false),masonry,list,{tier:'near',spread:3,reach:8,cast:true}),scatter('wayside:heap-mid-'+k,heap(k,true),masonry,list,{tier:'far',spread:3,cast:true,reach:8,max:260})));
  yield;
  {const rng=new RNG('wayside stone'),k=kit('one stone');k.add(blockStone(rng),stone,[0,0,0]);group.add(scatter('wayside:stones',k.done(),masonry,stones.map(s=>s.m),{max:48,colors:stones.map(s=>s.c)}))}
  yield;
  const tufts=waysideTufts();
  yield;
  for(const [kind,make] of [['caper',caperBush],['squill',seaSquill],['fennel',dryFennel],['thistle',thistle]]){const some=tufts.filter(t=>t.kind===kind);group.add(scatter('wayside:'+kind,make(),small,some.map(t=>at(t.x,ground(t.x,t.z)+t.lift,t.z,t.yaw,{sx:t.size,sy:t.size,sz:t.size})),{max:60}))}
  yield;
  engine.addWorld(group,{outsideTemple:true});return {group,fields};
}
