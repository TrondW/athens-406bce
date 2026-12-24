// Sets the carved reliefs out in the city: each on its pillar, step or inscribed slab (data/relief-places.js).
// Stands are cut from the common kit of stone as the walker comes near, those of one place in one mesh.
import {Group,LOD,Mesh,MeshStandardMaterial,Object3D} from 'three';
import {kit,kitMaterial} from './sanctuary-surface.js';
import {placeRelief} from '../sculpt/relief-library.js';
import {inscription} from '../sculpt/relief-letters.js';
import {decreeTexts,reliefPlan} from '../data/relief-places.js';
import {declareRole} from '../core/roles.js';
import {klepsydraFloor} from '../arch/klepsydra-plan.js';
import {tripodSites} from '../city/athens_roads.js';
import {setBasePictures} from './base-reliefs.js';
import {RNG} from '../core/rng.js';
import {farthest} from '../data/grave-reliefs.js';
import {isCut} from '../data/relief-cut.js';

// Pictures that may stand for one another before the same gods.
const kin=[['athena-thinking','athena-family','potter-athena','rowers','owl-olive'],['hero-rider','hero-horse','hero-feast','hero-chariot','herakles-shrine','horse-race','door-herakles'],
  ['artemis-girls','artemis-hunting','basket-dancers'],['nymphs-cave','pan-goats','acheloos','river-son'],['dionysos-actors','maenads','nike-tripod','armed-dancers','basket-dancers'],
  ['demeter-kore','eleusis-three','mother-of-gods'],['asklepios-family','asklepios-mother','asklepios-healing','snake-of-zeus','zeus-kindly']];

const marble=[.70,.69,.66],poros=[.52,.44,.31],lead=[.27,.285,.29];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
/** What carries a slab: its size on the ground and the height of the slab's foot. */
export function standOf(o,[w,h,back,front]){
  const W=w*o.scale*(o.wide??1),t=(back+front)*o.scale;
  if(o.stand==='pillar'){const s=clamp(W*.58,.27,.54);return {foot:o.rise,shaft:s,deep:clamp(t+.12,.22,.30),halfW:s/2+.10,halfD:clamp(t+.12,.22,.30)/2+.09}}
  if(o.stand==='block')return {foot:o.rise,shaft:W+.07,deep:clamp(t+.17,.28,.40),halfW:W/2+.13,halfD:clamp(t+.17,.28,.40)/2+.11};
  if(o.stand==='decree')return {foot:.24+(o.shaft??1.18),shaft:W,deep:t,halfW:W/2+.13,halfD:t/2+.14};
  return {foot:0,shaft:0,deep:0,halfW:0,halfD:0};
}
function cut(k,o,q){
  const {foot:f,shaft:s,deep:d}=q,r=k.rng;
  const c=Math.cos(o.yaw),n=Math.sin(o.yaw),box=(w,h,b,colour,y,z=0,u=0)=>k.box(w,h,b,colour,[o.x-o.cx+n*z+c*u,o.y-o.cy+y,o.z-o.cz+c*z-n*u],[0,o.yaw,0]);
  if(o.stand==='pillar'){
    box(s+.24,.62,d+.22,poros,-.27);box(s+.10,.14,d+.09,marble,.10);
    box(s,f-.27,d,marble,.17+(f-.27)/2);
    // A small moulding, and the bed the slab was leaded into.
    box(s+.035,.028,d+.035,marble,f-.088);box(s+.085,.034,d+.075,marble,f-.057);box(s+.12,.042,d+.10,marble,f-.021);
    for(const e of [-1,1])box(.05,.010,.035,lead,f+.003,d*.36,e*s*.27);
  }else if(o.stand==='block'){
    box(s+.26,.60,d+.22,poros,-.24);const u=r.random()<.45?poros:marble,m=f-.06-.055;
    box(s,m,d,u,.06+m/2);box(s+.045,.022,d+.04,marble,f-.044);box(s+.085,.034,d+.075,marble,f-.017);
  }else if(o.stand==='decree'){
    box(s+.30,.56,d+.32,poros,-.10);box(s+.20,.11,d+.20,marble,.205);
    // The shaft is one stone with the picture above: same width, same face.
    box(s,f-.24,d,marble,.24+(f-.24)/2,0);
  }
}
export function decreeLines(key,columns,rows){
  const [head,body]=decreeTexts[key],text=body.repeat(Math.ceil(columns*rows/body.length)),lines=[];
  for(let i=0;i<rows;i++)lines.push(text.slice(i*columns,(i+1)*columns));
  return {head,lines};
}

