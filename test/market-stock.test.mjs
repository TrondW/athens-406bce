import {marketPitches,stallBearings,aiakeionApproach} from '../src/city/market-pitches.js';
import {before,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {HERO_ENTERABLE_BUILDINGS} from '../src/streaming/hero-buildings.js';
import {ANCIENT_ROADS} from '../src/city/athens_master_plan.js';
import {tripodSites} from '../src/city/athens_roads.js';
import {kidPlacements} from '../src/living/market-goats.js';
import {MathUtils} from 'three';
import {marketPath} from '../src/living/crowds.js';
import {fitStreetGroups} from '../src/living/passing.js';
import {copyistStand} from '../src/living/market-arrival.js';
import {deliveryStock,handbarrow,packDonkey,shopfronts,tripodsCrowdBuffers} from '../src/living/market-stock.js';
import {SHOTS,cameras} from '../tools/city-views.mjs';

const world=new AthensCollisionWorld();
before(async()=>{
  const {fetch}=globalThis;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=fetch}
  world.populateMonumentsAndProps();
});

function contact(x,z,radius=.38){
  return world.resolveCapsule(x,z,heightAt(x,z)+.09,radius).hitTag;
}
function local({x,z,ry},u,v,radius){
  return contact(x+u*Math.cos(ry)+v*Math.sin(ry),z-u*Math.sin(ry)+v*Math.cos(ry),radius);
}

test('conversation partners move together and a traveller clears the full circuit beside a stair',()=>{
  const frontage={cx:-284.37,cz:-324.32,halfW:4.1,halfD:5.3,rotY:.47};
  const bench={cx:-281.7,cz:-337.9,halfW:1.6,halfD:.44,rotY:.2};
  const steps={cx:-681.32,cz:-762.39,halfW:1.14,halfD:.89,rotY:-.41};
  const pair=[{x:-286.04,z:-323.02,yaw:-3.02},{x:-286.33,z:-323.97,yaw:.27}];
  const shopper={x:-281.6,z:-338.1};
  const traveller={kind:'wander',cx:-680.07,cz:-765.02,wanderR:1.86};
  const clear={x:-355,z:-455};
  const groups=[pair,[shopper],[traveller],[clear]];
  fitStreetGroups(groups,{houseColliders:[{...frontage,fixtures:[bench]}],stairBases:[steps]},()=>true);
  assert.ok(Math.abs(pair[1].x-pair[0].x+.29)<1e-8);
  assert.ok(Math.abs(pair[1].z-pair[0].z+.95)<1e-8);
  assert.deepEqual(pair.map(p=>p.yaw),[-3.02,.27]);
  assert.deepEqual(clear,{x:-355,z:-455});
  function outside(x,z,{cx,cz,halfW,halfD,rotY}){
    const c=Math.cos(rotY),s=Math.sin(rotY);
    assert.ok(Math.max(Math.abs((x-cx)*c-(z-cz)*s)-halfW,Math.abs((x-cx)*s+(z-cz)*c)-halfD)>.50);
  }
  for(const p of pair)outside(p.x,p.z,frontage);
  outside(shopper.x,shopper.z,bench);
  for(let t=0;t<10*Math.PI;t+=.1)
    outside(traveller.cx+traveller.wanderR*Math.cos(t),traveller.cz+traveller.wanderR*Math.sin(.8*t),steps);
});

test('walking bounds follow the bench ends, handgrips, panniers and 72 market loads',()=>{
  const {stock,benches,braziers}=shopfronts();
  for(const [,x,z] of [...stock,...deliveryStock])assert.equal(contact(x,z,.10),'prop:stock');
  for(const [x,z] of braziers)assert.equal(contact(x,z,.10),'prop:brazier');
  for(const bench of benches){
    // Sample the actual end. A full adult capsule can also touch nearby pots.
    for(const side of [-1,1])assert.equal(local(bench,side*.96,0,.08),'prop:bench');
    assert.equal(local(bench,0,.75),null);
  }
  for(const side of [-1,1]){
    assert.equal(local(handbarrow,side*.35,1.73),'prop:cart');
    assert.equal(local(packDonkey,0,side*.56),'prop:pack-donkey');
  }
  assert.equal(contact(225.4,57.6),null); // Earlier bench on the edge of the courtyard.
  const crowd=tripodsCrowdBuffers();
  for(const [,x,z] of stock)assert.ok(crowd.some(([a,b,r])=>Math.hypot(a-x,b-z)<r-.38));
});

test('the loading aisle, residents, tripods route and all eight shop approaches stay open',()=>{
  for(const [x,z] of [[copyistStand.x,copyistStand.z],[221.85,56.15],[223.75,56.10],
    [224.25,50.65],[225,40.85]])assert.equal(contact(x,z),null,'resident at '+[x,z]);
  for(let x=222.2;x<227;x+=.1)assert.equal(contact(x,53),null,'unloading at '+x);
  for(const [x,z] of [...SHOTS.map(s=>s.posXZ),...Object.values(cameras)]){
    if(x>210&&x<244&&z> -32&&z<67)assert.equal(contact(x,z),null,'camera at '+[x,z]);
  }
  for(const {x,z,d,rotY:ry} of HERO_ENTERABLE_BUILDINGS){
    const door={x,z,ry};
    for(let i=-5;i<=5;i++)for(let j=0;j<14;j++)
      assert.equal(local(door,i*.20,d/2+j*.25),null,'door at '+[x,z]);
    // The longest parallel flight ends at +5.26. Check one more metre
    // of the landing with a full-width capsule on each side of the stair.
    if(ry>0)for(let i=0;i<=25;i++)for(let j=0;j<5;j++)
      assert.equal(local(door,i*.25,d/2+.33+j*.21),null,'stair at '+[x,z]);
  }
});

