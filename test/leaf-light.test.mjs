// The blades of a tree turn their upper faces to the light. A spray with a free
// roll showed as many leaves upside down as a heap of cut paper.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {lay,treeShape} from '../src/plants/trees.js';
import {treeForms} from '../src/plants/tree-forms.js';
import {oliveForms,orchardOlive} from '../src/plants/old-olives.js';
import {oliveCrown} from '../src/world/olive-stand.js';

/** Shares of the leaf area that look up and down, and its reach seen from above and from the side. */
function facing(g){
  const p=g.attributes.position.array,ix=g.index.array,s={area:0,up:0,down:0,above:0,side:0};
  for(let i=0;i<ix.length;i+=3){
    const [a,b,c]=[3*ix[i],3*ix[i+1],3*ix[i+2]],u=[0,1,2].map(k=>p[b+k]-p[a+k]),v=[0,1,2].map(k=>p[c+k]-p[a+k]);
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n);
    if(!l)continue;
    s.area+=l;s.above+=Math.abs(n[1]);s.side+=(Math.abs(n[0])+Math.abs(n[2]))/2;
    if(n[1]>.1*l)s.up+=l;if(n[1]<-.1*l)s.down+=l;
  }
  for(const k of ['up','down','above','side'])s[k]/=s.area;
  return s;
}

test('every grown tree and shrub lays its leaves to the sky, near and far',()=>{
  for(const [kind,form] of Object.entries(treeForms))for(const part of ['leaves','farLeaves']){
    const s=facing(treeShape(kind)[part]),flat=lay(form),far=part==='farLeaves'?.07:0;
    assert.ok(s.down<(flat>.8?.04:.13)+far,`${kind} ${part}: ${s.down.toFixed(2)} upside down`);
    assert.ok(s.side>.28,`${kind} ${part}: too thin from the side, ${s.side.toFixed(2)}`);
    if(part==='leaves'&&flat>.8)assert.ok(s.above>.66,`${kind}: ${s.above.toFixed(2)}`);
  }
});

test('the olives of the orchard and of the city hold their silver sides down',()=>{
  for(const kind of Object.keys(oliveForms))assert.ok(facing(orchardOlive(kind).leaves).down<.05,kind);
  for(const name of ['attica-olives-searsia','attica-olives-island'])assert.ok(facing(oliveCrown(name)).down<.02,name);
});

test('hanging and upright kinds keep their own habit',()=>{
  const plane=facing(treeShape('plane-a').leaves).above;
  for(const kind of ['poplar','stone-pine','laurel','willow'])assert.ok(facing(treeShape(kind).leaves).above<plane-.06,kind);
});
