// Hands. "Character and npc hands are really weird", said the owner of the game,
// and the numbers agreed: fingers as stiff as boards, both hands alike and never
// moving, thumbs bent back, wrists turned through half a circle and more.
import {test} from 'node:test';import assert from 'node:assert/strict';
import {T,sexOf,person,reader} from './support/folk-rig.mjs';
import {dressed} from './support/hero-rig.mjs';
import {handRest,readHand,thighOf} from './support/hand-rig.mjs';
import {work} from '../src/living/folk-clips.js';
import {within} from '../src/living/hands.js';

const V=(...a)=>new T.Vector3(...a),SIDES=['L','R'],deg=180/Math.PI,WHO=['men','women'];
/** What a hand can do, with a little room for measuring. Knuckle, middle and end joint; the thumb's two joints; the wrist. */
const FINGER=[[-16,96],[-6,116],[-6,82]];
function human(H,what,{twist=66}={}){
  for(const [f,g] of H.fingers.entries()){
    if(!f){assert.ok(g.bends[0]<=64&&g.bends[1]<=80,`${what}: thumb bent ${g.bends.map(v=>v.toFixed(0))}`);continue}
    g.bends.forEach((v,j)=>assert.ok(v>=FINGER[j][0]&&v<=FINGER[j][1],`${what}: finger ${f} joint ${j} at ${v.toFixed(0)}`));
    if(g.bends[0]<60)assert.ok(Math.abs(g.spread)<33,`${what}: finger ${f} stands ${g.spread.toFixed(0)} to the side`);
  }
  const w=H.wrist;assert.ok(Math.abs(w.bent)<=68,`${what}: wrist bent ${w.bent.toFixed(0)}`);assert.ok(w.out>-26&&w.out<38,`${what}: wrist ${w.out.toFixed(0)} to the side`);assert.ok(Math.abs(w.twist)<=twist,`${what}: wrist turned ${w.twist.toFixed(0)}`);
}
/** Hanging: every finger a little bent, more so towards the little finger, the thumb beside the palm and not sticking out. */
function relaxed(H,what){
  const curl=H.fingers.slice(1).map(g=>g.bends[0]+g.bends[1]);
  assert.ok(curl.every(v=>v>14&&v<130),`${what}: curl ${curl.map(v=>v.toFixed(0))}`);assert.ok(curl[3]>curl[0]+3,`${what}: little finger ${curl[3].toFixed(0)}, forefinger ${curl[0].toFixed(0)}`);
  assert.ok(H.fingers[0].front>12,`${what}: the thumb lies ${H.fingers[0].front.toFixed(0)} before the palm`);
}
const table=async sex=>{const S=await sexOf(sex),{rig}=S,im=S.texture.image,W=im.width*4;return {S,rest:handRest(n=>rig.rest[rig.index[n]]),now:(row,n)=>{const o=row*W+12*rig.index[n];return new T.Matrix4().set(...im.data.subarray(o,o+12),0,0,0,1)},tool:(row,i)=>{const o=row*W+12*(rig.list.length+i);return new T.Matrix4().set(...im.data.subarray(o,o+12),0,0,0,1)}}};
const skinOf=S=>{let m;S.rig.scene.traverse(o=>{if(o.isSkinnedMesh&&(!m||o.geometry.attributes.position.count>m.geometry.attributes.position.count))m=o});return m.geometry.attributes.position.array};

for(const sex of WHO)test(`every movement of the ${sex} keeps to what fingers and wrists can do`,async()=>{
  const {S,rest,now}=await table(sex),wrong=[];
  for(const [name,c] of Object.entries(S.clips))for(let i=0;i<8;i++){
    const row=c.row+Math.floor(i*c.frames/8),drawn=name in work&&!/^(rise|sitRise)$/.test(name);
    for(const s of SIDES)try{human(readHand(s,rest,n=>now(row,n)),`${name} ${s} ${i}/8`,{twist:drawn?68:90})}catch(e){wrong.push(e.message)}
  }
  assert.equal(wrong.length,0,`${wrong.length} faults, first: ${wrong.slice(0,6).join('; ')}`);
});

