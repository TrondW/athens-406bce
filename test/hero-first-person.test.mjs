import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3} from 'three';
import {climbLab,X,Z} from './support/climb-lab.mjs';
import {sampleHand,takes} from '../src/game/hero-handcraft.js';
import {LEAST,MOST} from '../src/living/hands.js';
import {SEAT} from '../src/game/hero-grips.js';
import {inside} from '../src/game/hero-clear.js';

test('Handcraft keys, including fractional and final frames, stay within the receiving joints',()=>{
  assert.equal(Object.keys(takes).length,64);
  let offset=0;
  for(const [name,take] of Object.entries(takes)){
    assert.equal(take.offset,offset,name);
    offset+=24*(Math.ceil((take.frames-1)/3)+1);
    for(let t=0;t<=take.frames;t+=.5){
      const a=sampleHand(name,t);
      assert(a.every(Number.isFinite),name);
      for(let i=0;i<21;i++)assert(a[i]>=LEAST[i]&&a[i]<=MOST[i],name);
    }
  }
  assert.notDeepEqual(sampleHand('Handle',38),sampleHand('Handle',120));
  assert.equal(takes.TakeHold.events.Load,77);
});

const {w,hero:h,build,place,rig}=await climbLab(),m=h.motion,p=m.pose;
function start(){
  build([]);place();w.eyeBody='full';w.setThirdPerson(false,{asked:true});w.pitch=-.34;
}
test('a visible body without chase steering, even while looking down',()=>{
  start();
  const yaw=w.yaw;
  rig.down('KeyW');
  for(let i=0;i<150;i++){
    w.pitch=-.1-i*.008;
    w.update(1/60);
    assert(h.visible&&h.leads&&!h.seen);
    assert.equal(w.yaw,yaw);
    assert(Number.isFinite(w.engine.camera.position.y));
    assert(Math.hypot(w.engine.camera.position.x-w.worldPos.x,w.engine.camera.position.z-w.worldPos.z)<w.playerRadius);
  }
  assert(h.now>1.6&&h.now<2);
  rig.up('KeyW');
  for(let i=0;i<120;i++)w.update(1/60);
});
test('inspection solves both wrists without a frame flip or a hand going through the body',()=>{
  start();assert(h.inspect());
  const last={};let seen=false;
  for(let i=0;i<280;i++){
    w.update(1/60);
    for(const s of ['L','R']){
      const q=p.Q(s+'_Hand');
      if(last[s])assert(q.angleTo(last[s])<.21,s+' '+i);
      last[s]=q.clone();
      assert(inside(p,s).deep<.006);
      assert(Math.abs(p.wrist(s,{}).turn)<1.08);
    }
    if(p.hold('L').y>1.28&&p.hold('R').y>1.28)seen=true;
  }
  assert(seen);assert(!h.inspection);
});
test('changing view during movement preserves the foot clock',()=>{
  start();rig.down('KeyW');
  for(let i=0;i<75;i++)w.update(1/60);
  const before=m.phase;
  w.setThirdPerson(true,{asked:true});
  assert(Math.abs(before-m.phase)<.06);
  rig.up('KeyW');
});

test('crouching at a wall never reaches through to its far side',()=>{
  for(const width of [.075,.35]){
    start();
    build([[0,.42+width,3,width,2.3,'wall']]);
    w.isCrouching=true;
    rig.down('KeyW');
    let front=-Infinity;
    for(let i=0;i<115;i++){
      w.update(1/60);
      for(const side of ['L','R']){
        const hand=p.list[p.at[side+'_Hand']],f=p[side+'hand'];
        const rotation=hand.Q0.clone().invert().premultiply(hand.Q);
        const v=hand.P.clone();
        for(let j=0;j<f.places.length;j+=3){
          v.fromArray(f.places,j).applyQuaternion(rotation).add(hand.P);
          const z=m.z+m.scale*(v.z*Math.cos(m.yaw)-v.x*Math.sin(m.yaw));
          front=Math.max(front,-1900-z+(j<45?.012:.007));
        }
      }
    }
    rig.up('KeyW');w.isCrouching=false;
    assert(front<=.422,'front of hand '+front+' at wall .42');
  }
});

