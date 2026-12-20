// Controller replay. The envelope is an assumed working allowance, not an
// excavated sack size. Turn times are scheduled with the pedestrian absent.
// The actual cart slows for a pedestrian, so measure its bearing separately.
import assert from 'node:assert/strict';
import {servicePath} from './household-routes.mjs';
import {pedestrianLine} from './pedestrian-line.mjs';
import {followGateRoute} from './west-gates-route.js';
import {prepareNeighborhoodPlan} from '../src/city/athens_neighborhoods.js';
import {frontagePlan} from '../src/city/frontage-life.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {CART_ROUTES} from '../src/city/cart-routes.js';
import {ANCIENT_ROADS} from '../src/city/athens_master_plan.js';
import {cartPath,cartPose} from '../src/living/cart-motion.js';

export const baker='lot--6294--7630',seller='lot--5747--6965',radius=.54;
const pose=(p,x,z)=>[p.x+x*Math.cos(p.rotY)+z*Math.sin(p.rotY),p.z-x*Math.sin(p.rotY)+z*Math.cos(p.rotY)];
export function distanceToCart(x,z,b){
  const u=(x-b.cx)*b.cosR-(z-b.cz)*b.sinR;
  const v=(x-b.cx)*b.sinR+(z-b.cz)*b.cosR;
  const a=Math.abs(u)-b.halfW,d=Math.abs(v)-b.halfD;
  return Math.hypot(Math.max(0,a),Math.max(0,d))+Math.min(0,Math.max(a,d));
}
export function stops(plan){
  const {lots}=plan,lot=lots.find(l=>l.id===baker);
  const {house:h,arch,spec}=lot;
  assert.equal(arch,13);
  const display=frontagePlan(lots,{...plan,atticaGround}).find(p=>p.id===seller);
  assert.equal(display.role,'grain');
  const foot=plan.landings.find(d=>d.plotX===h.x&&d.plotZ===h.z&&d.front);
  const stair=plan.stairBases.find(b=>Math.hypot(b.cx+b.halfD*Math.sin(b.rotY)-foot.x,b.cz+b.halfD*Math.cos(b.rotY)-foot.z)<.001);
  const {W,L,doorX}=spec;
  const local=(x,z)=>pose(h,x*h.scaleX,z*h.scaleZ);
  return {counter:[display.x,display.z],pickup:pose(display,0,.87),foot:[foot.x,foot.z],
    threshold:pose(h,doorX*h.scaleX,L*h.scaleZ/2+.74),run:2*stair.halfD,width:foot.width,
    door:local(doorX,L/2),oven:local(W/2+.85,-L*.16),table:local(W*.20,L/2+.34),
    tend:local(W/2+.85,-L*.16-1.025-.85/h.scaleZ),rear:local(W*.22,-L/2-.81/h.scaleZ),
    customer:local(W*.20,L/2+.66+.84/h.scaleZ),wingDepth:4.6*h.scaleZ,
    left:local(-.12,5.54),
    apron:[local(doorX,10),local(2,10)],corner:local(5.55,-5.68),
    ovenLevel:h.y+1.44*h.scaleY,tableLevel:h.y+1.22*h.scaleY};
}

