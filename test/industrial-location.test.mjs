// Scope: the 406 BCE K, K well and L location replay. These are fitted
// controls for change detection. No additional geodetic accuracy is implied.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {industrialPoint,industrialPlans} from '../src/city/industrial-houses.js';
import {quarterPlans,quarterPoint,plotPoints,quarterApproaches} from '../src/city/agora-layout.js';

const survey=JSON.parse(readFileSync(new URL('../data/survey/agora.json',import.meta.url)));
const pick=(list,key)=>list.find(v=>v.id==='agora-industrial-'+key);
const k=pick(quarterPlans,'k'),l=pick(quarterPlans,'l');
const near=(x,y,eps=1e-8)=>assert.ok(Math.abs(x-y)<eps,`${x} differs from ${y}`);
const local=([x,z])=>[(x+474.5)*Math.cos(.49)+(z+205)*Math.sin(.49),
                      (z+205)*Math.cos(.49)-(x+474.5)*Math.sin(.49)];
const lane=pick(survey,'lane').geometry.map(local);
const delta=([x,z],[u,v])=>Math.hypot(x-u,z-v);
const span=p=>[Math.min(...p.map(a=>a[1])),Math.max(...p.map(a=>a[1]))];
const overlap=(a,b)=>Math.min(span(a)[1],span(b)[1])-Math.max(span(a)[0],span(b)[0]);
const clearance=([x,z])=>{
  const i=lane.findIndex(p=>p[1]>z);
  const [a,b]=lane.slice(i-1,i+1);
  return x-a[0]-(z-a[1])*(b[0]-a[0])/(b[1]-a[1]);
};

test('K and L retain the fitted valley frame, west fronts and positions opposite C and D',()=>{
  for(const control of [[0,0],[1,0],[0,1],[22.35,-3.5],[21.55,5.88]])
    near(delta(control,local(industrialPoint(...control))),0);
  for(const [id,model,front,radius] of [['k',k,8.60,26],['l',l,7.60,27]]){
    const record=pick(survey,id),outline=plotPoints(model);
    assert.equal(record.precision,'fitted');
    assert.equal(record.uncertainty,radius);
    near(delta(outline[0],outline[3]),front);
    assert.deepEqual(outline.map(p=>p.map(x=>+x.toFixed(2))),record.geometry);
  }
  const [c,d]=industrialPlans.map(p=>p.outline);
  const [km,lm]=['k','l'].map(id=>pick(survey,id).geometry.map(local));
  for(const [actual,expected] of [
    [overlap(km,c),6.346049],[overlap(km,d),3.085375],[overlap(lm,c),7.607388],
    [span(lm)[0]-span(km)[1],.774999],[clearance(km[0]),1.639613],[clearance(km[3]),3.080949],
    [clearance(lm[0]),2.330244],[clearance(lm[3]),2.675151]
  ])near(actual,expected,.000001);
  const access=quarterApproaches.find(({pts})=>delta(local(pts.at(-1)),[30,-3.83])<1e-6);
  assert.deepEqual(access.pts.map(local).map(p=>p.map(v=>+v.toFixed(2))),[[21,-5.24],[30,-5.24],[30,-3.83]]);
});

test('the fitted K shaft stays within the northeast space at the registered point',()=>{
  const record=pick(survey,'k-well'),[u,v]=k.well;
  assert.equal(record.precision,'fitted');
  assert.equal(record.uncertainty,26);
  const [x,z]=record.geometry[0];
  assert.deepEqual([x,z],[-449.05,-193.78]);
  near(delta(quarterPoint(k,u,v),[x,z]),.006251,.000001);
  assert.ok(u>k.wings[0].rect[2]&&u<k.outline[1][0]&&v>0&&v<k.wings[1].rect[1]);
});