for(const sex of WHO)test(`a hand of the ${sex} never jumps from one picture to the next`,async()=>{
  const {S,now}=await table(sex),wrong=[],turn=(row,n)=>new T.Quaternion().setFromRotationMatrix(now(row,n));
  // The strokes of mallet, mattock, stylus and pestle are quick; nothing else is.
  for(const [name,c] of Object.entries(S.clips))for(const s of SIDES){let old=null;for(let f=0;f<=c.frames;f++){const q=turn(c.row+f,s+'_Forearm').invert().multiply(turn(c.row+f,s+'_Hand')),a=old?q.angleTo(old)*deg:0;if(a>38)wrong.push(`${name} ${s} picture ${f}: ${a.toFixed(0)}`);old=q}}
  assert.deepEqual(wrong,[]);
});

for(const [sex,dress] of [['men','tunic'],['women','peplos']])test(`${sex}: hands hang at ease, live, differ and stay out of the thigh, over a whole stride`,async()=>{
  const {S,rest}=await table(sex),r=reader(S),ix=S.rig.index,now=n=>{const o=12*ix[n];return new T.Matrix4().set(...r.out.subarray(o,o+12),0,0,0,1)},P=n=>V().setFromMatrixPosition(S.rig.rest[ix[n]]),skin=skinOf(S),thigh={L:thighOf(skin,P('L_Thigh'),P('L_Calf')),R:thighOf(skin,P('R_Thigh'),P('R_Calf'))};
  const p=person({sex,dress},{act:'walk',was:'walk',speed:1.2}),seen={L:[],R:[]};let deep=-1,where='';
  for(let i=0;i<24;i++){
    p.phase=i/24;p.time=i/24*S.clips.walk.seconds;S.now=i/24*1.1;r.solve(p);
    for(const s of SIDES){
      const H=readHand(s,rest,now);human(H,`walk ${s} ${i}`);relaxed(H,`walk ${s} ${i}`);seen[s].push(H.fingers.slice(1).map(g=>g.bends[1]));
      for(const t of SIDES){const back=now(t+'_Thigh').invert();for(const [f,g] of H.fingers.entries())for(const [j,q] of g.joints.entries()){const d=thigh[t](q.clone().applyMatrix4(back))+(j?.006:.009);if(d>deep){deep=d;where=`${s} finger ${f} joint ${j} at ${i}/24`}}}
    }
  }
  assert.ok(deep<.004,`${where}: ${(deep*1000).toFixed(0)} mm inside the thigh`);
  for(const s of SIDES){const a=seen[s].map(v=>v[1]);assert.ok(Math.max(...a)-Math.min(...a)>2,`${s}: the fingers of a walking hand move only ${(Math.max(...a)-Math.min(...a)).toFixed(1)}`)}
  const apart=seen.L.reduce((n,v,i)=>n+v.reduce((m,x,k)=>m+Math.abs(x-seen.R[i][k]),0)/4,0)/24;assert.ok(apart>1.5,`left and right differ by ${apart.toFixed(1)} degrees only`);
});

// name, hand, tool, half the thickness of its shaft
const SHAFTS=[['sweep','L',0,.0125],['sweep','R',0,.0125],['pound','L',0,.017],['pound','R',0,.017],['chisel','L',1,.009],['chisel','R',0,.013],['guard','R',0,.0125],['lean','R',0,.0125],['walkStaff','R',0,.0125],['standStaff','R',0,.0125],['hoe','L',0,.0145],['hoe','R',0,.0145],['spin','L',1,.0065]];
for(const sex of WHO)test(`${sex}: a hand closes on what it holds, and no finger goes into it`,async()=>{
  const {S,rest,now,tool}=await table(sex),wrong=[];
  for(const [name,s,i,r] of SHAFTS){const c=S.clips[name];
    for(let k=0;k<6;k++){
      const row=c.row+Math.floor(k*c.frames/6),M=tool(row,i),o=V().setFromMatrixPosition(M),y=V().setFromMatrixColumn(M,1).normalize(),off=p=>{const v=p.clone().sub(o);return v.addScaledVector(y,-v.dot(y)).length()-r};
      const H=readHand(s,rest,n=>now(row,n));
      for(const [f,g] of H.fingers.entries()){
        const own=[[.009,.008,.0065],[.0075,.0065,.0055],[.0075,.0065,.0055],[.007,.006,.005],[.006,.005,.004]][f]; // the flesh over the bone, a little pressed
        let touch=1;for(let j=1;j<3;j++)for(const t of [.25,.6,.95]){const p=g.joints[j].clone().lerp(g.joints[j+1],t),d=off(p)-own[j];touch=Math.min(touch,d);if(d<-.004)wrong.push(`${name} ${s} ${k}: finger ${f} ${(-d*1000).toFixed(0)} mm inside`)}
        if(f&&touch>.008)wrong.push(`${name} ${s} ${k}: finger ${f} is ${(touch*1000).toFixed(0)} mm off`);
      }
    }
  }
  assert.equal(wrong.length,0,`${wrong.length} faults, first: ${wrong.slice(0,8).join('; ')}`);
});

