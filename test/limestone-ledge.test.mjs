import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {limestoneLedge,reach} from '../src/world/limestone-ledge.js';

test('an outcrop is one closed block with its root in the slope',()=>{
  const g=limestoneLedge(),p=g.attributes.position,ids=new Map(),of=[],edges=new Map();
  for(let i=0;i<p.count;i++){
    const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(4)).join();
    if(!ids.has(k))ids.set(k,ids.size);of.push(ids.get(k));
  }
  let volume=0;const a=new Vector3(),b=new Vector3(),c=new Vector3();
  for(let i=0;i<g.index.count;i+=3){
    const t=[0,1,2].map(k=>g.index.getX(i+k));
    [a,b,c].forEach((v,k)=>v.fromBufferAttribute(p,t[k]));volume+=a.dot(b.cross(c))/6;
    const q=t.map(j=>of[j]);if(new Set(q).size<3)continue;
    for(let k=0;k<3;k++){const e=[q[k],q[(k+1)%3]];const id=e.join();edges.set(id,(edges.get(id)??0)+1)}
  }
  for(const [e,n] of edges){const [x,y]=e.split(',');assert.equal(n,edges.get(y+','+x),'an open edge '+e)}
  assert.ok(volume>.5,'inside out or flat '+volume);
  assert.ok(g.index.count/3>600&&g.index.count/3<1700);
  const {min,max}=g.boundingBox;
  assert.ok(max.y<=reach.top+1e-6&&max.x<.53&&max.z<1.12&&min.y<-1&&max.x>.34&&max.z>.75,JSON.stringify([min,max]));
});
