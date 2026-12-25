// Every door of the laid-out streets can be reached on foot: a sill within one
// step of the ground, or a flight of stone steps that ends on it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {doorAudit,treads,boxIndex} from '../pipeline/door-audit.mjs';
import {atticaGround} from '../src/world/attica-ground.js';

const audit=await doorAudit(),planned=audit.doors.filter(d=>d.planned);
// DOOR_REPORT=file keeps the whole list, for choosing what to look at next.
if(process.env.DOOR_REPORT){const {layout,...rest}=audit;writeFileSync(process.env.DOOR_REPORT,JSON.stringify({...rest,unserved:layout.plannedDoors.filter(d=>d.unserved).map(d=>({id:d.house.id,rear:!!d.rear,x:d.x,z:d.z,yaw:d.yaw,room:d.room,width:d.width,sill:d.sill})),pads:layout.doorPads.length,galleries:layout.doorGalleries,stairs:layout.stairTiers.map(s=>s.nSteps+'/'+s.sideAccess+':'+s.placements.length).join(' ')}))}
const few=(list,most,what)=>assert.ok(list.length<=most,what+': '+list.length+', e.g. '+list.slice(0,4).map(d=>d.id+' '+d.over).join(' | '));

test('street doors stand within a step of the ground or have a flight to it',()=>{
  assert.ok(planned.length>13000);
  const front=planned.filter(d=>d.kind==='front'),rear=planned.filter(d=>d.kind==='rear'),side=planned.filter(d=>d.kind==='side');
  // Lower these as the last ones are solved, never raise them. The street doors
  // left over stand high over a lane too narrow for steps and a free way.
  few(front.filter(d=>d.fault==='nosteps'),40,'front doors without steps');
  few(front.filter(d=>d.fault==='buried'||d.fault==='bank'),8,'front doors under the ground');
  few(rear.filter(d=>d.fault==='nosteps'),0,'rear doors without steps');
  few(rear.filter(d=>d.fault==='buried'),21,'rear doors under the ground');
  // The gate in the court wall, high over the lower street on a slope.
  assert.ok(side.length>1000,side.length);
  few(side.filter(d=>d.fault==='nosteps'),0,'court gates without steps');
  // Whatever else is wrong with a flight, a door more than a step up has one, or is closed below.
  few(planned.filter(d=>!d.way&&d.free>=.9&&d.over[0]>.4&&d.up>d.over[0]-.05),0,'doors in the air');
});
test('the court gate of a farm or a house on its own plot has steps too (B268)',()=>{
  const gates=audit.doors.filter(d=>d.kind==='side'&&!d.planned);
  assert.ok(gates.length>100);
  few(gates.filter(d=>d.fault==='nosteps'),0,'gates without steps');
});
test('new flights leave walls and the doors of other houses clear',()=>{
  const {plannedDoors,doorPads,houseColliders}=audit.layout,walls=boxIndex(houseColliders);
  for(const p of doorPads)assert.ok(p.h>.3&&p.w>.2&&walls.at(p.x,p.z).length<=1,'landing in a wall at '+p.x+','+p.z);
  // Nobody has to climb a step higher than the hand's breadth of the rest.
  const steps=treads(audit.layout).index.all.map(b=>b.own);
  assert.ok(steps.length>11000);
  for(const {p} of steps)assert.ok(p.scaleY*.185<.22,'riser of '+p.scaleY*.185);
  assert.ok(plannedDoors.length>13000);
});
test('a lane keeps 1.4 m free beside every new flight, and galleries have a way down',()=>{
  const {plannedDoors,doorGalleries,doorBoards}=audit.layout;
  const ways=plannedDoors.filter(d=>d.flight?.way);
  assert.ok(ways.length>1500);
  const steps=boxIndex(plannedDoors.filter(d=>d.flight&&!d.rear).map(d=>({...d.flight.base,flight:d.flight}))),walls=boxIndex(audit.layout.houseColliders);
  const shut=ways.filter(({flight:{way:w},own})=>{
    const s=Math.sin(w.rotY),c=Math.cos(w.rotY);
    for(let u=-w.halfW;u<=w.halfW;u+=.4)for(let v=-w.halfD+.1;v<=w.halfD-.1;v+=.2){
      const x=w.cx+s*v+c*u,z=w.cz+c*v-s*u;
      if(steps.at(x,z).some(b=>b.own.flight.way!==w)||walls.at(x,z).some(b=>b.own!==own))return true;
    }
  });
  assert.equal(shut.length,0,shut.slice(0,4).map(d=>d.x+','+d.z).join(' | '));
  for(const g of doorGalleries)assert.ok(g.side&&g.fall>1&&g.fall<6&&g.run>.5,'gallery without a stair at '+g.x+','+g.z);
  assert.ok(doorBoards.length<1300,doorBoards.length);
});