test('men: who sits has his hands on the cloth over his thighs, not under it',async()=>{
  const {S,now}=await table('men');
  for(const [name,sides] of [['sit',SIDES],['sitTalk',['L']],['sitPoint',['L']]]){const c=S.clips[name];
    for(let k=0;k<12;k++){const row=c.row+Math.floor(k*c.frames/12),at=n=>V().setFromMatrixPosition(S.rig.rest[S.rig.index[n]]).applyMatrix4(now(row,n));
      for(const s of sides){const a=at(s+'_Thigh'),b=at(s+'_Calf'),h=at(s+'_Finger2'),high=h.y-(a.y+(b.y-a.y)*(h.z-a.z)/(b.z-a.z));assert.ok(high>.105&&high<.175,`${name} ${s} ${k}: the knuckles are ${(high*1000).toFixed(0)} mm above the bone, the cloth 100`)}}}
});

test('a bent back does not press the hands of an old man through his lap',async()=>{
  const {S}=await table('men'),r=reader(S),ix=S.rig.index,at=n=>{const o=12*ix[n];return V().setFromMatrixPosition(S.rig.rest[ix[n]]).applyMatrix4(new T.Matrix4().set(...r.out.subarray(o,o+12),0,0,0,1))};
  for(const stoop of [0,.12,.22]){const p=person({stoop},{act:'sit',was:'sit'});p.look.stoop=stoop;
    for(let i=0;i<8;i++){p.time=p.wasTime=S.now=i*2.3;r.solve(p);
      for(const s of SIDES){const a=at(s+'_Thigh'),b=at(s+'_Calf'),h=at(s+'_Finger2'),high=h.y-(a.y+(b.y-a.y)*(h.z-a.z)/(b.z-a.z));assert.ok(high>.10&&high<.19,`stoop ${stoop}, ${s} ${i}: the knuckles are ${(high*1000).toFixed(0)} mm above the bone, the cloth 100`)}}}
});

test('a speaker opens his hand, and the two beats of a sentence are not alike',async()=>{
  const {S,rest}=await table('men'),r=reader(S),ix=S.rig.index,now=n=>{const o=12*ix[n];return new T.Matrix4().set(...r.out.subarray(o,o+12),0,0,0,1)},shapes=[];
  const p=person({},{act:'stand',was:'stand',say:1,hand:1});
  for(let i=0;i<40;i++){p.beat=i*.25;p.time=i*.25;S.now=i*.25;r.solve(p);const H=readHand('R',rest,now);human(H,`says ${i}`,{twist:90});shapes.push(H.fingers.slice(1).map(g=>g.bends[1]))}
  const wide=[0,1,2,3].map(k=>Math.max(...shapes.map(v=>v[k]))-Math.min(...shapes.map(v=>v[k])));assert.ok(Math.max(...wide)>18,`the fingers of a speaker move ${wide.map(v=>v.toFixed(0))}`);
});

test('the people of the story, who go by a name and not by a number, have hands like everybody',async()=>{
  for(const sex of WHO){
    const {S}=await table(sex),r=reader(S),p=person({sex},{act:'idle',was:'idle',id:'story:black-1',say:1,hand:1,beat:2});S.now=3;r.solve(p);
    assert.ok(r.out.every(Number.isFinite),sex+': a joint is nowhere, and what hangs on it is not drawn');
  }
  const shape=new Float32Array(21).fill(NaN);assert.ok(within(shape).every(Number.isFinite));
});

