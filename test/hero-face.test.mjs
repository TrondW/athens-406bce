// The skin, eyes, lashes and brows of Lykos' face (hero-face-skin.js, hero-eyes.js) on the body of the game, without a picture drawn.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {ShaderLib,UniformsUtils,DataUtils} from 'three';
import {T,dressed} from './support/hero-rig.mjs';
import {readHeroHead} from '../src/game/hero-head-data.js';
import {easeOf,faceSkin} from '../src/game/hero-face-skin.js';

const {body,motion}=await dressed(),{head,eyes,hairs}=body.parts,person=name=>new URL('../generated/people/'+name,import.meta.url),file=readFileSync(person('hero-head.bin'));
const jpeg=name=>{const b=readFileSync(person(name));for(let i=2;i<b.length;){const kind=b[i+1],n=b.readUInt16BE(i+2);if(kind>=0xC0&&kind<=0xC2)return {h:b.readUInt16BE(i+5),w:b.readUInt16BE(i+7),parts:b[i+9]};i+=2+n}};
const frame=()=>{motion.update(1/60,{x:0,y:0,z:0,vx:0,vz:0,grounded:true,vy:0,ground:()=>0,look:[0,0]});body.follow(1/60,motion)};

test('three pictures of one face: size, kind and what they weigh',()=>{
  assert.deepEqual(jpeg('hero-skin.jpg'),{w:2048,h:2048,parts:3});assert.deepEqual(jpeg('hero-relief.jpg'),{w:2048,h:2048,parts:1});assert.deepEqual(jpeg('hero-fields.jpg'),{w:1024,h:1024,parts:3});
  const all=['hero-skin.jpg','hero-relief.jpg','hero-fields.jpg'].reduce((a,n)=>a+statSync(person(n)).size,0);assert.ok(all<2.4e6,all);
});
test('the shader of the face finds every place in Three it hangs on',()=>{
  const s={uniforms:UniformsUtils.clone(ShaderLib.standard.uniforms),vertexShader:ShaderLib.standard.vertexShader,fragmentShader:ShaderLib.standard.fragmentShader};
  faceSkin(s,{relief:new T.Texture(),fields:new T.Texture(),hair:{value:new T.Color()},near:{value:1}});
  for(const word of ['RE_Direct_Face','fEdge(getShadow','fEdge(getPointShadow','fLamps(normal','textureGrad(faceRelief','faceFields,vMapUv','fSoft=normal','fKeep=normal','vSkinSky.w'])assert.ok(s.fragmentShader.includes(word),word);
  assert.ok(/vThruZ=\.022/.test(s.vertexShader));assert.ok(!/undefined|NaN/.test(s.fragmentShader+s.vertexShader));
  assert.ok(s.fragmentShader.includes('void main() {')); // hero-parts.js: thin() hangs on it
});
// Until round 2 four thousand hairs of stubble stood in this mesh too; they are grown with his hair now (hero-hair.js), so it is lighter.
test('lashes and brows are single hairs, near all of them, farther half, then none',()=>{
  const count=()=>hairs.visible?hairs.geometry.drawRange.count/3:0,at=[];for(const metres of [.8,4,20]){for(let i=0;i<4;i++)body.see(metres,45,1);at.push(count())}
  assert.ok(at[0]>12000&&at[0]<20000,at.join(' '));assert.ok(at[1]>.2*at[0]&&at[1]<.65*at[0],at.join(' '));assert.equal(at[2],0);for(let i=0;i<4;i++)body.see(.8,45,1);
  assert.ok(hairs.geometry.index.array instanceof Uint16Array);
  const ball=()=>Math.min(eyes.geometry.index.count,eyes.geometry.drawRange.count)/3;assert.ok(ball()>2000&&ball()<2500,'near: '+ball());for(let i=0;i<4;i++)body.see(20,45,1);assert.ok(ball()<100,'far: '+ball());for(let i=0;i<4;i++)body.see(.8,45,1);assert.ok(ball()>2000);
});
test('a lash goes down with its lid and turns with it, a brow hair goes up with the brow',()=>{
  motion.place(0,0,0,0,()=>0);body.reset();const {list,moves}=hairs.userData.strands,all=Object.fromEntries(body.face.names.map(n=>[n,0])),at=i=>[0,1,2,4].map(k=>DataUtils.fromHalfFloat(moves.image.data[8*i+k])); // way of the root in mm, and the turn about his own axis from ear to ear
  const mean=(kind,k)=>{const l=list.map((h,i)=>[h,i]).filter(([h])=>h.kind===kind);return l.reduce((a,[,i])=>a+at(i)[k],0)/l.length};
  body.face.hold=all;frame();const rest=[0,1,2].map(k=>mean(k,1)); // his gaze still wanders, and the lids with it
  body.face.hold={...all,eyeBlinkLeft:1,eyeBlinkRight:1};frame();assert.ok(mean(0,1)-rest[0]<-4,'upper lashes, mm: '+mean(0,1));assert.ok(mean(0,3)>.3,'turned forward and down: '+mean(0,3));assert.ok(Math.abs(mean(1,1)-rest[1])<3,'lower lashes: '+mean(1,1));
  body.face.hold={...all,browInnerUp:1,browOuterUpLeft:1,browOuterUpRight:1};frame();assert.ok(mean(2,1)-rest[2]>1.5,'brows: '+mean(2,1));body.face.hold=null;
});
test('the jaw takes the lower row of teeth along and leaves the upper one',()=>{
  const g=head.geometry,H=readHeroHead(file.buffer.slice(file.byteOffset,file.byteOffset+file.length)),part=H.tier.near.parts[1],of=[...new Set(H.a.index.subarray(part.start,part.start+part.count))],all=Object.fromEntries(body.face.names.map(n=>[n,0])),p=g.attributes.position.array;
  body.face.hold=all;frame();const rest=p.slice();body.face.hold={...all,jawOpen:1};frame();body.face.hold=null;
  // Since round 4 the front teeth cover each other as a man's do, the upper ones hang before the lower, and no plane parts the rows any more: the file says of each point which row it belongs to.
  const gone=i=>Math.hypot(p[3*i]-rest[3*i],p[3*i+1]-rest[3*i+1],p[3*i+2]-rest[3*i+2]),up=of.filter(i=>H.a.jaw[i]<128&&rest[3*i+2]>.07),low=of.filter(i=>H.a.jaw[i]>=128&&rest[3*i+2]>.07);
  assert.ok(up.length>300&&low.length>300);assert.ok(Math.max(...up.map(gone))<1e-4,'upper: '+Math.max(...up.map(gone)));assert.ok(Math.min(...low.map(gone))>.004,'lower: '+Math.min(...low.map(gone)));
});
test('the upper incisors close in a straight edge, not in a row of notches',()=>{
  const H=readHeroHead(file.buffer.slice(file.byteOffset,file.byteOffset+file.length)),part=H.tier.near.parts[1],p=H.position;
  const one=[...new Set(H.a.index.subarray(part.start,part.start+part.count))].filter(i=>H.a.jaw[i]<128&&p[3*i]>0&&p[3*i]<.0072&&p[3*i+2]>.1),end=Math.min(...one.map(i=>p[3*i+1])),edge=one.filter(i=>p[3*i+1]<end+.0006).map(i=>p[3*i]),full=one.map(i=>p[3*i]); // the left one of the middle pair
  const wide=a=>Math.max(...a)-Math.min(...a);assert.ok(edge.length>3&&full.length>20,edge.length+' '+full.length);assert.ok(wide(edge)>.8*wide(full),'at the edge '+wide(edge)+' of '+wide(full));
});
test('what the closed mouth and the open lid hide sees the sky once the lips part and he blinks',()=>{
  const g=head.geometry,sky=g.attributes.sky.array,mark=g.attributes.mark.array,n=sky.length/4;let lips=0,lids=0;
  for(let i=0;i<n;i++){assert.ok(sky[4*i]>=sky[4*i+3]);if(mark[4*i+3]>200&&sky[4*i+3]<20&&sky[4*i]>120)lips++;if(mark[4*i+3]===0&&mark[4*i+2]&&sky[4*i+3]<60&&sky[4*i]>140)lids++}
  assert.ok(lips>60&&lids>40,lips+' '+lids);
});
/** Where the shader draws root and tip of every lash, from the numbers that go to the graphics card. */
function lashes(){
  const {list,moves}=hairs.userData.strands,d=moves.image.data,v=(i,k)=>DataUtils.fromHalfFloat(d[8*i+k]),out=[];
  for(const [i,h] of list.entries())if(h.kind<2){
    const q=new T.Quaternion(v(i,4),v(i,5),v(i,6),v(i,7)).normalize(),go=new T.Vector3(v(i,0),v(i,1),v(i,2)).multiplyScalar(.001),at=k=>h.line.at(k).clone().sub(h.root).applyQuaternion(q).add(h.root).add(go);out.push({h,root:at(0),tip:at(-1)});
  }
  return out;
}
// Since round 3 there are 250 upper lashes to an eye, not 300, and those at the outer end are shorter, so fewer are longer than four millimetres.
test('every lash stands on the edge of its lid, open, half shut and shut, and shut the upper ones lie in one row, forward and down',()=>{
  const H=readHeroHead(file.buffer.slice(file.byteOffset,file.byteOffset+file.length)),p=head.geometry.attributes.position.array,all=Object.fromEntries(body.face.names.map(n=>[n,0])),seg=new T.Line3(),near=new T.Vector3();
  const off=l=>{const ring=H.loops['lidRing'+(l.h.eye?'R':'L')];let d=1;for(let i=0;i<ring.length;i++){seg.start.fromArray(p,3*ring[i]);seg.end.fromArray(p,3*ring[(i+1)%ring.length]);d=Math.min(d,seg.closestPointToPoint(l.root,true,near).distanceTo(l.root))}return d};
  // Neighbours point nearly the same way, wherever the lid stands: one row, no fans and no spokes.
  const order=(now,w)=>{for(const eye of [0,1]){const row=now.filter(l=>l.h.kind===0&&l.h.eye===eye).sort((a,b)=>a.h.j+a.h.f-b.h.j-b.h.f),way=l=>l.tip.clone().sub(l.root).normalize(),part=row.slice(1).map((l,i)=>way(l).angleTo(way(row[i]))*180/Math.PI).sort((a,b)=>a-b);
    assert.ok(part.at(-1)<12&&part[Math.floor(.95*part.length)]<10,w+': neighbours part by '+part.at(-1)+' degrees');for(let i=2;i<row.length;i++)assert.ok(row[i].root.distanceTo(row[i-1].root)<.0012,w+': a gap or a step in the row')}};
  // The first picture after he has come near, with a face that has not stirred: until round 2 every second point of the lid stood still then, and the lashes in fans.
  for(const w of [.05,.12,.2]){body.face.hold={...all,eyeBlinkLeft:w,eyeBlinkRight:w};for(let i=0;i<4;i++)body.see(4,45,1);frame();for(let i=0;i<4;i++)body.see(.8,45,1);const now=lashes(),worst=Math.max(...now.map(off));assert.ok(worst<.0003,w+' shut, come near: '+worst*1000+' mm off the edge');order(now,w+' shut, come near')}
  for(const w of [.25,.5,1]){body.face.hold={...all,eyeLookDownLeft:w,eyeLookDownRight:w};frame();const now=lashes(),worst=Math.max(...now.map(off));assert.ok(worst<.0003,w+' down: '+worst*1000+' mm off the edge');order(now,w+' down');
    // Looking to the ground they hang as a fringe before the eye; end-on they would be one black line.
    if(w===1){const up=now.filter(l=>l.h.kind===0),dip=up.reduce((a,l)=>a+Math.asin(l.tip.clone().sub(l.root).normalize().y),0)/up.length*180/Math.PI;assert.ok(dip<-12&&dip>-45,'down: '+dip+' degrees')}}
  for(const w of [0,.05,.1,.15,.2,.25,.3,.5,.75,1]){
    body.face.hold={...all,eyeBlinkLeft:w,eyeBlinkRight:w};frame();const now=lashes(),worst=Math.max(...now.map(off));assert.ok(worst<.0003,w+' shut: '+worst*1000+' mm off the edge');order(now,w+' shut');
    const up=now.filter(l=>l.h.kind===0&&l.h.line[0].distanceTo(l.h.line.at(-1))>.004);assert.ok(up.length>150,up.length);for(const l of up){const c=near.fromArray(H.eyes[l.h.eye].centre);assert.ok(l.tip.distanceTo(c)-l.root.distanceTo(c)>.0015,w+' shut: a lash that lies on the lid '+l.tip.distanceTo(c)+' '+l.root.distanceTo(c))}
    const rise=up.reduce((a,l)=>a+l.tip.y-l.root.y,0)/up.length;if(!w)assert.ok(rise>.0008,'open: upwards '+rise);
    if(w===1){
      assert.ok(rise<-.0008,'shut: down '+rise);
      // One row and no spokes: neighbours point nearly the same way.
      for(const eye of [0,1]){const row=up.filter(l=>l.h.eye===eye).sort((a,b)=>a.root.x-b.root.x),way=l=>l.tip.clone().sub(l.root).normalize();let apart=0;for(let i=1;i<row.length;i++)apart+=way(row[i]).angleTo(way(row[i-1]));assert.ok(apart/(row.length-1)<.16,'neighbours '+apart/(row.length-1)+' apart')}
    }
  }
  body.face.hold=null;
});

test('a lamp at arm’s length lights his face in full, one at his cheek does not burn it out, and between the two nothing jumps',()=>{
  let was=0;for(let v=.01;v<4;v+=.01){const lit=v*easeOf(v);assert.ok(lit>=was-1e-9,'nearer is never darker, '+v.toFixed(2));assert.ok(lit-was<.0101);was=lit}
  assert.equal(easeOf(0),1);assert.equal(easeOf(.10),1);assert.ok(was<.26,'the most he gives back '+was.toFixed(3));assert.ok(easeOf(.5)<.55&&easeOf(.5)>.40);
});
