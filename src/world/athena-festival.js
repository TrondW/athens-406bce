// The Panathenaic ship on its stand and Athena's owl on woven hangings in the
// public places. What is attested and what is ours: data/athena-festival.js.
// The cloths are drawn by pipeline/owl-hangings.py.
import {BufferGeometry,Float32BufferAttribute,Group,InstancedMesh,LOD,Matrix4,Mesh,Object3D} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {kit,kitMaterial} from './sanctuary-surface.js';
import {panathenaicShip} from './panathenaic-ship.js';
import {festivalShip,owlHangings,assemblySignal} from '../data/athena-festival.js';
import {woolMaterial,woolClock,woolOrigin,paintOf} from '../materials/wool.js';
import {gateDress,towerPennant,wallRod} from './gate-hangings.js';
import {hungGates,pennantTowers} from '../data/gate-hangings.js';
import {owlColumn,owlVotive,setOwl} from './owl-votive.js';
import {slippedShips} from '../geo/port-fleet.js';
import {atticaGround} from './attica-ground.js';
import {zeusSection} from '../arch/zeus-roof.js';
import {northStoaBase} from '../arch/agora-stoa.js';
import {MONUMENTS_406BCE as M} from '../data/monuments_406bce.js';
import {declareRole} from '../core/roles.js';
import {RNG} from '../core/rng.js';

export const CLOTH={w:1.25,h:3,rod:4.42};
const pine=[.40,.285,.165],oak=[.25,.165,.10],rope=[.40,.31,.18],stone=[.52,.44,.31],dry=[.20,.18,.075],dryer=[.27,.215,.10];

// A heavy cloth on its rod: loops above, folds that open towards the hem, and
// a knotted fringe. `sway` is how far a point may move with the wind.
export function hangingCloth(seed,design,fine=true){
  const rng=new RNG('owl hanging/'+seed),{w,h}=CLOTH,nu=fine?30:10,nv=fine?34:8,p=[],uv=[],sway=[],idx=[];
  const a=rng.range(0,6.28),b=rng.range(0,6.28),lean=rng.range(-.05,.05),n0=rng.range(2.4,3.4);
  const at=(s,t)=>{ // s, t from 0 to 1 across and down
    const deep=.010+.052*t**.8,f=Math.sin(s*6.283*n0+a+.8*Math.sin(t*2.1+b))+.45*Math.sin(s*6.283*(n0*1.9)+b+t*1.3);
    const scallop=.016*(1-Math.abs(Math.sin(s*Math.PI*9)))*(1-t)**14,curl=.05*t*t*((2*s-1)**4);
    return [(s-.5)*w*(1-.045*t)+lean*t*t*.4+.010*Math.sin(t*5+a)*(s-.5),-t*h-scallop,deep*f+curl];
  };
  const put=(q,u,v,m)=>{p.push(...q);uv.push((u*.994+.003)*.5+design*.5,1-v);sway.push(m);return p.length/3-1};
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)put(at(i/nu,j/nv),i/nu,j/nv,(j/nv)**1.6);
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const q=j*(nu+1)+i,d=q+nu+1;idx.push(q,d,q+1,q+1,d,d+1)}
  // Loops over the rod.
  for(let i=0;i<9;i++){
    const s=(i+.5)/9,[x,,z]=at(s,0),e=.030,r=.036;let last;
    for(let k=0;k<=8;k++){const g=-Math.PI/2+Math.PI*2*k/8*.5,y=.055+r*Math.sin(g*1)+(k===0||k===8?-.03:0),d=(k<=4?1:1)*r*Math.cos(g);
      const l=[put([x-e,y,z+d],s,.004,0),put([x+e,y,z+d],s,.012,0)],m=[put([x-e,y,z-d],s,.004,0),put([x+e,y,z-d],s,.012,0)];
      if(last)for(const [o,q] of [[last[0],l],[last[1],m]])idx.push(o[0],q[0],o[1],o[1],q[0],q[1]);last=[l,m]}
  }
  // Fringe: warps knotted in bundles, some of them lost.
  const N=fine?34:0;
  for(let i=0;i<N;i++){
    if(rng.random()<.07)continue;const s=(i+.5)/N,[x,y,z]=at(s,1),l=rng.range(.085,.125),tilt=rng.range(-.02,.02);
    const c=design?.985:.985,knot=[[0,.004],[.030,.0095],[.045,.005],[1,.0115]];
    for(const turn of [0,1.05,2.09]){let last;for(const [t,r] of knot){
      const o=[x+tilt*t,y-l*t,z],dx=r*Math.cos(turn),dz=r*Math.sin(turn);
      const q=[put([o[0]-dx,o[1],o[2]-dz],s,c,1+.12*t),put([o[0]+dx,o[1],o[2]+dz],s+.004,c,1+.12*t)];
      if(last)idx.push(last[0],q[0],last[1],last[1],q[0],q[1]);last=q}}
  }
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('uv',new Float32BufferAttribute(uv,2));
  g.setAttribute('sway',new Float32BufferAttribute(sway,1));
  const wear=[];for(let i=0;i<sway.length;i++)wear.push(.16,.55,Math.min(1,sway[i]),(a+b)%1);
  g.setAttribute('wear',new Float32BufferAttribute(wear,4));g.setIndex(idx);g.computeVertexNormals();return g;
}

