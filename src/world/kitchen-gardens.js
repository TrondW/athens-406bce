// Builds the three gardens of garden-plan.js: raised beds with rims, channels
// with running and standing water, crops, bean poles, a gourd frame, wells, a
// sweep, stone tanks, tools, dung, hurdles and dry-stone walls.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RNG} from '../core/rng.js';
import {gardenCrop,gourdRoof,leafyCrops} from '../plants/garden-crops.js';
import {bladeMaterial} from '../plants/leaf-blades.js';
import {drape,dung,hurdle,leanTo,mattock,painted,PIECE,straw,wellHead,wellSweep} from './farm-kit.js';
import {CHANNEL,PITCH,bedsOf,gardenPlants,gardenPoint,gardens,relief} from './garden-plan.js';
import {LONG,blockStone,look,shade,tones,stoneWall} from './great-grove.js';
import {hewnVessel} from './hewn-vessel.js';
import {hydria} from './kerameikos-kit.js';
import {innerFences,innerGreens} from './inner-fields-plan.js';
import {at,scatter} from './port-kit.js';
import {declareFinish} from '../materials/finish.js';
import {kit,objects} from './small-kit.js';

const {pale,reed,stone,hemp}=tones;
const soils={bed:[.092,.060,.038],rim:[.150,.103,.066],path:[.185,.132,.085],water:[.066,.046,.030]};