test('an edge can be left on the open side but not into a slot narrower than his shoulders',()=>{
  start();
  for(const gap of [.56,1.02]){
    const world=build([[0,0,1.7,.335,.59,'court:bench'],[0,.335+gap+.34,4,.34,2.7,'house']]);
    const bench=world._collect(-1501,-1499,-1901,-1899).find(o=>o.tag==='court:bench');
    w.perch=bench;
    assert.equal(w._roomBelow(bench,-1500,-1900.4,0,1.7),gap>.84);
    assert(w._roomBelow(bench,-1500,-1899.6,0,1.7));
    w.perch=null;
  }
});

test('holding jump lets both hands take the weight before pulling up',()=>{
  start();
  build([[0,2,3,1.5,1.6,'wall']]);
  rig.down('Space');
  for(let i=0;i<60;i++)w.update(1/60);
  const c=h.vault?.climb;
  assert(c?.hanging);
  const at=w.worldPos.clone(),hands=['L','R'].map(side=>p.hold(side));
  for(let i=0;i<45;i++){
    w.update(1/60);
    assert(w.worldPos.distanceTo(at)<.001);
    for(const [j,side] of ['L','R'].entries())assert(p.hold(side).distanceTo(hands[j])<.015);
  }
  rig.up('Space');
  for(let i=0;i<120;i++)w.update(1/60);
  assert(!h.vault&&w._isGrounded&&Math.abs(w._feetY-1.6)<.02);
});

test('practice preserves the hilt, switches blades and draws in at a closed door',async()=>{
  const {Practice}=await import('../src/game/hero-practice.js');
  start();
  const layer=h.practice=new Practice(h),strikes=[];
  layer.onStrike=(kind,cut)=>strikes.push(kind+' '+cut);
  const advance=n=>{
    for(let i=0;i<n;i++){
      w.update(1/60);
      const blade=layer.items[layer.kind];
      if(blade.visible)assert(blade.position.distanceTo(p.hold('R',undefined,.015+SEAT-.0145))<.002,[i,layer.state,layer.weight,blade.position.toArray(),p.hold('R',undefined,.015+SEAT-.0145).toArray()].join(' '));
    }
  };
  try{
    assert(layer.request('sword'));advance(53);
    assert(layer.request('light'));advance(17);
    assert(layer.request('light'));advance(62);
    assert(layer.request('guard'));advance(18);
    assert(layer.request('light'));advance(18);layer.request('release');advance(24);
    assert.deepEqual(strikes,['sword light','sword returnCut','sword counter']);
    assert(layer.request('heavy'));advance(65);
    assert.equal(strikes.at(-1),'sword heavy');
    assert(layer.request('knife'));advance(90);
    assert.equal(layer.kind,'knife');
    assert(!layer.items.sword.visible&&layer.items.knife.visible);
    build([[0,.53,2,.09,2.5,'wall']]);advance(8);
    assert(!layer.request('heavy'));
    const item=layer.items.knife;
    const tip=item.position.clone().set(0,.287,0).applyQuaternion(item.quaternion).add(item.position);
    assert(Math.max(item.position.z,tip.z)<.44,tip.z);
    w.setThirdPerson(true);advance(1);
    assert.equal(layer.state,'rest');assert(!item.visible);
  }finally{h.practice=null}
});

test('the lens crosses risers smoothly without changing the planted sole',async()=>{
  const {measure,stairs}=await import('./support/feel.mjs');
  for(const fps of [30,60,90]){
    start();
    for(const [gait,rise] of [['walk',0],['jog',.17],['walk',-.14]]){
      const r=measure(rig,gait,{eyes:true,fps,land:stairs(rise)});
      const why=[gait,rise,fps,r.where].join(' ');
      assert(h.embodied,why);
      assert(r.camRipple<1.2,why+' ripple '+r.camRipple+' cm');
      assert(r.camJerk<5,why+' vertical acceleration '+r.camJerk);
      assert(r.slide<2,why+' slip '+r.slide+' cm');
      assert(r.lift!=null&&r.lift<.12,why+' start '+r.lift);
    }
  }
});

