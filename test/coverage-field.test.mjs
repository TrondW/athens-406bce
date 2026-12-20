import test from 'node:test';
import assert from 'node:assert/strict';
import {cycleRoutes,angle,heading,routeOffset,fieldOptions,matchBooking,matchManifestSelection,driveFieldLeg,fieldTurn,fingerprintPaths,weatherConverged} from '../tools/coverage-field-route.mjs';
import {existsSync} from 'node:fs';

// Deliberate fake keyboard/clock; guarantees orchestration only, never proof
// of the production controller, scene geometry or rendered walk.
function fake({blocked=false,loseInput=false}={}){
  const walker={worldPos:{x:-31,y:101.6,z:80},yaw:Math.PI,_feetY:100,_isGrounded:true,
    lastCollision:{hitTag:null,hitCount:0},keys:new Set(),velocity:{x:0,z:0}};
  let t=0,frames=0;
  const tick=async()=>{
    frames++;t+=1000/60;const k=walker.keys;
    if(loseInput&&frames===12)k.clear();
    if(k.has('arrowleft'))walker.yaw+=2.15/60;
    if(k.has('arrowright'))walker.yaw-=2.15/60;
    const moving=k.has('w')&&!blocked,speed=moving?1.32:0;
    walker.velocity={x:-Math.sin(walker.yaw)*speed,z:-Math.cos(walker.yaw)*speed};
    walker.worldPos.x+=walker.velocity.x/60;walker.worldPos.z+=walker.velocity.z/60;
    walker._feetY=100+(walker.worldPos.z-80)*.1;walker.worldPos.y=walker._feetY+1.6;
    return t;
  };
  return {walker,tick,sampleGround:w=>({groundY:w._feetY,samplerY:w._feetY,terrainY:w._feetY-.2})};
}
const uuid='00000000-0000-4000-a000-000000000001',profile='chrome-review',manifest='docs/coordination/evidence/immutable.json';
const url=`http://localhost:8091/tools/coverage-field-walk.html?round=unique-a&reservation=${uuid}&profile=${profile}&manifest=${manifest}`;
const route=cycleRoutes().find(r=>r.id==='apron');

test('all four shelves and three authored flights remain exact, separate model routes',()=>{
  const r=cycleRoutes();assert.equal(r.length,7);assert.equal(r.filter(x=>x.kind==='shelf').length,4);assert.equal(r.filter(x=>x.kind==='flight').length,3);
  assert.equal(route.length,6);assert.deepEqual(route.pts,[[-31,80],[-31,86]]);
  assert.equal(routeOffset([-31,83],route.pts),0);assert.equal(routeOffset([-30,87],route.pts),Math.SQRT2);
  assert.ok(Math.abs(angle(Math.PI*3)-Math.PI)<1e-10); // wrapped orientation, not a hard-set yaw
  assert.equal(heading(route.pts[0],route.pts[1]),Math.PI);
  assert.ok(fingerprintPaths.every(p=>existsSync(new URL('../'+p,import.meta.url))));
});

test('requires isolated loopback origin, reservation, unique round and valid phase controls',()=>{
  const config=fieldOptions(url);assert.equal(config.route.id,'apron');assert.match(config.gamePath,/review=city-cov-unique-a/);assert.match(config.gamePath,/people=0&animals=0/);
  const flags=new URLSearchParams(fieldOptions(url+'&mode=inhabited&weather=rain&hour=17&route=flight-healing').gamePath.slice(2));
  assert.equal(flags.get('people'),'1');assert.equal(flags.get('animals'),'1');assert.equal(flags.get('weather'),'rain');assert.equal(flags.get('fantasy'),'0');
  for(const s of [url.replace('8091','8080'),url.replace('localhost','example.com'),url.replace('&reservation='+uuid,''),url.replace('unique-a','../oops'),url+'&route=wrong',url+'&weather=snow',url+'&mode=other'])assert.throws(()=>fieldOptions(s));
});

test('fake clock and controller complete apron out, actual key turn, and return with distinct sampled heights',async()=>{
  const f=fake();const out=await driveFieldLeg({...f,pts:route.pts,phase:'out',sampleGeometry:w=>({name:'fake',y:w._feetY})});
  assert.ok(out.complete);assert.ok(out.meshProbes.length>=11);assert.equal(out.visits.length,1);assert.ok(out.moved>5.7);assert.ok(out.samples.some(s=>s.keys.includes('w')));assert.ok(out.samples.at(-1).feetY>100.5);
  const turn=await fieldTurn({...f,target:route.pts[0]});assert.ok(turn.complete);assert.ok(Math.abs(turn.rotation)>2.8);assert.ok(turn.samples.some(s=>s.keys.some(k=>k.startsWith('arrow'))));
  const back=await driveFieldLeg({...f,pts:[...route.pts].reverse(),phase:'return'});assert.ok(back.complete);assert.ok(back.endpointError<.35);assert.ok(back.samples.at(-1).feetY<100.04);assert.equal(f.walker.keys.size,0);
});

test('fake interrupted, lost-input, stalled and invalid sample walks retain failure and clear keys',async()=>{
  for(const [f,opts,reason] of [
    [fake(),{visible:()=>false},'hidden'],[fake(),{cancelled:()=>true},'cancelled'],[fake({loseInput:true}),{},'input-lost'],
    [fake({blocked:true}),{stallMs:650},'stalled'],[fake(),{sampleGround:()=>({groundY:NaN})},'invalid-live-sample']]){
    const result=await driveFieldLeg({...f,pts:route.pts,phase:'failure',...opts});assert.equal(result.reason,reason);assert.equal(result.complete,false);assert.equal(f.walker.keys.size,0);
  }
});

