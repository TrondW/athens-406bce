// Who is in the boats: real people on a real deck, with their hands on what they hold.
import test from 'node:test';
import assert from 'node:assert/strict';
import {T,sexOf} from './support/folk-rig.mjs';
import {Afloat,ROUNDS,ROWER,aboard,afloat,boatCrew,carry,merchantCrew,stillAt,triremeCrew,warCrew} from '../src/world/boats-afloat.js';
import {OAR,LOOM,TILLER,HAND,boatProps} from '../src/living/boat-acts.js';
import {buildShip,hullPlan,shipMatrix} from '../src/city/ships.js';
import {GeoBuilder} from '../src/city/geobuilder.js';
import {WOOD_ATTRS,SAIL_ATTRS} from '../src/city/shipmats.js';
import {RNG} from '../src/core/rng.js';
import {portFleet} from '../src/geo/port-fleet.js';
import {PORT_VESSELS} from '../src/geo/port-layout.js';
import {ATTIC_MOLES,coastDistance,coastElevation} from '../src/geo/attic-coast.js';

const hulls=new Map(),hull=(type,seed,crew=0,real=false)=>{const k=[type,seed,crew,real].join();if(!hulls.has(k)){
  const w=new GeoBuilder(WOOD_ATTRS),c=new GeoBuilder(SAIL_ATTRS);buildShip(w,c,shipMatrix(0,0,0,0),{type,seed,crew,real,sailState:type==='trireme'?'none':seed===.7?'set':type==='boat'?'none':'furled',sailKind:0,yardYaw:.24,scale:1,oarsOut:type==='trireme'},new RNG('hull/'+type+seed));
  const m=new T.Mesh(w.toGeometry(),new T.MeshBasicMaterial({side:T.DoubleSide}));m.updateMatrixWorld();hulls.set(k,m)}return hulls.get(k)};
const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),hits=(m,x,z,from=9)=>{ray.set(new T.Vector3(x,from,z),down);return ray.intersectObject(m).map(h=>h.point.y)};
const crews=()=>{const out=[];for(let n=1;n<=60;n++){
  for(const m of boatCrew(hullPlan('boat',.3),'none',n))out.push(['boat',.3,m]);for(const m of boatCrew(hullPlan('boat',.7),'set',n))out.push(['boat',.7,m]);
  for(const s of [.3,.7])for(const m of merchantCrew(hullPlan('merchant',s),n))out.push(['merchant',s,m]);
  for(const m of triremeCrew(hullPlan('trireme',.3),n))out.push(['trireme',.3,m]);for(const m of warCrew(hullPlan('trireme',.62),n))out.push(['trireme',.62,m])}return out};

test('a hull is the same with and without the old wooden men, and no wooden man is left',()=>{
  for(const [type,seed] of [['boat',.3],['merchant',.3],['trireme',.3]]){
    const bare=hull(type,seed).geometry.attributes.position,real=hull(type,seed,3,true).geometry.attributes.position,old=hull(type,seed,3).geometry.attributes.position;
    assert.equal(real.count,bare.count);assert.deepEqual(real.array,bare.array);assert.ok(old.count>bare.count);
  }
});
test('whoever is aboard has a deck under his feet, room for his body, and is inside the rail',()=>{
  for(const [type,seed,m] of crews()){
    const plan=hullPlan(type,seed),mesh=hull(type,seed),y=plan.deck(m.z).y+(m.up??0),what=`${m.act} on ${type} ${seed} at ${m.x.toFixed(2)},${m.z.toFixed(2)}`;
    assert.ok(Math.abs(m.x)<plan.deck(m.z).w-.2,what+' is over the rail');
    if(!m.over){const near=Math.min(...hits(mesh,m.x,m.z).map(h=>Math.abs(h-y)));assert.ok(near<.02,`${what}: deck ${near.toFixed(3)} m away`)}
    // Nothing of the ship runs through him.
    const r=/^ground|^sleep/.test(m.act)?.16:.17;
    for(let i=0;i<8;i++){const a=i*Math.PI/4,x=m.x+r*Math.sin(a),z=m.z+r*Math.cos(a);for(const h of hits(mesh,x,z,y+1.6))assert.ok(h<y+(m.over?.5:.13)||h>y+1.59,`${what}: something at ${(h-y).toFixed(2)} m`)}
  }
});
const S=await sexOf('men'),rig=S.rig,data=S.texture.image.data,wide=S.width*4;
const at=(act,f,j)=>{const o=(S.clips[act].row+f)*wide+j*12;return new T.Matrix4().set(...data.subarray(o,o+12),0,0,0,1)};
const joint=(act,f,k)=>new T.Vector3().setFromMatrixPosition(rig.rest[rig.index[k]]).applyMatrix4(at(act,f,rig.index[k]));
/** Where the closed hand is; .028 m on the palm side of it lies what it holds. */
const hand=(act,f,s)=>joint(act,f,s+'_Hand').lerp(joint(act,f,s+'_Finger2'),.86);
const tool=(act,f,i)=>at(act,f,rig.list.length+i);
const offAxis=(p,m)=>{const o=new T.Vector3().setFromMatrixPosition(m),y=new T.Vector3().setFromMatrixColumn(m,1).normalize(),d=p.clone().sub(o);return d.addScaledVector(y,-d.dot(y)).length()};

