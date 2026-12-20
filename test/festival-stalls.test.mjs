import assert from 'node:assert/strict';
import test from 'node:test';
import {Mesh,Raycaster,Vector3} from 'three';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {heightAt} from '../src/world/athens_heightfield.js';
import {festivalBasket,festivalStand,festivalStalls,festivalStores,supplyTables} from '../src/arch/festival-stalls.js';

const ground=(x,z)=>91-.071*(x-101)-.21*(z-146);
const near=(a,b)=>assert.ok(Math.abs(a-b)<.00005,a+' expected '+b);
const cast=(mesh,x,y,z,dir=-1)=>new Raycaster(new Vector3(x,y,z),new Vector3(0,dir,0),0,4)
  .intersectObject(mesh,false)[0]?.point.y;

test('woven festival awnings rest on all four rails and hang between them',()=>{
  for(const [index,site] of festivalStalls.entries()){
    const {frame,cloth}=festivalStand(ground,site,index),wood=new Mesh(frame);
    const p=cloth.attributes.position;
    let count=0;
    for(let i=0;i<=36;i++)for(let j=0;j<=20;j++){
      if(i&&j&&i!==36&&j!==20)continue;
      const k=j*37+i;
      near(cast(wood,p.getX(k),3,p.getZ(k))+.002,p.getY(k));
      count++;
    }
    assert.equal(count,112);
    const low=cast(new Mesh(cloth),.01,3,.02);
    assert.ok(low>1.82&&low<2.12);
    assert.ok(wood.geometry.index.count/3<1000);
  }
});

test('the festival counters, supply boxes and eight posts are solid but the shoppers can enter',()=>{
  const {group}=buildAthensCrowds(null,{}, {people:false});
  const street=group.userData.streetObstacleColliders,world=new AthensCollisionWorld();
  world.populateStreetObstacles(street);
  const hit=(x,z)=>world.resolveCapsule(x,z,heightAt(x,z)).hitTag;
  const at=({x,z,ry},u,v)=>hit(x+u*Math.cos(ry)+v*Math.sin(ry),z-u*Math.sin(ry)+v*Math.cos(ry));
  assert.equal(street.stoneObstacles.filter(o=>o.tag==='prop:festival-stall').length,16);
  for(const site of festivalStalls){
    for(const x of [-1.51,1.51])for(const z of [-.99,.99])assert.equal(at(site,x,z),'prop:festival-stall');
    for(const x of [-1.13,0,1.13])assert.equal(at(site,x,-.184),'prop:festival-stall');
    for(let x=-1;x<=1;x+=.1)assert.equal(at(site,x,.79),null);
  }
  for(const site of supplyTables){
    for(const x of [-.973,0,.973])assert.equal(at(site,x,-.12*x),'prop:festival-stall');
    for(const z of [-.85,.85])assert.equal(at(site,0,z),null);
  }
  for(const [x,z] of [[111.4,145.2],[112.5,144.6],[113.8,146.4],[96,148]])assert.equal(hit(x,z),null);
});

test('every post and counter leg reaches the slope under its own corner',()=>{
  for(const [i,site] of festivalStalls.entries()){
    const {frame,locate,y}=festivalStand(ground,site,i),wood=new Mesh(frame);
    for(const [x,z,dz] of [[1.51,0,.99],[1.08,-.184,.313]]){
      for(const side of [-1,1])for(const end of [-1,1]){
        const u=x*side,v=z+dz*end,soil=ground(...locate(u,v))-y;
        const bottom=cast(wood,u,soil-.18,v,1);
        assert.ok(bottom<soil&&bottom>soil-.04);
      }
    }
    near(cast(wood,-.4,1.2,-.14),.86);
    // Room in front of the east stand for the two browsing visitors.
    if(i===1)for(const [x,z] of [[111.4,145.2],[112.5,144.6]]){
      const u=(x-site.x)*Math.cos(site.ry)-(z-site.z)*Math.sin(site.ry);
      const v=(x-site.x)*Math.sin(site.ry)+(z-site.z)*Math.cos(site.ry);
      for(let j=0;j<12;j++)assert.equal(cast(wood,u+.29*Math.sin(j),1.68,v+.29*Math.cos(j)),undefined);
      const [bx,bz]=festivalBasket,rim=.33*.88*.98;
      assert.ok(Math.hypot(bx-u,bz-v)>rim+.29+.065);
      assert.ok(Math.hypot(bx-1.51,bz-.99)>rim+.14);
    }
  }
});

test('both supply stands have open leg space, seated crates and a clear gap to the awning',()=>{
  const stores=new Mesh(festivalStores(ground));
  assert.ok(stores.geometry.index.count/3<8400);
  for(const site of supplyTables){
    const {x,z,ry}=site;
    const at=(u,v)=>[x+u*Math.cos(ry)+v*Math.sin(ry),z-u*Math.sin(ry)+v*Math.cos(ry)];
    const y=ground(x,z);
    near(cast(stores,x,y+1,z+.02),y+.78);
    assert.equal(cast(stores,x,y+.58,z),undefined);
    for(const side of [-1,1]){
      const [a,b]=at(side*.525,.258);
      const bottom=cast(stores,a,ground(a,b)-.15,b,1);
      assert.ok(bottom<ground(a,b)&&bottom>ground(a,b)-.04);
      for(const dx of [-.246,.246])for(const dz of [-.196,.196]){
        const [u,v]=at(side*.973+dx,-side*.117+dz),bed=ground(u,v);
        const low=cast(stores,u,bed-.15,v,1);
        assert.ok(low<bed&&low>bed-.04);
        for(const stall of festivalStalls){
          const angle=stall.ry;
          const sx=(u-stall.x)*Math.cos(angle)-(v-stall.z)*Math.sin(angle);
          const sz=(u-stall.x)*Math.sin(angle)+(v-stall.z)*Math.cos(angle);
          assert.ok(Math.abs(sx)>1.87||Math.abs(sz)>1.37);
        }
      }
    }
  }
});
