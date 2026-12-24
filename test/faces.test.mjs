// Skin, eyes, hairlines and the fine sunlight of the nearest faces.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {eyeLight,crowdEyes,opening,crowdLids,lidLines} from '../src/living/eyes.js';
import {nearLight,NearShade,PLACES} from '../src/living/near-shade.js';
import {skinLight} from '../src/living/skin-light.js';
import {hairMaterial} from '../src/living/hair-light.js';
import {hairline} from '../src/living/hairline.js';

const standard=()=>({uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader});

test('an eye finds every hook, and skin leaves its polish alone',()=>{
  const q=standard();
  eyeLight(q,{on:'IS_EYE',ball:'BALL',side:'SIDE',size:'.4',edge:'EDGE',iris:'IRIS'});
  skinLight(q,'1.','0.',{wet:'IS_EYE'});
  for(const w of ['eyeLook(BALL,SIDE,.4,EDGE,IRIS','normal=normalize(eyeBump)','roughnessFactor=eyeRough','slWet=IS_EYE'])assert.ok(q.fragmentShader.includes(w),w);
  for(const w of ['vHeadX=normalMatrix*ft','vGaze='])assert.ok(q.vertexShader.includes(w),w);
  // The eye is painted after the skin, and its polish stands after skin's.
  assert.ok(q.fragmentShader.indexOf('slBare=clamp(')<q.fragmentShader.indexOf('eyeLook(BALL'));
  assert.ok(crowdLids(true)!==crowdLids(false)&&lidLines.includes('vGaze.x'));
});

test('the lids of an eye are read from the shape of a face',()=>{
  // A ball of skin with an almond cut out of it: 12 degrees up, 20 down at the middle.
  const points=[],r=.015,d=Math.PI/180;
  for(let az=-70;az<=70;az+=2)for(let el=-45;el<=45;el+=1){
    const half=Math.max(0,1-(az/46)**2),up=12*half,low=-20*half;
    if(el<up&&el>low&&half>0)continue;
    points.push(.03+r*1.08*Math.tan(az*d)*Math.cos(az*d)*Math.cos(el*d),1.6+r*1.08*Math.sin(el*d)*Math.cos(az*d)/Math.hypot(Math.cos(az*d),0),.05+r*1.08*Math.cos(az*d)*Math.cos(el*d));
  }
  const {top,low}=opening(points,[.03,1.6,.05,r]);
  assert.ok(top.x>9*d&&top.x<16*d,`top ${top.x/d}`);assert.ok(low.x<-16*d&&low.x>-27*d,`low ${low.x/d}`);
  assert.ok(top.y<0&&low.y>0,'both lids bend towards the corners');
});

test('passers-by blink, look about and never stare',()=>{
  const row=new Float32Array(8),p={base:'idle',wantGaze:.3,gaze:0,twist:0,watching:{}};
  for(const seed of [.1,.47,.93]){
    let shut=0,was=false,moves=0,last=null;
    for(let t=0;t<120;t+=1/60){
      crowdEyes(p,seed,t,0,row);
      assert.ok(row[0]>=0&&row[0]<=1&&Math.abs(row[6])<=.5&&Math.abs(row[7])<=.35);
      const now=row[0]>.6;if(now&&!was)shut++;was=now;
      if(last!==null&&Math.abs(row[6]-last)>.004)moves++;last=row[6];
    }
    assert.ok(shut>=18&&shut<=60,`${shut} blinks in two minutes`);assert.ok(moves>30,`${moves} jumps`);
  }
  crowdEyes({base:'sleep'},.5,3,0,row);assert.equal(row[0],1);
});

test('the fine sunlight joins skin, hair and cloth in this Three version',()=>{
  const skin=standard();skinLight(skin);nearLight(skin,'skin');
  assert.ok(skin.fragmentShader.includes('slPen=nearSun(true)')&&skin.fragmentShader.includes('shadowBias-nearOwn*nearReach'));
  const hair=standard();hairMaterial({map:new T.Texture()}).onBeforeCompile(hair);nearLight(hair,'hair');
  assert.ok(hair.fragmentShader.includes('nearSun(false)'));
  assert.throws(()=>nearLight({fragmentShader:'nothing here'},'skin'));
});