// ---- Lykos
const lykos=async()=>{
  const {body,motion}=await dressed(),{pose}=body,rest=handRest(n=>{const b=pose.list[pose.at[n]];if(b)return new T.Matrix4().compose(b.P0,b.Q0,V(1,1,1));const f=fingerOf(pose,n);return f.rest});
  const now=n=>{const b=pose.list[pose.at[n]];if(b)return new T.Matrix4().compose(b.P,b.Q,V(1,1,1)).multiply(new T.Matrix4().compose(b.P0,b.Q0,V(1,1,1)).invert());const f=fingerOf(pose,n);return placed(pose,f).multiply(f.rest.clone().invert())};
  return {body,motion,pose,rest,now};
};
// Finger offsets are in the hand bone's local units (centimetres on this rig).
// The composed matrices below already use metres for all the other joints.
const fingerOf=(pose,n)=>{
  const m=/([LR])_Finger(\d)(\d?)/.exec(n);if(!pose.known){pose.known=new Map();for(const f of pose.fingers)pose.known.set(`${f.side}${f.n}${f.joint}`,f);for(const f of pose.fingers){f.over=f.joint?pose.known.get(`${f.side}${f.n}${f.joint-1}`):null;f.p=f.o.position.clone().multiplyScalar(pose.list[pose.at[f.side+'_Hand']].S)}
    for(const f of pose.fingers){const own=new T.Matrix4().compose(f.p,f.q0,V(1,1,1)),h=pose.list[pose.at[f.side+'_Hand']];f.rest=(f.over?f.over.rest.clone():new T.Matrix4().compose(h.P0,h.Q0,V(1,1,1))).multiply(own)}}
  return pose.known.get(m[1]+m[2]+(+m[3]||0));
};
const placed=(pose,f)=>{const h=pose.list[pose.at[f.side+'_Hand']];return (f.over?placed(pose,f.over):new T.Matrix4().compose(h.P,h.Q,V(1,1,1))).multiply(new T.Matrix4().compose(f.p,f.q??f.q0,V(1,1,1)))};
const go=(o,{speed=0,seconds=2,extra={},each})=>{
  const {motion:m,body}=o,dt=1/60;m.place(0,0,0,0,()=>0);body.reset();let z=0;
  for(let i=0;i<seconds*60;i++){z+=speed*dt;m.update(dt,{x:0,y:0,z,vx:0,vz:speed,vy:0,grounded:true,ground:()=>0,look:[0,0],...extra});m.hands?.(dt);if(i>seconds*20)each(i)}
};