test('one running step needs a continuous wall and a free hand',async()=>{
  const {wallStep}=await import('../src/game/hero-wall-step.js');
  start();
  w.velocity.set(0,0,-4.2);
  w._codes.add('Space');
  try{
    for(const sign of [-1,1]){
      build([[sign*.66,0,.2,.6,3,'wall']]);
      assert.equal(wallStep(h),null);
      build([[sign*.66,0,.2,6,1,'bench']]);
      assert.equal(wallStep(h),null);
      build([[sign*5.46,0,5,6,3,'house']]);
      assert.equal(wallStep(h),null);
      build([[sign*.66,0,.2,6,3,'door:example']]);
      assert.equal(wallStep(h),null);
      build([[sign*.66,0,.2,6,3,'wall']]);
      assert.equal(wallStep(h)?.side,sign<0?'L':'R');
      assert.equal(wallStep({...h,embodied:true,speed:4.2,held:{id:'jug'}}),null);
    }
  }finally{w._codes.delete('Space');w.velocity.set(0,0,0)}
});

test('holding reverse keeps his chest facing the view through the stop',()=>{
  for(const fps of [30,60,90]){
    start();
    rig.down('KeyS');
    try{
      for(let i=0;i<fps*2.5;i++){
        if(i===Math.floor(fps*1.65))rig.up('KeyS');
        w.update(1/fps);
        const gap=m.yaw-w.yaw-Math.PI;
        assert(Math.cos(gap)>.995,'reverse turned him at '+fps+' Hz, step '+i);
      }
    }finally{rig.up('KeyS')}
  }
});

test('the near door ring takes the hand before the door moves, distant doors stay immediate',()=>{
  for(const fps of [30,60,90]){
    start();
    for(let i=0;i<fps;i++)w.update(1/fps);
    const leaf=new Group();
    leaf.position.set(.898,.04,-.12);
    leaf.userData.outerRing={at:new Vector3(-.6444,1.25,.093),wire:.009};
    const e={spec:{x:X,z:Z-2,rotY:0},floorY:0,shell:{rightDoor:leaf},forceOpen:true,doorOpenT:0};
    assert.equal(h.pushDoor(e),false);
    assert(!e.handLead);
    e.spec.z=Z-.51;
    assert(h.pushDoor(e));
    let contact=0;
    for(let i=0;i<fps;i++){
      w.update(1/fps);
      if(h.doorReach?.gap<.01&&i/fps<e.handLead)contact++;
    }
    assert(contact/fps>=.08,'contact lasted '+contact+'/'+fps);
    assert(!h.doorReach);
  }
});

test('the passing wall supports the drawn hand on either side without swallowing the wrist',()=>{
  const {root,parts}=h.body,skin=root.getObjectByName('hero-hands')??parts.hands??parts.body;
  const index=skin.geometry.attributes.skinIndex,point=new Vector3(),vertices=[];
  for(let j=0;j<index.count;j++){
    if(/Hand|Finger|Forearm/.test(skin.skeleton.bones[index.getX(j)].name))vertices.push(j);
  }
  assert(vertices.length>100);
  for(const sign of [-1,1])for(const dist of [.46,.39,.54]){
    start();
    build([[sign*(dist+.2),0,.2,14,3.7,'wall']]);
    const edge=X+sign*dist;
    let closest=Infinity,planted=0;
    try{
      for(let i=0;i<150;i++)w.update(1/60);
      for(let i=0;i<146;i++){
        if(i===14){w.keys.add('w');w.keys.add('shift')}
        if(i===108){w._codes.add('Space');w._jumpBufferTimer=.13}
        w.update(1/60);
        if(!h.wallStep)continue;
        root.updateMatrixWorld(true);skin.skeleton.update();
        let gap=Infinity;
        for(const j of vertices){
          skin.getVertexPosition(j,point).applyMatrix4(skin.matrixWorld);
          gap=Math.min(gap,(edge-point.x)*sign);
        }
        const {side,t}=h.wallStep;
        if(t>.15&&t<.32){
          const hand=p.list[p.at[side+'_Hand']];
          const n=p[side+'hand'].palm.clone().applyQuaternion(hand.Q0.clone().invert()).applyQuaternion(hand.Q);
          assert(sign*(n.x*Math.cos(m.yaw)+n.z*Math.sin(m.yaw))>.7,'palm points away from support');
        }
        if(gap<.015)planted++;
        closest=Math.min(closest,gap);
      }
    }finally{w._codes.delete('Space');w.keys.clear()}
    const why='wall '+sign*dist+' gap '+closest+' duration '+planted;
    assert(closest>=-.001&&planted>=5,why);
  }
});

