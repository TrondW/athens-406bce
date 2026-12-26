// What happens to him when something else cuts in: V, a journey by herm, a talk that is closed at once, the very first jump.
// Nothing of what he was doing may come after him.
import test from 'node:test';
import assert from 'node:assert/strict';
import {climbLab,X,Z} from './support/climb-lab.mjs';
const {rig,w,hero,build,place}=await climbLab(),m=hero.motion,{pose}=m,root=hero.body.root;
const up=()=>['KeyW','KeyA','KeyS','KeyD','ShiftLeft','Space'].forEach(k=>rig.up(k)),run=(n,each)=>{for(let i=0;i<n;i++){w.update(1/60);each?.(i)}};
const at=n=>{const p=pose.P(n),o=m.toWorld(p.x,p.z,{});return [o.x,m.y+m.scale*p.y,o.z]};

test('the first jump after loading may come out of the first running start',()=>{ // first in this file: only a man who has never walked shows it
  build([]);place();run(20);rig.down('KeyW');rig.down('ShiftLeft');run(16);rig.down('Space');run(3);rig.up('Space');run(200);up();run(60);assert(m.y<.1);
});
test('his body is where he is: V in a jump, a journey in a fall, down from a roof by the ladder',()=>{
  const wrong=(n,name)=>run(n,i=>{if(!w.thirdPerson)return;const [x,y,z]=at('Pelvis'),p=w.worldPos;assert(y-w._feetY<1.3&&Math.hypot(x-p.x,z-p.z)<.5,`${name}, picture ${i}: hips ${(y-w._feetY).toFixed(2)} m up, ${Math.hypot(x-p.x,z-p.z).toFixed(1)} m aside`)});
  const edge=()=>{up();build([],(x,z)=>z>2&&z<30?2:5);w.enterAt(X,Z,0,-.1);w.setThirdPerson(true);run(30);rig.down('KeyW');for(let i=0;i<400&&w._isGrounded;i++)run(1);assert(!w._isGrounded,'he falls')};
  edge();wrong(60,'a fall');edge();w.enterAt(X,Z+40,0,-.1);wrong(60,'set down in the first picture of a fall');
  edge();run(3);w.setThirdPerson(false);run(150);rig.down('Space');run(3);rig.up('Space');run(14);w.setThirdPerson(true);wrong(60,'V in the jump, lower down');
  // As after a ladder: for a while nobody has drawn him on his feet.
  up();build([]);place();run(30);m.jolt.drop.was=w._feetY+3;m.jolt.drop.off=null;w._isGrounded=false;w._velY=-.1;w.worldPos.y+=.6;wrong(30,'near the foot of the ladder');
});
test('what he takes up or sets down does not fly after him',async()=>{
  const far=mesh=>mesh.parent===root?mesh.position.length():mesh.parent?99:0;
  for(const id of ['oil','wood'])for(const how of ['journey','V']){
    const cut=()=>{if(how==='V'){w.setThirdPerson(false);rig.down('KeyW');run(180);up();run(30);w.setThirdPerson(true)}else w.enterAt(X+60,Z-20,1,-.1)};
    up();build([]);place();run(200);await hero.hold(id);const {mesh}=hero.held;run(20);cut();run(60,i=>assert(far(mesh)<1.6,`${id}, taken up, ${how}, picture ${i}: ${far(mesh).toFixed(1)} m off`));assert.equal(mesh.parent,root);
    run(200);hero.hold(null);run(20);cut();run(100,i=>assert(far(mesh)<1.6,`${id}, set down, ${how}, picture ${i}: ${far(mesh).toFixed(1)} m off`));assert.notEqual(mesh.parent,root);
  }
});
test('a talk that is closed is closed: he does not go on talking to nobody',()=>{
  const say=t=>t.says('me','I have come about the oil that was promised to my father, and about the price of it, which was too high.'),who=n=>({x:X,z:Z-1.4,y:0,id:'n'+n}),quiet=name=>{run(80);run(200,()=>{assert(!hero.gesture||hero.gesture.idle||!/talk|listen/.test(m.act??''),name+': '+m.act);assert(!(hero.body.face?.act?.speaking>.05),name+': his mouth goes on')})};
  build([]);place();run(200);let t=hero.converse(null,who(1));say(t);run(20);t.end();run(60);quiet('closed during the greeting');
  place();run(200);t=hero.converse(null,who(2));run(140);say(t);run(20);t.end();quiet('closed in the middle of a sentence');
  place();run(200);t=hero.converse(null,who(3));run(140);say(t);run(20);w.enterAt(X+50,Z,0,-.1);quiet('gone in the middle of a sentence');
});
test('nobody sees him before his tunic can be drawn',()=>{ // core/late-shaders.js takes a mesh off its layer until its program is there
  up();build([]);place();run(5);const cloth=hero.body.part('cloth').meshes;assert(cloth.length&&root.visible);
  const was=cloth[0].layers.mask;cloth[0].layers.mask=0;run(3);assert.equal(root.visible,false,'without a tunic he is not shown');cloth[0].layers.mask=was;run(3);assert(root.visible);
});