test('Lykos: his hands hang at ease, live, differ and stay out of the thigh, standing, walking and running',async()=>{
  const o=await lykos(),{pose,rest,now,body}=o,pt=body.parts.body.geometry.userData.rest,at=n=>pose.list[pose.at[n]].P0,thigh={L:thighOf(pt,at('L_Thigh'),at('L_Calf')),R:thighOf(pt,at('R_Thigh'),at('R_Calf'))};
  for(const s of SIDES){
    const hand=rest[s],length=hand.fingers[2][3].distanceTo(hand.wrist);
    assert.ok(length>.14&&length<.22,`${s} wrist to middle fingertip ${length.toFixed(3)} m`);
  }
  for(const [what,speed] of [['stands',0],['walks',1.6],['runs',4.6],['sprints',7]]){
    const seen={L:[],R:[]},path={L:[],R:[]};let deep=-1,where='',nearest=1;
    go(o,{speed,seconds:3,each:i=>{for(const s of SIDES){const H=readHand(s,rest,now);human(H,`${what} ${s} ${i}`);if(speed<3)relaxed(H,`${what} ${s} ${i}`);seen[s].push(H.fingers.slice(1).map(g=>g.bends[1]));
      path[s].push(pose.P(s+'_Hand').clone());
      // Independent reconstruction from the skeleton. The last phalanx has
      // no tip bone, so compare direction there and measure its actual length.
      if(i%12===0){
        const {places}=pose[s+'hand'],turn=pose.Q(s+'_Hand').clone().multiply(pose.Q0(s+'_Hand').clone().invert());
        const at=i=>V().fromArray(places,i).applyQuaternion(turn).add(pose.P(s+'_Hand'));
        for(const [f,{joints}] of H.fingers.entries()){
          for(let j=0;j<3;j++)assert.ok(at(9*f+3*j).distanceTo(joints[j])<.0001,`${s} finger ${f} joint ${j} clearance disagrees with the bone`);
          const end=at(45+3*f).sub(joints[2]);
          assert.ok(end.length()>.012&&end.length()<.028&&end.angleTo(joints[3].clone().sub(joints[2]))<.01,`${s} fingertip ${f} points away from the bone`);
        }
      }
      const thumb=H.fingers[0].joints[3],index=H.fingers[1].joints;
      for(let j=0;j<3;j++){
        const line=new T.Line3(index[j],index[j+1]);
        nearest=Math.min(nearest,thumb.distanceTo(line.closestPointToPoint(thumb,true,V())));
      }
      for(const t of SIDES){const back=now(t+'_Thigh').invert();for(const [f,g] of H.fingers.entries())for(const [j,q] of g.joints.entries()){const d=thigh[t](q.clone().applyMatrix4(back))+(j?.006:.009);if(d>deep){deep=d;where=`${s} finger ${f} joint ${j}`}}}}}});
    // Thumb and finger each have about 7 mm of flesh over the bone.
    assert.ok(nearest>.014,`${what}: thumb only ${(nearest*1000).toFixed(1)} mm from forefinger`);
    let peak=0;
    for(const points of Object.values(path))for(let i=2;i<points.length;i++){
      const a=points[i].clone().add(points[i-2]).addScaledVector(points[i-1],-2);
      peak=Math.max(peak,a.length()*60*60);
    }
    // Continuous swing measured 21, 43 and 99 m/s² at these speeds. A shove
    // right at contact took the walking hand to 151 m/s².
    assert.ok(peak<(speed<3?30:speed<6?60:120),`${what}: wrist acceleration ${peak.toFixed(1)} m/s²`);
    if(process.env.SAY)console.log(what,{thighMM:deep*1000,thumbMM:nearest*1000,peak});
    assert.ok(deep<.004,`${what}: ${where} ${(deep*1000).toFixed(0)} mm inside the thigh`);
    for(const s of SIDES){const a=seen[s].map(v=>v[1]);assert.ok(Math.max(...a)-Math.min(...a)>1,`${what}: the ${s} hand moves only ${(Math.max(...a)-Math.min(...a)).toFixed(1)}`)}
    const apart=seen.L.reduce((n,v,i)=>n+v.reduce((m,x,k)=>m+Math.abs(x-seen.R[i][k]),0)/4,0)/seen.L.length;assert.ok(apart>1.5,`${what}: left and right differ by ${apart.toFixed(1)} degrees only`);
  }
});

test('Lykos: every gesture is within what a wrist can do; he points with one finger and greets with an open hand',async()=>{
  const {gestures}=await import('../src/game/hero-gestures.js'),o=await lykos(),{pose,body,rest,now,motion}=o,at={},pt=body.parts.body.geometry.userData.rest,to=n=>pose.list[pose.at[n]].P0,thigh={L:thighOf(pt,to('L_Thigh'),to('L_Calf')),R:thighOf(pt,to('R_Thigh'),to('R_Calf'))};
  for(const [name,g] of Object.entries(gestures)){
    if(/^(talk|listen|nod|shake|bow|take|about)$/.test(name))continue;let old=null;
    go(o,{seconds:g.time*1.5,each:()=>0});const n=Math.round(g.time*60),smooth=(x,a,b)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
    for(let i=0;i<=n;i++){const t=i/60,w=smooth(t,0,.28)*(1-smooth(t,g.time-.35,g.time));motion.gesture=p=>g.draw(p,Math.min(1,t/g.time),w,motion);motion.update(1/60,{x:0,y:0,z:0,vx:0,vz:0,vy:0,grounded:true,ground:()=>0,look:[0,0]});motion.hands?.(1/60);
      const H=readHand('R',rest,now);human(H,`${name} ${(i/n).toFixed(2)}`,{twist:70});
      for(const [side,hand] of [['R',H],['L',readHand('L',rest,now)]])for(const s of SIDES){
        const back=now(s+'_Thigh').invert(),deep=Math.max(...hand.fingers.flatMap(g=>g.joints.map(q=>thigh[s](q.clone().applyMatrix4(back)))))+.007;
        assert.ok(deep<.004,`${name} ${(i/n).toFixed(2)}: ${side} fingers ${(deep*1000).toFixed(0)} mm inside the ${s} thigh`);
      }
     if(i===Math.round(n*.55))at[name]=H;
      const q=new T.Quaternion().setFromRotationMatrix(now('R_Hand'));if(old)assert.ok(q.angleTo(old)*deg<34,`${name} ${(i/n).toFixed(2)}: the hand jumps by ${(q.angleTo(old)*deg).toFixed(0)}`);old=q}
    motion.gesture=null;
  }
  const curl=(H,f)=>H.fingers[f].bends[0]+H.fingers[f].bends[1];
  assert.ok(curl(at.point,1)<40&&curl(at.point,2)>90&&curl(at.point,4)>90,`pointing: ${[1,2,3,4].map(f=>curl(at.point,f).toFixed(0))}`);
  assert.ok([1,2,3,4].every(f=>curl(at.wave,f)<45),`greeting: ${[1,2,3,4].map(f=>curl(at.wave,f).toFixed(0))}`);
});