test('a running 1.6 m drop settles with the knees and keeps the trailing ankle airborne',()=>{
  for(const fps of [30,60,90]){
    start();
    const top=build([[0,0,1.5,1.5,1.6,'wall']])._collect(X-2,X+2,Z-2,Z+2).find(b=>b.maxY===1.6);
    w.worldPos.x=X;w.worldPos.z=Z;w.perch=top;w._feetY=1.6;w._velY=0;w._isGrounded=true;
    for(let i=0;i<fps*2;i++)w.update(1/fps);
    const eye=w.engine.camera.position,base=eye.y-w._feetY;
    let first=null,dip=0,at=0;
    try{
      for(let i=0;i<fps*3;i++){
        if(i===Math.floor(.30*fps))w.keys.add('w');
        if(i===Math.floor(.83*fps))w.keys.add('shift');
        w.update(1/fps);
        if(w._feetY>.001||!w._isGrounded)continue;
        if(first==null){
          first=i;
          assert(Math.max(p.P('L_Foot').y,p.P('R_Foot').y)>.145,'both ankles snapped down at '+fps);
        }
        if(base-eye.y>dip){dip=base-eye.y;at=(i-first)/fps}
        if(i-first<.18*fps){
          for(const side of ['L','R'])assert(Math.abs(p.wrist(side).bent)<.41,'folded wrist at '+fps);
        }
      }
    }finally{w.keys.clear()}
    assert(first!=null&&at>.075&&at<.23&&dip>.165&&dip<.31,[fps,at,dip].join(' '));
    assert(Math.abs(eye.y-base)<.04);
  }
});

test('when drinking, the little fingers meet without crossing through each other',()=>{
  start();w.pitch=-.66;
  const {root,parts}=h.body,skin=parts.hands;
  const index=skin.geometry.attributes.skinIndex,point=new Vector3(),vertices=[];
  for(let i=0;i<index.count;i++){
    const bone=skin.skeleton.bones[index.getX(i)].name;
    if(/Hand|Finger/.test(bone))vertices.push([i,bone.includes('_L_')]);
  }
  for(let i=0;i<150;i++)w.update(1/60);
  assert(h.hands('drink',[],{again:true}));
  for(let i=0;i<348;i++){
    w.update(1/60);
    if(i<54||i>177||i%2)continue;
    root.updateMatrixWorld(true);skin.skeleton.update();
    let left=Infinity,right=-Infinity;
    const inv=root.matrixWorld.clone().invert().multiply(skin.matrixWorld);
    for(const [j,isLeft] of vertices){
      skin.getVertexPosition(j,point).applyMatrix4(inv);
      if(isLeft)left=Math.min(left,point.x);else right=Math.max(right,point.x);
    }
    const gap=left-right;
    assert(gap>=-.002&&gap<.007,'palm separation '+gap+' at '+i);
  }
});

