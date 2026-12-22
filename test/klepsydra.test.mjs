import {before,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {cutTerrain} from '../src/world/terrain-holes.js';
import {slopeSurface} from '../src/city/peripatos-stone.js';
import {ATTIC_SPRINGS} from '../src/geo/attic-waters.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {buildKlepsydra} from '../src/arch/klepsydra.js';
import {hollowAt} from '../src/arch/klepsydra-rock.js';
import {buildAcropolisSacredCaves} from '../src/world/athens_acropolis_detail.js';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {court,heights,house,inSpring,klepsydraDistance,klepsydraFloor,klepsydraHoles,level,origin,riser,spring,within,world}
  from '../src/arch/klepsydra-plan.js';

// Parsons 1943, Hesperia 12, pp. 191-230. The page numbers are in the messages.
const solid=new AthensCollisionWorld(),eye=new Raycaster();
let group,soil,rock,natural;
before(async()=>{
  const fetch=globalThis.fetch;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=fetch}
  const plain=new MeshBasicMaterial({side:DoubleSide});
  natural=slopeSurface();
  group=buildKlepsydra(natural,{poros:plain,rock:plain,water:plain});
  group.updateMatrixWorld(true);
  rock=group.getObjectByName('klepsydra:rock');
  const land=buildAtticaCoreGeometry();
  cutTerrain(land,klepsydraHoles());
  // Only the triangles close by, so that rays stay quick.
  const p=land.attributes.position,I=land.index.array,near=[];
  for(let i=0;i<I.length;i+=3)if([0,1,2].every(k=>Math.abs(p.getX(I[i+k])+165)<40&&Math.abs(p.getZ(I[i+k])+70)<40))near.push(I[i],I[i+1],I[i+2]);
  land.setIndex(near);
  soil=new Mesh(land,plain);
  solid.populateMonumentsAndProps({animals:false});
});

const at=(e,s)=>world(spring(e,s));
const cast=(from,dir,far,...what)=>{eye.set(new Vector3(...from),new Vector3(...dir));eye.far=far;return eye.intersectObjects(what.length?what:[group,soil],true)};
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const near=(a,b,by,why)=>assert.ok(Math.abs(a-b)<=by,why+': '+a+' against '+b);

test('the spring house and the court keep the measured sizes',()=>{
  const {basin,platform,stair}=house;
  near(basin.s[1]-basin.s[0],4.5,.25,'basin length');
  near(basin.e[1]-basin.e[0],2.35,.12,'basin width');
  near(heights.platform-heights.basin,4.19,.2,'basin depth');
  near(level+heights.parapet+heights.coping-heights.basin,7.925,.25,'coping to basin floor');
  near(platform.e[1],1.75+.48,.05,'platform and the kerb of the basin');
  assert.equal(stair.risers,8);
  near(2.28/stair.risers,.285,.01,'low steps');
  assert.equal(court.steps.count,7);
  near(level-heights.court,2.25,.001,'court below the entrance');
  near(2.25/court.steps.count,.325,.005,'court risers');
  near(gap(court.northWall.from,court.northWall.to),18.5,1.5,'north wall');
  assert.equal(house.posts.length,5);
  assert.equal(house.inlets.length,4);
});

test('the floor steps down in even risers and stays level at the bottom',()=>{
  const seen=[];
  for(let t=-.1;t<1.3;t+=.004){
    const a=riser(0),b=riser(6),m=k=>[(k[0][0]+k[1][0])/2,(k[0][1]+k[1][1])/2],p=m(a),q=m(b);
    const h=klepsydraFloor(...world([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]));
    if(h!==null&&h!==seen.at(-1))seen.push(h);
  }
  assert.equal(seen.length,8);
  seen.slice(1).forEach((h,i)=>near(seen[i]-h,2.25/7,1e-6,'riser '+i));
  near(seen.at(-1),heights.court,1e-6,'court floor');
  const stair=[];
  for(let e=0;e<3;e+=.02){const h=klepsydraFloor(...at(e,-.45));if(h!==stair.at(-1))stair.push(h)}
  assert.equal(stair.length,9);
  near(stair.at(-1),heights.platform,1e-6,'platform');
});

test('no crack in the floor lets a walker up to the old slope between street, steps and paving',()=>{
  const [n,c]=[0,1].map(k=>[court.steps.top[k],court.steps.foot[k]]);
  for(let w=.1;w<.95;w+=.05)for(let t=-.05;t<1.1;t+=.0004){
    const p=[0,1].map(j=>{const a=n[0][j]+(n[1][j]-n[0][j])*t,b=c[0][j]+(c[1][j]-c[0][j])*t;return a+(b-a)*w});
    assert.notEqual(klepsydraFloor(...world(p)),null,'crack at '+p);
  }
});

