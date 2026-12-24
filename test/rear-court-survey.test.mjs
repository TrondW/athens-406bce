// Feasibility controls for the archived 8190 proposal. No live permissions,
// furnishings, door swing, street traffic or gameplay edits are assumed.
import test from 'node:test';
import assert from 'node:assert/strict';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {evidence,needs,optional} from './support/evidence.mjs';

// The survey tool takes the measured house from its record as it loads.
const survey=evidence('rear-court-8190-20261218.json');
const {archive,world,first,second,start,end,proposal,roundTrip,installed}=await optional('tools/rear-court-survey.mjs',survey);
const {house:h,colliders,rear,court,profile}=archive??{};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} differs from ${b}`);

test('the archived court and both closed doors lie inside the original house blocker',needs(survey),()=>{
  const original=new AthensCollisionWorld();
  original.populateNeighborhoodHouses(colliders);
  for(const [i,p] of profile.entries()){
    const [x,z]=world(...p.localXZ);
    near(p.worldXZ[0],x);
    near(p.worldXZ[1],z);
    const hit=original.resolveCapsule(x,z,p.deck,.42,1.72);
    assert.equal(hit.hitCount>0,i!==0);
    if(i)near(p.deck,profile[1].deck);
  }
  for(const door of [rear,court]){
    near(door.z,door.firstFaceZ.wall);
    near(door.frameWidthM,(door.jambs[1]-door.jambs[0])*h.scaleX);
    near(door.frameHeightM,(door.lintel-door.sill)*h.scaleY);
    near(door.sill*h.scaleY+h.y-profile[1].deck,.0256354);
  }
});

test('opposing returns screen the widest straight sightline through both open frames',needs(survey),()=>{
  const maxSlope=(court.jambs[1]-rear.jambs[0])/(court.z-rear.z);
  assert.ok((end-start)*maxSlope<second-first);
  near((rear.frameWidthM-1.08)/2,.060628);
  near((court.frameWidthM-1.08)/2,.128368);
});

test('offset and over-width controls foul the rear frame of the proposal',needs(survey),()=>{
  const trial=proposal();
  function blocked(offset,r){
    return trial.resolveCapsule(...world(rear.x+offset/h.scaleX,rear.z),profile[1].deck,r,1.72).hitCount>0;
  }
  for(const dir of [-1,1]){
    assert.equal(blocked(dir*.06,.54),false);
    assert.equal(blocked(dir*.061,.54),true);
  }
  assert.equal(blocked(0,.61),true);
});

test('isolated screened proposal allows a slow centred round trip from the court',needs(survey),()=>{
  for(const hz of [30,60,90])for(const radius of [.42,.54]){
    const {spawn,turn,finish,contacts,air,ticks,moved}=roundTrip(radius,hz,true);
    near(spawn,0);
    assert.ok(turn>0&&finish<.04);
    assert.deepEqual(contacts,{});
    assert.equal(air,0);
    assert.ok(ticks>turn&&moved>23&&moved<24);
  }
});

test('the fitted house retains a screened, supported slow return from the quern',needs(survey),async()=>{
  const {doors,runs,levels}=await installed();
  near(doors[0].firstZ,end);
  near(doors[1].firstZ,start);
  for(const d of doors){
    assert.ok(Number.isFinite(d.minHalf)&&d.minHalf>.58);
    for(const gap of d.loadedSideAllowance){
      assert.ok(gap>.04&&gap<=d.minHalf-.54+.001);
    }
  }
  assert.ok(Math.max(...levels)-Math.min(...levels)<.05);
  const slow=runs.filter(r=>r.stroll);
  assert.equal(slow.length,6);
  for(const r of slow){
    assert.equal(r.hits,0);
    assert.equal(r.air,0);
    near(r.spawn,0);
    assert.ok(r.turn>0&&r.finish<.04);
    assert.ok(r.moved>30&&r.moved<31);
  }
});
