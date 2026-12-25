// Mikon goes into the water after Lykos and comes out beside him.
import test from 'node:test';
import assert from 'node:assert/strict';
import {sexOf,reader} from './support/folk-rig.mjs';
import {Cast} from '../src/living/cast.js';
import {AFLOAT} from '../src/living/folk-clips.js';

const S=await sexOf('men'),W=await sexOf('women'),r=reader(S);
/** A beach that falls away to the west like that of Zea; the floor is where walker_controller.js has it. */
const ground=(x,z)=>Math.max(-1.31,x>0?.05*x:.09*x),dt=1/60;
const make=(id='mikon')=>{
  const folk={kin:{index:{},people:[]},sexes:{men:S,women:W},report:{man_a:{skin:[.6,.3,.2]},woman_a:{skin:[.5,.3,.2]}},part:key=>({key}),thing:(key,sex)=>({key,sex}),has:()=>true};
  const town={folk,life:{people:[],everyone:()=>[]}},eye={x:4,y:1.8,z:0};let yaw=-Math.PI/2;
  const cast=new Cast({town:()=>town,player:()=>eye,facing:()=>yaw,ground,sea:()=>0});cast._face=()=>null;
  cast.place(id,{x:5.5,z:.8,ghost:true});cast.update(dt);cast.follow(id,2.5);
  /** Lykos goes there at that speed. */
  const go=(x,z,v,each=()=>{})=>{const d=Math.hypot(x-eye.x,z-eye.z),n=Math.round(d/v/dt);yaw=Math.atan2(x-eye.x,z-eye.z);const a=[(x-eye.x)/n,(z-eye.z)/n];for(let i=0;i<n;i++){eye.x+=a[0];eye.z+=a[1];eye.y=1.62+ground(eye.x,eye.z);cast.update(dt);each()}};
  const wait=(s,each=()=>{})=>{for(let t=0;t<s;t+=dt){cast.update(dt);each()}};
  return {cast,eye,go,wait,p:cast.people.get(id).p,s:cast.people.get(id)};
};
const joint=(p,k)=>{r.solve(p);return p.y+p.look.tall*r.joint(k)[1]};

test('the boy swims where he cannot stand, head up, stays with Lykos and walks out beside him',()=>{
  const {go,wait,p,eye,s}=make(),seen=[];let far=0,jump=0,last=null,yaws=0,yaw=p.yaw,under=0;
  const see=()=>{if(seen.at(-1)!==p.act)seen.push(p.act);far=Math.max(far,Math.hypot(p.x-eye.x,p.z-eye.z));const h=joint(p,'Head');if(last!==null)jump=Math.max(jump,Math.abs(h-last));last=h;if(s.water?.on)yaws=Math.max(yaws,Math.abs(Math.atan2(Math.sin(p.yaw-yaw),Math.cos(p.yaw-yaw))));yaw=p.yaw;if(h<.03&&(p.act==='swim'||p.act==='float')&&p.mix<.02)under++};
  go(-9,0,1.1,see);assert.ok(!s.water?.on,'to the breast he walks');go(-34,0,.85,see);assert.equal(p.act,'swim');assert.ok(Math.abs(p.y+AFLOAT*p.look.tall)<.06);
  go(-34,14,1.32,see);wait(6,see);assert.equal(p.act,'float');assert.ok(joint(p,'Head')>.045&&joint(p,'L_Foot')<joint(p,'Pelvis')-.2,'upright in the water');
  go(3,6,.85,see);go(9,6,1.4,see);wait(4,see);
  assert.ok(!/swim|float/.test(p.act),p.act);assert.ok(p.y>0&&Math.hypot(p.x-eye.x,p.z-eye.z)<3.2);
  assert.ok(far<5,`never far: ${far.toFixed(2)}`);assert.ok(jump<.04,`${jump.toFixed(3)} ${seen}`);assert.ok(yaws<.05,`${yaws}`);assert.equal(under,0);
});
test('carried out to sea and back he is there at once, afloat or on his feet',()=>{
  const {cast,eye,wait,p}=make();wait(1);eye.x=-40;cast.update(dt);assert.equal(p.act,'float');assert.ok(joint(p,'Head')>.05);assert.ok(Math.hypot(p.x-eye.x,p.z-eye.z)<4);
  eye.x=30;eye.z=40;cast.update(dt);wait(.7);assert.ok(!/swim|float/.test(p.act));assert.ok(Math.abs(p.y-ground(p.x,p.z))<.02);
});
test('she who cannot swim waits where it gets deep, and is with him again when he comes out',()=>{
  const {go,wait,p,eye}=make('myrto');go(-60,0,1.2);assert.ok(p.x>-8&&p.y>-.55*p.look.tall,`${p.x} ${p.y}`);wait(2);
  go(-60,60,1.2);assert.ok(p.x>-8);go(6,60,1.2);wait(3);assert.ok(Math.hypot(p.x-eye.x,p.z-eye.z)<4);
});
test('he paddles: hands in the water, the face out, no arm lifted so far that the tunic stands off him, no limb torn',()=>{
  const {go,p}=make();go(-34,0,.85);const m={...p},V=(a,b)=>[b[0]-a[0],b[1]-a[1],b[2]-a[2]],long=v=>Math.hypot(...v),spread=(a,b)=>Math.acos((a[0]*b[0]+a[1]*b[1]+a[2]*b[2])/long(a)/long(b));let way=[9,-9],lift=0;
  for(let u=0;u<1;u+=.02){
    m.time=u*1.9;m.mix=0;m.act='swim';r.solve(m);const back=V(r.joint('Neck'),r.joint('Pelvis'));
    for(const s of ['L','R']){const h=r.joint(s+'_Hand'),a=r.joint(s+'_UpperArm');assert.ok(h[1]<AFLOAT,`${h[1]-AFLOAT}`);assert.ok(long(V(a,h))<.62);lift=Math.max(lift,spread(back,V(a,r.joint(s+'_Forearm'))))}
    way=[Math.min(way[0],r.joint('L_Hand')[2]),Math.max(way[1],r.joint('L_Hand')[2])];assert.ok(r.joint('Head')[1]>AFLOAT+.05,`${r.joint('Head')[1]-AFLOAT}`);
  }
  assert.ok(lift<1.95,`arm ${lift.toFixed(2)}`);assert.ok(way[1]-way[0]>.25,`${way}`);
});