test('the rower: both hands on the oars, the oars on their pins, the blades in the water for the stroke and out of it after',()=>{
  const c=S.clips.row,K=HAND,deck=hullPlan('boat',.3).deck(ROWER).y;assert.ok(Math.abs(c.seconds-OAR.seconds)<1e-6);
  let wet=0,dry=0;
  for(let f=0;f<c.frames;f++)for(const [i,s,x] of [[0,'R',-1],[1,'L',1]]){
    const m=tool('row',f,i),u=f/c.frames;
    assert.ok(offAxis(hand('row',f,s),m)<.045,`frame ${f} ${s}: ${offAxis(hand('row',f,s),m)}`);
    assert.ok(offAxis(new T.Vector3(x*OAR.pin[0],OAR.pin[1],OAR.pin[2]),m)<.004,'off its pin');
    const tip=new T.Vector3(0,OAR.inside+OAR.outside-.27,0).applyMatrix4(m).y*K+deck; // over the water
    if(u>.11&&u<OAR.drive-.06){assert.ok(tip<-.05,`blade ${tip} at ${u}`);wet++}if(u>.55&&u<.92){assert.ok(tip>.12,`blade ${tip} at ${u}`);dry++}
  }
  assert.ok(wet>20&&dry>20);
  // The pins stand on the rail of that very hull.
  const p=hullPlan('boat',.3),w=p.deck(ROWER-OAR.pin[2]*K).w;assert.ok(Math.abs(OAR.pin[0]*K-w)<.10,`pin ${OAR.pin[0]*K}, rail ${w}`);
});
test('the helmsman: his hand on the tiller, and the tiller in the loom of the steering oar',()=>{
  for(const [act,type,seed,crew] of [['helm','boat',.7,p=>boatCrew(p,'set',2)],['helm','merchant',.3,null],['helm','trireme',.62,p=>warCrew(p,3)]]){
    if(!crew)continue;const plan=hullPlan(type,seed);let m;for(let n=1;n<60&&!m;n++)m=(type==='boat'?boatCrew(plan,'set',n):warCrew(plan,n)).find(m=>m.loom);assert.ok(m);
    const y=plan.deck(m.z).y,A=new T.Vector3(-plan.loom[0],plan.loom[1],plan.loom[2]),B=new T.Vector3(-plan.foot[0],plan.foot[1],plan.foot[2]);
    for(let f=0;f<S.clips[act].frames;f+=7){
      const t=tool(act,f,0);assert.ok(offAxis(hand(act,f,'R'),t)<.045);
      const end=new T.Vector3(0,Math.hypot(...TILLER),0).applyMatrix4(t).multiplyScalar(HAND).add(new T.Vector3(m.x,y,m.z)),line=B.clone().sub(A).normalize(),d=end.clone().sub(A);
      assert.ok(d.addScaledVector(line,-d.dot(line)).length()<.05,`${act} on ${type}: ${d.length()}`);
    }
  }
});
test('a line is hauled along itself, hand over hand',()=>{
  for(let f=0;f<S.clips.haul.frames;f++){const m=tool('haul',f,0),d=['L','R'].map(s=>offAxis(hand('haul',f,s),m));assert.ok(Math.min(...d)<.05,`frame ${f}: ${d}`)}
});
test('the clips close: no jump from the last picture to the first',()=>{
  for(const act of ['row','helm','helmSit','haul','mend']){const n=S.clips[act].frames,step=(a,b)=>Math.max(...rig.list.map((_,j)=>j).filter(j=>/Hand$|Head$|Pelvis$/.test(rig.list[j].name)).map(j=>{const r=new T.Vector3().setFromMatrixPosition(rig.rest[j]);return r.clone().applyMatrix4(at(act,a,j)).distanceTo(r.clone().applyMatrix4(at(act,b,j)))}));
    let most=0;for(let f=1;f<n;f++)most=Math.max(most,step(f-1,f));assert.ok(step(n-1,0)<Math.max(.02,most*1.15),`${act}: ${step(n-1,0)} against ${most}`)}
});
const free=(x,z)=>{ // metres to the nearest hull, mole or shore
  if(coastElevation(x,z,0)>-.95)return 0;let d=-coastDistance(x,z);const H={boat:[1.2,4.6],trireme:[2.8,18.5],merchant:[3.3,10.5]};
  for(const v of [...portFleet(),...PORT_VESSELS.map(v=>({...v,at:v.point}))]){const dx=x-v.at[0],dz=z-v.at[1],c=Math.cos(v.yaw),s=Math.sin(v.yaw),[w,l]=H[v.type];d=Math.min(d,Math.hypot(Math.max(0,Math.abs(dx*c-dz*s)-w),Math.max(0,Math.abs(dx*s+dz*c)-l)))}
  for(const p of Object.values(ATTIC_MOLES).flat())for(let i=1;i<p.length;i++){const [a,b]=p[i-1],u=p[i][0]-a,v=p[i][1]-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));d=Math.min(d,Math.hypot(x-a-t*u,z-b-t*v)-6)}
  return d;
};
test('the rowed boats keep to deep free water, turn gently, and carry their men without a jolt',()=>{
  const a=new Afloat(),far={x:-6693,y:30,z:3848};assert.equal(a.rowed.length,ROUNDS.length);
  const was=a.rowed.map(()=>null);let t=0;
  for(let i=0;i<60*340;i++){
    a.update(t+=1/60,far);if(i%6)continue;
    a.rowed.forEach((b,k)=>{const p=b.pose,q=b.seats[0];if(i%30===0)assert.ok(free(p.x,p.z)>4.2,`${k}: ${free(p.x,p.z).toFixed(1)} m at ${p.x.toFixed(0)},${p.z.toFixed(0)}`);
      if(was[k]){const on=Math.hypot(p.x-was[k][0],p.z-was[k][1]),turn=Math.abs(Math.atan2(Math.sin(p.yaw-was[k][2]),Math.cos(p.yaw-was[k][2]))),up=Math.abs(q.y-was[k][3]);assert.ok(on<.16&&turn<.03&&up<.02,`boat ${k}: ${on.toFixed(3)} m, ${turn.toFixed(3)} rad, ${up.toFixed(3)} m up in a tenth of a second`)}was[k]=[p.x,p.z,p.yaw,q.y]});
  }
});
test('a man in a boat goes where its deck goes',()=>{
  const plan=hullPlan('boat',.3),seats=[{man:{},on:{x:.6,y:plan.deck(.65).y,z:.65,yaw:1},x:0,y:0,z:0,yaw:0}],p={x:-6700,y:.03,z:3800,yaw:1.1,pitch:.02,roll:-.03};carry(p,seats);
  const m=new T.Matrix4().compose(new T.Vector3(p.x,p.y,p.z),new T.Quaternion().setFromEuler(new T.Euler(p.pitch,p.yaw,p.roll,'YXZ')),new T.Vector3(1,1,1)),v=new T.Vector3(.6,plan.deck(.65).y,.65).applyMatrix4(m),s=seats[0];
  assert.ok(v.distanceTo(new T.Vector3(s.x,s.y,s.z))<1e-6);assert.ok(Math.abs(s.yaw-2.1)<1e-9);
  // The standing ships lie as port-harbour.js puts them.
  const q=stillAt({at:[1,2],yaw:.5},4);assert.deepEqual([q.x,q.z,q.yaw],[1,2,.5]);assert.ok(Math.abs(q.roll-.012*Math.sin(12))<1e-12);
});
test('whoever swims before the bows of a rowed boat is not run down',()=>{
  const a=new Afloat(),b=a.rowed[0],o={x:0,z:0,yaw:0};b.way.at(b.s+22,o);const me={x:o.x,y:.4,z:o.z};let t=0,least=99;
  for(let i=0;i<60*60;i++){a.solid(me);a.update(t+=1/60,me);least=Math.min(least,Math.hypot(b.pose.x-me.x,b.pose.z-me.z))}
  assert.ok(least>5,`${least} m`);assert.equal(b.go,0);const u=b.u;for(let i=0;i<60;i++){a.solid(me);a.update(t+=1/60,me)}
  assert.ok(u>.52&&u<.94&&b.u===u,'he rests with the blades out of the water');
  me.x+=40;for(let i=0;i<300;i++){a.solid(me);a.update(t+=1/60,me)}assert.ok(b.go>.95);
});
test('everybody aboard can be drawn: the act and the things exist, and he keeps the time of his boat',async()=>{
  const {props}=await import('../src/living/folk-props.js'),a=new Afloat(),list=a.people;assert.ok(list.length>90,`${list.length}`);
  for(const r of list){assert.ok(S.clips[r.act],r.act);for(const t of r.things)assert.ok(props[t]??boatProps[t],t);assert.ok(r.far>=250);assert.equal(r.fleet,a)}
  const row=list.filter(r=>r.act==='row');assert.equal(row.length,ROUNDS.length);assert.ok(row.every(r=>r.from.time!==undefined));
});
test('the men of a warship go with it, come into the town once, and leave with it',()=>{
  const ship=aboard('trireme',.62,9),in_=[],town={board:l=>in_.push(...l),leave:l=>{for(const r of l)in_.splice(in_.indexOf(r),1)}},plan=hullPlan('trireme',.62);
  for(let i=0;i<50;i++){ship.go({x:-6800+i,y:.05,z:3870,yaw:1.4,pitch:0,roll:.01},i/60);ship.board(town)}
  assert.equal(in_.length,ship.seats.length);assert.ok(in_.length>=8);
  for(const s of ship.seats){assert.ok(Math.hypot(s.x+6751,s.z-3870)<plan.L/2);assert.ok(Math.abs(s.y-.05-s.on.y)<.03)}
  assert.ok(in_.every(r=>Math.abs(r.fleet.t-49/60)<1e-9));ship.leave();assert.equal(in_.length,0);
});
test('a warship under way is solid for a swimmer, waits for him, and is gone from the water when it is put away',()=>{
  const ship=aboard('trireme',.62,9),town={board(){},leave(){}},plan=hullPlan('trireme',.62),a=afloat(),before=a.hulls.length,yaw=1.69,on=d=>({x:-6705+Math.sin(yaw)*d,y:.4,z:3868+Math.cos(yaw)*d});
  ship.go({x:-6705,y:.05,z:3868,yaw,pitch:0,roll:0},0);ship.board(town);ship.board(town);assert.equal(a.hulls.length,before+1);
  a._asked=-1;const o=a.solid(on(10)).find(o=>o===ship.hull.box);assert.ok(o&&o.cx===-6705&&o.halfD>plan.L*.4);
  assert.ok(!ship.free(on(plan.L/2+8))&&!ship.free(on(0))&&ship.free(on(plan.L/2+20))&&ship.free(on(-plan.L)));assert.ok(ship.free({...on(plan.L/2+8),y:1.7}),'on the beach he is not in the way');
  ship.leave();ship.leave();assert.equal(a.hulls.length,before);
});
test('no hull of the harbours is built with the old wooden men any more',async()=>{
  const {readFileSync}=await import('node:fs');for(const f of ['world/port-harbour.js','game/story-shore.js','world/port-kit.js'])assert.ok(!/crew:[1-9]/.test(readFileSync(new URL('../src/'+f,import.meta.url),'utf8')),f);
  assert.match(readFileSync(new URL('../src/world/port-model.js',import.meta.url),'utf8'),/crew:3,real:true/);
});
test('the mist of the first morning is no wall for a swimmer: it sinks before him, and from the beach it stands',async()=>{
  const {veil}=await import('../src/game/story-shore.js'),beach={x:-6663,z:3868},full=[3.2,4.4,5.6,7.5,10,13];
  full.forEach((h,i)=>assert.ok(Math.abs(veil(i,beach)-h)<1e-6,`${i}`));
  let last=null,most=0;for(let x=-6670;x>-6760;x-=.02){const now=full.map((_,i)=>veil(i,{x,z:3868}));if(last)most=Math.max(most,...now.map((h,i)=>Math.abs(h-last[i])));last=now}
  assert.equal(veil(0,{x:-6694,z:3870}),0);assert.equal(veil(1,{x:-6720,z:3862}),0);assert.ok(veil(0,{x:-6722,z:3868})>3.1,'and stands again behind him');assert.ok(most<.02,`${most}`);
});