test('the skin of his forearm turns with the hand along its whole length',async()=>{
  const {body,motion}=await dressed(),{pose}=body;motion.place(0,0,0,0,()=>0);
  pose.rest();const F=pose.P('L_Hand').clone().sub(pose.P('L_Forearm')).normalize();pose.bend('L_Hand',F,1);pose.write();
  const [half,all]=pose.long[0].bones.map(b=>2*Math.acos(Math.min(1,Math.abs(b.quaternion.w))));assert.ok(Math.abs(half-.5)<.02&&Math.abs(all-1)<.02,`${half} ${all}`);
  // Hand and arm are one mesh and one picture (hero-skin.js): no cuff, and no seam to colour over.
  assert.equal(body.parts.hands,body.parts.body);
  const p=body.parts.body.geometry.userData.rest,H=pose.list[pose.at.L_Hand].P0;let fine=0;for(let i=0;i<p.length;i+=3)if(p[i]>H.x)fine++;assert.ok(fine>2000,'fine hands: '+fine);
});

test('Lykos: the wrist settles with his last step when forward input ends',async()=>{
  const {body,motion:m}=await dressed(),dt=1/60,path={L:[],R:[]};let z=0,peak=0;
  m.place(0,0,0,0,()=>0);body.reset();
  for(let i=0;i<200;i++){
    const vz=i<=160?1.6:0;z+=vz*dt;
    m.update(dt,{x:0,y:0,z,vx:0,vz,vy:0,grounded:true,ground:()=>0,look:[0,0]});m.hands(dt);
    if(i<148)continue;
    for(const s of SIDES){
      const a=path[s];a.push(body.pose.P(s+'_Hand').clone());
      if(a.length>=3)peak=Math.max(peak,a.at(-1).clone().add(a.at(-3)).addScaledVector(a.at(-2),-2).length()/dt**2);
    }
  }
  // Switching off the shoulder offset on the first stopped frame caused a 210 m/s² spike.
  assert.ok(peak<85,`stopping wrist acceleration ${peak.toFixed(1)} m/s²`);
});

test('Lykos: the fingers close on the strap without entering the wool beneath it',async()=>{
  const {gestures}=await import('../src/game/hero-gestures.js'),g=gestures.bag;
  const {body,motion:m}=await dressed(),p=body.pose,dt=1/60;
  m.place(0,0,0,0,()=>0);body.reset();
  const ray=new T.Ray(V(),V(0,0,-1)),a=V(),b=V(),c=V(),hit=V(),tip=V(),turn=new T.Quaternion();
  let nearest=Infinity,when=0,hits=0;
  for(let i=0;i<=50;i++){
    const t=i*dt;
    m.gesture=o=>g.draw(o,t/g.time,Math.min(t/.28,1),m);
    m.update(dt,{x:0,y:0,z:0,vx:0,vz:0,vy:0,grounded:true,ground:()=>0,look:[0,0]});
    body.follow(dt,m);m.hands(dt);p.write();
    if(t<.46)continue;
    // Look straight at the chest and compare the fingertips with the outer
    // face of the moving tunic. The strap itself sits above that face.
    const shirt=body.parts.chiton,P=shirt.userData.points(),ix=shirt.geometry.index;
    turn.copy(p.Q('R_Hand')).multiply(p.Q0('R_Hand').clone().invert());
    for(let f=0;f<5;f++){
      tip.fromArray(p.Rhand.places,45+3*f).applyQuaternion(turn).add(p.P('R_Hand'));
      ray.origin.set(tip.x,tip.y,1);
      let front=-Infinity;
      for(let j=0;j<ix.count;j+=3){
        a.fromArray(P,3*ix.getX(j));b.fromArray(P,3*ix.getX(j+1));c.fromArray(P,3*ix.getX(j+2));
        if(ray.intersectTriangle(a,b,c,false,hit))front=Math.max(front,hit.z);
      }
      if(Number.isFinite(front))hits++;
      if(tip.z-front<nearest){nearest=tip.z-front;when=t}
    }
  }
  if(process.env.SAY)console.log('strap',{nearestMM:1000*nearest,when,hits});
  assert.ok(hits>80,'the fingertips pass in front of the shirt');
  assert.ok(nearest>.006,`tip only ${(nearest*1000).toFixed(1)} mm before the tunic at ${when.toFixed(2)} s`);
});