test('the practice knucklebone lands inside the open bag and the flap closes back on its seam',async()=>{
  start();w.pitch=-1.17;h.waits=20;
  for(let i=0;i<150;i++)w.update(1/60);
  const {Practice}=await import('../src/game/hero-practice.js');
  const {GRIPS}=await import('../src/game/hero-pinch.js');
  const layer=h.practice=new Practice(h);
  const props=m.jolt.props,bag=h.body.root.getObjectByName('hero-bag');
  await props.load();
  const tab=bag.userData.coverTab,rest=tab.clone();
  const closed=bag.geometry.attributes.position.array.slice();
  let fromFloor=false,unlatched=false,stored=false;
  try{
    assert(layer.request('pickup'),JSON.stringify([h.now,h.gesture?.name,h.inspection?.t,w._isGrounded,h.locked,m.y,w._groundYAt(m.x,m.z)]));
    const piece=props._mesh('R','bit'),centre=new Vector3(...GRIPS.bit.at);
    for(let i=0;i<245;i++){
      w.update(1/60);
      const t=h.gesture?.t??0;
      if(t>.25&&t<.9)fromFloor||=piece.visible;
      if(t>2.74&&t<2.96){
        assert(tab.y>rest.y+.16);
        unlatched=true;
      }
      if(t>2.90&&t<2.95){
        const local=centre.clone().multiply(piece.scale).applyQuaternion(piece.quaternion).add(piece.position).sub(bag.position);
        assert(piece.visible);
        if(local.y<0&&Math.hypot(local.x,local.z)<.02)stored=true;
      }
    }
    assert(fromFloor&&unlatched&&stored,'pickup, opening, deposit '+[fromFloor,unlatched,stored]);
    assert(!piece.visible);
    assert(tab.distanceTo(rest)<1e-6);
    assert.deepEqual(bag.geometry.attributes.position.array,closed);
  }finally{h.practice=null}
});

test('a running jump gives the arms back to the stride without a one-frame snap',()=>{
  for(const fps of [30,60,90]){
    start();h.waits=99;w.pitch=-.76;
    for(let i=0;i<fps*2.5;i++)w.update(1/fps);
    const prev=['L','R'].map(s=>({s,q:p.Q(s+'_Hand').clone(),point:p.hold(s),velocity:new Vector3()}));
    let air=false,land=null,turn=0,speed=0,delta=0;
    try{
      for(let i=0;i<fps*3;i++){
        if(i===Math.round(fps*.30))w.keys.add('w');
        if(i===Math.round(fps*25/30))w.keys.add('shift');
        if(i===Math.round(fps*44/30))w._jumpBufferTimer=.13;
        w.update(1/fps);
        if(!w._isGrounded)air=true;
        if(air&&w._isGrounded&&land===null)land=i;
        for(const a of prev){
          const q=p.Q(a.s+'_Hand'),pt=p.hold(a.s);
          const v=new Vector3().subVectors(pt,a.point).multiplyScalar(fps);
          if(land!==null&&(i-land)/fps>.19&&(i-land)/fps<.4){
            speed=Math.max(speed,v.length());
            delta=Math.max(delta,v.distanceTo(a.velocity));
            turn=Math.max(turn,q.angleTo(a.q)*fps);
          }
          a.velocity.copy(v);a.q.copy(q);a.point.copy(pt);
        }
      }
      assert(land!==null&&speed>0);
      assert(speed<8&&turn<22&&delta<4,JSON.stringify({fps,land,speed,turn,delta}));
    }finally{w.keys.clear()}
  }
});

test('one story cue, three distinct knuckle contacts with a short first rebound',()=>{
  for(const fps of [30,60,90]){
    start();
    for(let i=0;i<fps;i++)w.update(1/fps);
    const cues=[],samples=[];
    assert(h.hands('knock',[],{again:true,taken:()=>cues.push(h.gesture.t)}));
    for(let i=0;i<fps*3;i++){
      w.update(1/fps);
      if(h.gesture?.name==='knock')samples.push([h.gesture.t,p.hold('R').z]);
    }
    assert.equal(cues.length,1);
    assert.ok(Math.abs(cues[0]-.74)<.05);
    const at=t=>samples.reduce((a,b)=>Math.abs(a[0]-t)<Math.abs(b[0]-t)?a:b)[1];
    const hits=[.74,.97,1.21].map(at),back=[.84,1.085,1.405].map(at);
    assert.ok(Math.max(...hits)-Math.min(...hits)<.015,String(hits));
    assert.ok(Math.min(...hits)-Math.max(...back)>.035,String(back));
    assert.ok(back[0]>back[1]&&back[1]>back[2],String(back));
  }
});