// One sheet of soil for a garden. Points gather where the relief turns.
function soilSheet(g,ground){
  const beds=bedsOf(g),r=new RNG('garden soil/'+g.id),cut=(a,b,marks,step)=>{const all=[a,b,...marks.filter(m=>m>a&&m<b)];for(let x=a;x<b;x+=step)if(!marks.some(m=>Math.abs(m-x)<step*.45))all.push(x);return [...new Set(all.map(x=>+x.toFixed(3)))].sort((p,q)=>p-q)};
  const us=cut(-g.w/2,g.w/2,beds.filter(b=>b.side<0).flatMap(b=>[...[.70,.64,.58,.52,.46,.38,.28,.14].flatMap(e=>[b.u-e,b.u+e]),b.u,...[-.24,-.16,-.09,0,.09,.16,.24].map(e=>b.u+PITCH/2+e)]),.45);
  const e=g.d/2-1.1,vs=cut(-g.d/2,g.d/2,[-1,1].flatMap(s=>[0,.07,.13,.19,.25,.31,.55,.62,.68,.74,.82,e-.14,e-.07,e,e+.07].map(x=>s*x)),.36);
  const pos=[],col=[],ix=[],n=vs.length;
  us.forEach((u,i)=>vs.forEach((v,j)=>{
    const {h,kind}=relief(g,beds,u,v),[x,z]=gardenPoint(g,u,v),edge=Math.min(g.w/2-Math.abs(u),g.d/2-Math.abs(v)),k=r.range(.93,1.07)*(kind==='bed'?1+.10*Math.sin(3*u+2*v):1);
    pos.push(x,ground(x,z)+h*Math.min(1,edge/.5)+.012,z);col.push(...soils[kind].map(c=>c*k),Math.min(1,edge/.7));
    if(i&&j){const a=(i-1)*n+j-1,b=a+1,c=i*n+j-1,d=c+1;ix.push(a,b,c,b,d,c)}
  }));
  const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(pos,3));q.setAttribute('color',new T.Float32BufferAttribute(col,4));q.setIndex(ix);q.computeVertexNormals();
  if(q.attributes.normal.getY(5*n+5)<0){for(let i=0;i<ix.length;i+=3)[ix[i],ix[i+1]]=[ix[i+1],ix[i]];q.setIndex(ix);q.computeVertexNormals()}
  return q;
}
// Water in the main channel and in the side channels that are open today. It
// fills the trench to an even depth; the earth above cuts its edge.
function waterSheet(g,ground){
  const beds=bedsOf(g),parts=[],run=(p,q,half)=>{
    const n=Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/.3),pos=[],ix=[],along=p[1]===q[1];
    for(let i=0;i<=n;i++){
      const U=p[0]+(q[0]-p[0])*i/n,V=p[1]+(q[1]-p[1])*i/n,m=gardenPoint(g,U,V),y=ground(...m)+.012;
      for(const s of [-1,1]){const [x,z]=gardenPoint(g,U+(along?0:s*half),V+(along?s*half:0));pos.push(x,y+(ground(x,z)-ground(...m))*.6+.034,z)}
      if(i){const k=2*i;ix.push(k-2,k-1,k,k-1,k+1,k)}
    }
    const w=new T.BufferGeometry();w.setAttribute('position',new T.Float32BufferAttribute(pos,3));w.setIndex(ix);w.computeVertexNormals();if(w.attributes.normal.getY(0)<0){for(let i=0;i<ix.length;i+=3)[ix[i],ix[i+1]]=[ix[i+1],ix[i]];w.setIndex(ix);w.computeVertexNormals()}parts.push(w);
  };
  run([-g.w/2+3.3,0],[g.w/2-1.4,0],CHANNEL+.09);
  for(const b of beds)if(b.wet&&b.i%4===0)run([b.u+PITCH/2,b.side<0?b.v0+.5:.05],[b.u+PITCH/2,b.side<0?-.05:b.v1-.5],CHANNEL);
  const out=mergeGeometries(parts);parts.forEach(p=>p.dispose());return out;
}
// Yard of each garden in its own frame, origin at the wellhead.
function yardThings(g,k,ground,at0){
  const {rng}=k,parts=[],lift=(u,v)=>{const [x,z]=at0,c=Math.cos(g.yaw),s=Math.sin(g.yaw);return ground(x+c*u+s*v,z-s*u+c*v)-ground(x,z)};
  wellHead(k,blockStone);
  if(g.sweep){const s=kit('garden sweep');wellSweep(s);parts.push(s.done().rotateY(-Math.PI/2))}
  else{for(const s of [-1,1]){k.rod([s*.85,-.4,0],[s*.80,2.05,0],.06,bark2,9,.05);k.rod([s*.80,1.95,0],[s*.80,2.25,.12],.03,bark2,6)}k.rod([-.98,2.04,0],[.98,2.06,0],.055,pale,10);k.turn([[.05,-.06],[.14,-.05],[.10,0],[.14,.05],[.05,.06]],tones.wood,[0,2.05,0],[0,0,Math.PI/2],16);k.cord([[0,2.18,.02],[.10,1.6,.05],[.05,1.1,.1],[.30,.76,.25]],.011,hemp,14,5)}
  // The tank that feeds the channel; its spout points along u.
  const tank=hewnVessel({seed:'garden tank '+g.id,half:[.72,.46],height:.52,depth:.36,leaks:[[.72,0,.16],[-.2,.46,.08]]});tank.translate(1.75,lift(1.75,0)-.03,0);parts.push(tank);
  k.box(.5,.05,.20,shade(stone,.9),[2.58,.33,0],[0,0,-.30]);for(const s of [-1,1])k.box(.5,.08,.04,shade(stone,.95),[2.58,.37,s*.09],[0,0,-.30]);
  // Jars, mattock, baskets with what is ready for market.
  hydria(k,.95,0,1.15,.46,{glazed:false,turn:.6});hydria(k,1.35,0,1.42,.42,{glazed:false,turn:2});
  g.sweep?mattock(k,[.08,1.28,-2.27],[.62,.04,-1.95]):mattock(k,[.05,1.28,-.92],[.12,.04,-1.55]);
  for(const [x,z,fill] of [[.4,2.3,[.33,.125,.045]],[1.0,2.55,[.10,.17,.05]],[-.2,2.7,[.24,.32,.07]]])k.basket(.24,.24,reed,[x,0,z],{fill,lump:.042});
  // Dung brought from the stables, dug over with straw.
  const heap=new T.SphereGeometry(1,26,12,0,6.2832,0,Math.PI/2),p=heap.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),m=1+.12*Math.sin(5*x+3*z)+.05*rng.range(-1,1);p.setXYZ(i,.95*x*m,.55*y*m-.03,.75*z*m)}heap.computeVertexNormals();
  parts.push(painted(heap.translate(-.6,0,-g.d/2+2.1+(g.sweep?0:.4)),()=>shade(rng.chance(.12)?straw:dung,rng.range(.7,1.4))));
  const a=drape(k.done(),ground,at0,g.yaw),out=mergeGeometries([a,...parts]);a.dispose();parts.forEach(q=>q.dispose());return out;
}
const bark2=[.205,.142,.088];