test('the floor underfoot is the drawn stone, not the air above it or the rock through it',()=>{
  for(const [e,s] of [[1,2],[1,4.6],[.6,-.45],[1.5,-.45],[2.3,-.45],[3.4,.4],[-2,2.5]]){
    const [x,z]=at(e,s),y=klepsydraFloor(x,z),hit=cast([x,y+1.2,z],[0,-1,0],2)[0];
    assert.ok(hit,'no floor at '+[e,s]);
    near(hit.point.y,y,.06,'drawn floor at '+[e,s]);
  }
  for(const [u,v] of [[9,14],[14,11],[19,9],[22,14],[16,16]]){
    const [x,z]=world([u,v]),hit=cast([x,heights.court+1.5,z],[0,-1,0],3)[0];
    near(hit.point.y,heights.court,.06,'court at '+[u,v]);
  }
});

const walk=(points,step=.05)=>{
  let [x,z]=points[0],y=klepsydraFloor(x,z)??natural(x,z);
  for(const target of points.slice(1))for(let n=0;gap([x,z],target)>.12;n++){
    assert.ok(n<900,'stuck at '+inSpring(x-origin[0],z-origin[1])+' on the way to '+target);
    const d=gap([x,z],target),k=Math.min(1,step/d);
    const r=solid.resolveCapsule(x+(target[0]-x)*k,z+(target[1]-z)*k,y);
    const h=klepsydraFloor(r.x,r.z)??natural(r.x,r.z);
    assert.ok(h-y<.4&&y-h<.6,'a step of '+(h-y)+' at '+[r.x,r.z]);
    ({x,z}=r);y=h;
  }
  return [x,y,z];
};
const middle=k=>world([(riser(k)[0][0]+riser(k)[1][0])/2,(riser(k)[0][1]+riser(k)[1][1])/2]);

test('people walk into the court, along it and back out',()=>{
  const street=world([.8,18.5]),route=[street,middle(0),middle(6),world([13,13]),world([20,10])];
  near(walk(route)[1],heights.court,1e-6,'reached the court');
  near(walk(route.toReversed())[1],level,.7,'back at the street');
});

test('people go down the low steps, along the platform and up again',()=>{
  const route=[at(-1.5,-.44),at(.2,-.44),at(2.6,-.44),at(2.9,.4),at(1.2,1),at(1.2,5)];
  near(walk(route)[1],heights.platform,1e-6,'reached the platform');
  near(walk(route.toReversed())[1],level,1e-6,'back at the entrance');
});

test('all the paving of the court is open to a walker, right up to the walls and the cliff',()=>{
  let tried=0;
  // Clear of the edges by a shoulder, and of the spring house that stands on its south-west side.
  const inset=(u,v)=>court.floor.every((a,i)=>{const b=court.floor[(i+1)%court.floor.length];
    return Math.abs((b[0]-a[0])*(v-a[1])-(b[1]-a[1])*(u-a[0]))/gap(a,b)>.5});
  const byHouse=(u,v)=>{const [e,s]=inSpring(u,v),{north}=house;return s>north.s[0]-.42&&e<north.e[1]+.42};
  for(let u=6;u<25;u+=.4)for(let v=6;v<20;v+=.4){
    if(!within(court.floor,u,v)||!inset(u,v)||byHouse(u,v)||Math.hypot(u-court.socket[0],v-court.socket[1])<.8)continue;
    const [x,z]=world([u,v]),r=solid.resolveCapsule(x,z,heights.court);tried++;
    assert.ok(gap([r.x,r.z],[x,z])<.01,'pushed off the paving at '+[u,v]+' by '+r.hitTag);
  }
  assert.ok(tried>400);
  // The cliff stops the walker close to where it is drawn.
  for(const u of [15,17,19.5,21.5]){
    const [x,z]=world([u,13]),hit=cast([x,heights.court+1,z],[0,0,1],12,rock)[0];
    let at=z;
    for(let i=0;i<200;i++){const r=solid.resolveCapsule(x,at+.05,heights.court);if(r.hitCount)break;at=r.z}
    assert.ok(hit&&hit.point.z-at<1.7&&hit.point.z-at>.2,'cliff at '+u+' drawn '+hit?.point.z+' stopped '+at);
  }
});

test('the paving runs in under the cliff without a trench',()=>{
  const [a,b,c]=court.floor.slice(2,5);
  for(const [p,q] of [[a,b],[b,c]])for(let t=.06;t<.95;t+=.06){
    const m=[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t],l=gap(p,q),n=[(q[1]-p[1])/l,-(q[0]-p[0])/l];
    for(let d=-.3;d<1.4;d+=.1){
      const [x,z]=world([m[0]+n[0]*d,m[1]+n[1]*d]),
        // Two rays side by side, as one may fall into a joint.
        tops=[0,.05].map(k=>cast([x+k,heights.court+.5,z+k*.6],[0,-1,0],3)[0]?.point.y??Infinity);
      assert.ok(Math.max(...tops)>heights.court-.06,'trench at '+[t,d]+' '+(Math.max(...tops)-heights.court));
    }
  }
});