test('a pushed ring only leads the hand for the first three centimetres, on either side',()=>{
  for(const side of ['L','R'])for(const fps of [30,60,90]){
    start();
    for(let i=0;i<fps;i++)w.update(1/fps);
    const leaf=new Group(),sign=side==='R'?1:-1;
    leaf.position.set(sign*.898,.04,-.12);
    leaf.userData.outerRing={at:new Vector3(-sign*.6444,1.25,.093),wire:.009};
    h.play('wrist');h.gesture.idle=true;h.gesture.t=3.3;
    const shell={[sign>0?'rightDoor':'leftDoor']:leaf};
    const e={spec:{x:X,z:Z-.51,rotY:0},floorY:0,shell,forceOpen:true,doorOpenT:0};
    assert(h.pushDoor(e));
    assert.equal(e.pushedLeaf,sign);
    for(let i=0;i<Math.floor(fps*.39);i++)w.update(1/fps);
    assert(!h.gesture,'idle wrist motion still fighting the grip');
    assert(h.doorReach.gap<.01,'grip off by '+h.doorReach.gap);
    leaf.rotation.y=-sign*.025;
    w.update(1/fps);
    assert(!h.doorReach.release);
    leaf.rotation.y=-sign*.05;
    w.update(1/fps);
    const released=h.doorReach.release;
    assert.ok(released);
    const at=h.doorReach.at.clone();
    for(let i=0;i<fps*.18;i++){
      leaf.rotation.y-=sign/fps;
      w.update(1/fps);
      assert.equal(h.doorReach.release,released);
      assert.ok(at.equals(h.doorReach.at));
    }
    for(let i=0;i<fps*.4;i++)w.update(1/fps);
    assert(!h.doorReach);
  }
});

test('the drawn knuckles strike the latch stile three times and clear the bronze',()=>{
  const {root,parts}=h.body,skin=root.getObjectByName('hero-hands')??parts.hands??parts.body;
  const index=skin.geometry.attributes.skinIndex,v=new Vector3(),vertices=[];
  for(let j=0;j<index.count;j++){
    const name=skin.skeleton.bones[index.getX(j)].name;
    if(/Hand|Finger/.test(name)&&!name.includes('_L_'))vertices.push(j);
  }
  assert(vertices.length>100);
  for(const dist of [.46,.515,.54]){
    build([[.4505,dist+.12,.4475,.073,2.54,'door:example'],[-.4505,dist+.12,.4475,.073,2.54,'door:example']]);
    place();w.eyeBody='full';w.setThirdPerson(false,{asked:true});w.pitch=-.32;
    for(let i=0;i<60;i++)w.update(1/60);
    assert(h.hands('knock',[],{again:true}));
    for(let i=1;i<=180;i++){
      w.update(1/60);
      if(![44,50,58,65,73].includes(i))continue;
      root.updateMatrixWorld(true);skin.skeleton.update();
      let gap=Infinity,at,edge=-Infinity;
      for(const j of vertices){
        skin.getVertexPosition(j,v).applyMatrix4(skin.matrixWorld).sub(w.worldPos);
        const g=dist+.12-.0575+v.z;
        if(g<gap){gap=g;at=v.x}
        edge=Math.max(edge,v.x);
      }
      if(i===50||i===65)assert(gap>.02,'rebound '+gap);
      else{
        assert(gap>=-.003&&gap<.006,'contact '+gap+' at '+dist);
        assert(at>.003&&at<.133,'missed stile '+at);
        assert(edge<.15,'over bronze '+edge);
      }
    }
  }
});
