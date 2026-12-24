import test from 'node:test';import assert from 'node:assert/strict';
import {plugins,works} from '../src/life/plugins.js';import {lifeHost} from './support/life-host.mjs';
import {late,terms,comes,sums,lend,order,standing,words,lines,gifts,fill,cost,hungry,share,alive,coming,spots,PEACE,SIEGE,LOST,START,scene} from '../src/life/grain/late.js';
const at=(s,...q)=>{const g=lifeHost({plugins,works}),was=g.host.quests.done;g.life.begin();g.life.s.slot=s;g.life.s.obols=2000;g.host.quests.done=id=>q.includes(id)||was.call(g.host.quests,id);return g};
test('a share in the ship is an even bet, told as it is, and never sails into the lost war',()=>{
  for(const t of [sums.summer,sums.late])assert.ok(Math.abs((1+t.more)*(1-t.lost)-1)<1e-9);
  let n=0,home=0;for(let s=0;s<6000;s++){n++;if(comes(s,sums.summer))home++}assert.ok(Math.abs(home/n-.8)<.03,'home '+home/n);
  for(let s=0;s<200;s++){const t=terms(s);if(t){assert.ok(!(s<PEACE&&t.back>LOST),'home before the fleet is lost');assert.ok(s<LOST||s>=PEACE)}}
  let won=0,lost=0;for(let s=57;s<240;s++){if(!terms(s))continue;const g=at(s,'g-ship');assert.ok(lend(g.life,300));assert.equal(g.life.s.obols,1700);assert.ok(!lend(g.life,300),'one ship');
    const x={...late.clean(JSON.parse(JSON.stringify(g.life.mine('late')))).ship};assert.deepEqual(x,g.life.mine('late').ship);const r=[];g.life.s.slot=x.back;const before=g.life.s.obols;late.dawn(g.life,r);assert.equal(r.length,1);const got=g.life.s.obols-before;if(x.home){won++;assert.equal(got,terms(s).late?400:375)}else{lost++;assert.equal(got,0)}assert.equal(g.life.mine('late').ship,null)}
  console.log('voyages home '+won+', lost '+lost);assert.ok(won&&lost);
});
test('a stone with his name is dear, and can be read by anybody',()=>{
  for(const k of gifts)for(const l of lines){const g=at(140,'g-ship');assert.ok(order(g.life,k.id,l.id));assert.equal(g.life.s.obols,2000-sums.gifts[k.id]);assert.ok(!standing(g.life));g.go(...spots.gift);assert.ok(!g.offers().some(o=>o.id.startsWith('late:')));
    g.life.s.slot+=3;assert.ok(standing(g.life));g.offers().find(o=>o.id==='late:read').act();assert.ok(g.said.includes(l.read));assert.equal(words(g.life.mine('late').gift)[0],'ΛΥΚΟΣ');assert.equal(scene(g.life,{x:spots.gift[0]+20,z:spots.gift[1],hour:9}).id,'gift')}
  assert.ok(!order(at(140).life,'pillar','nobody'));
});
test('the bowls of the winter: what they cost, and who remembers',()=>{
  const run=how=>{const g=at(START,'w-store','g-ship'),L=g.life;L.s.obols=how==='none'?0:9000;let spent=0;for(let s=START;s<PEACE;s++){L.s.slot=s;for(const p of coming(L)){const b=L.s.obols;if(how==='jar'){L.stash.add('wheat',9,{force:true})}if(how!=='none'&&fill(L,p.id,how==='jar'?'jar':'silver'))spent+=b-L.s.obols}assert.ok(!fill(L,'philte')||how==='none','once a day')}
    L.s.slot=PEACE;g.host.quests.done=id=>['w-store','w-walls','g-ship'].includes(id);g.go(...spots.bowls);const lines=[];for(let i=0;i<6;i++){const o=g.offers().find(o=>o.id==='late:thanks');if(o){o.act();lines.push(g.said.at(-1))}}return {L,spent,lines}};
  const a=run('silver'),b=run('jar'),c=run('none');console.log('four neighbours through the winter: '+a.spent+' obols');assert.ok(a.spent>700&&a.spent<3500);assert.equal(b.spent,0);
  for(const x of [a,b]){assert.equal(x.lines.length,4);assert.ok(hungry.every(p=>x.lines.includes(p.full)))}assert.equal(c.lines.length,3);assert.ok(!alive(c.L,'aristeas'));assert.equal(share(c.L,'simo'),'none');
  assert.ok(late.clean(JSON.parse(JSON.stringify(b.L.mine('late')))).bowls.simo===PEACE-START);assert.ok(a.L.mine('late').bowls.simo<PEACE-START,'on some days silver buys nothing');
});
test('siege pay: a third to a half of what it was, for the pieces and the days between',()=>{
  const g=at(SIEGE-1);assert.equal(g.life.paid(6),6);g.life.s.slot=SIEGE;assert.deepEqual([3,4,5,6].map(n=>g.life.paid(n)),[1,2,2,2]);assert.equal(g.life.paid(0),0);g.life.s.slot=PEACE;assert.equal(g.life.paid(5),5);
});
test('the words keep the house style',()=>{for(const t of [...hungry.flatMap(p=>[p.here,p.full,p.some,p.none]),...lines.flatMap(l=>[l.name,l.read]),...gifts.flatMap(g=>[g.name,g.text])])assert.ok(!/[—–'"!]/.test(t)&&t.length<=430,t)});
test('they stand on free ground',async()=>{
  const {prepareWorld}=await import('../tools/city-geometry.mjs'),{heightAt}=await import('../src/world/athens_heightfield.js'),{homeAt}=await import('../src/world/home-site.js'),{places}=await import('../src/life/grain/late-stage.js'),{world}=await prepareWorld();
  for(const [n,x,z,r] of [...places.map(p=>['bowl',...homeAt(...p),.35]),['archias',...spots.archias,.35],['stone',...spots.gift,.7],['path',spots.gift[0],spots.gift[1]+2,.4]])assert.equal(world.resolveCapsule(x,z,heightAt(x,z),r,1.75,null).hitCount,0,n);
});
