import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {BoxGeometry,Mesh} from 'three';
import {Ground,standable,LOW,HIGH,HEAD,openBelow} from '../src/world/ground.js';

const slab=(x,y,z,w,h,d)=>{const m=new Mesh(new BoxGeometry(w,h,d));m.position.set(x,y,z);m.updateMatrixWorld();return m};
const close=(a,b,e=.002)=>assert.ok(Math.abs(a-b)<e,a+' is not '+b);

test('a bridge has a way over it and a way under it',()=>{
  const g=new Ground({terrain:()=>10});
  g.addMesh(openBelow(standable(slab(0,12.9,0,20,.2,4),HIGH))); // deck at 13 m, path at 10 m
  close(g.support(0,0),13);                          // arriving from nowhere
  close(g.support(0,0,'sandal',13),13);              // walking on the deck
  close(g.support(0,0,'sandal',10),10);              // walking below it
  close(g.support(0,0,'sandal',13-HEAD+.01),13);     // no room for the head: it bars the way
  close(g.support(0,0),13);                          // and the memory is not confused
  close(g.support(0,0,'sandal',10),10);
});
test('a terrace is solid: whoever stands at its foot is told how high it is',()=>{
  const g=new Ground({terrain:()=>10});
  g.addMesh(standable(slab(0,12.9,0,20,.2,4),HIGH));
  for(const feet of [10,11,12,13])close(g.support(0,0,'sandal',feet),13);
});
test('a cut replaces the earth, paving lies on it and a deck stands alone',()=>{
  const g=new Ground({terrain:()=>5,drawn:()=>4.6});
  g.add('cut','cellar',x=>x<0?2:null).add('paving','street',x=>x>5?4.7:undefined).add('deck','mole',x=>x>20?3:null,{earth:()=>1});
  close(g.support(-3,0),2);close(g.support(2,0),4.6);close(g.support(8,0),4.7);close(g.support(30,0),3);
  close(g.support(8,0,'stall'),4.6); // a post goes down to the soil
  assert.throws(()=>g.add('cut','cellar',()=>1));
  assert.throws(()=>g.add('floor','x',()=>1));
});
test('low steps reach less high over the earth than stairs, and a cellar floor is not the hill',()=>{
  for(const [reach,y,want] of [[LOW,1.4,1.5],[LOW,1.6,0],[HIGH,4.6,4.7],[HIGH,-.4,0]]){
    const g=new Ground({terrain:()=>0});g.addMesh(standable(slab(0,y,0,4,.2,4),reach));
    close(g.support(0,0),want);
  }
});
test('only a declared surface carries, and nobody reads that from a name',()=>{
  const files=[];(function walk(d){for(const f of readdirSync(d))statSync(d+'/'+f).isDirectory()?walk(d+'/'+f):f.endsWith('.js')&&files.push(d+'/'+f)})(new URL('../src',import.meta.url).pathname);
  for(const f of files){
    const text=readFileSync(f,'utf8');
    assert.ok(!/test\([\w.]*name\)\)[\w.]*userData\.walkable/.test(text),f+' reads walkable from a name');
  }
  const city=readFileSync(new URL('../src/world/city-ground.js',import.meta.url),'utf8');
  assert.ok(!/\.name\b/.test(city));
});
