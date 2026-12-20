import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Triangle,Vector3} from 'three';
import {caperBloom,caperBush} from '../src/world/field-flowers.js';

const g=caperBush(),index=g.index.array,{position,normal}=g.attributes;
const points=Array.from({length:position.count},(_,i)=>new Vector3().fromBufferAttribute(position,i));

// Project each seam through the local WebGL leaf displacement. A common
// instance translation just adds a constant to the phase of the sine.
function sway(p,phase){
  const t=Math.min(1,Math.max(0,p.y/1.4));
  const w=Math.sin(phase+.61*p.x+.94*p.y+.81*p.z)*t*t*(3-2*t);
  return new Vector3(p.x+.013*w,p.y,p.z+.007*w);
}

// A stem and its leaves use distinct shading normals. Weld only exactly
// coincident positions and follow the mesh edges to a buried vertex.
function checkRoots(count,pose){
  const graph=new Map(),roots=new Set();
  const key=pose.map(p=>p.toArray().join(','));
  for(let i=0;i<count;i++){
    const a=index[i],b=index[i%3===2?i-2:i+1];
    if(!graph.has(key[a]))graph.set(key[a],[]);
    graph.get(key[a]).push(key[b]);
    if(pose[a].y<0)roots.add(key[a]);
  }
  assert.ok(roots.size>12);
  for(const k of roots)for(const adjacent of graph.get(k))roots.add(adjacent);
  assert.equal(roots.size,graph.size,'part of caper detached from the soil');
}

test('all four caper flowers stay rooted through dawn, dusk and wind',()=>{
  const {caperStages}=g.userData;
  assert.equal(caperStages.length,5);
  assert.equal(caperStages.at(-1),index.length);
  assert.ok(!g.groups.length&&index.length<3000);
  const poses=[points,...[0,Math.PI/2,Math.PI,Math.PI*1.5].map(a=>points.map(p=>sway(p,a)))];
  for(const [x,y,i] of [[0,.95,0],[-1,.26,1],[-1,.19,2],[-1,.14,3],[-1,0,4],[1,.33,3],[1,.49,0]]){
    caperBloom(g,{x,y});
    assert.equal(g.drawRange.start,0);
    assert.equal(g.drawRange.count,caperStages[i]);
    for(const pose of poses)checkRoots(g.drawRange.count,pose);
  }
});

test('caper surfaces follow their contours and stay within the old planting envelope',()=>{
  for(const p of points){
    assert.ok(Math.hypot(p.x,p.z)<.388&&p.y<.421);
    if(p.y<0)assert.ok(p.y<-.06&&Math.hypot(p.x,p.z)<.01);
  }
  const tri=new Triangle(),face=new Vector3(),n=new Vector3();
  for(let i=0;i<index.length;i+=3){
    tri.setFromAttributeAndIndices(position,index[i],index[i+1],index[i+2]);
    assert.ok(tri.getArea()>1e-7);
    tri.getNormal(face);
    for(let j=i;j<i+3;j++){
      n.fromBufferAttribute(normal,index[j]);
      assert.ok(Math.abs(n.length()-1)<1e-5);
      // A height/width ratio s divides the vertical component of each
      // normal by s. The dot product before normalizing is linear in 1/s²,
      // so these endpoints cover the intermediate aspect ratios too.
      for(const s of [.67,1.5]){
        const dot=n.x*face.x+n.z*face.z+n.y*face.y/(s*s);
        assert.ok(dot>0,'inverted corner on triangle '+i/3+' at height/width '+s);
      }
    }
  }
});
