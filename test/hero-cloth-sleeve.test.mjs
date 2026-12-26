// A sleeve goes round the arm at every moment. His left arm came out through the front of it at a walk, and the wool lay behind it like a flag:
// his hand went round the bag after the clothes were laid. And at a run the strap pressed the wool of the sleeve through the arm, by up to a hand.
import {test} from 'node:test';import assert from 'node:assert/strict';import {T,dressed} from './support/hero-rig.mjs';
const {body,motion}=await dressed(),STEP=6,SUNK=.008,LIMIT=30,DEEP=.004;
/** The skin of each arm. */
const flesh=side=>{const B=body.parts.body,g=B.geometry,ix=g.index,I=g.attributes.skinIndex,G=g.attributes.skinWeight,own=B.skeleton.bones.map(b=>b.name.startsWith(side+'_')&&!/Thigh|Calf|Foot|Toe|hip|knee|ankle|ball|Clavicle|shoulder/i.test(b.name)),on=[],out=[];
  for(let i=0;i<I.count;i++){let w=0;for(let c=0;c<4;c++)if(own[I.getComponent(i,c)])w+=G.getComponent(i,c);on[i]=w>.75}for(let i=0;i<ix.count;i+=3){const t=[0,1,2].map(k=>ix.getX(i+k));if(t.every(q=>on[q]))out.push(t)}return out},arms={L:flesh('L'),R:flesh('R')};
/** Of each upper arm: how many degrees of the way round have no wool over the skin ten centimetres from the joint of the shoulder (not asked: the third that looks at his own ribs, where the arm lies against him), and how far the skin stands out of the wool anywhere on the sleeve. */
function look(){
  body.pose.write();body.root.updateMatrixWorld(true);const B=body.parts.body,C=body.parts.chiton,M=body.root.matrixWorld.clone().invert().multiply(B.matrixWorld),ix=C.geometry.index,out={},wools=[],skins=[],cp=i=>wools[i]??=C.getVertexPosition(i,new T.Vector3()),sp=i=>skins[i]??=B.getVertexPosition(i,new T.Vector3()).applyMatrix4(M),P=n=>new T.Vector3().copy(body.pose.P(n));B.skeleton.update();
  for(const s of ['L','R']){
    const o=P(s+'_UpperArm'),u=P(s+'_Forearm').sub(o).normalize(),ray=new T.Ray(),hit=new T.Vector3();let bare=0,through=-1;
    for(const far of [.06,.10,.14]){
      const p=o.clone().addScaledVector(u,far),near=(t,at)=>{const v=t.map(at),d=v.map(q=>(q.x-p.x)*u.x+(q.y-p.y)*u.y+(q.z-p.z)*u.z);return Math.min(...d)<=.0005&&Math.max(...d)>=-.0005&&v[0].distanceTo(p)<.35?v:null};
      const spine=P('Pelvis').lerp(P('Neck'),.8).sub(p),inn=spine.addScaledVector(u,-spine.dot(u)).normalize(),across=new T.Vector3().crossVectors(u,inn),wool=[],skin=[];ray.origin.copy(p);
      for(let i=0;i<ix.count;i+=3){const v=near([ix.getX(i),ix.getX(i+1),ix.getX(i+2)],cp);if(v)wool.push(v)}for(const t of arms[s]){const v=near(t,sp);if(v)skin.push(v)}
      assert(skin.length>8,'the skin of the arm is found');
      for(let d=0;d<360;d+=STEP){
        const w=d*Math.PI/180;ray.direction.copy(inn).multiplyScalar(Math.cos(w)).addScaledVector(across,Math.sin(w));let r=9,c=-1;for(const t of skin)if(ray.intersectTriangle(...t,false,hit))r=Math.min(r,hit.distanceTo(p));if(r>1)continue;
        for(const t of wool)if(ray.intersectTriangle(...t,false,hit))c=Math.max(c,hit.distanceTo(p));if(c>=0)through=Math.max(through,r-c);if(far===.10&&d>=60&&d<=300&&c<=r-SUNK)bare+=STEP;
      }
    }
    out[s]={bare,through};
  }
  return out;
}
const GAITS=[['walk',1.4],['jog',2.8],['run',4.6],['sprint',6.4],['stop',4.6,0,1.5],['turn left',3,2.2],['turn right',3,-2.2]];
for(const [name,wear] of [['the sack',{tunic:'t-sack',belt:'b-cord'}],['the plain tunic',{tunic:'t-plain',belt:'b-cord'}],['the cream one',{tunic:'t-cream',belt:'b-woven'}],['the sack, staff in hand',{tunic:'t-sack',belt:'b-cord',hand:'s-staff'}]])test('the sleeves go round both arms at every pace: '+name,async t=>{
  await body.dress({feet:'f-laced',hand:null,mantle:null,...wear});motion.wind={x:3.11,z:1.27};const said=[];
  for(const [gait,speed,turn=0,ends=9] of GAITS){
    motion.place(0,0,0,0,()=>0);motion.wraps=null;body.reset();let x=0,z=0,yaw=0,v=0;const worst={L:{bare:0,through:-1},R:{bare:0,through:-1}},when={L:{},R:{}};
    for(let i=0;i<180;i++){
      v+=((i/60>ends?0:speed)-v)*.15;yaw+=turn/60;x+=v*Math.sin(yaw)/60;z+=v*Math.cos(yaw)/60;motion.update(1/60,{x,y:0,z,vx:v*Math.sin(yaw),vz:v*Math.cos(yaw),vy:0,grounded:true,ground:()=>0,look:[yaw,0],grade:0,face:yaw});body.follow(1/60,motion);motion.hands(1/60);
      if(i>=24&&i%4===0){const o=look();for(const s of ['L','R'])for(const k of ['bare','through'])if(o[s][k]>worst[s][k]){worst[s][k]=o[s][k];when[s][k]=(i/60).toFixed(2)}}
    }
    said.push(`${gait}: ${['L','R'].map(s=>`${s} ${worst[s].bare}° ${(1000*worst[s].through).toFixed(0)} mm`).join(', ')}`);
    for(const s of ['L','R']){const arm=`${gait}: his ${s==='L'?'left':'right'} upper arm `;assert(worst[s].bare<=LIMIT,arm+`is bare for ${worst[s].bare}° at ${when[s].bare} s`);assert(worst[s].through<=DEEP,arm+`stands ${(1000*worst[s].through).toFixed(0)} mm out of the wool at ${when[s].through} s`)}
  }
  t.diagnostic(said.join(' | '));
});
