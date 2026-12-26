// What he does at an edge: a jump pressed some steps before a wall is remembered, one that is too high he reaches up, one he runs into he
// meets with his hands, and off a high one he goes without a leg in the stone. And a jar comes from the ground and goes back there.
import test from 'node:test';
import assert from 'node:assert/strict';
import {climbLab,X,Z} from './support/climb-lab.mjs';
const lab=await climbLab(),{rig,w,hero,build,wall,place}=lab,m=hero.motion,p=m.pose,world=n=>{const q=p.P(n),o=m.toWorld(q.x,q.z,{});return [Z-o.z,m.y+q.y*m.scale,o.x-X]};
const keys=['KeyW','ShiftLeft','AltLeft','Space'],up=()=>{for(const k of keys)rig.up(k)};
const press=(far,how,at,high=.92)=>{
  wall(high,2,{at});place();if(how!=='stand'){rig.down('KeyW');if(how==='stroll')rig.down('AltLeft')}for(let i=0;i<400&&at-(Z-w.worldPos.z)>far;i++)w.update(1/60);
  rig.down('Space');let climbed=false,hop=0;for(let i=0;i<200;i++){w.update(1/60);if(i===3)up();if(hero.vault)climbed=true;if(!climbed)hop=Math.max(hop,w._feetY)}return {climbed,hop,y:w._feetY};
};
test('a jump pressed up to two and a half metres before a wall takes him to it and up',()=>{
  for(const [far,how] of [[2.5,'walk'],[2.0,'walk'],[2.4,'stroll'],[1.5,'stroll'],[1.5,'stand'],[.6,'stand']]){const r=press(far,how,how==='stand'?far:4);assert.ok(r.climbed&&r.y>.85,`${how} from ${far} m he does not get up: ${r.y.toFixed(2)}`);assert.ok(r.hop<.12,`${how} from ${far} m he hops first`)}
});
test('far from any wall he still jumps at once',()=>{const r=press(3.6,'walk',6);assert.ok(r.hop>.3&&!r.climbed)});
test('a wall that is too high: both hands go up its face, and he stays below',()=>{
  wall(2.45,1,{at:.9});place();rig.down('Space');let top=0,hands=0,seen=false;for(let i=0;i<260;i++){w.update(1/60);if(i===3)up();seen||=hero.gesture?.name==='tooHigh'||!!m.gesture;const h=['L_Hand','R_Hand'].map(world);if(h[0][1]>1.75&&h[1][1]>1.75){hands++;top=Math.max(top,h[1][1])}for(const q of h)assert.ok(q[0]<.9+.03,'a hand is in the wall')}
  assert.ok(seen&&hands>20,'his hands are not up: '+hands);assert.ok(w._feetY<.05);
});
test('stopped by a wall his hands meet it, and his feet come together',()=>{
  for(const how of ['walk','run']){
    wall(2.6,1,{at:5});place();rig.down('KeyW');if(how==='run'){w._shiftAt=-1e4;rig.down('ShiftLeft')}let met=null,t=0,near=9;
    for(let i=0;i<400;i++){w.update(1/60);const gap=5-(Z-w.worldPos.z);if(met===null&&m.speed<.12&&gap<.7)met=i;for(const n of ['L_Hand','R_Hand']){const q=world(n);near=Math.min(near,5-q[0]);assert.ok(q[0]<5.02,how+': a hand is in the wall')}if(met!==null&&i-met>30)break}
    assert.ok(met!==null);assert.ok(near<.12,`${how}: his hands stay ${(near*100).toFixed(0)} cm short of it`);
    const a=world('L_Foot'),b=world('R_Foot');assert.ok(Math.abs(a[0]-b[0])<.26,`${how}: half a second later he stands in a stride of ${Math.abs(a[0]-b[0]).toFixed(2)} m`);up();for(let i=0;i<30;i++)w.update(1/60);
  }
});
test('off a high edge: hips keep their height until they are past it, no leg goes through the stone, deep knees below',()=>{
  for(const H of [.8,1.6])for(const how of ['stroll','walk','run'])for(const z0 of [1.3,.9,.7]){
    const cw=build([[0,0,3,1.5,H,'wall']]);place(0,-6);w.worldPos.x=X;w.worldPos.z=Z+z0;w._feetY=H;w.worldPos.y=H+w.eyeHeight;w.perch=cw._collect(X-.2,X+.2,Z+.4,Z+1.4).find(o=>Math.abs(o.maxY-H)<.01);w._isGrounded=true;w.velocity.x=w.velocity.z=0;hero.appear?.();for(let i=0;i<30;i++)w.update(1/60);
    rig.down('KeyW');if(how==='run'){w._shiftAt=-1e4;rig.down('ShiftLeft')}if(how==='stroll')rig.down('AltLeft');let land=-1,low=9,deep=9,say=`${how} off ${H} m`;
    for(let i=0;i<300;i++){
      w.update(1/60);const d=Z-w.worldPos.z-1.5;if(land<0&&w._feetY<.01){land=i;up()}
      for(const s of ['L','R']){const T=world(s+'_Thigh'),a=world(s+'_Calf'),b=world(s+'_Foot'),t=world(s+'_Toe0');for(const [u,v] of [[T,a],[a,b],[b,t]])for(let j=0;j<=8;j++){const z=u[0]+(v[0]-u[0])*j/8-1.5,y=u[1]+(v[1]-u[1])*j/8;assert.ok(Math.min(-z,H-y)<.012,`${say}: a leg is ${(100*Math.min(-z,H-y)).toFixed(1)} cm in the stone`)}}
      const h=world('Pelvis')[1];if(d>-.4&&d<.12&&land<0)low=Math.min(low,h-H);if(land>0)deep=Math.min(deep,h);if(land>0&&i-land>70)break;
    }
    up();assert.ok(low>.68,`${say}: his hips sink to ${low.toFixed(2)} m before he is off it`);assert.ok(deep<(H>1?.56:.74),`${say}: his knees hardly give (${deep.toFixed(2)})`);
  }
});
test('a jar is lifted from the ground and set down there, and he can walk away with it at any moment',async()=>{
  build([]);for(const id of ['oil','pot','hydria','lump']){
    place();await hero.hold('');for(let i=0;i<20;i++)w.update(1/60);await hero.hold(id);let last=null,low=9,fast=0,sank=9;
    const look=n=>{for(let i=0;i<n;i++){w.update(1/60);const o=hero.held??m.jolt.lift?.off;if(!o?.mesh.visible){last=null;continue}const q=o.mesh.position;low=Math.min(low,q.y);if(last)fast=Math.max(fast,q.distanceTo(last)*60);last=q.clone();sank=Math.min(sank,p.P('Pelvis').y)}};
    look(150);assert.ok(low<.45,`${id} does not come from the ground (${low.toFixed(2)})`);assert.ok(sank<.62,`${id}: his knees do not bend`);assert.ok(fast<4.2,`${id} flies at ${fast.toFixed(1)} m/s`);
    const y=last.y;low=9;fast=0;hero.hold(null);assert.equal(hero.held,null,'he has it no longer as soon as it is said');look(150);assert.ok(y>.7&&low<.45&&fast<4.2,`${id} is not set down: ${low.toFixed(2)}, ${fast.toFixed(1)} m/s`);
  }
  place();await hero.hold('oil');for(let i=0;i<25;i++)w.update(1/60);rig.down('KeyW');const z=w.worldPos.z;for(let i=0;i<150;i++)w.update(1/60);up();assert.ok(z-w.worldPos.z>.8,'he is held fast by the jar');assert.ok(p.P('L_Hand').y>.8);hero.hold(null);for(let i=0;i<60;i++)w.update(1/60);
});
test('asked on the run to pick something up, he brakes, turns to it and does it; and not if he runs on',()=>{
  build([]);for(const on of [false,true]){
    place();rig.down('KeyW');w._shiftAt=-1e4;rig.down('ShiftLeft');for(let i=0;i<80;i++)w.update(1/60);assert.ok(m.speed>3);
    assert.ok(hero.hands('pickup',[],{what:'one',at:{...m.toWorld(-.1,1.6,{}),y:w._feetY},again:true}));if(!on)up();let began=null;for(let i=0;i<120;i++){w.update(1/60);if(began===null&&hero.gesture&&m.act==='pickup')began=i/60}
    if(on)assert.ok(began===null&&m.speed>3,'he is stopped though he runs on');else assert.ok(began!==null&&began<1.1,`it is lost (${began})`);up();for(let i=0;i<60;i++)w.update(1/60);
  }
});
test('a listener shows it within a second; a speaker has small, common and large movements and rests his hands in more than one place',()=>{
  build([]);place();for(let i=0;i<200;i++)w.update(1/60);const nod=()=>{const q=p.Q('Head');return q.clone()};
  for(let n=0;n<4;n++){hero.play('listen');const a=nod();let most=0;for(let i=0;i<60;i++){w.update(1/60);most=Math.max(most,a.angleTo(p.Q('Head')))}assert.ok(most>.07,`listening ${n}: his head stands still for a second (${most.toFixed(3)})`);for(let i=0;i<520;i++)w.update(1/60)}
  const far=[],rest=new Set();for(let n=0;n<14;n++){
    hero.play('talk');let top=0,was=null,slow=0;for(let i=0;i<350;i++){w.update(1/60);for(const s of ['L','R']){const h=p.hold(s),S=p.P(s+'_UpperArm');top=Math.max(top,h.z-S.z)}const h=p.hold('R').clone();if(was&&h.distanceTo(was)*60<.10){if(++slow===12)rest.add([Math.round(h.y/.12),Math.round(h.z/.15)].join())}else slow=0;was=h}far.push(top);
  }
  assert.ok(Math.max(...far)-Math.min(...far)>.09,'all lines have the same size: '+far.map(x=>x.toFixed(2)));assert.ok(rest.size>=4,'his hand always waits in the same place: '+[...rest].join(' '));
});
test('the bag stands beside the bed while he lies there',()=>{
  build([]);place();const {bag,strap}=hero.body.parts;if(!bag)return;const x=w.worldPos.x,z=w.worldPos.z,f=w._feetY;
  hero.rest({stand:[x,z],seat:[x,z-.44],high:.46,floor:f,yaw:0,door:[x,z+3],lens:[],aim:[x,f+.9,z-.4]},{then:()=>{}});
  let low=9;for(let i=0;i<360;i++){w.update(1/60);if(!strap.visible)low=Math.min(low,m.y-f+bag.position.y*m.scale)}assert.ok(low<.30,`the bag hangs at ${low.toFixed(2)}`);
  for(let i=0;i<900&&hero.bed;i++)w.update(1/60);for(let i=0;i<120;i++)w.update(1/60);assert.ok(bag.position.y>.8&&strap.visible,'he forgets his bag');
});
test('up again he bends for the strap: it lies still on the bag until his hand has it, and the bag goes up when the strap is taut',()=>{
  build([]);place();const {bag}=hero.body.parts;if(!bag)return;const x=w.worldPos.x,z=w.worldPos.z,f=w._feetY,laid=m.jolt.laid;
  hero.rest({stand:[x,z],seat:[x,z-.44],high:.46,floor:f,yaw:0,door:[x,z+3],lens:[],aim:[x,f+.9,z-.4]},{seated:true});
  const loop=()=>bag.parent.children.find(c=>c.name==='hero-strap-loop'),top=()=>{const l=loop(),a=l.geometry.attributes.position;let y=-9;for(let i=0;i<a.count;i++)y=Math.max(y,a.getY(i));return m.y-f+(l.position.y+y)*m.scale};
  let lies=null,still=0,gap=9,taken=0,taut=0,at=null;const mine=()=>bag.position.y*m.scale+m.y-f;
  for(let i=0;i<520;i++){w.update(1/60);if(!loop()?.visible)continue;
    if(laid.took<1&&hero.bed){const y=top();if(lies!==null)still=Math.max(still,Math.abs(y-lies));lies=y;at=mine();gap=p.hold('L').distanceTo(bag.position)}else if(laid.took>=1){taken++;if(!taut&&mine()-at>.02)taut=top()-mine()}}
  assert.ok(lies!==null&&lies<.36,'the strap stands '+lies);assert.ok(still<.01,'it moves by itself '+still);assert.ok(gap<.14,'his hand is '+gap+' m from it');assert.ok(taken>10&&taut>.30,'the bag goes up before the strap is taut '+taut);
});
