import assert from 'node:assert/strict';
import test from 'node:test';
import {MeshBasicMaterial} from 'three';
import {acropolisDecree} from '../src/world/acropolis-decree.js';

const stele=acropolisDecree(new MeshBasicMaterial(),()=>150);
const g=stele.geometry;
const {position:p,color:c}=g.attributes;

test('decree retains its court site, footprint and one material',()=>{
  assert.deepEqual(stele.position.toArray(),[-65.5,149.88,-15]);
  assert.equal(stele.rotation.y,Math.PI+.36);
  assert.ok(!Array.isArray(stele.material)&&stele.castShadow&&stele.receiveShadow);
  const {min,max}=g.boundingBox;
  assert.ok(min.x>=-.711 && max.x<=.711 && min.z>=-.481 && max.z<=.481);
  assert.ok(max.y<=3.25 && min.y<0);
  assert.ok(g.index.count/3<15000 && g.index.array.every(i=>i<p.count));
  for(const attribute of Object.values(g.attributes)){
    assert.equal(attribute.count,p.count);
    assert.ok(attribute.array.every(Number.isFinite));
  }
});

test('carved face covers the complete field exactly once, with grooves in every grid cell',()=>{
  let area=0;
  const cut=new Set();
  const index=g.index.array;
  const inside=i=>Math.abs(p.getX(i))<.398 && p.getY(i)>1.709 && p.getY(i)<2.231 && p.getZ(i)>.15;
  for(let k=0;k<index.length;k+=3){
    const a=index[k],b=index[k+1],d=index[k+2];
    if(!inside(a)||!inside(b)||!inside(d))continue;
    const ux=p.getX(b)-p.getX(a),uy=p.getY(b)-p.getY(a);
    const vx=p.getX(d)-p.getX(a),vy=p.getY(d)-p.getY(a);
    area+=Math.abs(ux*vy-vx*uy)*.5;
    if(p.getZ(d)<.159){
      const col=Math.floor((p.getX(d)+.3975)/.053),row=Math.floor((2.23-p.getY(d))/.065);
      cut.add(row*15+col);
    }
  }
  assert.ok(Math.abs(area-.795*.52)<1e-6);
  assert.equal(cut.size,120);
});

test('the crown, cup and pitcher sit on the ledge clear of the mouldings',()=>{
  const low=[Infinity,Infinity,Infinity];
  let back=Infinity;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    if(y>1||c.getX(i)>.99)continue;
    const item=x<.19?0:x<.47?1:2;
    low[item]=Math.min(low[item],y);
    if(item===0)back=Math.min(back,z);
    if(y<.431)assert.ok(z>.226||Math.abs(x)>.529);
    if(y<.457)assert.ok(z>.198||Math.abs(x)>.511);
    if(y<.371)assert.ok(z<.452&&Math.abs(x)<.667);
  }
  assert.ok(low.every(y=>Math.abs(y-.37)<.0011));
  assert.ok(Math.abs(back-.16)<.0011);
});