test('places in the fine map go to the nearest, fade in, and are given back',()=>{
  const near=new NearShade(),data=new Float32Array(15*4*8),at=new T.Vector3(),people=Array.from({length:6},(_,i)=>({look:{tall:1},i}));
  near.on=true;
  const frame=d=>{data.fill(0);near.begin();people.forEach((p,i)=>near.offer(p,d[i],i));near.settle(data,15,()=>at.set(1,1.6,2))};
  for(let i=0;i<30;i++)frame([1,1.2,1.4,1.6,3,9]);
  const own=i=>data[60*i+19];
  assert.deepEqual([0,1,2,3].map(i=>Math.floor(own(i))).sort(),[1,2,3,4]);assert.equal(own(4),0);assert.equal(own(5),0);
  assert.ok(own(0)%1>.95);
  // The first walks off; his place fades, then goes to the fifth.
  let steps=0;const seen=[];for(;steps<40&&!own(4);steps++){frame([5,1.2,1.4,1.6,3,9]);seen.push(own(0)%1)}
  assert.ok(steps>4&&steps<30,`${steps} frames`);for(let i=1;i<seen.length;i++)assert.ok(seen[i]<=seen[i-1]+1e-6);
  assert.equal(near.places.filter(s=>s.p).length,PLACES);
  // The middle of the head lies in the middle of its tile.
  const v=new T.Vector4(1,1.6,2,1).applyMatrix4(near.uniforms.nearAt.value[0]);assert.ok(Math.hypot(v.x,v.y,v.z)<1e-6);
});

test('a hat without an index throws its shadow like any other shape',async()=>{
  const near=new NearShade(),data=new Float32Array(15*4*8),pose=new T.MeshBasicMaterial();pose.userData.pose=1;
  near.use(()=>new T.MeshBasicMaterial(),(g,n)=>{const i=new T.InstancedBufferGeometry();i.index=g.index;for(const k in g.attributes)i.setAttribute(k,g.attributes[k]);i.setAttribute('slot',new T.InstancedBufferAttribute(new Float32Array(n),1));return i});
  const hat={key:'prop:petasos',head:true,levels:[new T.Mesh(new T.BoxGeometry(.3,.1,.3).toNonIndexed(),pose)]},person={look:{tall:1,parts:[]},things:[hat]};
  const light={intensity:3,castShadow:true,position:new T.Vector3(3,5,2),target:{position:new T.Vector3()},shadow:{camera:{near:1,far:200}}};
  let drawn=0;const renderer={shadowMap:{},getRenderTarget:()=>null,getActiveCubeFace:()=>0,getActiveMipmapLevel:()=>0,setRenderTarget(){},render(){drawn++},compileAsync:async()=>{}};
  for(let i=0;i<8;i++){near.begin();near.offer(person,1,0);near.settle(data,15,()=>new T.Vector3());near.render(renderer,light,new Map([[hat.key,hat]]));await null;await null;await null}
  assert.ok(drawn>0);assert.equal(near.stats.triangles,12);
});

test('fine hairs grow only where hair is painted, and out of the skin',()=>{
  const head=new T.SphereGeometry(.09,48,32);head.translate(0,1.7,.0);
  const n=4,g=new T.BufferGeometry(),put=(k,w,A=Float32Array,q=false)=>g.setAttribute(k,new T.BufferAttribute(new A(n*w),w,q));
  put('position',3);put('normal',3);put('uv',2);put('tangent',4);put('shade',2,Uint8Array,true);put('bi',4,Uint8Array);put('bw',4,Uint16Array,true);put('trim',1);put('turn',2);g.setIndex([0,1,2,1,3,2]);
  const out=hairline(g,head,(u,v)=>v>.55&&v<.8?.4:0,{count:60,eye:new T.Vector3(0,1.70,.09),joint:9});
  const added=out.attributes.position.count-n;assert.equal(added,60*10);assert.ok(out.index.count>g.index.count);
  for(let i=n;i<out.attributes.position.count;i+=10){const r=Math.hypot(out.attributes.position.getX(i),out.attributes.position.getY(i)-1.7,out.attributes.position.getZ(i));assert.ok(r>.085&&r<.097,`${r}`)}
});