test('walls, rock and the draw basin hold a walker',()=>{
  const {basin}=house,mid=(basin.s[0]+basin.s[1])/2;
  for(const [name,from,to] of [
    ['draw basin',at(1.2,mid),at(3.4,mid)],['west parapet',at(-2.2,3),at(.8,3)],['east rock',world([14,14]),world([14,25])],
    ['north wall',world([13,11]),world([10,4])],['north wall from outside',world([10,3]),world([14,12])],
    ['east wall',world([20,10]),world([27,8])]]){
    let [x,z]=from;const y=klepsydraFloor(x,z)??natural(x,z);
    for(let i=0;i<300;i++){
      const d=gap([x,z],to),r=solid.resolveCapsule(x+(to[0]-x)/d*.05,z+(to[1]-z)/d*.05,y);
      ({x,z}=r);
      if(gap([x,z],to)<.3)break;
    }
    assert.ok(gap([x,z],to)>.5,'walked through the '+name);
  }
});

test('no gap opens between the hill and the rock',()=>{
  for(let u=-3;u<33;u+=.5)for(let v=0;v<31;v+=.5){
    const [x,z]=world([u+.013,v+.017]);
    assert.ok(cast([x,170,z],[0,-1,0],90).length,'open at '+[u,v]);
  }
});

test('no rock shows through the spring house or across its stair',()=>{
  for(let s=-.8;s<5.6;s+=.2)for(const y of [.4,1,1.6,2.1,2.5]){
    // Look from the east side of the platform to the west wall, and north over the stair.
    const [x,z]=at(1.9,s),[a,c]=at(-.3,s),l=gap([x,z],[a,c]);
    assert.equal(cast([x,heights.platform+y,z],[(a-x)/l,0,(c-z)/l],l,rock).length,0,'rock at '+[s,y]);
  }
  for(let e=.2;e<3.3;e+=.2)for(const y of [1.6,2.1,2.5]){
    const [x,z]=at(e,.3),[a,c]=at(e,-1),l=gap([x,z],[a,c]);
    assert.equal(cast([x,heights.platform+y,z],[(a-x)/l,0,(c-z)/l],l,rock).length,0,'rock over the stair at '+[e,y]);
  }
});

test('a walker has headroom under the cave roof',()=>{
  for(const [e,s] of [[1,1],[1,3],[1,5],[2.2,-.45],[3.2,.4]]){
    const [x,z]=at(e,s),hit=cast([x,heights.platform+.3,z],[0,1,0],20,rock)[0];
    if(hit)assert.ok(hit.point.y-heights.platform>2.2,'low roof at '+[e,s]);
  }
  // The basin itself is roofed.
  assert.ok(cast([at(3.2,3.5)[0],heights.platform+.3,at(3.2,3.5)[1]],[0,1,0],20,rock)[0]);
});

test('water stands in the basin below the platform, and the spring is marked there',()=>{
  const w=group.getObjectByName('klepsydra:water');w.geometry.computeBoundingBox();
  const y=w.geometry.boundingBox.max.y+w.getWorldPosition(new Vector3()).y;
  near(y,heights.water,.01,'water');
  assert.ok(y<heights.platform-.5&&y>heights.basin+2);
  const mark=ATTIC_SPRINGS.find(r=>r.id==='klepsydra'),[e,s]=inSpring(mark.x-origin[0],mark.z-origin[1]);
  assert.ok(e>house.basin.e[0]&&e<house.basin.e[1]&&s>house.basin.s[0]&&s<house.basin.s[1]);
  assert.equal(klepsydraDistance(mark.x,mark.z),0);
});

test('the slope under the caves does not hang in the spring house or over the court',()=>{
  const caves=offlineMonument(buildAcropolisSacredCaves);caves.updateMatrixWorld(true);
  for(const m of caves.children){
    const p=m.geometry.attributes.position,I=m.geometry.index.array,v=[0,1,2].map(()=>new Vector3());
    for(let i=0;i<I.length;i+=3){
      v.forEach((q,k)=>q.fromBufferAttribute(p,I[i+k]).applyMatrix4(m.matrixWorld));
      for(const w of [[1/3,1/3,1/3],[.5,.5,0],[.5,0,.5],[0,.5,.5]]){
        const at=[0,1,2].map(k=>v.reduce((t,q,j)=>t+q.getComponent(k)*w[j],0));
        const h=hollowAt(...at),[e]=inSpring(at[0]-origin[0],at[2]-origin[1]);
        // High on the cliff behind the court it may swell out a little.
        assert.ok(h<(e<5.3?.1:at[1]>heights.court+5?1.5:.3),m.name+' hangs at '+at);
      }
    }
  }
});