// Two poles with a rod across, wedged into stones that were not worth lifting.
function poles(seed,ground,{x,z,yaw}){
  const k=kit('owl poles/'+seed),r=k.rng,c=Math.cos(yaw),s=Math.sin(yaw),y0=ground(x,z),W=.86,foot=u=>ground(x+c*u,z-s*u)-y0;
  for(const e of [-1,1]){
    const u=e*W,f=foot(u);
    k.rod([u,f-.3,0],[u+r.range(-.02,.02),CLOTH.rod+.20,0],.047,pine,11,.034);
    for(let i=0;i<4;i++){const a=i*1.571+r.range(-.2,.2);k.box(r.range(.17,.24),r.range(.15,.21),r.range(.13,.17),stone,[u+.145*Math.cos(a),f+.05,.145*Math.sin(a)],[r.range(-.12,.12),-a,r.range(-.12,.12)])}
    for(let i=0;i<5;i++)k.cord([[u-.05,CLOTH.rod-.05+i*.022,.044],[u,CLOTH.rod-.04+i*.022,.075],[u+.05,CLOTH.rod-.05+i*.022,.044],[u,CLOTH.rod-.045+i*.022,-.052],[u-.05,CLOTH.rod-.05+i*.022,.044]],.0085,rope,14,4);
    // A branch of olive from the feast, long dry.
    for(let j=0;j<2;j++){
      const t=[u+e*r.range(.10,.30),CLOTH.rod+r.range(.32,.55),r.range(-.16,.16)],b=[u,CLOTH.rod+.02,.03];k.rod(b,t,.007,oak,5,.003);
      for(let i=0;i<13;i++){const q=.2+.8*i/13,a=i*2.4;k.as('leaf',()=>k.ball(1,i%3?dry:dryer,[b[0]+(t[0]-b[0])*q+.030*Math.cos(a),b[1]+(t[1]-b[1])*q+.012,b[2]+(t[2]-b[2])*q+.030*Math.sin(a)],[.034,.0045,.0085],[r.range(-.6,.6),a,r.range(-.9,.4)],0))}
    }
  }
  k.rod([-W-.14,CLOTH.rod,.052],[W+.14,CLOTH.rod+.004,.052],.021,pine,9);
  return k.done();
}
const rodBetween=seed=>{const k=kit('owl rod/'+seed);k.rod([-1.12,CLOTH.rod,.0],[1.12,CLOTH.rod,.0],.022,pine,9);
  for(const e of [-1,1])for(let i=0;i<3;i++)k.cord([[e*1.02,CLOTH.rod-.02,.03],[e*(1.03+.01*i),CLOTH.rod+.25,0],[e*1.02,CLOTH.rod+.62,0]],.010,rope,8,5);return k.done()};
function signal(ground,{x,z}){
  const k=kit('assembly signal');k.rod([0,-.4,0],[.05,7.2,0],.065,pine,12,.036);
  for(let i=0;i<5;i++){const a=i*1.257;k.box(.26,.22,.17,stone,[.19*Math.cos(a),.06,.19*Math.sin(a)],[0,-a,.1])}
  for(const [y,l] of [[7.0,0],[6.7,.05]])k.cord([[.05,y,.05],[.10+l,3.4,.07],[.06,1.1,.06]],.008,rope,16,4);
  k.box(.26,.04,.05,oak,[.06,1.08,.06]);return k.done();
}