// A convincing palm silhouette can still be a closed fist in mid-air.
// Compare skinned fingers to the actual triangles of the lifted leather.
for(const settle of [120,180])test('the grasp follows the leather through the shrug and lets go after '+settle+' settling frames',async()=>{
  const {gestures}=await import('../src/game/hero-gestures.js'),g=gestures.bag;
  const {body,motion:m}=await dressed(),p=body.pose,dt=1/60;
  m.place(0,0,0,0,()=>0);body.reset();
  const hand=body.root.getObjectByName('hero-hands')??body.parts.hands??body.parts.body;
  const band=body.parts.strap,skin=hand.geometry.attributes.skinIndex;
  const samples=[];
  for(let i=0;i<skin.count;i++)if(/R_Finger/.test(hand.skeleton.bones[skin.getX(i)].name))samples.push(i);
  assert.ok(samples.length>1000);
  const point=V(),near=V(),tri=new T.Triangle(),box=new T.Box3();
  const read=(mesh,i)=>mesh.getVertexPosition(i,V()).applyMatrix4(mesh.matrixWorld);
  for(let i=-settle;i<=140;i++){
    const t=i*dt;
    if(i>=0)m.gesture=o=>g.draw(o,t/g.time,Math.min(t/.28,1),m);
    m.update(dt,{x:0,y:0,z:0,vx:0,vz:0,vy:0,grounded:true,ground:()=>0,look:[0,0]});
    body.follow(dt,m);m.hands(dt);p.write();
    if(![48,57,69,78,90,136].includes(i))continue;
    body.root.updateMatrixWorld(true);hand.skeleton.update();band.skeleton.update();
    const pads=samples.map(j=>read(hand,j)),bounds=new T.Box3().setFromPoints(pads).expandByScalar(.03);
    const {index,attributes,drawRange}=band.geometry;
    const leather=Array.from({length:attributes.position.count},(_,j)=>read(band,j));
    const edge=new T.Ray(),hit=V(),fingers=new Map(samples.map((id,i)=>[id,pads[i]]));
    const adjacent=[];
    const skinIndex=hand.geometry.index;
    for(let j=0;j<skinIndex.count;j+=3){
      const u=fingers.get(skinIndex.getX(j)),v=fingers.get(skinIndex.getX(j+1)),w=fingers.get(skinIndex.getX(j+2));
      if(u&&v&&w)adjacent.push([u,v,w,new T.Box3().setFromPoints([u,v,w])]);
    }
    let gap=.1;
    for(let j=drawRange.start;j<Math.min(index.count,drawRange.start+drawRange.count);j+=3){
      tri.set(leather[index.getX(j)],leather[index.getX(j+1)],leather[index.getX(j+2)]);
      box.setFromPoints([tri.a,tri.b,tri.c]);
      if(!box.intersectsBox(bounds))continue;
      for(const [a,b,c,face] of adjacent){
        if(!box.intersectsBox(face))continue;
        for(const [u,v] of [[a,b],[b,c],[c,a]]){
          edge.origin.copy(u);edge.direction.subVectors(v,u).normalize();
          assert.ok(!edge.intersectTriangle(tri.a,tri.b,tri.c,false,hit)||hit.distanceToSquared(u)>=u.distanceToSquared(v),'finger enters strap at '+t);
        }
      }
      for(const q of pads){
        box.clampPoint(q,point);if(point.distanceToSquared(q)>=gap*gap)continue;
        tri.closestPointToPoint(q,near);gap=Math.min(gap,q.distanceTo(near));
      }
    }
    assert.ok(i===136?gap>.05:gap<.01,'grip at '+t+' s, gap '+gap+' m');
  }
});