test('approach that visits far point and then coasts out of tolerance is not accepted',async()=>{
  const f=fake(),original=f.tick;let sawMove=false;
  f.tick=async()=>{const t=await original();sawMove||=f.walker.keys.has('w');if(sawMove&&!f.walker.keys.has('w')&&f.walker.worldPos.z>85){f.walker.worldPos.z+=.03;}return t;};
  const out=await driveFieldLeg({...f,pts:route.pts,phase:'out'});assert.equal(out.reason,'arrived');assert.equal(out.visits.length,1);assert.equal(out.complete,false);assert.ok(out.endpointError>.35);
});

test('empty, mismatched, released or timing bookings never match coverage',()=>{
  const options=fieldOptions(url),book={id:uuid,at:'2026-12-18T20:00:00.000Z',action:'book',task:'coverage',holder:'datum',profile,channel:'unique-a',purpose:'diagnostic',expectedBuild:'a'.repeat(64),receipt:{path:'docs/coordination/evidence/clear.md',sha256:'b'.repeat(64)},note:'fixture'};
  const journal=events=>({version:1,events});assert.equal(matchBooking(journal([book]),options).id,uuid);
  for(const e of [[],[{...book,holder:'other'}],[{...book,channel:'wrong'}],[{...book,profile:'wrong'}],[{...book,purpose:'timing'}],[{...book,expectedBuild:'bad'}],
    [book,{...book,id:'00000000-0000-4000-a000-000000000002',channel:'other'}],
    [book,{...book,id:'00000000-0000-4000-a000-000000000002',action:'release',booking:uuid,outcome:'not-run',actualBuild:'unknown'}]])assert.throws(()=>matchBooking(journal(e),options));
});

test('teleported position, off corridor, and unsupported feet cannot complete a diagnostic leg',async()=>{
  const f=fake(),base=f.tick;let count=0;
  f.tick=async()=>{const t=await base();if(++count===12)f.walker.worldPos.z+=5;return t};
  assert.equal((await driveFieldLeg({...f,pts:route.pts,phase:'jump'})).reason,'discontinuous-motion');
  const off=fake({blocked:true}),advance=off.tick;
  off.tick=async()=>{const t=await advance();off.walker.worldPos.x+=.04;return t};
  assert.equal((await driveFieldLeg({...off,pts:route.pts,phase:'off-route'})).reason,'off-route');
  const hover=fake(),g=hover.sampleGround;
  hover.sampleGround=w=>({...g(w),groundY:w._feetY-2});
  assert.equal((await driveFieldLeg({...hover,pts:route.pts,phase:'unsupported'})).reason,'unsupported-feet');
});

test('invalid yaw and walking drift cannot pass a standing reverse turn',async()=>{
  const bad=fake();bad.walker.yaw=NaN;assert.equal((await fieldTurn({...bad,target:route.pts[1]})).reason,'invalid-live-sample');
  const drift=fake(),advance=drift.tick;drift.tick=async()=>{const t=await advance();drift.walker.worldPos.x+=.2;return t};
  assert.equal((await fieldTurn({...drift,target:route.pts[1]})).reason,'turn-drift-or-support');
});

test('weather selected but not converged at actual boundary cannot pass',()=>{
  const vals={rainIntensity:1,wetness:.7,puddleLevel:.6,mistBoost:.4,windStrength:.5,godRayStrength:.2};
  const s={requested:'rain',mode:'rain',target:vals,actual:{...vals},actualSource:'fixture'};
  assert.ok(weatherConverged(s));assert.equal(weatherConverged({...s,actual:{...vals,wetness:0}}),false);assert.equal(weatherConverged({...s,actual:null}),false);
});

test('unrequested external key or gamepad invalidates the keyboard-only diagnostic',async()=>{
  const a=fake();a.walker.keys.add('space');assert.equal((await driveFieldLeg({...a,pts:route.pts,phase:'external'})).reason,'external-input');
  const b=fake();b.walker.gamepadConnected=true;assert.equal((await fieldTurn({...b,target:route.pts[0]})).reason,'external-input');
});

test('a booked but unrelated JSON or stale/missing selected served byte cannot satisfy the manifest boundary',()=>{
  const origin='http://localhost:8091',entries=[...fingerprintPaths].sort().map((path,i)=>({path,role:i?'observed':'boundary-only',bytes:i,sha256:'a'.repeat(64)}));
  const m={schema:1,origin,createdAt:'2026-12-18T20:00:00.000Z',limitation:'fixture',manifestBodySha256:'b'.repeat(64),entries};
  assert.equal(matchManifestSelection(m,origin,[...entries]).selectionMatched,true);
  for(const [x,sel] of [[{},entries],[{...m,origin:'http://localhost:8080'},entries],[{...m,entries:entries.slice(1)},entries],
    [m,entries.slice(1)],[m,entries.map((e,i)=>i===4?{...e,bytes:999}:e)],[m,entries.map((e,i)=>i===4?{...e,sha256:'c'.repeat(64)}:e)]])
    assert.throws(()=>matchManifestSelection(x,origin,sel));
});