test('both pedestrian lanes pass between the goat, monuments and the two northern carts',()=>{
  world.populateStreetObstacles({herms:tripodSites().map(({x,z,yaw})=>[x,z,2.15,'tripod',yaw])});
  for(const [cx,cz,,sc] of kidPlacements)world.addCylinder({cx,cz,radius:.396*sc,tag:'kid'});
  const {pts,width}=marketPath(ANCIENT_ROADS.find(r=>r.id==='street_of_tripods'));
  for(let i=0;i<pts.length-1;i++){
    const [x,z]=pts[i],[tx,tz]=pts[i+1];
    if(z<=-85)break;
    const length=Math.hypot(x-tx,z-tz),n=Math.ceil(length/.15);
    for(let j=0;j<n;j++){
      const a=x+(tx-x)*j/n,b=z+(tz-z)*j/n;
      const spread=.22*width*(1-.80*MathUtils.smoothstep(b,38,55));
      for(const step of [-1,-.5,0,.5,1]){
        const u=a-step*spread*(tz-z)/length,v=b+step*spread*(tx-x)/length;
        assert.equal(contact(u,v),null,'route at '+[u,v]);
      }
    }
  }
});

test('the Aiakeion stairs and northwest monument stay clear of ropes, shoppers and passing groups',()=>{
  const {stalls}=marketPitches();
  const plots=aiakeionApproach(stalls,heightAt);
  const lastBooth=stalls.find(s=>Math.hypot(s.x+384.4,s.z+335.29)<.02);
  assert.ok(lastBooth&&plots.some(p=>p.cx===lastBooth.x&&p.cz===lastBooth.z));
  function gap(x,z,{cx,cz,halfW,halfD,rotY}){
    const c=Math.cos(rotY),s=Math.sin(rotY);
    return Math.max(Math.abs((x-cx)*c-(z-cz)*s)-halfW,
      Math.abs((x-cx)*s+(z-cz)*c)-halfD);
  }
  const fitted=stalls.filter(s=>s.seed);
  assert.equal(fitted.length,5);
  for(const {x,z,type,rotY} of fitted){
    const [w,d]=stallBearings[type],c=Math.cos(rotY),s=Math.sin(rotY);
    for(const i of [-1,1])for(const j of [-1,1]){
      // Include all four guy stakes and both ends of the browsing aisle.
      for(const [u,v] of [[i*(w/2+.52),j*(d/2+.45)],[i*1.08,3.12+j*.28]]){
        const px=x+u*c+v*s,pz=z-u*s+v*c;
        for(const p of plots.slice(0,3))assert.ok(gap(px,pz,p)>.42,[px,pz]);
        assert.equal(contact(px,pz),null);
      }
    }
  }
  const pair=[{x:-377.12,z:-317.20},{x:-377.93,z:-317.69}];
  const walker={kind:'wander',cx:-380.07,cz:-320.98,wanderR:.82};
  fitStreetGroups([pair,[walker]],null,()=>true,plots);
  assert.ok(Math.abs(pair[0].x-pair[1].x-.81)<1e-6);
  assert.ok(Math.abs(pair[0].z-pair[1].z-.49)<1e-6);
  for(const plot of plots){
    for(const p of pair)assert.ok(gap(p.x,p.z,plot)>.51);
    for(const u of [-.82,.82])for(const v of [-.82,.82])
      assert.ok(gap(walker.cx+u,walker.cz+v,plot)>.51);
  }
});

test('a player can turn from the market lane around the north corner of Nikias into the road',()=>{
  const crossing=new AthensCollisionWorld();
  const spec=HERO_ENTERABLE_BUILDINGS.find(s=>s.id==='house-of-nikias');
  crossing.populateEnterableBuildings([{spec,floorY:heightAt(spec.x,spec.z)}]);
  crossing.populateMonumentsAndProps();
  crossing.populateStreetObstacles({herms:tripodSites().map(({x,z,yaw})=>[x,z,2.15,'tripod',yaw])});
  const turn=[[220.9,37],[224.35,36.96],[227.58,36.97],[228.4,31.2]];
  for(let i=1;i<turn.length;i++){
    const [x,z]=turn[i-1],[a,b]=turn[i];
    const steps=Math.ceil(Math.hypot(a-x,b-z)/.04);
    for(let k=0;k<=steps;k++){
      const u=x+(a-x)*k/steps,v=z+(b-z)*k/steps;
      const hit=crossing.resolveCapsule(u,v,heightAt(u,v),.42,1.72);
      assert.equal(hit.hitCount,0,[u,v,hit.hitTag].join(', '));
    }
  }
});