export function createReliefPlaces({root,ground,collisionWorld,info=null}){
  const group=new Group();group.name='relief-places';declareRole(group,{front:'own'});root.add(group);
  const stone=kitMaterial(),red=new MeshStandardMaterial({name:'Decrees · letters',color:0x8f3f2e,roughness:.88,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6});red.userData.keepShader=true;
  const jobs=[],stats={slabs:0,stands:0,empty:0,onBases:setBasePictures(root,ground,tripodSites()),slowest:0};
  const flat=(o,g,m,far)=>{const l=new LOD(),q=new Mesh(g,m);q.name=l.name='relief-places:'+o.name;l.position.set(o.x,o.y,o.z);l.rotation.y=o.yaw??0;q.receiveShadow=true;
    Object.assign(q.userData,{noMerge:true,walkable:false,castShadow:false});declareRole(q,{whole:true});l.addLevel(q,0);l.addLevel(new Object3D(),far);group.add(l);return q};
  function set(sizes){
    const beds=new Map();
    const used=reliefPlan().filter(o=>isCut(o.name)),lot=new RNG('kindred slabs');
    for(const o of reliefPlan().map(o=>({...o}))){
      // A decree stands without its heading, as most did; a votive whose slab is not cut gives way to a kindred one or to nothing.
      if(!isCut(o.name)&&o.stand!=='decree'){const name=farthest(kin.find(k=>k.includes(o.name))??[],o.x,o.z,used,lot,200,45);if(!name){stats.empty++;continue}o.name=name;o.scale=1;o.wide=1;o.text=null}
      const size=sizes[o.name]?.size;if(!size){console.warn('no such relief',o.name);continue}
      const y=klepsydraFloor(o.x,o.z)??ground(o.x,o.z),q=standOf(o,size),c=Math.cos(o.yaw),n=Math.sin(o.yaw),mid=o.stand==='top'?(o.out??0):(size[2]-size[3])*o.scale/2;
      const foot=o.abs??y+(o.stand==='top'||o.stand==='wall'?o.up:q.foot);
      placeRelief({name:o.name,x:o.x+n*mid,y:foot,z:o.z+c*mid,ry:o.yaw,scale:o.scale,wide:o.wide??1,dye:o.dye,worn:o.worn,text:o.text??null,old:o.old??false,cast:o.cast??true});stats.slabs++;
      if(!q.halfW)continue;
      stats.stands++;
      collisionWorld?.addOBB({cx:o.x,cz:o.z,halfW:Math.max(q.halfW,size[0]*o.scale/2),halfD:q.halfD,rotY:o.yaw,minY:y-.4,maxY:foot+size[1]*o.scale,tag:'prop:votive-relief'});
      // One mesh for the stands of a place, as long as they stand on one level: the foot of each is stained by the earth.
      const key=[o.group,Math.round(y/.25),Math.round(o.x/40),Math.round(o.z/40)].join('/');(beds.get(key)??beds.set(key,[]).get(key)).push({...o,y,q,size});
    }
    for(const [key,list] of beds){
      const [cx,cy,cz]=['x','y','z'].map(a=>list.reduce((s,o)=>s+o[a],0)/list.length);
      jobs.push({at:{x:cx,z:cz},reach:260,work(){
        const k=kit('relief stands/'+key);for(const o of list)cut(k,{...o,cx,cy,cz},o.q);
        const m=flat({name:'stands',x:cx,y:cy,z:cz},k.done(),stone,235);m.castShadow=m.userData.castShadow=true;
      }});
      for(const o of list)if(o.lines)jobs.push({at:o,reach:26,work(){
        const {head,lines}=decreeLines(o.lines,Math.round(o.q.shaft/.0245),17),w=o.q.shaft*.90,f=o.q.foot,z=(o.size[3]+(o.size[2]-o.size[3])/2)*o.scale+.0008;
        if(head)flat({...o,name:'heading'},inscription(head,[0,f-.055,z,w,.026],{attic:true}),red,17);
        flat({...o,name:'decree'},inscription(lines,[0,f-.10-.27,z,w,.50],{attic:true}),red,9);
      }});
    }
  }
  const ready=(info?Promise.resolve(info):fetch(new URL('../../assets/reliefs/reliefs.json',import.meta.url)).then(r=>r.json())).then(set).catch(e=>console.warn('[reliefs]',e.message));
  return {group,ready,stats,update(camera){
    const x=camera.position.x-root.position.x,z=camera.position.z-root.position.z;let best=-1,d=1;
    for(const [i,j] of jobs.entries()){const q=Math.hypot(j.at.x-x,j.at.z-z)/j.reach;if(q<d){d=q;best=i}}
    if(best<0)return;const t=performance.now();jobs.splice(best,1)[0].work();stats.slowest=Math.max(stats.slowest,performance.now()-t);
  }};
}
