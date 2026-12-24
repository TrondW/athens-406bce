import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {assemblyCrowd,assemblyPosts,fromHill,lateWays,toHill} from '../src/living/assembly.js';
import {squarePeople,rampPeople} from '../src/living/square-life.js';
import {work} from '../src/living/folk-clips.js';
import {isHeld} from '../src/living/cord.js';
import {props} from '../src/living/folk-props.js';
import {bustle} from '../src/living/folk-life.js';

const crowd=assemblyCrowd({ground:()=>0,hit:()=>({hitCount:0})}),posts=[...assemblyPosts(),...squarePeople(),...rampPeople()];
const recorded=['idle','talk','listen','sit','hold','walk'],known=a=>recorded.includes(a)||a in work;

test('the Assembly is a crowd of citizens, and nobody sits in another man\'s lap',()=>{
  assert.ok(crowd.length>1500&&crowd.length<3000,'there are '+crowd.length);
  assert.ok(crowd.every(p=>p.who.sex==='men'&&p.who.age!=='child'));
  const grid=new Map();for(const p of crowd){const k=Math.floor(p.x)+','+Math.floor(p.z);(grid.get(k)??grid.set(k,[]).get(k)).push(p)}
  let tight=0;for(const p of crowd)for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const q of grid.get(Math.floor(p.x)+i+','+(Math.floor(p.z)+j))??[])if(q!==p&&Math.hypot(p.x-q.x,p.z-q.z)<.36)tight++;
  assert.ok(tight<8,tight+' too close');
});
test('the visitor arrives in a lane, late-comers have their way, the platform is free',()=>{
  const nearest=(x,z)=>Math.min(...crowd.map(p=>Math.hypot(p.x-x,p.z-z)));
  assert.ok(nearest(-632,4)>.55);
  for(const way of lateWays)for(const [x,z] of way)assert.ok(nearest(...toHill(x,z))>1.2);
  for(const p of crowd){const [x,z]=fromHill(p.x,p.z);assert.ok(Math.hypot(x,z-18)>4.2)}
});
test('everybody knows what he does and has what he holds',()=>{
  for(const p of crowd)for(const a of [p.act,...p.pool,p.chat,p.cheer].filter(Boolean))assert.ok(known(a),a);
  for(const g of posts){assert.ok(g.when in bustle,g.when);
    for(const p of g.people)for(const q of [p,...(p.round??[])]){assert.ok(known(q.act),q.act);assert.ok(Number.isFinite(q.x+q.z+q.yaw));for(const t of [...(q.things??[]),...(q.take??[]),...(p.who.wears??[])])assert.ok(t in props,t)}}
});
test('nobody sits like the man beside him, and few hug their knees',()=>{
  const kind=p=>p.act.replace(/Left$/,''),sits=crowd.filter(p=>p.sits);let same=0,pairs=0;
  for(const [i,p] of sits.entries())for(const q of sits.slice(i+1,i+4))if(Math.hypot(p.x-q.x,p.z-q.z)<.95){pairs++;if(kind(p)===kind(q))same++}
  assert.ok(pairs>1000&&same/pairs<.02,same+' of '+pairs);
  assert.ok(sits.filter(p=>/Hug|Knees/.test(p.act)).length/sits.length<.34);
});
test('a rope is there while both its ends are held, and not after the Assembly',()=>{
  const g=posts.find(g=>g.people.some(p=>p.act==='ropeL')),there=g.people.map(p=>({...p,shown:true})),{x,z}=g.people[0];
  assert.equal(g.when,'assembly');assert.equal(bustle.assembly(16.5),0);assert.ok(bustle.assembly(9.6)>.9);
  assert.ok(isHeld(there,['ropeL','ropeR'],x,z));assert.ok(!isHeld(there.slice(0,1),['ropeL','ropeR'],x,z));assert.ok(!isHeld([],['ropeL','ropeR'],x,z));
});
test('the line of folk.js that the crowd builds on is still there',()=>{
  const folk=readFileSync(new URL('../src/living/folk.js',import.meta.url),'utf8'),hook=/const HOOK='([^']+)'/.exec(readFileSync(new URL('../src/living/throng.js',import.meta.url),'utf8'))[1];
  assert.equal(folk.split(hook).length,2);assert.match(folk,/uniform highp sampler2D folkBones/);assert.match(folk,/void folkPose\(\)\{/);
});
test('the crowd keeps its own columns behind all those folk.js reads',()=>{
  const folk=readFileSync(new URL('../src/living/folk.js',import.meta.url),'utf8'),throng=readFileSync(new URL('../src/living/throng.js',import.meta.url),'utf8');
  const columns=+/const COLUMNS=(\d+)/.exec(folk)[1],read=[...folk.matchAll(/\bfolk\((\d+)\)/g)].map(m=>+m[1]);
  assert.ok(Math.max(...read)<columns,'folk.js reads column '+Math.max(...read)+' of '+columns);assert.match(throng,/const NOW=COLUMNS,/);
});
