import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {coverageQueue,idleRequired,classify} from '../tools/household-census.mjs';

test('every service choice is tested once, excluded or explicitly on site',()=>{
  const {scene:{life}}=JSON.parse(readFileSync(new URL('../docs/Reconstruction.html',import.meta.url),'utf8').split('id="data">')[1].split('</script>')[0]);
  const {queue,same,omitted}=coverageQueue(life);
  const expected=new Set();
  for(const [i,p] of life.parcels.entries())for(let k=0;k<7;k++){
    const [j]=k<5?p[14][k]:life.network.goods[k-5][i];
    if(j>=0)expected.add(i+'/'+k);
  }
  for(const [i,k] of same){
    assert.equal((k<5?life.parcels[i][14][k]:life.network.goods[k-5][i])[0],i);
    assert.ok(expected.delete(i+'/'+k));
  }
  for(const {i,j,k,id,to,m} of queue){
    assert.notEqual(i,j);
    assert.equal(life.parcels[i][0],id);
    assert.equal(life.parcels[j][0],to);
    assert.deepEqual(k<5?life.parcels[i][14][k]:life.network.goods[k-5][i],[j,m]);
    assert.ok(expected.delete(i+'/'+k));
  }
  assert.equal(expected.size,0);
  assert.equal(new Set(omitted.map(o=>o.id)).size,omitted.length);
  assert.deepEqual(coverageQueue(life).queue,queue);
});
test('a walk needs both endpoints, clean contacts and stable support',()=>{
  const t={turn:50,finish:.08,air:0,contacts:{},jump:.1,spawn:0};
  assert.equal(classify(t),'clear');
  for(const changes of [{turn:null},{finish:undefined},{finish:null},{finish:.1700001},{obstruction:[3,1]}])
    assert.equal(classify({...t,...changes}),'stopped');
  for(const changes of [{air:1},{contacts:{cart:{hits:3}}},{spawn:.001}])
    assert.equal(classify({...t,...changes}),'contact');
  assert.equal(classify({...t,jump:.21}),'support');
  assert.equal(classify({...t,jump:NaN}),'support');
});
test('pacing reservations take priority even after unrelated notes',()=>{
  const events=['claim','block','direct','resume','note'].map(action=>({id:'pacing',action}));
  assert.ok(!idleRequired(events.slice(0,3)));
  assert.ok(idleRequired([...events,{id:'services',action:'submit'}]));
  assert.ok(!idleRequired([...events,{id:'pacing',action:'submit'}]));
});