export function walkDelivery({walker,traffic,read,signature,print,walkableHeightAt}){
  assert.equal(traffic?.cartCount,6,'Use --delivery --carts');
  const {parcels,network}=JSON.parse(read('/docs/Reconstruction.html').toString().split('id="data">')[1].split('</script>')[0]).scene.life;
  const start=parcels.findIndex(p=>p[0]===baker);
  assert.equal(parcels[parcels[start][14][2][0]][0],seller);
  const line=servicePath(network,start,2),via=pedestrianLine(line);
  const ends=stops(prepareNeighborhoodPlan());
  const approach=pts=>[ends.pickup,...pts.toReversed(),ends.foot,ends.threshold];
  const cfg=CART_ROUTES[0];
  assert.equal(cfg.roadId,'panathenaic_way');
  const pre=cartPath(ANCIENT_ROADS.find(r=>r.id===cfg.roadId));
  const pivot=cartPose({...cfg,pre,u:.06,turn:0});
  const axle=traffic.group.getObjectByName('athens-traffic:ox-cart-0');
  const turnSeconds=2.72*Math.PI*1.3/cfg.speed;
  const original=walker.playerRadius,dt=1/60;
  let clock=0;
  const update=(t,player=false)=>traffic.update(clock+=t,t,player?walker.worldPos:null,player&&walker.active);
  const levels={oven:ends.ovenLevel-walkableHeightAt(...ends.tend),table:ends.tableLevel-walkableHeightAt(...ends.customer),left:ends.tableLevel-walkableHeightAt(...ends.left)};
  print({levels,rig:signature('/tools/grain-delivery.mjs'),ends,seller,baker,radius,turnSeconds,pivot});
  function seek(seconds){
    // Coast all six carts normally to the approach, accepting at most
    // one 80 ms traffic update of phase quantisation.
    const target=cfg.speed*seconds;
    const mark=cartPose({...cfg,pre,u:.06+target/pre.total,turn:0,dir:-1});
    for(let t=0;t<18000;t++){
      const {x,z}=axle.position,rot=axle.rotation.y;
      const along=(mark.x-x)*mark.tx+(mark.z-z)*mark.tz;
      const heading=Math.sin(rot)*mark.tx+Math.cos(rot)*mark.tz;
      if(heading>.995&&along>=0&&along<.13&&Math.hypot(x-mark.x,z-mark.z)<.15){
        update(along/cfg.speed);
        return;
      }
      update(.08);
    }
    throw Error('No approaching cart for '+target);
  }
  function run(name,pts,r,phase=null){
    walker.keys.clear();
    walker.playerRadius=r;
    const {advance,record,targets}=followGateRoute(walker,pts,.10);
    walker.keys.add('alt');
    let closest=Infinity,passing=null,gap=Infinity,where=null,turnPoint=null,stalled=0;
    for(let t=0;t<15000;t++){
      const moved=record.moved;
      walker.update(dt);
      update(dt,true);
      const {x,z}=walker.worldPos,box=traffic.getDynamicColliders()[0];
      const d=Math.hypot(x-pivot.x,z-pivot.z);
      const edge=distanceToCart(x,z,box)-r;
      if(edge<gap){gap=edge;where=[x,z]}
      if(!record.turn&&d<closest){
        closest=d;
        const dot=box.sinR*pivot.tx+box.cosR*pivot.tz;
        passing={time:(t+1)*dt,x,z,axle:[axle.position.x,axle.position.z],
          degrees:Math.acos(Math.max(-1,Math.min(1,-dot)))*180/Math.PI};
      }
      if(advance())break;
      if(record.turn===record.ticks)turnPoint=[x,z];
      stalled=record.moved-moved<.0002?stalled+1:0;
      if(stalled>=180||(!record.turn&&t>=1799&&pts.length<8))break;
    }
    const {spawn,finish,ticks,moved,air,contacts,step,turn}=record;
    const clean=spawn===0&&finish<=.1&&turn>0&&air===0&&!Object.keys(contacts).length&&gap>0;
    const stop=targets.length?{x:walker.worldPos.x,z:walker.worldPos.z,goal:targets[0]}:undefined;
    print({name,phase,r,passing,gap,where,turnPoint,spawn,finish,ticks,moved,air,contacts,step,turn,stop,clean});
    return {passing,clean};
  }
  try{
    const reference=run('unopposed',approach(via),radius);
    assert.ok(reference.clean&&reference.passing.time>10,'Check unopposed route');
    for(const phase of [0,.25,.5,.75,1]){
      seek(reference.passing.time-phase*turnSeconds);
      run('shoulder',approach(via),radius,phase);
    }
    seek(reference.passing.time-.5*turnSeconds);
    run('axis',approach(line),radius,.5);
    for(const phase of [0,.25,.5,.75,1]){
      function turnRun(shift,name){
        seek(12);
        const wait=12+phase*turnSeconds;
        for(let t=0;t<wait;t+=.08)update(Math.min(.08,wait-t));
        const offsets=[2.85,0,-7.8].map(d=>[pivot.x+pivot.tx*d+pivot.tz*shift,pivot.z+pivot.tz*d-pivot.tx*shift]);
        run(name,offsets,radius,phase);
      }
      turnRun(cfg.lane+2.35,'bend');
      if(phase===.5)turnRun(cfg.lane,'centre');
    }
    run('customer',[line[0],ends.foot,ends.customer],original);
    run('customer-bend',[line[0],...ends.apron,ends.customer],original);
    run('customer-upper',[line[0],ends.foot,ends.threshold,ends.customer],original);
    run('customer-left',[line[0],ends.foot,ends.threshold,ends.left],original);
    run('oven',[ends.rear,ends.tend],original);
    run('oven-bend',[ends.rear,ends.corner,ends.tend],original);
  }finally{walker.playerRadius=original;walker.keys.clear()}
}