// Within this distance beans and gourds have fully modelled leaves.
const CLOSE=5.5;
export function growKitchenGardens({engine,ground,collisionWorld}){
  const group=new T.Group();group.name='kitchen-gardens';
  const small=look('small-kit',{roughness:.86,side:T.DoubleSide}),masonry=look('garden-poros-stone',{roughness:.93}),soil=look('garden-bed-earth',{roughness:.96,transparent:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
  const water=new T.MeshStandardMaterial({color:0x40362a,roughness:.20});water.name='garden-liquid';declareFinish(water,{kind:'plain',water:'trough'});
  // The beds inside the wall (inner-fields-plan.js) grow in the same batches.
  const all=[...gardenPlants(),...innerGreens()],place=(g,u,v,yaw=0,o={})=>{const [x,z]=gardenPoint(g,u,v);return at(x,ground(x,z)+(o.lift??0),z,g.yaw+yaw,o)};
  for(const kind of new Set(all.map(p=>p.kind)))for(let form=0;form<2;form++){
    const some=all.filter(p=>p.kind===kind&&p.form===form);if(!some.length)continue;
    const seats=some.map(p=>at(p.x,ground(p.x,p.z)+p.h+.012,p.z,p.yaw,{sx:p.scale,sy:p.scale*(kind==='bean'?1/p.scale:1),sz:p.scale})),dim=kind==='cabbage'?.74:.88,colors=some.map(p=>new T.Color(p.tone*dim,p.tone*dim,p.tone*dim*.92)),reach=kind==='bean'?26:kind==='onion'||kind==='leek'?15:18;
    const real=leafyCrops.has(kind),name=`garden-crop:${kind}-${form}`;
    if(real)group.add(scatter(name+'-close',gardenCrop(kind,form),bladeMaterial(),seats,{tier:'near',spread:2,reach:CLOSE,cast:true,colors}),scatter(name,gardenCrop(kind,form,'mid'),bladeMaterial(),seats,{tier:'far',spread:2,reach:CLOSE,until:reach,ending:4,cast:true,colors}));
    else group.add(scatter(name,gardenCrop(kind,form),small,seats,{tier:'near',spread:4,reach,colors,cast:true}));
    group.add(scatter(name+'-mid',gardenCrop(kind,form,true),small,seats,{tier:'far',spread:4,reach,max:130,colors}));
  }
  // Poles for the beans, tied in pairs at the top, and frames for the gourds.
  const pk=kit('bean pole');pk.rod([0,-.25,0],[.015,1.95,.01],.013,shade(pale,.8),5,.009);
  group.add(scatter('garden:poles',pk.done(),small,all.filter(p=>p.kind==='bean').map(p=>at(p.x,ground(p.x,p.z)+p.h,p.z,p.yaw)),{max:75}));
  const fk=kit('gourd frame');for(const u of [-1.45,0,1.45])for(const v of [-.76,.76]){fk.rod([u,-.4,v],[u+.02,1.98,v],.034,bark2,8,.028);fk.rod([u,1.90,v],[u+.05,2.12,v*1.05],.017,bark2,5)}
  for(const v of [-.76,.76])fk.rod([-1.65,1.99,v],[1.65,2.0,v],.024,pale,6);for(let i=0;i<8;i++)fk.rod([-1.5+.43*i,2.02,-.95],[-1.48+.43*i,2.03,.95],.014,pale,5);
  const frames=gardens.flatMap(g=>bedsOf(g).filter(b=>b.crop==='frame').flatMap(b=>[.28,.72].map(t=>place(g,b.u,b.v0+(b.v1-b.v0)*t,Math.PI/2,{lift:.12}))));
  group.add(scatter('garden:frames',fk.done(),small,frames,{max:130,cast:true}),scatter('garden:frame-gourds-close',gourdRoof(1),bladeMaterial(),frames,{tier:'near',spread:2,reach:CLOSE+3,cast:true,colors:frames.map(()=>new T.Color(.86,.88,.80))}),scatter('garden:frame-gourds',gourdRoof(1,true),bladeMaterial(),frames,{tier:'far',spread:2,reach:CLOSE+3,max:130,cast:true,colors:frames.map(()=>new T.Color(.86,.88,.80))}));

  // Fences, walls and ground.
  const near=[],wallN=[[],[],[]];let w=0;
  for(const g of gardens){
    const U=g.w/2,Vv=g.d/2,sides=[[[-U,g.up*Vv],[U,g.up*Vv],'wall'],[[-U,-Vv],[-U,Vv],'wall'],[[U,-Vv],[U,Vv],'hurdle'],[[-U,-g.up*Vv],[U,-g.up*Vv],'hurdle']];
    for(const [[a,b],[c,d],kind] of sides){
      const L=Math.hypot(c-a,d-b),step=kind==='wall'?LONG:PIECE,n=Math.round(L/step);
      for(let i=0;i<n;i++){
        const t=(i+.5)/n,u=a+(c-a)*t,v=b+(d-b)*t;
        if(kind==='hurdle'&&Math.abs(u-g.gate[0])<1.25&&Math.sign(v)===g.gate[1])continue;
        const p=gardenPoint(g,a+(c-a)*i/n,b+(d-b)*i/n),q=gardenPoint(g,a+(c-a)*(i+1)/n,b+(d-b)*(i+1)/n),y0=ground(...p),y1=ground(...q),x=(p[0]+q[0])/2,z=(p[1]+q[1])/2,yaw=Math.atan2(p[1]-q[1],q[0]-p[0]),k=w++%3;
        (kind==='wall'?wallN[k]:near).push(at(x,(y0+y1)/2-.02,z,yaw,{roll:Math.atan2(y1-y0,L/n),sx:L/n/step*1.01,sy:kind==='wall'?1.0+.06*Math.sin(w*1.7):1+.05*Math.sin(w*2.3)}));
        collisionWorld?.addOBB({cx:x,cz:z,halfW:L/n/2+.02,halfD:kind==='wall'?.32:.10,rotY:yaw,minY:Math.min(y0,y1)-.5,maxY:Math.max(y0,y1)+1,tag:'garden-fence',blocksCamera:false});
      }
    }
    // The gate hurdle stands open.
    near.push(place(g,g.gate[0]-1.2,g.gate[1]*(Vv+.85),Math.PI/2*1.12));
    const sheet=new T.Mesh(soilSheet(g,ground),soil);sheet.name='garden:soil-'+g.id;sheet.receiveShadow=true;sheet.renderOrder=1;sheet.userData.streetDetailMaxDist=95;group.add(sheet);
    const wet=new T.Mesh(waterSheet(g,ground),water);wet.name='garden:water-'+g.id;wet.receiveShadow=true;wet.userData.streetDetailMaxDist=90;wet.renderOrder=2;group.add(wet);
    const [x,z]=gardenPoint(g,-U+1.2+(g.sweep?.6:0),0),yard=new T.Mesh(yardThings(g,kit('garden yard '+g.id),ground,[x,z]),small);yard.name='garden:yard-'+g.id;yard.position.set(x,ground(x,z)+.04,z);yard.rotation.y=g.yaw;yard.castShadow=yard.userData.castShadow=yard.receiveShadow=true;yard.userData.streetDetailMaxDist=170;group.add(yard);
    const tank=new T.Mesh(new T.PlaneGeometry(1.18,.66).rotateX(-Math.PI/2),water);tank.name='garden:tank-'+g.id;tank.position.set(x+g.c*1.75,ground(x+g.c*1.75,z-g.s*1.75)+.45,z-g.s*1.75);tank.rotation.y=g.yaw;tank.userData.streetDetailMaxDist=60;group.add(tank);
    collisionWorld?.addCylinder({cx:x,cz:z,radius:.62,minY:ground(x,z)-1,maxY:ground(x,z)+.8,tag:'garden-well',blocksCamera:false});
    collisionWorld?.addOBB({cx:x+g.c*1.75,cz:z-g.s*1.75,halfW:.75,halfD:.48,rotY:g.yaw,minY:ground(x,z)-1,maxY:ground(x,z)+.55,tag:'garden-tank',blocksCamera:false});
    if(g.id!=='theatre-well'){
      // Tool shelter against the wall, with garlic and onions hung to dry.
      const k=kit('garden shelter '+g.id);leanTo(k,3.0,1.7,{high:2.1,low:1.55});const shelter=k.done(),k2=kit('garden rail '+g.id);objects.garlicRail(k2);const rail=k2.done().translate(0,0,.05),both=mergeGeometries([shelter,rail]);
      const u=-U+4.9,v=g.up*(Vv-1.55),m=new T.Mesh(both,small),[a,b]=gardenPoint(g,u,v);m.name='garden:shelter-'+g.id;m.position.set(a,ground(a,b)+.02,b);m.rotation.y=g.yaw+(g.up<0?0:Math.PI);m.castShadow=m.userData.castShadow=m.receiveShadow=true;m.userData.streetDetailMaxDist=150;group.add(m);
      collisionWorld?.addOBB({cx:a,cz:b,halfW:1.0,halfD:.35,rotY:g.yaw,minY:ground(a,b)-1,maxY:ground(a,b)+1.6,tag:'garden-shelter',blocksCamera:false});
    }
  }
  for(const {from:p,to:q} of innerFences().filter(f=>f.kind==='hurdle')){
    const L=Math.hypot(q[0]-p[0],q[1]-p[1]),y0=ground(...p),y1=ground(...q),x=(p[0]+q[0])/2,z=(p[1]+q[1])/2,yaw=Math.atan2(p[1]-q[1],q[0]-p[0]);
    near.push(at(x,(y0+y1)/2-.02,z,yaw,{roll:Math.atan2(y1-y0,L),sx:L/PIECE*1.01}));
    collisionWorld?.addOBB({cx:x,cz:z,halfW:L/2+.02,halfD:.10,rotY:yaw,minY:Math.min(y0,y1)-.5,maxY:Math.max(y0,y1)+1,tag:'garden-fence',blocksCamera:false});
  }
  const h=kit('garden hurdle'),hf=kit('garden hurdle far');hurdle(h);hurdle(hf,{far:true});
  group.add(scatter('garden:hurdles',h.done(),small,near,{tier:'near',spread:4,reach:12,cast:true}),scatter('garden:hurdles-mid',hf.done(),small,near,{tier:'far',spread:4,cast:true,reach:12,max:260}));
  for(let k=0;k<3;k++)if(wallN[k].length)stoneWall(group,'garden',k,wallN[k],masonry);
  engine.addWorld(group,{outsideTemple:true});
  return {group,plants:gardenPlants()};
}
