import test from 'node:test';
import assert from 'node:assert/strict';
import {Raycaster,Vector3,Triangle} from 'three';
import {buildRoundBathStudy,bathShafts,bathDatum} from '../src/city/round-bath-study.js';
const g=buildRoundBathStudy();
g.updateMatrixWorld(true);
const near=(a,b,eps=1e-5)=>assert.ok(Math.abs(a-b)<eps,a+' ≠ '+b);
const cast=(p,v,far=15)=>new Raycaster(new Vector3(...p),new Vector3(...v).normalize(),0,far).intersectObject(g,true);
test('DAI 2014 pp. 48–49 source levels and representative shaft dimensions',()=>{
 assert.deepEqual(bathShafts.map(s=>s.floor),[41.52,41.67,41.89]);
 for(const s of bathShafts){
  const y=s.floor-bathDatum;
  const hit=cast([s.x,5,s.z],[0,-1,0])[0];
  assert.equal(hit.object.name,s.id);
  near(hit.point.y,y);
  const shaft=g.getObjectByName(s.id).geometry.attributes.position;
  const radial=[];
  for(let i=0;i<shaft.count;i++)if(Math.abs(shaft.getY(i)-y-s.depth)<1e-5)
    radial.push(Math.hypot(shaft.getX(i)-s.x,shaft.getZ(i)-s.z));
  near(Math.min(...radial)*2,.81);near(Math.max(...radial)*2,.81);
  near(cast([s.x,y+.0181,s.z],[0,0,-1])[0].distance*2,1.45,.003);
  near(cast([s.x+.45,5,s.z],[0,-1,0]).at(-1).point.y,y+.018*.45/.725,.001);
 }
});
test('no blind walls obstruct the four portals or supply stub',()=>{
 const rays=[[0,.90],[1,Math.PI+.06],[1,.635],[2,.69],[0,-.75]];
 for(const [i,a] of rays){
  const s=bathShafts[i],h=a<0?1.85:.43;
  assert.equal(cast([s.x,s.floor-bathDatum+h,s.z],[Math.cos(a),0,Math.sin(a)],.86).length,0);
 }
});
test('interior lining is joined at every seam apart from mouths and truncated supply',()=>{
 const edges=new Map(),t=new Triangle();
 const key=p=>p.toArray().map(n=>Math.round(n*1e5)).join(',');
 for(const m of g.children){
  const p=m.geometry.attributes.position;
  for(let i=0;i<p.count;i+=3){
   t.a.fromBufferAttribute(p,i);t.b.fromBufferAttribute(p,i+1);t.c.fromBufferAttribute(p,i+2);
   assert.ok(t.getArea()>1e-9,m.name);
   for(const [a,b] of [[t.a,t.b],[t.b,t.c],[t.c,t.a]]){
    const k=[key(a),key(b)].sort().join('/');
    edges.set(k,(edges.get(k)||0)+1);
   }
  }
 }
 for(const [k,n] of edges){
  if(n===2)continue;
  assert.equal(n,1,k);
  const [a,b]=k.split('/').map(p=>p.split(',').map(v=>+v/1e5));
  assert.ok(bathShafts.some(s=>[a,b].every(p=>Math.abs(p[1]-(s.floor-bathDatum+s.depth))<.0001))||
    [a,b].every(p=>p[2]<-.8&&p[1]>=1.82),k);
 }
});
test('only the first phase and two distinct drawing interpretations are present',()=>{
 assert.equal(g.userData.studyOnly,true);
 assert.deepEqual(g.userData.drawingPoint,{AGO2976:'Z21',DAI2014:'Z19'});
 assert.deepEqual(g.children.map(m=>m.name),['Z18','Z21','Z19','Z18–Z21','Z21–Z19','Public feed · inferred cut end']);
});
test('both passage floors face up across the bend and centre grooves rise between chambers',()=>{
 for(const [index,name] of ['Z18–Z21','Z21–Z19'].entries()){
  const p=g.getObjectByName(name).geometry.attributes.position;
  const t=new Triangle(),stride=18*6;
  let last=-Infinity,tip=-Infinity;
  for(let i=0;i<p.count;i+=stride){
   for(let j=i;j<i+12*6;j+=3){
    t.a.fromBufferAttribute(p,j);t.b.fromBufferAttribute(p,j+1);t.c.fromBufferAttribute(p,j+2);
    assert.ok(t.getNormal(new Vector3()).y>0,name+' floor triangle '+j/3);
   }
   const y=p.getY(i+36);
   assert.ok(y>last);
   if(i>0){
    near(p.getY(i)-y,.018);
    near(Math.hypot(p.getX(i)-p.getX(i+72),p.getZ(i)-p.getZ(i+72)),.75);
    near(p.getY(i+14*6+1)-y,1.05);
   }
   last=y;tip=Math.max(tip,p.getX(i+36));
  }
  near(p.getY(p.count-stride+36+3+2)-p.getY(36),index?.22:.15);
  if(index===1)near(tip-bathShafts[1].x,2.50,.004);
 }
});