export const festivalSolids=()=>owlHangings.filter(o=>!o.bay).flatMap(o=>[-1,1].map(e=>({x:o.x+Math.cos(o.yaw)*.86*e,z:o.z-Math.sin(o.yaw)*.86*e,r:.16,h:4.6,harbour:o.harbour})));

export function createAthenaFestival({root,ground,collisionWorld}){
  woolOrigin.value=root.position;
  const group=new Group();group.name='athena-festival';declareRole(group,{front:'own'});root.add(group);
  const stuff=kitMaterial(),cloth=woolMaterial({file:'owl-hangings.webp',w:2.5,h:3}),things=[];
  const place=(name,make,x,y,z,yaw,{far=230,near=45,material=stuff,shadow=true}={})=>{
    const lod=new LOD();lod.name='festival:'+name;lod.position.set(x,y,z);lod.rotation.y=yaw;
    const mesh=(g,cast)=>{const m=new Mesh(g,material);m.name='festival:'+name;m.castShadow=m.userData.castShadow=cast;m.receiveShadow=true;m.userData.noMerge=true;m.userData.walkable=false;declareRole(m,{whole:true});return m};
    const near1=mesh(make(true),shadow);lod.addLevel(near1,0);
    if(near)lod.addLevel(mesh(make(false),shadow),near);
    lod.addLevel(new Object3D(),far);group.add(lod);things.push(lod);return lod;
  };
  const groundOf=o=>o.harbour?(x,z)=>atticaGround(x,z,ground)+.05:ground;
  for(const [i,o] of owlHangings.entries()){
    let y=groundOf(o)(o.x,o.z),v=.052;
    if(o.bay==='zeus'){const p=zeusSection(M.stoa_zeus);y=northStoaBase(M.stoa_zeus,ground)+.30+p.doric-.62-CLOTH.rod;v=0}
    const c=Math.cos(o.yaw),s=Math.sin(o.yaw);
    place('owl-hanging',fine=>hangingCloth(i,o.cloth,fine),o.x+s*v,y+CLOTH.rod-.055,o.z+c*v,o.yaw,{material:cloth});
    const g=o.bay?rodBetween(i):poles(i,groundOf(o),o);place('hanging-poles',()=>g,o.x,y,o.z,o.yaw,{near:0,far:200});
  }
  const q=assemblySignal;place('assembly-signal',()=>signal(ground,q),q.x,ground(q.x,q.z),q.z,q.yaw,{near:0,far:380});
  place('assembly-signal-cloth',()=>signalCloth(),q.x+.05*Math.cos(q.yaw),ground(q.x,q.z)+6.95,q.z,q.yaw,{near:0,far:380,material:cloth});
  // Gates and wall towers are dressed when somebody comes near: plain cloths
  // from a kilometre, everything from 250 m, a few milliseconds in a frame.
  const mesh=(name,g,m,cast)=>{const o=new Mesh(g,m);o.name='festival:'+name;o.castShadow=o.userData.castShadow=cast;o.receiveShadow=true;o.userData.noMerge=true;o.userData.walkable=false;declareRole(o,{whole:true});return o};
  const paint=paintOf('owl-devices.webp'),jobs=[];
  function dress(name,at,make,{seen,rigged,near}){
    const stand=far=>{const l=new LOD();l.name='festival:'+name;l.position.set(at.x,at.y,at.z);l.rotation.y=at.yaw;l.addLevel(new Object3D(),far);group.add(l);return l};
    const close=(l,o,reach)=>{for(const q of l.levels)if(q.distance===0)q.distance=reach;l.addLevel(o,0)};
    const wool=stand(seen);let gear;
    const hang=(d,reach)=>{
      close(gear??=stand(rigged),(()=>{const g=new Group();for(const q of d.stuff)g.add(mesh(name+'-gear',q,stuff,false));if(d.paint)g.add(mesh(name+'-shields',d.paint,paint,false));return g})(),reach);
    };
    jobs.push({at,reach:seen+40,*work(){const d=yield* make(false,false);close(wool,mesh(name,d.cloth,cloth,true),0)}});
    jobs.push({at,reach:rigged+30,*work(){const d=yield* make(false,true);yield;hang(d,0)}});
    jobs.push({at,reach:250,*work(){const d=yield* make(true,true);yield;close(wool,mesh(name,d.cloth,cloth,true),near);yield;hang(d,near)}});
  }
  for(const g of hungGates((x,z)=>atticaGround(x,z,ground))){
    dress('gate-cloths:'+g.id,g,(fine,rig)=>gateDress(g,fine,rig),{seen:950,rigged:420,near:90});
    for(const [i,o] of g.inner.entries())jobs.push({at:o,reach:200,*work(){
      const geo={};for(const fine of [true,false]){geo[fine]=hangingCloth('gate/'+g.id+i,o.cloth,fine);yield}
      place('gate-inner:'+g.id,fine=>geo[fine],o.x,o.y-.055,o.z,o.yaw,{material:cloth,far:170});yield;
      place('gate-inner-rod:'+g.id,()=>wallRod(g.id+i,CLOTH.w),o.x,o.y,o.z,o.yaw,{near:0,far:110,shadow:false});
    }});
  }
  for(const [i,t] of pennantTowers().entries())dress('tower-pennant:'+i,{x:t.x,y:t.deck,z:t.z,yaw:t.yaw},fine=>towerPennant(t.cloth,i,t.yaw,fine),{seen:850,rigged:420,near:80});
  let busy=null;const spent={slowest:0,all:0};
  function attend(camera){
    const x=camera.position.x-root.position.x,z=camera.position.z-root.position.z,t=performance.now();
    if(!busy){
      let best=-1,d=1;for(const [i,j] of jobs.entries()){const q=Math.hypot(j.at.x-x,j.at.z-z)/j.reach;if(q<d){d=q;best=i}}
      if(best<0)return;busy=jobs.splice(best,1)[0].work();
    }
    do{const s=performance.now(),r=busy.next();spent.slowest=Math.max(spent.slowest,performance.now()-s);if(r.done){busy=null;break}}while(performance.now()-t<3);
    spent.all+=performance.now()-t;
  }
  // The marble owl on the rock.
  setOwl(ground);
  jobs.push({at:owlVotive,reach:260,*work(){const g={};for(const f of [false,true]){g[f]=owlColumn(f);yield}place('owl-votive',f=>g[f],owlVotive.x,ground(owlVotive.x,owlVotive.z),owlVotive.z,owlVotive.yaw,{near:22,far:240})}});
  // Zea: a Pallas on every stern that faces the walker on the shore.
  const fleet=slippedShips().filter(o=>Math.hypot(o.x+6661,o.z-3850)<420);
  const rows=Object.values(Object.groupBy(fleet,o=>o.yaw.toFixed(2)+(o.z>3850))),image=fleet.length?sternPallas():null;
  for(const fleet of rows){
    const lod=new LOD(),mid=[0,1].map(k=>fleet.reduce((n,o)=>n+(k?o.z:o.x),0)/fleet.length),m=new InstancedMesh(image,stuff,fleet.length),d=new Object3D();
    d.rotation.order='YXZ';
    for(const [i,o] of fleet.entries()){
      const a=Math.atan(1/12);d.position.set(o.x-mid[0],o.y,o.z-mid[1]);d.rotation.set(a,o.yaw,0);d.updateMatrix();
      const n=d.matrix.clone().multiply(new Matrix4().makeRotationY(Math.PI).setPosition(0,3.98,-17.98));m.setMatrixAt(i,n);
    }
    m.name='festival:stern-pallas';m.receiveShadow=true;Object.assign(m.userData,{castShadow:false,noMerge:true,walkable:false});declareRole(m,{whole:true});
    m.computeBoundingSphere();lod.name='festival:stern-pallas';lod.position.set(mid[0],0,mid[1]);lod.addLevel(m,0);lod.addLevel(new Object3D(),130);group.add(lod);
  }
  // The stand is levelled on the highest ground under the wagon.
  const S=festivalShip,c=Math.cos(S.yaw),s=Math.sin(S.yaw),at=(u,v)=>ground(S.at[0]+c*u+s*v,S.at[1]-s*u+c*v);
  let top=-1e9;for(let u=-4;u<=4;u+=.5)for(const v of [-1.1,0,1.1])top=Math.max(top,at(u,v));
  const lift=(u,v)=>at(u,v)-top;
  const bed=kit('ship stand');for(let i=0;i<9;i++)for(const v of [-1.02,1.02]){const u=-4+i,d=.34-lift(u,v);bed.box(.97,d,.62,stone,[u,.0-d/2,v])}
  const b=bed.done();
  place('panathenaic-ship',fine=>mergeGeometries([panathenaicShip(lift,fine),b.clone()]),S.at[0],top+.02,S.at[1],S.yaw,{near:70,far:420});
  if(collisionWorld){
    for(const o of festivalSolids()){const y=groundOf(o)(o.x,o.z);collisionWorld.addCylinder({cx:o.x,cz:o.z,radius:o.r,minY:y-.4,maxY:y+o.h,tag:'prop:hanging-pole'})}
    const v=owlVotive,f=ground(v.x,v.z);collisionWorld.addCylinder({cx:v.x,cz:v.z,radius:v.r,minY:f-.4,maxY:f+v.h,tag:'prop:owl-votive'});
    collisionWorld.addCylinder({cx:q.x,cz:q.z,radius:.2,minY:ground(q.x,q.z)-.4,maxY:ground(q.x,q.z)+7,tag:'prop:signal-mast'});
    collisionWorld.addOBB({cx:S.at[0],cz:S.at[1],rotY:S.yaw,halfW:6.85,halfD:2.65,minY:top-1.4,maxY:top+2.6,tag:'prop:panathenaic-ship'});
  }
  return {group,spent,update(t,camera){woolClock.value=t;if(camera)attend(camera)}};
}
// A small gilded Pallas on the stern of a warship (Ar. Acharnians 547 has them
// gilded when a fleet is manned). Form and place on the stern are ours.
export function sternPallas(){
  const k=kit('stern pallas'),gold=[.55,.36,.09],red=[.33,.065,.038];
  k.as('gold',()=>{
    k.turn([[.001,0],[.125,0],[.125,.035],[.10,.05]],gold,[],[],16);
    k.turn([[.10,.05],[.093,.10],[.080,.24],[.066,.36],[.072,.40],[.090,.45],[.082,.505],[.030,.535],[.028,.56]],gold,[],[],16);
    for(let i=0;i<9;i++){const a=i*.698;k.rod([.094*Math.cos(a),.05,.094*Math.sin(a)],[.066*Math.cos(a),.35,.066*Math.sin(a)],.011,gold,5,.007)}
    k.ball(.046,gold,[0,.60,0],[.86,1.1,.95],[],1);
    k.turn([[.052,-.005],[.055,.03],[.040,.062],[.001,.075]],gold,[0,.605,0],[],14);
    for(let i=0;i<8;i++){const a=-.5+i*.42;k.ball(.021,gold,[0,.612+.082*Math.cos(a),-.086*Math.sin(a)*-1-.0],[.45,1,1],[],1)}
    k.rod([.085,.48,0],[.165,.52,.03],.022,gold,7,.018);k.rod([.165,.52,.03],[.155,.66,.06],.018,gold,7,.015);
    k.rod([.155,.42,.17],[.155,.90,-.045],.007,gold,6);
    k.rod([-.085,.48,0],[-.15,.36,.05],.021,gold,7,.017);
    k.turn([[.115,0],[.105,.018],[.07,.034],[.001,.042]],gold,[-.155,.36,.07],[Math.PI/2,0,0],20);
  });
  k.as('paint',()=>k.ball(.028,red,[-.155,.36,.112],[1,1,.35],[],1));
  k.box(.30,.06,.34,oak,[0,-.03,0]);return k.done();
}
function signalCloth(){
  // Undyed cloth from the plain hem of the saffron hanging's white band.
  const g=hangingCloth('signal',1,false),p=g.attributes.position,uv=g.attributes.uv;
  for(let i=0;i<p.count;i++){p.setXYZ(i,(p.getX(i)+.66)*1.15,p.getY(i)*.30,p.getZ(i));uv.setXY(i,.5+.018+.02*((p.getX(i)*9)%1),.402)}
  g.computeVertexNormals();return g;
}
